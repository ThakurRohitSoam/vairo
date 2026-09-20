from django.db import models
from django.conf import settings
from common.models import TimeStampedUUIDModel


class AIProviderType(models.TextChoices):
    LOCAL = 'LOCAL', 'Local Model'
    REPLICATE = 'REPLICATE', 'Replicate Cloud'
    OPENAI = 'OPENAI', 'OpenAI DALL-E'
    MOCK = 'MOCK', 'Development Mock'


class JobType(models.TextChoices):
    TEXT_TO_IMAGE = 'TEXT_TO_IMAGE', 'Text to Image'
    IMAGE_TO_IMAGE = 'IMAGE_TO_IMAGE', 'Image to Image'
    BG_REMOVAL = 'BG_REMOVAL', 'Background Removal'
    UPSCALE = 'UPSCALE', 'Image Upscale'
    PRINT_AUDIT = 'PRINT_AUDIT', 'Print Quality Audit'


class JobStatus(models.TextChoices):
    PENDING = 'PENDING', 'Pending'
    QUEUED = 'QUEUED', 'Queued'
    PROCESSING = 'PROCESSING', 'Processing'
    COMPLETED = 'COMPLETED', 'Completed'
    FAILED = 'FAILED', 'Failed'
    CANCELLED = 'CANCELLED', 'Cancelled'


class AIModel(TimeStampedUUIDModel):
    """
    Represents an AI model or service provider capability.
    """
    provider = models.CharField(
        max_length=32,
        choices=AIProviderType.choices,
        default=AIProviderType.MOCK
    )
    model_identifier = models.CharField(
        max_length=128,
        help_text="Canonical model identifier e.g. 'stability-ai/sdxl' or 'dall-e-3'."
    )
    display_name = models.CharField(
        max_length=128,
        help_text="Human-readable name e.g. 'SDXL 1.0 High-Res'."
    )
    capabilities = models.JSONField(
        default=list,
        blank=True,
        help_text="List of supported job types e.g. ['TEXT_TO_IMAGE', 'IMAGE_TO_IMAGE']."
    )
    config_metadata = models.JSONField(
        default=dict,
        blank=True,
        help_text="Provider configuration, cost metrics, default parameters."
    )

    class Meta:
        ordering = ['provider', 'display_name']

    def __str__(self):
        return f"{self.display_name} ({self.provider})"


class AIJob(TimeStampedUUIDModel):
    """
    Asynchronous background job for AI image generation, background removal,
    upscaling, or print quality analysis.
    """
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='ai_jobs',
        null=True,
        blank=True
    )
    job_type = models.CharField(
        max_length=32,
        choices=JobType.choices,
        default=JobType.TEXT_TO_IMAGE,
        db_index=True
    )
    status = models.CharField(
        max_length=32,
        choices=JobStatus.choices,
        default=JobStatus.PENDING,
        db_index=True
    )
    model = models.ForeignKey(
        AIModel,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='jobs'
    )
    input_assets = models.ManyToManyField(
        'assets.Asset',
        related_name='ai_input_jobs',
        blank=True
    )
    output_assets = models.ManyToManyField(
        'assets.Asset',
        related_name='ai_output_jobs',
        blank=True
    )
    parameters = models.JSONField(
        default=dict,
        blank=True,
        help_text="Job parameters (prompt, negative_prompt, seed, aspect_ratio, style, etc.)."
    )
    progress_percent = models.IntegerField(
        default=0,
        help_text="Honest progress indicator (0 to 100)."
    )
    error_message = models.TextField(
        blank=True,
        default=''
    )
    retry_count = models.IntegerField(default=0)
    started_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'status']),
            models.Index(fields=['job_type', 'status']),
        ]

    def __str__(self):
        return f"Job {self.id} ({self.job_type}) - {self.status}"


class AIGeneration(TimeStampedUUIDModel):
    """
    Represents a specific AI creation record generated in the AI Design Studio,
    capturing prompt, parameters, output asset, and variation history.
    """
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='ai_generations'
    )
    job = models.OneToOneField(
        AIJob,
        on_delete=models.CASCADE,
        related_name='generation',
        null=True,
        blank=True
    )
    prompt = models.TextField()
    negative_prompt = models.TextField(blank=True, default='')
    generation_type = models.CharField(
        max_length=32,
        choices=JobType.choices,
        default=JobType.TEXT_TO_IMAGE
    )
    style = models.CharField(max_length=64, blank=True, default='photorealistic')
    aspect_ratio = models.CharField(max_length=16, blank=True, default='1:1')
    seed = models.BigIntegerField(null=True, blank=True)
    input_asset = models.ForeignKey(
        'assets.Asset',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='generations_as_input'
    )
    output_asset = models.ForeignKey(
        'assets.Asset',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='generations_as_output'
    )
    parent_generation = models.ForeignKey(
        'self',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='variations',
        help_text="Parent generation if this is a variation or regeneration."
    )
    metadata = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Generation '{self.prompt[:30]}...' ({self.user.email})"
