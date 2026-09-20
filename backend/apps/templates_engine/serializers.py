from rest_framework import serializers
from .models import ProductTemplate, PrintableArea
from .validators import validate_printable_area_bounds


class PrintableAreaSerializer(serializers.ModelSerializer):
    class Meta:
        model = PrintableArea
        fields = [
            'id', 'name', 'surface_identifier', 'width', 'height',
            'safe_area', 'bleed', 'coordinate_system', 'max_resolution_dpi',
            'supported_formats', 'supported_print_methods', 'pricing_config',
            'created_at', 'updated_at'
        ]

    def validate(self, attrs):
        width = attrs.get('width', getattr(self.instance, 'width', 0))
        height = attrs.get('height', getattr(self.instance, 'height', 0))
        safe_area = attrs.get('safe_area', getattr(self.instance, 'safe_area', {}))
        dpi = attrs.get('max_resolution_dpi', getattr(self.instance, 'max_resolution_dpi', 300))

        try:
            validate_printable_area_bounds(width, height, safe_area, dpi)
        except Exception as e:
            raise serializers.ValidationError(str(e))

        return attrs


class ProductTemplateSerializer(serializers.ModelSerializer):
    printable_areas = PrintableAreaSerializer(many=True, read_only=True)
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_id = serializers.CharField(source='product.product_id', read_only=True)

    class Meta:
        model = ProductTemplate
        fields = [
            'id', 'product', 'product_id', 'product_name', 'name',
            'description', 'printable_areas', 'created_at', 'updated_at'
        ]
