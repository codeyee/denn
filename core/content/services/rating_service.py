from django.db.models import Avg, Count, Q


def annotate_items_with_ratings(items_qs, member_ids):
    """
    Annotate a ListItem queryset with member_rating_avg_annotated and
    member_rating_count_annotated, filtered to the given member_ids.
    """
    return items_qs.annotate(
        member_rating_avg_annotated=Avg(
            'content_item__ratings__score',
            filter=Q(
                content_item__ratings__user_id__in=member_ids,
                content_item__ratings__is_active=True,
            ),
        ),
        member_rating_count_annotated=Count(
            'content_item__ratings',
            filter=Q(
                content_item__ratings__user_id__in=member_ids,
                content_item__ratings__is_active=True,
            ),
            distinct=True,
        ),
    )
