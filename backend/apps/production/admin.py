from django.contrib import admin
from apps.production.models import ProductionJob, ProductionFile


class ProductionFileInline(admin.TabularInline):
    model = ProductionFile
    extra = 0
    readonly_fields = ['id', 'file_type', 'file_url', 'width', 'height', 'dpi', 'is_print_ready', 'created_at']


@admin.register(ProductionJob)
class ProductionJobAdmin(admin.ModelAdmin):
    list_display = ['id', 'order', 'order_item', 'product', 'print_method', 'status', 'priority', 'started_at', 'completed_at', 'created_at']
    list_filter = ['status', 'print_method', 'created_at']
    search_fields = ['id', 'order__order_number', 'notes']
    readonly_fields = ['id', 'validation_status', 'created_at', 'updated_at']
    inlines = [ProductionFileInline]
    ordering = ['-priority', '-created_at']


@admin.register(ProductionFile)
class ProductionFileAdmin(admin.ModelAdmin):
    list_display = ['id', 'production_job', 'file_type', 'width', 'height', 'dpi', 'is_print_ready', 'created_at']
    list_filter = ['file_type', 'is_print_ready']
    search_fields = ['id', 'production_job__id', 'storage_key']
    readonly_fields = ['id', 'created_at', 'updated_at']
