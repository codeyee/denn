from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework_simplejwt.token_blacklist.models import (
    BlacklistedToken,
    OutstandingToken,
)
from rest_framework_simplejwt.tokens import RefreshToken


class LogoutAllTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='multi-session-user',
            email='multi-session@example.com',
            password='test-password',
        )
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    def test_logout_all_blacklists_every_outstanding_refresh_token(self):
        RefreshToken.for_user(self.user)
        RefreshToken.for_user(self.user)

        response = self.client.post('/api/auth/logout-all/', {}, format='json')

        self.assertEqual(response.status_code, 200)
        outstanding = OutstandingToken.objects.filter(user=self.user)
        self.assertEqual(outstanding.count(), 2)
        self.assertEqual(
            BlacklistedToken.objects.filter(token__in=outstanding).count(),
            2,
        )


class LogoutTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='logout-user',
            email='logout@example.com',
            password='test-password',
        )
        self.client = APIClient()

    def refresh_status(self, refresh):
        return APIClient().post(
            '/api/auth/token/refresh/', {'refresh': refresh}, format='json',
        ).status_code

    def test_logout_revokes_the_refresh_token_without_an_access_token(self):
        for path in ('/api/auth/logout/', '/api/auth/logout'):
            refresh = str(RefreshToken.for_user(self.user))

            response = self.client.post(
                path, {'refresh': refresh}, format='json',
            )

            self.assertEqual(response.status_code, 200)
            self.assertEqual(self.refresh_status(refresh), 401)

    def test_logout_revokes_the_refresh_token_of_the_cookie(self):
        for body in ({}, {'refresh': ''}, {'refresh': None}):
            refresh = str(RefreshToken.for_user(self.user))
            self.client.cookies['refresh-token'] = refresh

            response = self.client.post(
                '/api/auth/logout/', body, format='json',
            )

            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.cookies['refresh-token'].value, '')
            self.assertEqual(self.refresh_status(refresh), 401)

    def test_logout_leaves_the_other_sessions_open(self):
        refresh = str(RefreshToken.for_user(self.user))
        other = str(RefreshToken.for_user(self.user))

        self.client.post(
            '/api/auth/logout/', {'refresh': refresh}, format='json',
        )

        self.assertEqual(self.refresh_status(other), 200)

    def test_logout_twice_succeeds(self):
        refresh = str(RefreshToken.for_user(self.user))

        for _attempt in range(2):
            response = self.client.post(
                '/api/auth/logout/', {'refresh': refresh}, format='json',
            )
            self.assertEqual(response.status_code, 200)

    def test_logout_without_a_usable_refresh_token_is_rejected(self):
        for body in ({}, [], 'text', {'refresh': ['list']}):
            response = self.client.post(
                '/api/auth/logout/', body, format='json',
            )
            self.assertEqual(response.status_code, 400, body)
