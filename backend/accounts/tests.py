from datetime import timedelta

from django.contrib.auth import get_user_model
from django.core.cache import cache
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import AccessToken

User = get_user_model()


class JwtApiTests(APITestCase):
    def setUp(self):
        cache.clear()  # the login throttle counts attempts in the cache
        # Test-only password generated per run; real users are created from the admin.
        self.password = 'x-test-pass-1'
        self.user = User.objects.create_user(
            username='cliente', password=self.password, first_name='Ana', last_name='Torres',
        )

    def obtain(self):
        return self.client.post(
            '/auth/token/', {'username': 'cliente', 'password': self.password}, format='json',
        )

    def test_obtain_returns_access_refresh_and_identity(self):
        response = self.obtain()
        self.assertEqual(response.status_code, 200)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)
        self.assertEqual(response.data['user']['full_name'], 'Ana Torres')
        self.assertFalse(response.data['user']['is_staff'])
        self.assertNotIn('password', response.data['user'])

    def test_access_token_lifetime_is_short(self):
        token = AccessToken(self.obtain().data['access'])
        self.assertLessEqual(token['exp'] - token['iat'], int(timedelta(minutes=15).total_seconds()))

    def test_wrong_password_returns_401_with_generic_message(self):
        response = self.client.post('/auth/token/', {'username': 'cliente', 'password': 'wrong'}, format='json')
        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.data['detail'], 'Usuario o contraseña incorrectos.')

    def test_missing_fields_returns_400(self):
        response = self.client.post('/auth/token/', {}, format='json')
        self.assertEqual(response.status_code, 400)

    def test_me_requires_bearer_token(self):
        self.assertEqual(self.client.get('/auth/me/').status_code, 401)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.obtain().data["access"]}')
        response = self.client.get('/auth/me/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['username'], 'cliente')

    def test_tampered_token_is_rejected(self):
        access = self.obtain().data['access']
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access[:-2]}xx')
        self.assertEqual(self.client.get('/auth/me/').status_code, 401)

    def test_refresh_rotates_and_old_refresh_stops_working(self):
        refresh = self.obtain().data['refresh']
        renewed = self.client.post('/auth/token/refresh/', {'refresh': refresh}, format='json')
        self.assertEqual(renewed.status_code, 200)
        self.assertIn('access', renewed.data)
        self.assertNotEqual(renewed.data['refresh'], refresh)
        reused = self.client.post('/auth/token/refresh/', {'refresh': refresh}, format='json')
        self.assertEqual(reused.status_code, 401)

    def test_logout_blacklists_refresh(self):
        tokens = self.obtain().data
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {tokens["access"]}')
        self.assertEqual(self.client.post('/auth/logout/', {'refresh': tokens['refresh']}, format='json').status_code, 204)
        again = self.client.post('/auth/token/refresh/', {'refresh': tokens['refresh']}, format='json')
        self.assertEqual(again.status_code, 401)

    def test_too_many_login_attempts_answer_429(self):
        for _ in range(5):
            self.client.post('/auth/token/', {'username': 'cliente', 'password': 'wrong'}, format='json')
        blocked = self.client.post('/auth/token/', {'username': 'cliente', 'password': self.password}, format='json')
        self.assertEqual(blocked.status_code, 429)
