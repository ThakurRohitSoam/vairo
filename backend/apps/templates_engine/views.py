from rest_framework import viewsets
from rest_framework.permissions import AllowAny
from .models import ProductTemplate, PrintableArea
from .serializers import ProductTemplateSerializer, PrintableAreaSerializer


class ProductTemplateViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Public API endpoint to list and retrieve product templates with printable areas.
    """
    queryset = ProductTemplate.objects.filter(is_active=True).prefetch_related('printable_areas', 'product')
    serializer_class = ProductTemplateSerializer
    permission_classes = [AllowAny]


class PrintableAreaViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Public API endpoint to list and retrieve printable areas.
    """
    queryset = PrintableArea.objects.filter(is_active=True).select_related('template__product')
    serializer_class = PrintableAreaSerializer
    permission_classes = [AllowAny]
