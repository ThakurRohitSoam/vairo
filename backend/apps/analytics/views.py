from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions

from apps.analytics.services import AnalyticsService


class IsAdminOrStaffUser(permissions.BasePermission):
    """
    Permission check restricting endpoints to admin or staff users.
    """
    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            (request.user.is_staff or request.user.is_superuser or getattr(request.user, 'role', '') in ['ADMIN', 'STAFF'])
        )


class AnalyticsOverviewView(APIView):
    permission_classes = [IsAdminOrStaffUser]

    def get(self, request):
        data = AnalyticsService.get_overview_metrics()
        return Response(data, status=status.HTTP_200_OK)


class AnalyticsOrdersView(APIView):
    permission_classes = [IsAdminOrStaffUser]

    def get(self, request):
        data = AnalyticsService.get_order_analytics()
        return Response(data, status=status.HTTP_200_OK)


class AnalyticsRevenueView(APIView):
    permission_classes = [IsAdminOrStaffUser]

    def get(self, request):
        data = AnalyticsService.get_revenue_analytics()
        return Response(data, status=status.HTTP_200_OK)


class AnalyticsProductsView(APIView):
    permission_classes = [IsAdminOrStaffUser]

    def get(self, request):
        data = AnalyticsService.get_product_analytics()
        return Response(data, status=status.HTTP_200_OK)


class AnalyticsAIView(APIView):
    permission_classes = [IsAdminOrStaffUser]

    def get(self, request):
        data = AnalyticsService.get_ai_analytics()
        return Response(data, status=status.HTTP_200_OK)


class AnalyticsProductionView(APIView):
    permission_classes = [IsAdminOrStaffUser]

    def get(self, request):
        data = AnalyticsService.get_production_analytics()
        return Response(data, status=status.HTTP_200_OK)
