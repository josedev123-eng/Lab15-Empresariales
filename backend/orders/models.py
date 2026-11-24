from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models

from catalog.models import Product


class Order(models.Model):
    """A purchase made by one user. Its lines live in OrderItem."""

    class Status(models.TextChoices):
        PENDING = 'pending', 'Pendiente de pago'
        PAID = 'paid', 'Pagado'
        CANCELLED = 'cancelled', 'Cancelado'

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='orders',
        verbose_name='usuario',
    )
    created_at = models.DateTimeField('fecha', auto_now_add=True)
    status = models.CharField(
        'estado', max_length=20, choices=Status.choices, default=Status.PENDING,
    )
    # Calculated by the server when the order is created, never sent by the client.
    total = models.DecimalField('total', max_digits=12, decimal_places=2, default=0)

    class Meta:
        ordering = ['-created_at', '-id']
        verbose_name = 'pedido'
        verbose_name_plural = 'pedidos'

    def __str__(self):
        return f'Pedido #{self.pk} de {self.user}'


class OrderItem(models.Model):
    """One line of an order: product, quantity and the price at purchase time."""

    order = models.ForeignKey(
        Order, on_delete=models.CASCADE, related_name='items', verbose_name='pedido',
    )
    product = models.ForeignKey(
        Product, on_delete=models.PROTECT, related_name='order_items', verbose_name='producto',
    )
    quantity = models.PositiveIntegerField('cantidad', validators=[MinValueValidator(1)])
    # Copied from the product when buying: a later price change does not alter old orders.
    unit_price = models.DecimalField('precio unitario', max_digits=10, decimal_places=2)

    class Meta:
        verbose_name = 'línea de pedido'
        verbose_name_plural = 'líneas de pedido'

    def __str__(self):
        return f'{self.quantity} x {self.product}'

    @property
    def subtotal(self):
        return self.unit_price * self.quantity
