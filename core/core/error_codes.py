from dataclasses import dataclass
from rest_framework import status


@dataclass(frozen=True)
class ErrorCodeData:
    code: str
    message: str
    http_status: int


class ErrorCode:
    RESOURCE_NOT_FOUND = ErrorCodeData(
        code='RESOURCE_NOT_FOUND',
        message='Requested resource was not found',
        http_status=status.HTTP_404_NOT_FOUND
    )

    DUPLICATE_ITEM = ErrorCodeData(
        code='DUPLICATE_ITEM',
        message='This item is already in the list',
        http_status=status.HTTP_400_BAD_REQUEST
    )

    FAVORITE_LIMIT_REACHED = ErrorCodeData(
        code='FAVORITE_LIMIT_REACHED',
        message='You can only favorite five completed items of each content type',
        http_status=status.HTTP_409_CONFLICT,
    )

    TRACKING_PARENT_MISSING = ErrorCodeData(
        code='TRACKING_PARENT_MISSING',
        message='The season is missing its local TV show relationship',
        http_status=status.HTTP_409_CONFLICT,
    )

    TRACKING_NOT_COMPLETED = ErrorCodeData(
        code='TRACKING_NOT_COMPLETED',
        message='Only completed content can be marked as a favorite',
        http_status=status.HTTP_409_CONFLICT,
    )

    TRACKING_STATUS_UNSUPPORTED = ErrorCodeData(
        code='TRACKING_STATUS_UNSUPPORTED',
        message='This progress state is not supported for the content type',
        http_status=status.HTTP_400_BAD_REQUEST,
    )

    TRACKING_EFFECTS_REQUIRE_CONFIRMATION = ErrorCodeData(
        code='TRACKING_EFFECTS_REQUIRE_CONFIRMATION',
        message='Confirm the effects of leaving the completed state',
        http_status=status.HTTP_409_CONFLICT,
    )
