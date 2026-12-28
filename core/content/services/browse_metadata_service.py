"""
Browse metadata service (Sprint 4.5B).

Maps the JSON payloads returned by the Go proxy (`source_data`) into the
flat columns of `ContentItemBrowseMetadata` so the database can sort,
filter and group items without parsing the JSON at request time.

The proxy normalizes every upstream API into a single shape regardless
of the source. All content types share these top-level keys when
present:

    {
        "id": "<external id>",
        "type": "movie" | "tv_show" | "season" | "album" | "game" | "book",
        "title": "<display title>",
        "release_date": "<YYYY-MM-DD or YYYY-MM or YYYY>",
        "authors": [{"name": "...", "type": "artist|producer|developer|author|..."}],
        ...type-specific fields (description, image_url, platforms, tracks, episodes, ...)
    }

We persist only the fields needed to query the list from SQL
(`display_title`, `artist`, `album_title`, `release_date`); everything
else stays in `source_data` so we don't rebuild a parallel schema.
"""
from __future__ import annotations

import logging
from dataclasses import dataclass
from datetime import date, timedelta
from typing import Any, Dict, Iterable, Optional

from content.models import ContentItem, ContentItemBrowseMetadata

from .payload_helpers import (
    authors_of_type,
    hash_payload,
    normalized_title,
    parse_iso_date,
)


logger = logging.getLogger(__name__)


BROWSE_METADATA_TTL = timedelta(days=30)


@dataclass
class BrowseFields:
    display_title: str = ''
    artist: str = ''
    album_title: str = ''
    release_date: Optional[date] = None

    def as_dict(self) -> Dict[str, Any]:
        return {
            'display_title': self.display_title,
            'artist': self.artist,
            'album_title': self.album_title,
            'release_date': self.release_date,
        }


# ---------------------------------------------------------------------------
# Mappers per content type
# ---------------------------------------------------------------------------
def _map_title_and_date(payload: Dict[str, Any]) -> BrowseFields:
    return BrowseFields(
        display_title=normalized_title(payload),
        release_date=parse_iso_date(payload.get('release_date')),
    )


def _map_season(payload: Dict[str, Any]) -> BrowseFields:
    from content.services.content_display import format_season_title

    return BrowseFields(
        display_title=format_season_title(
            tv_show_name=payload.get("tv_show_name") or "",
            season_number=payload.get("season_number"),
            season_title=normalized_title(payload),
        ),
        release_date=parse_iso_date(payload.get('release_date')),
    )


def _map_album(payload: Dict[str, Any]) -> BrowseFields:
    title = normalized_title(payload)
    artists = authors_of_type(payload, 'artist')
    return BrowseFields(
        display_title=title,
        artist=', '.join(artists),
        album_title=title,
        release_date=parse_iso_date(payload.get('release_date')),
    )


_MAPPERS = {
    ContentItem.ContentType.MOVIE: _map_title_and_date,
    ContentItem.ContentType.TV_SHOW: _map_title_and_date,
    ContentItem.ContentType.SEASON: _map_season,
    ContentItem.ContentType.ALBUM: _map_album,
    ContentItem.ContentType.GAME: _map_title_and_date,
    ContentItem.ContentType.BOOK: _map_title_and_date,
}


def build_browse_metadata(content_item: ContentItem, source_data: Dict[str, Any]) -> Optional[BrowseFields]:
    """Return a `BrowseFields` for the given content item, or `None` if there is nothing useful to persist."""
    if not source_data or not isinstance(source_data, dict):
        return None
    mapper = _MAPPERS.get(content_item.content_type)
    if not mapper:
        return None
    fields = mapper(source_data)
    if not fields.display_title and not fields.release_date and not fields.artist:
        return None
    return fields


def upsert_browse_metadata(content_item: ContentItem, source_data: Dict[str, Any]) -> Optional[ContentItemBrowseMetadata]:
    """
    Create or update the `ContentItemBrowseMetadata` row for this content item.

    Best-effort: returns `None` and swallows exceptions if anything goes wrong,
    so the caller (e.g. an HTTP request) is never blocked by a metadata bug.
    """
    try:
        fields = build_browse_metadata(content_item, source_data)
        if not fields:
            return None
        payload_hash = hash_payload(source_data)
        defaults = fields.as_dict()
        defaults['source_payload_hash'] = payload_hash
        meta, _ = ContentItemBrowseMetadata.objects.update_or_create(
            content_item=content_item,
            defaults=defaults,
        )
        return meta
    except Exception:
        logger.warning(
            'Failed to upsert browse metadata for content_item %s', content_item.id,
            exc_info=True,
        )
        return None


def upsert_many(items: Iterable[ContentItem], source_data_by_id: Dict[int, Optional[Dict[str, Any]]]) -> int:
    """Upsert metadata for many items at once. Returns the number of rows written."""
    written = 0
    for item in items:
        payload = source_data_by_id.get(item.id)
        if payload and upsert_browse_metadata(item, payload):
            written += 1
    return written
