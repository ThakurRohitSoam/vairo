from rest_framework import permissions


class IsProductionStaffOrAdmin(permissions.BasePermission):
    """
    Custom permission allowing admin, staff, production operators, or vendors.
    Matches lowercase User.Role values defined in apps.accounts.models.
    """

    ALLOWED_ROLES = {'admin', 'staff', 'production', 'vendor'}

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.user.is_staff or request.user.is_superuser:
            return True
        user_role = (getattr(request.user, 'role', '') or '').lower()
        return user_role in self.ALLOWED_ROLES
