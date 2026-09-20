from django.contrib import admin
from .models import Design, DesignVersion, DesignSurface, DesignLayer, CreatorDesign


class DesignSurfaceInline(admin.TabularInline):
    model = DesignSurface
    extra = 0
    fields = ['surface_identifier', 'printable_area']


@admin.register(Design)
class DesignAdmin(admin.ModelAdmin):
    list_display = ['name', 'owner', 'product', 'status', 'active_version', 'updated_at']
    list_filter = ['status']
    search_fields = ['name', 'owner__email', 'product__name']
    inlines = [DesignSurfaceInline]
    ordering = ['-updated_at']


@admin.register(DesignVersion)
class DesignVersionAdmin(admin.ModelAdmin):
    list_display = ['design', 'version_number', 'created_by', 'created_at']
    search_fields = ['design__name', 'created_by__email']


@admin.register(DesignSurface)
class DesignSurfaceAdmin(admin.ModelAdmin):
    list_display = ['design', 'surface_identifier', 'printable_area', 'created_at']
    search_fields = ['design__name', 'surface_identifier']


@admin.register(DesignLayer)
class DesignLayerAdmin(admin.ModelAdmin):
    list_display = ['name', 'surface', 'layer_type', 'x', 'y', 'z_index', 'is_visible']
    list_filter = ['layer_type', 'is_visible']
    search_fields = ['name', 'surface__surface_identifier']


@admin.register(CreatorDesign)
class CreatorDesignAdmin(admin.ModelAdmin):
    list_display = ['title', 'creator', 'design', 'royalty_percentage', 'total_sales_count', 'total_earnings', 'is_published']
    list_filter = ['is_published']
    search_fields = ['title', 'creator__email']
