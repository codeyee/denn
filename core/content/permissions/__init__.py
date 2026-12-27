from .owner_of_rating import IsOwnerOfRating
from .admin_only import IsAdminOrReadOnly
from .catalog_service import IsAuthenticatedOrCatalogService

__all__ = [
    'IsOwnerOfRating',
    'IsAdminOrReadOnly',
    'IsAuthenticatedOrCatalogService',
]
