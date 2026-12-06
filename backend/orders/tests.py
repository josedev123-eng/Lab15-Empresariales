from decimal import Decimal

from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from catalog.models import Category, Product

from .models import Order

User = get_user_model()


class OrderApiTests(APITestCase):
    def setUp(self):
        tech = Category.objects.create(name='Tecnología')
        self.laptop = Product.objects.create(name='Laptop', price='2500.00', stock=3, category=tech)
        self.mouse = Product.objects.create(name='Mouse', price='60.00', stock=10, category=tech)
        self.ana = User.objects.create_user(username='ana', password='x-test-1')
        self.luis = User.objects.create_user(username='luis', password='x-test-2')

    def login(self, user):
        access = RefreshToken.for_user(user).access_token
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access}')

    def test_orders_require_identity(self):
        self.assertEqual(self.client.get('/orders/').status_code, 401)
        self.assertEqual(self.client.post('/orders/', {'items': []}, format='json').status_code, 401)

    def test_server_calculates_total_and_discounts_stock(self):
        self.login(self.ana)
        response = self.client.post('/orders/', {
            # A fake price/total from the client is ignored.
            'total': '1.00',
            'items': [
                {'product_id': self.laptop.id, 'quantity': 1, 'price': '1.00'},
                {'product_id': self.mouse.id, 'quantity': 2},
            ],
        }, format='json')
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(Decimal(response.data['total']), Decimal('2620.00'))
        self.assertEqual(response.data['status'], 'pending')
        self.assertEqual(len(response.data['items']), 2)
        self.laptop.refresh_from_db()
        self.mouse.refresh_from_db()
        self.assertEqual(self.laptop.stock, 2)
        self.assertEqual(self.mouse.stock, 8)

    def test_price_at_purchase_time_is_kept(self):
        self.login(self.ana)
        self.client.post('/orders/', {'items': [{'product_id': self.mouse.id, 'quantity': 1}]}, format='json')
        self.mouse.price = '99.00'
        self.mouse.save()
        order = Order.objects.get(user=self.ana)
        self.assertEqual(order.items.get().unit_price, Decimal('60.00'))
        self.assertEqual(order.total, Decimal('60.00'))

    def test_last_unit_second_order_is_rejected(self):
        self.laptop.stock = 1
        self.laptop.save()
        self.login(self.ana)
        first = self.client.post('/orders/', {'items': [{'product_id': self.laptop.id, 'quantity': 1}]}, format='json')
        self.login(self.luis)
        second = self.client.post('/orders/', {'items': [{'product_id': self.laptop.id, 'quantity': 1}]}, format='json')
        self.assertEqual(first.status_code, 201)
        self.assertEqual(second.status_code, 400)
        self.assertIn('quedan 0', second.data['items'][0])
        self.laptop.refresh_from_db()
        self.assertEqual(self.laptop.stock, 0)
        self.assertEqual(Order.objects.count(), 1)  # the failed order leaves nothing behind

    def test_insufficient_stock_rolls_back_whole_order(self):
        self.login(self.ana)
        response = self.client.post('/orders/', {'items': [
            {'product_id': self.mouse.id, 'quantity': 1},
            {'product_id': self.laptop.id, 'quantity': 5},
        ]}, format='json')
        self.assertEqual(response.status_code, 400)
        self.mouse.refresh_from_db()
        self.assertEqual(self.mouse.stock, 10)
        self.assertFalse(Order.objects.exists())

    def test_invalid_lines_are_rejected(self):
        self.login(self.ana)
        self.assertEqual(self.client.post('/orders/', {'items': []}, format='json').status_code, 400)
        bad_qty = self.client.post('/orders/', {'items': [{'product_id': self.mouse.id, 'quantity': 0}]}, format='json')
        self.assertEqual(bad_qty.status_code, 400)
        unknown = self.client.post('/orders/', {'items': [{'product_id': 9999, 'quantity': 1}]}, format='json')
        self.assertEqual(unknown.status_code, 400)

    def test_my_orders_lists_only_own_orders(self):
        self.login(self.ana)
        self.client.post('/orders/', {'items': [{'product_id': self.mouse.id, 'quantity': 1}]}, format='json')
        self.login(self.luis)
        self.client.post('/orders/', {'items': [{'product_id': self.mouse.id, 'quantity': 2}]}, format='json')
        response = self.client.get('/orders/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['count'], 1)
        self.assertEqual(response.data['results'][0]['items'][0]['quantity'], 2)
        ana_order = Order.objects.get(user=self.ana)
        self.assertEqual(self.client.get(f'/orders/{ana_order.id}/').status_code, 404)


class OrderSecurityTests(APITestCase):
    """Week 15 checks: manipulated total and access to someone else's order."""

    def setUp(self):
        tech = Category.objects.create(name='Tecnología')
        self.mouse = Product.objects.create(name='Mouse', price='60.00', stock=10, category=tech)
        self.ana = User.objects.create_user(username='ana', password='x-test-1')
        self.luis = User.objects.create_user(username='luis', password='x-test-2')

    def login(self, user):
        access = RefreshToken.for_user(user).access_token
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access}')

    def test_manipulated_total_and_price_are_ignored(self):
        self.login(self.ana)
        response = self.client.post('/orders/', {
            'total': '0.01',
            'items': [{'product_id': self.mouse.id, 'quantity': 2, 'unit_price': '0.01'}],
        }, format='json')
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data['total'], '120.00')
        order = Order.objects.get(pk=response.data['id'])
        self.assertEqual(order.total, Decimal('120.00'))
        self.assertEqual(order.items.get().unit_price, Decimal('60.00'))

    def test_other_users_order_answers_404(self):
        self.login(self.ana)
        ana_order_id = self.client.post(
            '/orders/', {'items': [{'product_id': self.mouse.id, 'quantity': 1}]}, format='json',
        ).data['id']
        self.assertEqual(self.client.get(f'/orders/{ana_order_id}/').status_code, 200)
        self.login(self.luis)
        self.assertEqual(self.client.get(f'/orders/{ana_order_id}/').status_code, 404)

    def test_orders_cannot_be_edited_or_deleted_from_the_api(self):
        self.login(self.ana)
        order_id = self.client.post(
            '/orders/', {'items': [{'product_id': self.mouse.id, 'quantity': 1}]}, format='json',
        ).data['id']
        url = f'/orders/{order_id}/'
        self.assertEqual(self.client.patch(url, {'total': '0.01'}, format='json').status_code, 405)
        self.assertEqual(self.client.delete(url).status_code, 405)

    def test_expired_or_invalid_token_answers_401(self):
        self.client.credentials(HTTP_AUTHORIZATION='Bearer not-a-real-token')
        self.assertEqual(self.client.get('/orders/').status_code, 401)
