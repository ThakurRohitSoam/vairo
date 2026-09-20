from rest_framework import permissions


class IsOwnerOrAdmin(permissions.BasePermission):
    """
    Object-level permission allowing access only to the owner of the object or admins.
    """
    def has_object_permission(self, request, view, obj):
        # Admin or staff can access any object
        if request.user and (request.user.is_staff or request.user.role == 'admin'):
            return True

        # Check if the object is the User or belongs to the User via .user attribute
        if hasattr(obj, 'user'):
            return obj.user == request.user
        return obj == request.user
