from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from django.shortcuts import get_object_or_404
from apps.catalog.models import Product
from apps.customization.models import Design
from .models import Mockup
from .serializers import MockupSerializer, GenerateMockupRequestSerializer
from .services import MockupService


class MockupViewSet(viewsets.ReadOnlyModelViewSet):
    """
    API ViewSet for visualization & mockup rendering.
    """
    queryset = Mockup.objects.all()
    serializer_class = MockupSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user
        if user and user.is_authenticated:
            return queryset.filter(models.Q(user=user) | models.Q(user__isnull=True))
        return queryset.filter(user__isnull=True)

    @action(detail=False, methods=['post'], url_path='generate-mockup')
    def generate_mockup(self, request):
        serializer = GenerateMockupRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        product = get_object_or_404(Product, id=data['product_id'])
        design = None
        if data.get('design_id'):
            design = get_object_or_404(Design, id=data['design_id'])

        mockup = MockupService.generate_mockup(
            product=product,
            color_hex=data.get('color_hex', '#FFFFFF'),
            view_angle=data.get('view_angle', 'front'),
            design=design,
            artwork_url=data.get('artwork_url'),
            user=request.user if request.user.is_authenticated else None
        )
        return Response(MockupSerializer(mockup).data, status=status.HTTP_201_CREATED)
