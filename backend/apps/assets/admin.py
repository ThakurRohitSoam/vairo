from django.contrib import admin
from .models import Asset


@admin.register(Asset)
class AssetAdmin(admin.ModelAdmin):
    list_display = ['original_filename', 'asset_type', 'owner', 'status', 'access_scope', 'file_size', 'created_at']
    list_filter = ['asset_type', 'status', 'access_scope']
    search_fields = ['original_filename', 'storage_key', 'owner__email']
    readonly_fields = ['created_at', 'updated_at']
    ordering = ['-created_at']
