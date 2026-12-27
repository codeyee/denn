from django.urls import include, path, re_path
from authentication.views import LogoutAllView, LogoutView, RegisterView

app_name = 'authentication'

urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    path('logout-all/', LogoutAllView.as_view(), name='rest_logout_all'),
    # Before dj_rest_auth.urls, whose own logout view answers both spellings.
    re_path(r'^logout/?$', LogoutView.as_view(), name='rest_logout'),
    path('', include('dj_rest_auth.urls')),
]
