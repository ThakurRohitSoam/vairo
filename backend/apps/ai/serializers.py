from rest_framework import serializers
from apps.ai.models import AIModel, AIJob, AIGeneration, JobType, JobStatus, AIProviderType
from apps.assets.serializers import AssetSerializer


class AIModelSerializer(serializers.ModelSerializer):
    class Meta:
        model = AIModel
        fields = ['id', 'provider', 'model_identifier', 'display_name', 'capabilities', 'is_active', 'config_metadata']


class AIJobSerializer(serializers.ModelSerializer):
    model_detail = AIModelSerializer(source='model', read_only=True)
    input_assets_detail = AssetSerializer(source='input_assets', many=True, read_only=True)
    output_assets_detail = AssetSerializer(source='output_assets', many=True, read_only=True)

    class Meta:
        model = AIJob
        fields = [
            'id', 'user', 'job_type', 'status', 'model', 'model_detail',
            'input_assets', 'input_assets_detail', 'output_assets', 'output_assets_detail',
            'parameters', 'progress_percent', 'error_message', 'retry_count',
            'started_at', 'completed_at', 'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'user', 'status', 'progress_percent', 'error_message',
            'retry_count', 'started_at', 'completed_at', 'created_at', 'updated_at'
        ]


class CreateAIJobSerializer(serializers.Serializer):
    job_type = serializers.ChoiceField(choices=JobType.choices, default=JobType.TEXT_TO_IMAGE)
    model_id = serializers.UUIDField(required=False, allow_null=True)
    input_asset_ids = serializers.ListField(child=serializers.UUIDField(), required=False, default=list)
    parameters = serializers.DictField(required=False, default=dict)


class AIGenerationSerializer(serializers.ModelSerializer):
    job_detail = AIJobSerializer(source='job', read_only=True)
    output_asset_detail = AssetSerializer(source='output_asset', read_only=True)
    input_asset_detail = AssetSerializer(source='input_asset', read_only=True)

    class Meta:
        model = AIGeneration
        fields = [
            'id', 'user', 'job', 'job_detail', 'prompt', 'negative_prompt',
            'generation_type', 'style', 'aspect_ratio', 'seed',
            'input_asset', 'input_asset_detail', 'output_asset', 'output_asset_detail',
            'parent_generation', 'metadata', 'created_at'
        ]
        read_only_fields = ['id', 'user', 'job', 'output_asset', 'created_at']


class CreateAIGenerationSerializer(serializers.Serializer):
    prompt = serializers.CharField(max_length=2000)
    negative_prompt = serializers.CharField(max_length=1000, required=False, allow_blank=True, default='')
    style = serializers.CharField(max_length=64, required=False, default='photorealistic')
    aspect_ratio = serializers.CharField(max_length=16, required=False, default='1:1')
    seed = serializers.IntegerField(required=False, allow_null=True)
    input_asset_id = serializers.UUIDField(required=False, allow_null=True)
    model_id = serializers.UUIDField(required=False, allow_null=True)


class AddToDesignSerializer(serializers.Serializer):
    design_id = serializers.UUIDField()
    surface_identifier = serializers.CharField(max_length=64, default='front')
    x = serializers.FloatField(default=0.25)
    y = serializers.FloatField(default=0.25)
    width = serializers.FloatField(default=0.5)
    height = serializers.FloatField(default=0.5)


class EnhancePromptSerializer(serializers.Serializer):
    prompt = serializers.CharField(max_length=1500)
    style = serializers.CharField(max_length=100, required=False, allow_blank=True, default='Streetwear Graphic')

