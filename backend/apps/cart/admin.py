from django.contrib import admin
from .models import Cart, CartItem


class CartItemInline(admin.TabularInline):
    model = CartItem
    extra = 0
    readonly_fields = ['subtotal', 'created_at']
    fields = ['product', 'variant', 'design', 'quantity', 'unit_price', 'customization_price', 'subtotal']


@admin.register(Cart)
class CartAdmin(admin.ModelAdmin):
    list_display = ['id', 'user', 'session_key', 'status', 'updated_at']
    list_filter = ['status']
    search_fields = ['user__email', 'session_key']
    inlines = [CartItemInline]
    ordering = ['-updated_at']


@admin.register(CartItem)
class CartItemAdmin(admin.ModelAdmin):
    list_display = ['cart', 'product', 'quantity', 'unit_price', 'subtotal', 'created_at']
    search_fields = ['cart__id', 'product__name']
