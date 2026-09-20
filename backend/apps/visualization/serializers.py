from rest_framework import serializers
from .models import Mockup


class MockupSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)

    class Meta:
        model = Mockup
        fields = [
            'id',
            'user',
            'product',
            'product_name',
            'design',
            'color_hex',
            'view_angle',
            'image_url',
            'is_high_res',
            'created_at'
        ]
        read_only_fields = ['id', 'user', 'created_at']


class GenerateMockupRequestSerializer(serializers.Serializer):
    product_id = serializers.UUIDField()
    color_hex = serializers.CharField(max_length=10, required=False, default='#FFFFFF')
    view_angle = serializers.CharField(max_length=20, required=False, default='front')
    design_id = serializers.UUIDField(required=False, allow_null=True)
    artwork_url = serializers.CharField(max_length=500, required=False, allow_blank=True)
