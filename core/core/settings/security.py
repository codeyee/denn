import os
from .base import DEBUG, TESTING

SECURE_CONTENT_TYPE_NOSNIFF = True
X_FRAME_OPTIONS = 'DENY'

if not DEBUG and not TESTING:
    # Redirect all HTTP requests to HTTPS
    SECURE_SSL_REDIRECT = True

    # Use secure cookies for session
    SESSION_COOKIE_SECURE = True

    # Use secure cookies for CSRF
    CSRF_COOKIE_SECURE = True

    # HTTP Strict Transport Security (HSTS)
    # Forces browsers to use HTTPS for 1 year
    SECURE_HSTS_SECONDS = 31536000  # 1 year

    # Apply HSTS to all subdomains
    SECURE_HSTS_INCLUDE_SUBDOMAINS = True

    # Allow browser HSTS preloading
    SECURE_HSTS_PRELOAD = True

    # Secure proxy SSL header (for Railway, Heroku, etc.)
    SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')

# Session cookie settings
SESSION_COOKIE_HTTPONLY = True  # Prevent JavaScript access to session cookie
SESSION_COOKIE_SAMESITE = 'Lax'  # CSRF protection via SameSite
SESSION_COOKIE_AGE = 3600 * 24 * 7  # 7 days

# Session engine (using database-backed sessions for security)
SESSION_ENGINE = 'django.contrib.sessions.backends.db'

# CSRF cookie settings
CSRF_COOKIE_HTTPONLY = True  # Prevent JavaScript access to CSRF cookie
CSRF_COOKIE_SAMESITE = 'Lax'  # Additional CSRF protection

# CSRF trusted origins (set via environment variable in production)
# Must start with scheme (http:// or https://) as of Django 4.0
csrf_origins = os.getenv('CSRF_TRUSTED_ORIGINS', '')
CSRF_TRUSTED_ORIGINS = [origin for origin in csrf_origins.split(',') if origin]

# Note: ALLOWED_HOSTS is configured in base.py with Railway support
# Do not override it here to preserve Railway domain auto-detection

# File upload settings
FILE_UPLOAD_MAX_MEMORY_SIZE = 5242880  # 5 MB
DATA_UPLOAD_MAX_MEMORY_SIZE = 5242880  # 5 MB
