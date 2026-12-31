from rest_framework import serializers
from apps.production.models import ProductionJob, ProductionFile


class ProductionFileSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductionFile
        fields = [
            'id', 'production_job', 'file_type', 'file_url', 'storage_key',
            'width', 'height', 'dpi', 'color_space', 'is_print_ready', 'metadata', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']


class ProductionJobSerializer(serializers.ModelSerializer):
    files = ProductionFileSerializer(many=True, read_only=True)
    order_number = serializers.CharField(source='order.order_number', read_only=True)
    product_name = serializers.CharField(source='product.name', read_only=True, default='')

    class Meta:
        model = ProductionJob
        fields = [
            'id', 'order', 'order_number', 'order_item', 'design', 'design_version',
            'product', 'product_name', 'product_variant', 'printable_area',
            'print_method', 'status', 'priority', 'notes', 'validation_status',
            'started_at', 'completed_at', 'created_at', 'updated_at', 'files'
        ]
        read_only_fields = ['id', 'order', 'order_item', 'validation_status', 'created_at', 'updated_at']


class UpdateProductionJobStatusSerializer(serializers.Serializer):
    status = serializers.CharField(required=True)
    notes = serializers.CharField(required=False, allow_blank=True, default='')
