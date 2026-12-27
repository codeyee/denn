# Content Lifecycle

This document records how content metadata enters, lives in, and is
refreshed inside the system today.

## Identity And Routing

- Public content routes are internal-id first: `/content/<id>`.
- `core` owns the `ContentItem` identity.
- The ingest endpoint in current code is
  `POST /api/content/get-or-create/`.
- Discovery surfaces resolve up to 200 unique external triples with
  `POST /api/content/resolve-ids/`; the response preserves input order
  and returns the stable internal id for every resolved item.
- Bulk identity resolution does not accept provider metadata as a
  trusted write. A new item's detail is materialized only through the
  canonical server-side `core` -> `proxy` path.
- Identity resolution records bounded, deduplicated
  `ContentMetadataPreparationJob` intent when the identity has no normalized
  type-specific detail, or has detail but no current moderation source hash,
  and only while classification is enabled. This is asynchronous intent, not a
  provider request; caller-supplied `source_data` is ignored. A rotating cursor
  admits work fairly up to a 1,000 active-job backlog cap. Known detail is not
  fetched again for a null hash: the worker recomputes the hash from local
  detail and enqueues classification. With detail and a hash but no current
  judgment, the resolver queues one moderation job in bulk, deduplicated by
  job identity in any status.
- The legacy external triple route still exists only as a compatibility
  shim toward the internal id route.

## Ownership

- `proxy` owns provider credentials and raw upstream access.
- `core` owns all persisted metadata in PostgreSQL.
- `web` should navigate using the internal content id once it has one.

## Persisted Model

- `ContentItem` is the stable cross-type identity.
- Per-type detail tables exist for:
  - movie
  - tv show
  - season
  - album
  - game
  - book
- Supporting child and catalog tables exist for episodes, tracks,
  images, platforms, authors, genres, themes, and game modes.
- `ContentItemBrowseMetadata` is a derived read model used for list
  exploration, sorting, and grouping.

## Read Path

The canonical `source_data` read path is local-first:

1. Load `ContentItem` plus related detail rows.
2. If the local detail is fresh, reconstruct the proxy-shaped payload
   from PostgreSQL.
3. If local detail is stale, return it immediately with
   `is_stale=true` and schedule one bounded background refresh per
   content set. The lists collection hydrates the visible items of every
   list in one pass with this same rule. An item that is still stale after
   its refresh (for example a season the provider removed, or a payload
   that could not be saved) is not scheduled again for ten minutes.
4. If local detail is missing, call the proxy synchronously through its
   bulk endpoint.
5. If a refresh succeeds, persist the refreshed detail and rebuild the
   payload locally. A background failure does not invalidate the stale
   response already served.

Primary implementation:

- [`../../core/content/services/source_data_orchestrator.py`](../../core/content/services/source_data_orchestrator.py)
- [`../../core/content/services/local_content_store/__init__.py`](../../core/content/services/local_content_store/__init__.py)

The critical detail route has one browser-to-`core` round trip. Its
response includes local `source_data`, aggregate rating fields, and the
current user's rating. The public ratings list is a secondary,
progressive query and is not a prerequisite for first detail render.
Missing metadata may add one server-side bulk `core` -> `proxy`
operation; fresh and stale local reads add none synchronously.

## Refresh Path

- First-time population can be backfilled with
  `backfill_content_details`.
- Periodic refresh uses `rehydrate_content_details`. Production runs it
  daily through a Dokploy schedule on `denn-core`; see the runbook.
- Freshness is determined by `CONTENT_REHYDRATION_POLICY`, a dynamic
  age/type-aware policy applied in both the read path and the periodic
  command.
- The periodic command keeps stale selection in SQL by annotating each
  row with a computed `refresh_due_at`.
- `normalize_rehydration_timestamps` exists as an operational helper to
  report or stagger fresh rows after policy changes.

Operational runbook:
[`../runbooks/rehydrate-content.md`](../runbooks/rehydrate-content.md)

Homepage and other resolved identities enter the Core metadata-preparation
queue at resolution time. `run_metadata_preparation_worker` claims a bounded batch,
releases its PostgreSQL row locks, then fetches through the canonical Core ->
Proxy source-data orchestrator. That orchestrator persists through normalized
detail writers, which also refresh the moderation source hash and enqueue
classification work when enabled. The worker has bounded retries and lease
fencing; it performs no startup scan or legacy backfill. The 1,000-active-job
admission cap can leave candidates unqueued while saturated; a later identity
resolution request can admit them after capacity returns.

Operational procedure:
[`../runbooks/metadata-preparation.md`](../runbooks/metadata-preparation.md)

## Browse Metadata

- `browse_metadata` is kept in sync during local detail writes.
- It is already used by the list query model for grouping, sorting, and
  stable exploration.
- There is still room to improve refresh policy and stale handling for
  browse metadata as a separate read model.

## Current Constraints

- `proxy` does not write to PostgreSQL.
- `core` remains the only writer of content persistence.
- The system still depends on proxy availability for missing items that
  have no usable local fallback.
- Search, homepage, and preview surfaces now filter out items without a
  usable release date or with dates too far in the future for the MVP.
- Discovery safety and release eligibility are applied before responses
  enter shared aggregate caches. See
  [`content-eligibility.md`](./content-eligibility.md).

## Open Work

- The dynamic rehydration policy is already implemented; the remaining
  follow-up is documented in
  [`../sprints/sprint-10-dynamic-content-rehydration-by-age.md`](../sprints/sprint-10-dynamic-content-rehydration-by-age.md).
- Country-scoped platform availability still needs an independent
  freshness lifecycle instead of piggybacking entirely on the global
  detail refresh decision.
