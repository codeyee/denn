from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.test import APIClient


class AccountEmailTests(TestCase):
    def setUp(self):
        self.first = User.objects.create_user(
            username='first-user',
            email='first@example.com',
            password='First-password-123',
        )
        self.second = User.objects.create_user(
            username='second-user',
            email='second@example.com',
            password='Second-password-123',
        )
        self.client = APIClient()

    def patch_email(self, email):
        self.client.force_authenticate(self.second)
        return self.client.patch(
            '/api/auth/user/', {'email': email}, format='json',
        )

    def log_in(self, email, password):
        return APIClient().post(
            '/api/auth/login/',
            {'email': email, 'password': password},
            format='json',
        )

    def test_profile_rejects_the_email_of_another_account(self):
        for email in ('first@example.com', 'FIRST@example.com'):
            response = self.patch_email(email)
            self.assertEqual(response.status_code, 400)

        self.second.refresh_from_db()
        self.assertEqual(self.second.email, 'second@example.com')

    def test_profile_accepts_a_free_email_and_its_own(self):
        for email in ('second@example.com', 'new@example.com'):
            response = self.patch_email(email)
            self.assertEqual(response.status_code, 200)

    def test_registration_rejects_an_email_that_differs_only_in_case(self):
        response = APIClient().post(
            '/api/auth/register/',
            {
                'username': 'third-user',
                'email': 'first@EXAMPLE.com',
                'password': 'Third-password-123',
                'password_confirm': 'Third-password-123',
            },
            format='json',
        )

        self.assertEqual(response.status_code, 400)
        self.assertFalse(User.objects.filter(username='third-user').exists())

    def test_accounts_that_already_share_an_email_can_resend_it(self):
        User.objects.filter(pk=self.second.pk).update(email=self.first.email)
        self.second.refresh_from_db()

        self.assertEqual(self.patch_email(self.first.email).status_code, 200)

    def test_accounts_that_share_an_email_log_in_with_their_own_password(self):
        User.objects.filter(pk=self.second.pk).update(email=self.first.email)

        for user, password in (
            (self.first, 'First-password-123'),
            (self.second, 'Second-password-123'),
        ):
            response = self.log_in('first@example.com', password)
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.data['user']['id'], user.pk)

        response = self.log_in('first@example.com', 'Wrong-password-123')
        self.assertEqual(response.status_code, 400)
