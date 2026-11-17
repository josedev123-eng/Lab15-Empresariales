from rest_framework import serializers

from .models import Category, Product


class CategorySerializer(serializers.ModelSerializer):
    """Categoría completa: es la que se anida dentro de cada producto."""

    class Meta:
        model = Category
        fields = ['id', 'name', 'description']


class ProductSerializer(serializers.ModelSerializer):
    """Producto con su categoría anidada.

    Lectura: ``category`` devuelve el objeto completo (id, nombre y
    descripción), de modo que el listado se pinta con UNA sola petición.

    Escritura: el cliente envía solo ``category_id``; el serializador lo valida
    contra la tabla de categorías y lo asigna a ``category``.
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
