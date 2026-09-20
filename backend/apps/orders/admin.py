from django.contrib import admin
from .models import Order, OrderItem


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ['product_name', 'color', 'size', 'quantity', 'unit_price', 'total_price']
    fields = ['product', 'product_name', 'design', 'color', 'size', 'quantity', 'unit_price', 'total_price']


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ['order_number', 'user', 'status', 'total_amount', 'carrier_name', 'tracking_number', 'created_at']
    list_filter = ['status', 'carrier_name', 'created_at']
    search_fields = ['order_number', 'user__email', 'tracking_number']
    readonly_fields = ['order_number', 'created_at', 'updated_at']
    inlines = [OrderItemInline]
    ordering = ['-created_at']


@admin.register(OrderItem)
class OrderItemAdmin(admin.ModelAdmin):
    list_display = ['order', 'product_name', 'color', 'size', 'quantity', 'unit_price', 'total_price']
    search_fields = ['order__order_number', 'product_name', 'design_title']
