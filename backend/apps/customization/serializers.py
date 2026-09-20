from rest_framework import serializers
from apps.customization.models import Design, DesignVersion, DesignSurface, DesignLayer, DesignStatus, LayerType
from apps.assets.serializers import AssetSerializer
from apps.templates_engine.serializers import PrintableAreaSerializer


class DesignLayerSerializer(serializers.ModelSerializer):
    asset_detail = AssetSerializer(source='asset', read_only=False, required=False)

    class Meta:
        model = DesignLayer
        fields = [
            'id', 'surface', 'layer_type', 'asset', 'asset_detail', 'name',
            'x', 'y', 'width', 'height', 'rotation', 'scale_x', 'scale_y',
            'opacity', 'z_index', 'is_visible', 'is_locked', 'data',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'surface', 'created_at', 'updated_at']

    def validate_x(self, value):
        if not (0.0 <= value <= 1.0):
            raise serializers.ValidationError("Normalized coordinate x must be between 0.0 and 1.0.")
        return value

    def validate_y(self, value):
        if not (0.0 <= value <= 1.0):
            raise serializers.ValidationError("Normalized coordinate y must be between 0.0 and 1.0.")
        return value

    def validate_width(self, value):
        if not (0.0 <= value <= 1.0):
            raise serializers.ValidationError("Normalized width must be between 0.0 and 1.0.")
        return value

    def validate_height(self, value):
        if not (0.0 <= value <= 1.0):
            raise serializers.ValidationError("Normalized height must be between 0.0 and 1.0.")
        return value

    def validate_opacity(self, value):
        if not (0.0 <= value <= 1.0):
            raise serializers.ValidationError("Opacity must be between 0.0 and 1.0.")
        return value


class DesignSurfaceSerializer(serializers.ModelSerializer):
    printable_area_detail = PrintableAreaSerializer(source='printable_area', read_only=True)
    layers = DesignLayerSerializer(many=True, read_only=True)

    class Meta:
        model = DesignSurface
        fields = [
            'id', 'design', 'printable_area', 'printable_area_detail',
            'surface_identifier', 'layers', 'metadata', 'created_at'
        ]
        read_only_fields = ['id', 'design', 'created_at']


class DesignVersionSerializer(serializers.ModelSerializer):
    created_by_email = serializers.ReadOnlyField(source='created_by.email')

    class Meta:
        model = DesignVersion
        fields = ['id', 'design', 'version_number', 'snapshot', 'created_by', 'created_by_email', 'created_at']
        read_only_fields = ['id', 'design', 'version_number', 'snapshot', 'created_at']


class DesignSerializer(serializers.ModelSerializer):
    surfaces = DesignSurfaceSerializer(many=True, read_only=True)
    owner_email = serializers.ReadOnlyField(source='owner.email')
    thumbnail_url = serializers.SerializerMethodField()

    class Meta:
        model = Design
        fields = [
            'id', 'owner', 'owner_email', 'product', 'template', 'name',
            'status', 'active_version', 'thumbnail_asset', 'thumbnail_url',
            'surfaces', 'metadata', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'owner', 'active_version', 'created_at', 'updated_at']

    def get_thumbnail_url(self, obj) -> str:
        if obj.thumbnail_asset:
            from apps.assets.storage import storage_service
            return storage_service.create_download_url(obj.thumbnail_asset.storage_key)
        return ""


class CreateDesignSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=255, default='Untitled Design')
    product_id = serializers.UUIDField(required=False, allow_null=True)
    template_id = serializers.UUIDField(required=False, allow_null=True)
    surfaces_data = serializers.ListField(child=serializers.DictField(), required=False)


class CreateLayerSerializer(serializers.Serializer):
    layer_type = serializers.ChoiceField(choices=LayerType.choices, default=LayerType.IMAGE)
    asset_id = serializers.UUIDField(required=False, allow_null=True)
    name = serializers.CharField(max_length=128, default='New Layer')
    x = serializers.FloatField(default=0.25)
    y = serializers.FloatField(default=0.25)
    width = serializers.FloatField(default=0.5)
    height = serializers.FloatField(default=0.5)
    rotation = serializers.FloatField(default=0.0)
    scale_x = serializers.FloatField(default=1.0)
    scale_y = serializers.FloatField(default=1.0)
    opacity = serializers.FloatField(default=1.0)
    z_index = serializers.IntegerField(default=0)
    is_visible = serializers.BooleanField(default=True)
    is_locked = serializers.BooleanField(default=False)
    data = serializers.DictField(required=False, default=dict)
