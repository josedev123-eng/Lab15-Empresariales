from rest_framework.permissions import SAFE_METHODS, BasePermission


class IsStaffOrReadOnly(BasePermission):
    """Anyone may read (GET, HEAD, OPTIONS); only shop staff may write.

    A customer with a valid token is authenticated but is not staff, so
    creating, editing or deleting products answers 403 for them.
    """

    message = 'Solo el personal de la tienda puede modificar el catálogo.'

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        user = request.user
        return bool(user and user.is_authenticated and user.is_staff)
