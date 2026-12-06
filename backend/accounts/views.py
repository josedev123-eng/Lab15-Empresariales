from rest_framework import serializers, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView

from .serializers import ShopTokenObtainPairSerializer, UserSerializer


class ShopTokenObtainPairView(TokenObtainPairView):
    """POST /auth/token/ -> {access, refresh, user} or 401 with the error."""

    serializer_class = ShopTokenObtainPairSerializer
    # At most 5 attempts per minute from the same address.
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'login'


class MeView(APIView):
    """GET /auth/me/ -> identity of the token owner (401 without a valid token)."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)


class LogoutSerializer(serializers.Serializer):
    refresh = serializers.CharField()


class LogoutView(APIView):
    """POST /auth/logout/ {refresh} -> puts the refresh token on the blacklist.

    The access token cannot be revoked (it is not stored), which is why its
    lifetime is short; what is revoked is the ability to renew it.
    """

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = LogoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            RefreshToken(serializer.validated_data['refresh']).blacklist()
        except TokenError:
            return Response({'detail': 'Token inválido o vencido.'}, status=status.HTTP_400_BAD_REQUEST)
        return Response(status=status.HTTP_204_NO_CONTENT)
