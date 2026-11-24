from django.db import transaction
from rest_framework import serializers

from catalog.models import Product
from catalog.serializers import CategorySerializer

from .models import Order, OrderItem


class OrderProductSerializer(serializers.ModelSerializer):
    """Product data needed to draw an order line (no second request)."""

    category = CategorySerializer(read_only=True)

    class Meta:
        model = Product
        fields = ['id', 'name', 'image', 'category']


class OrderItemSerializer(serializers.ModelSerializer):
    product = OrderProductSerializer(read_only=True)
    subtotal = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model = OrderItem
        fields = ['id', 'product', 'quantity', 'unit_price', 'subtotal']


class OrderSerializer(serializers.ModelSerializer):
    """Order as returned by the API, with its lines nested."""

    items = OrderItemSerializer(many=True, read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = Order
        fields = ['id', 'created_at', 'status', 'status_display', 'total', 'items']


class OrderLineInputSerializer(serializers.Serializer):
    """One line sent by the client: only the product and the quantity."""

    product_id = serializers.IntegerField()
    quantity = serializers.IntegerField(min_value=1, max_value=99)


class OrderCreateSerializer(serializers.Serializer):
    """The client sends the lines; prices, total and stock are handled here.

    Whatever price or total the client may send is ignored: the cart total in
    React is only provisional until the server confirms it.
    """

    items = OrderLineInputSerializer(many=True, allow_empty=False)

    def validate_items(self, items):
        # Merge repeated products into one line.
        merged = {}
        for line in items:
            merged[line['product_id']] = merged.get(line['product_id'], 0) + line['quantity']
        return [{'product_id': pid, 'quantity': qty} for pid, qty in merged.items()]

    def create(self, validated_data):
        user = self.context['request'].user
        lines = validated_data['items']
        ids = [line['product_id'] for line in lines]

        with transaction.atomic():
            # select_for_update locks the product rows until the transaction ends,
            # so two orders arriving at the same time cannot both take the last unit.
            products = Product.objects.select_for_update().in_bulk(ids)

            errors = []
            for line in lines:
                product = products.get(line['product_id'])
                if product is None:
                    errors.append(f'El producto {line["product_id"]} no existe.')
                elif product.stock < line['quantity']:
                    errors.append(
                        f'No hay stock suficiente de "{product.name}": '
                        f'pediste {line["quantity"]} y quedan {product.stock}.'
                    )
            if errors:
                raise serializers.ValidationError({'items': errors})

            order = Order.objects.create(user=user)
            total = 0
            for line in lines:
                product = products[line['product_id']]
                OrderItem.objects.create(
                    order=order,
                    product=product,
                    quantity=line['quantity'],
                    unit_price=product.price,  # price at purchase time
                )
                product.stock -= line['quantity']  # stock is discounted when the order is created
                product.save(update_fields=['stock'])
                total += product.price * line['quantity']

            order.total = total
            order.save(update_fields=['total'])
        return order
