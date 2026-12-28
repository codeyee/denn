from datetime import timedelta
from .base import SECRET_KEY

SIMPLE_JWT = {
    # Short-lived access tokens reduce the window of vulnerability if compromised
    "ACCESS_TOKEN_LIFETIME": timedelta(hours=1),

    # Users will need to re-authenticate weekly
    "REFRESH_TOKEN_LIFETIME": timedelta(days=7),

    # Prevents token reuse and limits impact of stolen refresh tokens
    "ROTATE_REFRESH_TOKENS": True,

    "BLACKLIST_AFTER_ROTATION": True,
    "UPDATE_LAST_LOGIN": True,
    "ALGORITHM": "HS256",
    "SIGNING_KEY": SECRET_KEY,
    "AUTH_HEADER_TYPES": ("Bearer",),
    "AUTH_HEADER_NAME": "HTTP_AUTHORIZATION",
    "USER_ID_FIELD": "id",
    "USER_ID_CLAIM": "user_id",
    "AUTH_TOKEN_CLASSES": ("rest_framework_simplejwt.tokens.AccessToken",),
    "TOKEN_TYPE_CLAIM": "token_type",
    "JTI_CLAIM": "jti",
}
