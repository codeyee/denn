from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver
from django.db.models import Avg, Count, Subquery, OuterRef, Value
from django.db.models.functions import Coalesce
from django.db import transaction
from content.models import Rating


@receiver([post_save, post_delete], sender=Rating)
def update_content_item_ratings(sender, instance, **kwargs):
    """Recompute the cached rating statistics in a single UPDATE."""
    from content.models import ContentItem

    with transaction.atomic():
        ContentItem.objects.filter(pk=instance.content_item_id).update(
            rating_count=Coalesce(
                Subquery(
                    Rating.objects.filter(
                        content_item=OuterRef('pk'),
                        is_active=True,
                    )
                    .values('content_item')
                    .annotate(count=Count('id'))
                    .values('count')[:1]
                ),
                Value(0)  # Default to 0 if no ratings exist
            ),
            average_rating=Subquery(
                Rating.objects.filter(
                    content_item=OuterRef('pk'),
                    is_active=True,
                )
                .values('content_item')
                .annotate(avg=Avg('score'))
                .values('avg')[:1]
            )  # NULL is acceptable for average_rating
        )
