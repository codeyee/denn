from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from collections import OrderedDict
import logging

logger = logging.getLogger(__name__)

MAX_UNPAGINATED = 200


class CustomPageNumberPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 100

    def paginate_queryset(self, queryset, request, view=None):
        unpaginated = request.query_params.get('unpaginated', '').lower() in ('true', '1')

        if unpaginated:
            total_count = queryset.count() if hasattr(queryset, 'count') else len(queryset)
            if total_count > MAX_UNPAGINATED:
                logger.warning(
                    f"Unpaginated request returning {total_count} items "
                    f"(user={getattr(request, 'user', 'unknown')}, path={request.path})"
                )
            return None

        return super().paginate_queryset(queryset, request, view)

    def get_paginated_response(self, data):
        return Response(OrderedDict([
            ('metadata', OrderedDict([
                ('count', self.page.paginator.count),
                ('page_size', self.page.paginator.per_page),
                ('current_page', self.page.number),
                ('total_pages', self.page.paginator.num_pages),
                ('next', self.get_next_link()),
                ('previous', self.get_previous_link()),
            ])),
            ('results', data)
        ]))

    def get_paginated_response_schema(self, schema):
        return {
            'type': 'object',
            'properties': {
                'metadata': {
                    'type': 'object',
                    'properties': {
                        'count': {
                            'type': 'integer',
                            'example': 123,
                            'description': 'Total number of items across all pages'
                        },
                        'page_size': {
                            'type': 'integer',
                            'example': 20,
                            'description': 'Number of items per page'
                        },
                        'current_page': {
                            'type': 'integer',
                            'example': 1,
                            'description': 'Current page number (1-indexed)'
                        },
                        'total_pages': {
                            'type': 'integer',
                            'example': 7,
                            'description': 'Total number of pages'
                        },
                        'next': {
                            'type': 'string',
                            'nullable': True,
                            'format': 'uri',
                            'example': 'http://api.example.org/accounts/?page=2',
                            'description': 'URL to the next page (null if on last page)'
                        },
                        'previous': {
                            'type': 'string',
                            'nullable': True,
                            'format': 'uri',
                            'example': 'http://api.example.org/accounts/?page=1',
                            'description': 'URL to the previous page (null if on first page)'
                        },
                    },
                    'required': ['count', 'page_size', 'current_page', 'total_pages', 'next', 'previous']
                },
                'results': schema,
            },
            'required': ['metadata', 'results']
        }


class PublicProfilePagination(CustomPageNumberPagination):
    page_size = 24
    max_page_size = 48
