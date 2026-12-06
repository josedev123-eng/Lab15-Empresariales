from django.contrib.auth import get_user_model
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer


class UserSerializer(serializers.ModelSerializer):
    """Public identity of the user: what the client shows in the header."""

    full_name = serializers.SerializerMethodField()

    class Meta:
        model = get_user_model()
        fields = ['id', 'username', 'first_name', 'last_name', 'full_name', 'email', 'is_staff']
        read_only_fields = fields

    def get_full_name(self, user):
        return user.get_full_name() or user.username


class ShopTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Issues the access/refresh pair and also returns who logged in.

    The client needs the identity (name, is_staff) to draw the header and to
    decide which buttons to show, so it does not have to decode the token.
    """

    default_error_messages = {
        # Same message for unknown user and wrong password: it does not reveal which one failed.
        'no_active_account': 'Usuario o contraseña incorrectos.',
    }

    def validate(self, attrs):
        data = super().validate(attrs)
        data['user'] = UserSerializer(self.user).data
        return data
