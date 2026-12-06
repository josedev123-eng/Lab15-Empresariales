import shutil
import tempfile
from io import BytesIO

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from PIL import Image
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Category, Product

TEMP_MEDIA = tempfile.mkdtemp()


def fake_image(name='foto.jpg'):
    buffer = BytesIO()
    Image.new('RGB', (10, 10), 'red').save(buffer, format='JPEG')
    return SimpleUploadedFile(name, buffer.getvalue(), content_type='image/jpeg')


@override_settings(MEDIA_ROOT=TEMP_MEDIA)
class CatalogApiTests(APITestCase):
    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(TEMP_MEDIA, ignore_errors=True)

    def setUp(self):
        self.tech = Category.objects.create(name='Tecnología', description='Equipos y accesorios')
        self.home = Category.objects.create(name='Hogar', description='Para la casa')
        self.laptop = Product.objects.create(name='Laptop', price='2500.00', stock=3, category=self.tech)
        self.lamp = Product.objects.create(name='Lámpara', price='80.00', stock=9, category=self.home)
        User = get_user_model()
        self.staff = User.objects.create_user(username='tienda', password='x-test-s', is_staff=True)
        self.customer = User.objects.create_user(username='cliente', password='x-test-c')

    def login(self, user):
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {RefreshToken.for_user(user).access_token}')

    def test_product_list_nests_category_in_single_request(self):
        with self.assertNumQueries(2):  # pagination count + products with JOIN
            response = self.client.get('/catalog/products/')
        self.assertEqual(response.status_code, 200)
        first = next(p for p in response.data['results'] if p['name'] == 'Laptop')
        self.assertEqual(first['category']['id'], self.tech.id)
        self.assertEqual(first['category']['name'], 'Tecnología')
        self.assertEqual(first['category']['description'], 'Equipos y accesorios')
        self.assertNotIn('category_id', first)  # write-only field

    def test_filter_by_category(self):
        response = self.client.get(f'/catalog/products/?category={self.home.id}')
        names = [p['name'] for p in response.data['results']]
        self.assertEqual(names, ['Lámpara'])

    def test_invalid_category_filter_returns_empty(self):
        response = self.client.get('/catalog/products/?category=abc')
        self.assertEqual(response.data['results'], [])

    def test_create_product_with_image_and_category_id(self):
        self.login(self.staff)
        response = self.client.post('/catalog/products/', {
            'name': 'Mouse', 'description': 'Inalámbrico', 'price': '59.90',
            'stock': 5, 'category_id': self.tech.id, 'image': fake_image(),
        }, format='multipart')
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data['category']['name'], 'Tecnología')
        self.assertTrue(response.data['image'].startswith('http'))

    def test_create_product_rejects_unknown_category(self):
        self.login(self.staff)
        response = self.client.post('/catalog/products/', {
            'name': 'X', 'price': '1.00', 'stock': 1, 'category_id': 9999,
        }, format='json')
        self.assertEqual(response.status_code, 400)
        self.assertIn('category_id', response.data)

    def test_update_and_delete_product(self):
        self.login(self.staff)
        url = f'/catalog/products/{self.laptop.id}/'
        response = self.client.patch(url, {'price': '2300.00', 'category_id': self.home.id}, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['category']['name'], 'Hogar')
        self.assertEqual(self.client.delete(url).status_code, 204)
        self.assertFalse(Product.objects.filter(pk=self.laptop.id).exists())

    def test_categories_endpoint(self):
        response = self.client.get('/catalog/categories/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data['results']), 2)


class CatalogPermissionTests(APITestCase):
    """Reading is public; writing is only for staff (is_staff)."""

    def setUp(self):
        self.tech = Category.objects.create(name='Tecnología')
        self.laptop = Product.objects.create(name='Laptop', price='2500.00', stock=3, category=self.tech)
        User = get_user_model()
        self.staff = User.objects.create_user(username='tienda', password='x-test-s', is_staff=True)
        self.customer = User.objects.create_user(username='cliente', password='x-test-c')
        self.new_product = {'name': 'Mouse', 'price': '59.90', 'stock': 5, 'category_id': self.tech.id}

    def login(self, user):
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {RefreshToken.for_user(user).access_token}')

    def test_anonymous_can_read_catalog(self):
        self.assertEqual(self.client.get('/catalog/products/').status_code, 200)
        self.assertEqual(self.client.get(f'/catalog/products/{self.laptop.id}/').status_code, 200)
        self.assertEqual(self.client.get('/catalog/categories/').status_code, 200)

    def test_anonymous_cannot_write(self):
        url = f'/catalog/products/{self.laptop.id}/'
        self.assertEqual(self.client.post('/catalog/products/', self.new_product, format='json').status_code, 401)
        self.assertEqual(self.client.patch(url, {'price': '1.00'}, format='json').status_code, 401)
        self.assertEqual(self.client.delete(url).status_code, 401)

    def test_customer_with_token_cannot_write(self):
        self.login(self.customer)
        url = f'/catalog/products/{self.laptop.id}/'
        self.assertEqual(self.client.post('/catalog/products/', self.new_product, format='json').status_code, 403)
        self.assertEqual(self.client.patch(url, {'price': '1.00'}, format='json').status_code, 403)
        self.assertEqual(self.client.delete(url).status_code, 403)
        self.assertEqual(self.client.post('/catalog/categories/', {'name': 'X'}, format='json').status_code, 403)
        self.laptop.refresh_from_db()
        self.assertEqual(str(self.laptop.price), '2500.00')

    def test_staff_can_write(self):
        self.login(self.staff)
        self.assertEqual(self.client.post('/catalog/products/', self.new_product, format='json').status_code, 201)
        self.assertEqual(self.client.delete(f'/catalog/products/{self.laptop.id}/').status_code, 204)
