from rest_framework import viewsets
from rest_framework.pagination import PageNumberPagination

from accounts.permissions import IsStaffOrReadOnly

from .models import Category, Product
from .serializers import CategorySerializer, ProductSerializer


class CatalogPagination(PageNumberPagination):
    """12 per page by default; the client may ask ?page_size=N (max. 100)."""

    page_size = 12
    page_size_query_param = 'page_size'
    max_page_size = 100


class CategoryViewSet(viewsets.ModelViewSet):
    """Category CRUD: /catalog/categories/"""

    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    pagination_class = CatalogPagination
    permission_classes = [IsStaffOrReadOnly]


class ProductViewSet(viewsets.ModelViewSet):
    """Product CRUD: /catalog/products/

    Optional filters: ``?category=<id>`` and ``?search=<text>``.
    """

    serializer_class = ProductSerializer
    pagination_class = CatalogPagination
    permission_classes = [IsStaffOrReadOnly]

    def get_queryset(self):
        # select_related avoids one extra query per nested category.
        queryset = Product.objects.select_related('category')
        category = self.request.query_params.get('category')
        search = self.request.query_params.get('search')

        if category:
            try:
                queryset = queryset.filter(category_id=int(category))
            except (TypeError, ValueError):
                queryset = queryset.none()

        if search:
            queryset = queryset.filter(name__icontains=search)

        return queryset
