from django.contrib import admin
from .models import ProductTemplate, PrintableArea


class PrintableAreaInline(admin.TabularInline):
    model = PrintableArea
    extra = 1
    fields = ['name', 'surface_identifier', 'width', 'height', 'max_resolution_dpi']


@admin.register(ProductTemplate)
class ProductTemplateAdmin(admin.ModelAdmin):
    list_display = ['name', 'product', 'created_at']
    search_fields = ['name', 'product__name']
    inlines = [PrintableAreaInline]
    ordering = ['name']


@admin.register(PrintableArea)
class PrintableAreaAdmin(admin.ModelAdmin):
    list_display = ['name', 'surface_identifier', 'template', 'width', 'height', 'max_resolution_dpi']
    list_filter = ['surface_identifier', 'max_resolution_dpi']
    search_fields = ['name', 'surface_identifier', 'template__name']
