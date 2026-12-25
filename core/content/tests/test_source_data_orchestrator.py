"""Orchestrator scenarios: all-fresh, all-stale, mixed, proxy-down (Sprint 07 / PR-7B)."""
from __future__ import annotations

from contextlib import nullcontext
from datetime import timedelta
from unittest.mock import patch

from django.core.cache import cache
from django.test import TestCase, override_settings
from django.utils import timezone

from content.models import (
    ContentItem,
    GameDetail,
    GameDurationEstimate,
    MovieDetail,
    TvShowDetail,
)
from content.services.local_content_store import (
    ensure_content_detail,
    get_or_create_content_item,
)
from content.services.local_content_store.mappers.game import upsert as upsert_game
from content.services.moderation_service import build_state_and_hash
from content.services.source_data_orchestrator import (
    _refresh_stale_items,
    _schedule_stale_refresh,
    fetch_bulk_source_data,
)
from content.tests.fixtures.payloads import GAME_RDR2, MOVIE_MEMENTO, TV_DEMON_SLAYER


def _ingest_movie(external_id: str = '77'):
    item, _ = get_or_create_content_item(
        ContentItem.SourceAPI.TMDB, external_id, ContentItem.ContentType.MOVIE,
    )
    payload = dict(MOVIE_MEMENTO)
    payload['id'] = external_id
    ensure_content_detail(item, payload=payload, request_country='US')
    return item


def _make_stale(item: ContentItem):
    """Move the Detail's `last_refreshed_at` past the TTL so it's stale."""
    MovieDetail.objects.filter(content_item=item).update(
        last_refreshed_at=timezone.now() - timedelta(days=365),
    )


def _seed_game_without_duration(external_id: str = '25076') -> ContentItem:
    item, _ = get_or_create_content_item(
        ContentItem.SourceAPI.IGDB, external_id, ContentItem.ContentType.GAME,
    )
    GameDetail.objects.create(content_item=item, title='Red Dead Redemption 2')
    return item


class OrchestratorAllFreshTests(TestCase):
    def test_no_proxy_call_when_everything_is_fresh(self):
        items = [_ingest_movie('77'), _ingest_movie('88')]
        with patch('content.services.source_data_orchestrator._proxy_fetch') as mocked:
            results = fetch_bulk_source_data(items)
            mocked.assert_not_called()
        self.assertEqual(set(results.keys()), {items[0].id, items[1].id})


class OrchestratorAllStaleTests(TestCase):
    def test_stale_triggers_proxy_and_persists(self):
        items = [_ingest_movie('77')]
        _make_stale(items[0])

        new_payload = dict(MOVIE_MEMENTO)
        new_payload['title'] = 'Memento (refreshed)'

        with patch('content.services.source_data_orchestrator._proxy_fetch') as mocked:
            mocked.return_value = {items[0].id: new_payload}
            results = fetch_bulk_source_data(items)

        self.assertEqual(results[items[0].id]['title'], 'Memento (refreshed)')
        items[0].refresh_from_db()
        self.assertEqual(items[0].movie_detail.title, 'Memento (refreshed)')
        self.assertEqual(
            items[0].current_moderation_source_hash,
            build_state_and_hash(items[0])[1],
        )

    def test_stale_while_revalidate_returns_local_and_schedules_once(self):
        item = _ingest_movie('77')
        _make_stale(item)

        with patch(
            'content.services.source_data_orchestrator._schedule_stale_refresh',
            return_value=1,
        ) as schedule:
            with patch('content.services.source_data_orchestrator._proxy_fetch') as proxy:
                results = fetch_bulk_source_data(
                    [item],
                    stale_while_revalidate=True,
                )

        self.assertTrue(results[item.id]['is_stale'])
        proxy.assert_not_called()
        schedule.assert_called_once()


class OrchestratorRefreshBackoffTests(TestCase):
    def setUp(self):
        cache.clear()
        self.addCleanup(cache.clear)
        self.item = _ingest_movie('77')
        _make_stale(self.item)
        closer = patch(
            'content.services.source_data_orchestrator.close_old_connections'
        )
        closer.start()
        self.addCleanup(closer.stop)

    def _refresh_with(self, payload):
        with patch(
            'content.services.source_data_orchestrator._proxy_fetch',
            return_value={self.item.id: payload},
        ):
            _refresh_stale_items((self.item.id,), 'US')

    def _schedule(self):
        with patch(
            'content.services.source_data_orchestrator._refresh_executor.submit'
        ) as submit, patch(
            'content.services.source_data_orchestrator._refreshing_ids', set()
        ):
            return _schedule_stale_refresh([self.item], 'US'), submit.call_count

    def test_refresh_without_payload_is_not_scheduled_again(self):
        self.assertEqual(self._schedule(), (1, 1))
        self._refresh_with(None)
        self.assertEqual(self._schedule(), (0, 0))

    def test_refresh_that_cannot_be_saved_is_not_scheduled_again(self):
        with patch(
            'content.services.source_data_orchestrator'
            '.upsert_detail_with_moderation_hash',
            side_effect=ValueError('bad payload'),
        ):
            self._refresh_with(MOVIE_MEMENTO)
        self.assertEqual(self._schedule(), (0, 0))

    def test_successful_refresh_leaves_the_item_schedulable(self):
        self._refresh_with(MOVIE_MEMENTO)
        self.assertEqual(self._schedule(), (1, 1))


class OrchestratorMissingTests(TestCase):
    def test_missing_triggers_proxy_and_creates_detail(self):
        item, _ = get_or_create_content_item(
            ContentItem.SourceAPI.TMDB, '77', ContentItem.ContentType.MOVIE,
        )
        with patch('content.services.source_data_orchestrator._proxy_fetch') as mocked:
            mocked.return_value = {item.id: MOVIE_MEMENTO}
            results = fetch_bulk_source_data([item])

        self.assertIn(item.id, results)
        self.assertTrue(MovieDetail.objects.filter(content_item=item).exists())

    def test_denied_persistence_guard_skips_detail_and_browse_metadata(self):
        item, _ = get_or_create_content_item(
            ContentItem.SourceAPI.TMDB, 'guarded-77', ContentItem.ContentType.MOVIE,
        )
        with patch('content.services.source_data_orchestrator._proxy_fetch') as proxy, patch(
            'content.services.browse_metadata_service.upsert_many'
        ) as browse_metadata:
            proxy.return_value = {item.id: dict(MOVIE_MEMENTO, id=item.external_id)}
            results = fetch_bulk_source_data(
                [item],
                persistence_guard=lambda _item: nullcontext(False),
            )

        self.assertNotIn(item.id, results)
        self.assertFalse(MovieDetail.objects.filter(content_item=item).exists())
        browse_metadata.assert_not_called()

    def test_incomplete_tv_detail_repairs_season_links_synchronously(self):
        item, _ = get_or_create_content_item(
            ContentItem.SourceAPI.TMDB,
            "85937",
            ContentItem.ContentType.TV_SHOW,
        )
        TvShowDetail.objects.create(
            content_item=item,
            title="Demon Slayer: Kimetsu no Yaiba",
            number_of_seasons=5,
        )

        with patch("content.services.source_data_orchestrator._proxy_fetch") as mocked:
            mocked.return_value = {item.id: TV_DEMON_SLAYER}
            results = fetch_bulk_source_data(
                [item],
                stale_while_revalidate=True,
            )

        mocked.assert_called_once()
        self.assertEqual(len(results[item.id]["seasons"]), 1)
        self.assertEqual(item.season_children.count(), 1)

    def test_existing_game_without_duration_triggers_proxy_and_persists_it(self):
        item = _seed_game_without_duration()

        with patch('content.services.source_data_orchestrator._proxy_fetch') as mocked:
            mocked.return_value = {item.id: GAME_RDR2}
            results = fetch_bulk_source_data([item], stale_while_revalidate=True)

        mocked.assert_called_once()
        self.assertEqual(results[item.id]['duration']['status'], 'matched')
        self.assertEqual(results[item.id]['duration']['hastily_seconds'], 180000)
        self.assertTrue(
            GameDurationEstimate.objects.filter(
                content_item=item,
                provider=GameDurationEstimate.Provider.IGDB,
            ).exists()
        )

    def test_existing_game_with_no_duration_data_is_not_refetched(self):
        item = _seed_game_without_duration()
        no_duration_payload = {
            **GAME_RDR2,
            'duration': {'source': 'igdb', 'status': 'no_data'},
        }
        upsert_game(item, no_duration_payload)

        with patch('content.services.source_data_orchestrator._proxy_fetch') as mocked:
            results = fetch_bulk_source_data([item])

        mocked.assert_not_called()
        self.assertEqual(results[item.id]['duration']['status'], 'no_data')

    def test_incomplete_tv_detail_falls_back_when_proxy_is_down(self):
        item, _ = get_or_create_content_item(
            ContentItem.SourceAPI.TMDB,
            "85937",
            ContentItem.ContentType.TV_SHOW,
        )
        TvShowDetail.objects.create(
            content_item=item,
            title="Demon Slayer: Kimetsu no Yaiba",
            number_of_seasons=5,
        )

        with patch("content.services.source_data_orchestrator._proxy_fetch") as mocked:
            mocked.return_value = {}
            results = fetch_bulk_source_data(
                [item],
                stale_while_revalidate=True,
            )

        self.assertTrue(results[item.id]["is_stale"])


class OrchestratorProxyDownTests(TestCase):
    def test_stale_falls_back_to_local_with_is_stale(self):
        item = _ingest_movie('77')
        _make_stale(item)

        with patch('content.services.source_data_orchestrator._proxy_fetch') as mocked:
            mocked.return_value = {}
            results = fetch_bulk_source_data([item])

        self.assertIn(item.id, results)
        self.assertTrue(results[item.id].get('is_stale'))

    def test_missing_with_proxy_down_returns_nothing_for_item(self):
        item, _ = get_or_create_content_item(
            ContentItem.SourceAPI.TMDB, '77', ContentItem.ContentType.MOVIE,
        )
        with patch('content.services.source_data_orchestrator._proxy_fetch') as mocked:
            mocked.return_value = {}
            results = fetch_bulk_source_data([item])
        self.assertNotIn(item.id, results)


@override_settings(FORCE_PROXY_FETCH=True)
class OrchestratorForceProxyTests(TestCase):
    def test_force_proxy_skips_fresh_local(self):
        item = _ingest_movie('77')

        with patch('content.services.source_data_orchestrator._proxy_fetch') as mocked:
            mocked.return_value = {item.id: MOVIE_MEMENTO}
            fetch_bulk_source_data([item])
            mocked.assert_called_once()
