from django.contrib import admin
from .models import ShippingMethod, Shipment


@admin.register(ShippingMethod)
class ShippingMethodAdmin(admin.ModelAdmin):
    list_display = ['name', 'code', 'base_cost', 'estimated_days_min', 'estimated_days_max', 'is_active']
    list_filter = ['is_active']
    search_fields = ['name', 'code']


@admin.register(Shipment)
class ShipmentAdmin(admin.ModelAdmin):
    list_display = ['tracking_number', 'order', 'carrier', 'shipping_method', 'status', 'created_at']
    list_filter = ['status', 'carrier']
    search_fields = ['tracking_number', 'order__order_number']
