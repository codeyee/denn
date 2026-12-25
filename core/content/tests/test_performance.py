from datetime import timedelta
from decimal import Decimal
from unittest.mock import patch

from django.contrib.auth.models import User
from django.db import connection
from django.db.models.signals import post_init
from django.test import TestCase, TransactionTestCase
from django.test.utils import CaptureQueriesContext, override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from content.models import ContentItem, ListItem, MovieDetail, Rating, UserList
from content.services.dynamic_collections import sync_dynamic_collections


class QueryOptimizationTests(TransactionTestCase):
    """Test that query optimizations prevent N+1 queries."""

    def setUp(self):
        """Set up test data with multiple lists and items."""
        # Create users
        self.user = User.objects.create_user(
            username='testuser',
            email='test@example.com',
            password='testpass123'
        )
        self.member = User.objects.create_user(
            username='member',
            email='member@example.com',
            password='testpass123'
        )

        # Create a list with items
        self.user_list = UserList.objects.create(
            owner=self.user,
            name='Test List',
            list_type=UserList.ListType.SHARED
        )
        self.user_list.members.add(self.member)

        # Create 10 content items and list items
        self.content_items = []
        self.list_items = []
        for i in range(10):
            content_item = ContentItem.objects.create(
                source_api='tmdb',
                external_id=f'{100 + i}',
                content_type='MOVIE'
            )
            self.content_items.append(content_item)

            list_item = ListItem.objects.create(
                user_list=self.user_list,
                content_item=content_item,
                added_by=self.user,
                context_status=ListItem.Status.COMPLETED
            )
            self.list_items.append(list_item)

            # Add ratings from both users
            Rating.objects.create(
                user=self.user,
                content_item=content_item,
                score=Decimal('8.0')
            )
            Rating.objects.create(
                user=self.member,
                content_item=content_item,
                score=Decimal('9.0')
            )

    def test_user_list_queryset_optimization(self):
        """Test that UserList queryset with items is optimized."""
        from content.views import UserListViewSet
        from django.test import RequestFactory
        from django.db import connection
        from django.test.utils import override_settings

        # Create a mock request
        factory = RequestFactory()
        request = factory.get('/api/lists/')
        request.user = self.user

        # Create viewset instance
        from rest_framework.request import Request
        viewset = UserListViewSet()
        viewset.request = Request(request)
        viewset.request.user = self.user
        viewset.format_kwarg = None
        viewset.kwargs = {}

        # Reset query counter
        connection.queries_log.clear()

        # Get queryset and evaluate it
        # Get queryset and evaluate it
        with self.assertNumQueries(4):  # Main list, memberships, items, ratings
            queryset = viewset.get_queryset()
            lists = list(queryset)  # Force evaluation

            # Access related data to ensure prefetch worked
            for user_list in lists:
                _ = user_list.owner.username
                _ = list(user_list.memberships_prefetched)
                _ = list(user_list.items.all())

    def test_rating_signal_single_query(self):
        """Test that rating signals use single query for updates."""
        from django.db import connection
        from django.test.utils import override_settings

        content_item = ContentItem.objects.create(
            source_api='tmdb',
            external_id='999',
            content_type='MOVIE'
        )

        # Reset query counter
        connection.queries_log.clear()

        # Creating a rating should trigger signal with minimal queries
        with self.assertNumQueries(4):  # INSERT rating + UPDATE content_item + possible transaction
            Rating.objects.create(
                user=self.user,
                content_item=content_item,
                score=Decimal('8.5')
            )

        # Verify the update happened
        content_item.refresh_from_db()
        self.assertEqual(content_item.rating_count, 1)
        self.assertEqual(content_item.average_rating, Decimal('8.5'))

    def test_bulk_check_optimization(self):
        """Test that bulk_check action is optimized for multiple items."""
        from content.views import UserListViewSet
        from django.test import RequestFactory
        from django.db import connection

        # Create request data for checking 5 items
        items_to_check = [
            {
                'external_id': str(100 + i),
                'source_api': 'tmdb',
                'content_type': 'MOVIE'
            }
            for i in range(5)
        ]

        factory = RequestFactory()
        request = factory.post(
            '/api/lists/bulk-check/',
            data={'items': items_to_check},
            content_type='application/json'
        )
        request.user = self.user

        from rest_framework.request import Request
        viewset = UserListViewSet()
        viewset.request = Request(request)
        viewset.format_kwarg = None

        # Reset query counter
        connection.queries_log.clear()

        with self.assertNumQueries(3):
            from content.serializers import BulkCheckRequestSerializer
            from rest_framework.parsers import JSONParser
            # Use the wrapped request for data access
            viewset.request.parsers = [JSONParser()]
            viewset.request.user = self.user
            serializer = BulkCheckRequestSerializer(data=viewset.request.data)
            serializer.is_valid(raise_exception=True)
            response = viewset.bulk_check(viewset.request)

        # Verify response is correct
        self.assertEqual(response.status_code, 200)


class APIPerformanceTests(APITestCase):
    """Test API endpoint performance."""

    def setUp(self):
        """Set up test data."""
        self.user = User.objects.create_user(
            username='testuser',
            email='test@example.com',
            password='testpass123'
        )
        self.client.force_authenticate(user=self.user)

        # Create list with items
        self.user_list = UserList.objects.create(
            owner=self.user,
            name='Performance Test List'
        )

        # Create 20 items
        for i in range(20):
            content_item = ContentItem.objects.create(
                source_api='tmdb',
                external_id=f'{1000 + i}',
                content_type='MOVIE'
            )
            ListItem.objects.create(
                user_list=self.user_list,
                content_item=content_item,
                added_by=self.user
            )
        # System lists are materialized lazily on the first home/list request.
        # Keep this query budget focused on the steady-state read path.
        sync_dynamic_collections(self.user)

    def test_list_endpoint_query_count(self):
        """Test that GET /lists/ endpoint is optimized."""
        from django.db import connection
        from django.test.utils import override_settings

        # Reset query counter
        connection.queries_log.clear()

        # Request lists
        with override_settings(DEBUG=True):
            with self.assertNumQueries(8):  # Base list read, system-list check, and visibility preferences
                response = self.client.get('/api/content/lists/')

        self.assertEqual(response.status_code, 200)

    def test_lists_load_only_the_items_they_return(self):
        """GET /lists/?items_size=N must not read the rest of the library."""
        second_list = UserList.objects.create(owner=self.user, name='Second list')
        for list_item in self.user_list.items.all()[:5]:
            ListItem.objects.create(
                user_list=second_list,
                content_item=list_item.content_item,
                added_by=self.user,
            )
        loaded = []
        post_init.connect(
            lambda instance, **_: loaded.append(instance.pk),
            sender=ListItem,
            weak=False,
            dispatch_uid='loaded-list-items',
        )
        self.addCleanup(
            post_init.disconnect, sender=ListItem, dispatch_uid='loaded-list-items',
        )

        response = self.client.get('/api/content/lists/', {'items_size': 3})

        self.assertEqual(response.status_code, 200)
        returned = {
            user_list['name']: [item['id'] for item in user_list['items']]
            for user_list in response.data['results']
            if user_list['list_type'] != 'DYNAMIC'
        }
        expected = {
            user_list.name: list(
                user_list.items.order_by('list_order', '-added_at')
                .values_list('id', flat=True)[:3]
            )
            for user_list in (self.user_list, second_list)
        }
        self.assertEqual(returned, expected)
        self.assertEqual(len(loaded), 6)
        item_counts = {
            user_list['name']: user_list['item_count']
            for user_list in response.data['results']
        }
        self.assertEqual(item_counts['Performance Test List'], 20)

    def _seed_lists_with_stale_detail(self, count):
        for index in range(count):
            content_item = ContentItem.objects.create(
                source_api='tmdb',
                external_id=f'stale-{index}',
                content_type='MOVIE',
            )
            MovieDetail.objects.create(content_item=content_item, title=f'Movie {index}')
            MovieDetail.objects.filter(content_item=content_item).update(
                last_refreshed_at=timezone.now() - timedelta(days=400),
            )
            ListItem.objects.create(
                user_list=UserList.objects.create(owner=self.user, name=f'List {index}'),
                content_item=content_item,
                added_by=self.user,
            )

    def test_lists_with_items_hydrate_once_and_never_wait_for_providers(self):
        """Home lists serve stale rows in one hydration for every list."""
        self.user_list.delete()
        orchestrator = 'content.services.source_data_orchestrator'
        query_counts = []
        for total in (2, 5):
            UserList.objects.exclude(list_type='DYNAMIC').delete()
            ContentItem.objects.all().delete()
            self._seed_lists_with_stale_detail(total)
            # A fresh instance: the first request caches preferences on the user.
            self.client.force_authenticate(user=User.objects.get(pk=self.user.pk))
            with patch(f'{orchestrator}._proxy_fetch') as proxy, patch(
                f'{orchestrator}._schedule_stale_refresh', return_value=total,
            ) as schedule, CaptureQueriesContext(connection) as queries:
                response = self.client.get(
                    '/api/content/lists/',
                    {'items_size': 8, 'source_fields': 'id,is_stale'},
                )

            self.assertEqual(response.status_code, 200)
            proxy.assert_not_called()
            schedule.assert_called_once()
            served = [
                item['content_item']['source_data']['is_stale']
                for user_list in response.data['results']
                for item in user_list['items']
            ]
            self.assertEqual(served, [True] * total)
            query_counts.append(len(queries))

        self.assertEqual(query_counts[0], query_counts[1])

    def test_list_detail_endpoint_query_count(self):
        """Test that GET /lists/:id/ endpoint is optimized."""
        from django.db import connection

        # Reset query counter
        connection.queries_log.clear()

        # Request list detail
        with override_settings(DEBUG=True):
            with self.assertNumQueries(8):  # Includes one bounded moderation prefetch.
                response = self.client.get(f'/api/content/lists/{self.user_list.id}/')

        self.assertEqual(response.status_code, 200)

    def test_list_items_endpoint_query_count(self):
        """Sprint 08 / T3: GET /lists/<id>/items/ stays bounded by a query budget.

        The endpoint chains ListItem -> ContentItem (+ browse_meta) ->
        added_by + ratings. The budget below assumes a single page of
        20 items; it must NOT scale linearly with the number of items
        (that would prove a regressed prefetch).
        """
        from django.db import connection

        connection.queries_log.clear()
        with override_settings(DEBUG=True):
            with self.assertNumQueries(9):
                response = self.client.get(
                    f'/api/content/lists/{self.user_list.id}/items/'
                )

        self.assertEqual(response.status_code, 200)
        # Page size defaults to 20; if pagination changes, this guard
        # will catch a silent breakage.
        self.assertLessEqual(len(response.data.get('results', [])), 20)

    def test_content_detail_endpoint_query_count(self):
        """Sprint 08 / T3: GET /api/content/<id>/ resolves a single item.

        The local-first contract uses a bounded nine-query shape: identity,
        current-user rating, personal tracking, detail relations, images,
        providers, authors, TV season children, and moderation summary.
        This remains below the repository's <=10 list/detail budget and avoids
        a second ratings HTTP waterfall.
        """
        from django.db import connection

        content_item = ContentItem.objects.create(
            source_api='tmdb',
            external_id='42',
            content_type='MOVIE',
        )

        connection.queries_log.clear()
        with override_settings(DEBUG=True):
            # Includes the bulk season-child read used to reconstruct TV detail
            # payloads with stable Denn season ids.
            with self.assertNumQueries(9):
                response = self.client.get(f'/api/content/{content_item.id}/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['id'], content_item.id)


class SerializerPerformanceTests(TestCase):
    """Test serializer performance and query efficiency."""

    def setUp(self):
        """Set up test data."""
        self.user = User.objects.create_user(
            username='testuser',
            email='test@example.com',
            password='testpass123'
        )
        self.member = User.objects.create_user(
            username='member',
            email='member@example.com',
            password='testpass123'
        )

        self.user_list = UserList.objects.create(
            owner=self.user,
            name='Test List',
            list_type=UserList.ListType.SHARED
        )
        self.user_list.members.add(self.member)

        # Create completed items with ratings
        for i in range(5):
            content_item = ContentItem.objects.create(
                source_api='tmdb',
                external_id=f'{2000 + i}',
                content_type='MOVIE'
            )
            ListItem.objects.create(
                user_list=self.user_list,
                content_item=content_item,
                added_by=self.user,
                context_status=ListItem.Status.COMPLETED
            )
            Rating.objects.create(
                user=self.user,
                content_item=content_item,
                score=Decimal('8.0')
            )

    def test_list_item_serializer_with_prefetch(self):
        """Test that ListItemSerializer uses pre-fetched data efficiently."""
        from content.serializers import ListItemSerializer
        from content.moderation.summary import latest_moderation_prefetch
        from django.db.models import Prefetch
        from django.db import connection

        # Get items with optimized queryset (simulating viewset behavior)
        items = ListItem.objects.filter(
            user_list=self.user_list
        ).select_related(
            'content_item',
            'added_by',
            'user_list__owner'
        ).prefetch_related(
            latest_moderation_prefetch('content_item__'),
            Prefetch(
                'content_item__ratings',
                queryset=Rating.objects.select_related('user'),
                to_attr='member_ratings_prefetched'
            )
        )

        # Evaluate queryset strictly BEFORE the block to ensure we only test serializer overhead
        items_list = list(items)

        # Reset query counter
        connection.queries_log.clear()

        # Serialize all items - should use prefetched data
        with self.assertNumQueries(0):  # No additional queries needed!
            serializer = ListItemSerializer(items_list, many=True)
            data = serializer.data

        self.assertEqual(len(data), 5)

    def test_list_item_serializer_without_prefetch(self):
        """Test serializer behavior without prefetch (baseline for comparison)."""
        from content.serializers import ListItemSerializer
        from django.db import connection

        # Get items WITHOUT optimization
        items = ListItem.objects.filter(user_list=self.user_list)

        # Reset query counter
        connection.queries_log.clear()

        # Serialize - will trigger many queries without prefetch
        serializer = ListItemSerializer(items, many=True)
        data = serializer.data

        # This will show the N+1 problem without optimization
        # (Commented out because we know it will fail - this is intentional)
        # with self.assertNumQueries(5):  # Would actually be 15+ queries
        #     data = serializer.data

        self.assertEqual(len(data), 5)
