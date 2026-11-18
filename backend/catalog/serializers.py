from rest_framework import serializers

from .models import Category, Product


class CategorySerializer(serializers.ModelSerializer):
    """Full category: the one nested inside every product."""

    class Meta:
        model = Category
        fields = ['id', 'name', 'description']


class ProductSerializer(serializers.ModelSerializer):
    """Product with its nested category.

    Read: ``category`` returns the full object (id, name and description),
    so the list screen is drawn with a SINGLE request.

    Write: the client sends only ``category_id``; the serializer validates it
    against the category table and assigns it to ``category``.
    """

    category = CategorySerializer(read_only=True)
    category_id = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.all(),
        source='category',
        write_only=True,
    )

    class Meta:
        model = Product
        fields = [
            'id', 'name', 'description', 'price', 'stock', 'image',
            'category', 'category_id',
        ]
