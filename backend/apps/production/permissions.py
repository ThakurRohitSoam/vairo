from rest_framework import permissions


class IsProductionStaffOrAdmin(permissions.BasePermission):
    """
    Custom permission to only allow admin, staff, or users with production role to access.
    """

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.user.is_staff or request.user.is_superuser:
            return True
        user_role = getattr(request.user, 'role', None)
        return user_role in ['ADMIN', 'STAFF', 'PRODUCTION']
