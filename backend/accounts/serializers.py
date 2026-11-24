from django.contrib.auth import authenticate, get_user_model
from rest_framework import serializers


class UserSerializer(serializers.ModelSerializer):
    """Public identity of the user: what the client shows in the header."""

    full_name = serializers.SerializerMethodField()

    class Meta:
        model = get_user_model()
        fields = ['id', 'username', 'first_name', 'last_name', 'full_name', 'email', 'is_staff']
        read_only_fields = fields

    def get_full_name(self, user):
        return user.get_full_name() or user.username


class LoginSerializer(serializers.Serializer):
    """Credentials. They are checked against Django's authentication system."""

    username = serializers.CharField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs):
        user = authenticate(
            request=self.context.get('request'),
            username=attrs['username'],
            password=attrs['password'],
        )
        if user is None:
            # Same message for unknown user and wrong password: it does not reveal which one failed.
            raise serializers.ValidationError(
                'Usuario o contraseña incorrectos.', code='authorization',
            )
        attrs['user'] = user
        return attrs
