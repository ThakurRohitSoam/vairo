from django.contrib import admin
from apps.ai.models import AIModel, AIJob, AIGeneration


@admin.register(AIModel)
class AIModelAdmin(admin.ModelAdmin):
    list_display = ('id', 'display_name', 'provider', 'model_identifier', 'is_active')
    list_filter = ('provider', 'is_active')


@admin.register(AIJob)
class AIJobAdmin(admin.ModelAdmin):
    list_display = ('id', 'job_type', 'status', 'user', 'progress_percent', 'created_at')
    list_filter = ('job_type', 'status', 'created_at')
    search_fields = ('id', 'user__email', 'error_message')


@admin.register(AIGeneration)
class AIGenerationAdmin(admin.ModelAdmin):
    list_display = ('id', 'prompt', 'user', 'style', 'aspect_ratio', 'created_at')
    search_fields = ('prompt', 'user__email')
