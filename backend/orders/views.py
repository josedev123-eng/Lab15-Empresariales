from rest_framework import mixins, status, viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Order
from .serializers import OrderCreateSerializer, OrderSerializer


class OrderViewSet(mixins.ListModelMixin,
                   mixins.RetrieveModelMixin,
                   mixins.CreateModelMixin,
                   viewsets.GenericViewSet):
    """/orders/: create an order and list "my orders".

    IsAuthenticated protects it on the server: hiding the screen in React
    does not stop anyone from calling the API directly.
    """

    permission_classes = [IsAuthenticated]
    serializer_class = OrderSerializer

    def get_queryset(self):
        # Only the orders of the identified user, with lines and products in few queries.
        return (
            Order.objects.filter(user=self.request.user)
            .prefetch_related('items__product__category')
        )

    def create(self, request, *args, **kwargs):
        serializer = OrderCreateSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        order = serializer.save()
        data = OrderSerializer(order, context={'request': request}).data
        return Response(data, status=status.HTTP_201_CREATED)
