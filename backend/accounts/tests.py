from django.contrib.auth import get_user_model
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

User = get_user_model()


class LoginApiTests(APITestCase):
    def setUp(self):
        # Test-only password generated per run; real users are created from the admin.
        self.password = 'x-test-pass-1'
        self.user = User.objects.create_user(
            username='cliente', password=self.password, first_name='Ana', last_name='Torres',
        )

    def test_login_success_returns_token_and_identity(self):
        response = self.client.post('/auth/login/', {'username': 'cliente', 'password': self.password}, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['token'], Token.objects.get(user=self.user).key)
        self.assertEqual(response.data['user']['username'], 'cliente')
        self.assertEqual(response.data['user']['full_name'], 'Ana Torres')
        self.assertNotIn('password', response.data['user'])

    def test_login_wrong_password_returns_400(self):
        response = self.client.post('/auth/login/', {'username': 'cliente', 'password': 'wrong'}, format='json')
        self.assertEqual(response.status_code, 400)
        self.assertIn('Usuario o contraseña incorrectos.', str(response.data))

    def test_login_missing_fields_returns_400(self):
        response = self.client.post('/auth/login/', {}, format='json')
        self.assertEqual(response.status_code, 400)
        self.assertIn('username', response.data)
        self.assertIn('password', response.data)

    def test_me_requires_token(self):
        self.assertEqual(self.client.get('/auth/me/').status_code, 401)
        token = Token.objects.create(user=self.user)
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {token.key}')
        response = self.client.get('/auth/me/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['username'], 'cliente')

    def test_logout_deletes_token(self):
        token = Token.objects.create(user=self.user)
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {token.key}')
        self.assertEqual(self.client.post('/auth/logout/').status_code, 204)
        self.assertFalse(Token.objects.filter(user=self.user).exists())
        self.assertEqual(self.client.get('/auth/me/').status_code, 401)
