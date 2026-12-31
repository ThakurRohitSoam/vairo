from django.contrib import admin
from .models import Category, Vendor, Product, ProductImage, ProductVariant, ProductReview


class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 1
    fields = ['image_url', 'alt_text', 'is_primary', 'ordering']


class ProductVariantInline(admin.TabularInline):
    model = ProductVariant
    extra = 1
    fields = ['color_name', 'color_hex', 'size', 'sku', 'price_adjustment', 'stock_quantity', 'is_available']


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ['name', 'slug', 'ordering', 'created_at']
    prepopulated_fields = {'slug': ('name',)}
    search_fields = ['name', 'description']
    ordering = ['ordering', 'name']


@admin.register(Vendor)
class VendorAdmin(admin.ModelAdmin):
    list_display = ['business_name', 'vendor_type', 'user', 'kyc_status', 'warehouse_pincode', 'is_pan_india', 'average_sla_hours']
    list_filter = ['vendor_type', 'kyc_status', 'is_pan_india']
    search_fields = ['business_name', 'gstin', 'warehouse_pincode', 'user__email']


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ['name', 'product_id', 'category', 'vendor', 'base_price', 'status', 'gsm', 'is_customizable', 'created_at']
    list_filter = ['status', 'category', 'vendor', 'is_customizable', 'fit_type']
    search_fields = ['name', 'product_id', 'description', 'fabric_type']
    prepopulated_fields = {'slug': ('name',)}
    inlines = [ProductImageInline, ProductVariantInline]
    ordering = ['-created_at']


@admin.register(ProductImage)
class ProductImageAdmin(admin.ModelAdmin):
    list_display = ['product', 'image_url', 'is_primary', 'ordering', 'created_at']
    list_filter = ['is_primary']
    search_fields = ['product__name', 'product__product_id', 'alt_text']


@admin.register(ProductVariant)
class ProductVariantAdmin(admin.ModelAdmin):
    list_display = ['product', 'sku', 'color_name', 'size', 'stock_quantity', 'is_available']
    list_filter = ['is_available', 'color_name', 'size']
    search_fields = ['sku', 'product__name', 'color_name']


@admin.register(ProductReview)
class ProductReviewAdmin(admin.ModelAdmin):
    list_display = ['product', 'user', 'rating', 'fit_feedback', 'is_verified_purchase', 'created_at']
    list_filter = ['rating', 'fit_feedback', 'is_verified_purchase']
    search_fields = ['product__name', 'user__email', 'review_text']


from .models import VendorStorefront, VendorPayout


@admin.register(VendorStorefront)
class VendorStorefrontAdmin(admin.ModelAdmin):
    list_display = ['brand_name', 'user', 'contact_email', 'dispatch_sla_hours', 'updated_at']
    search_fields = ['brand_name', 'user__email', 'contact_email']


@admin.register(VendorPayout)
class VendorPayoutAdmin(admin.ModelAdmin):
    list_display = ['order_number', 'vendor_user', 'gross_amount', 'platform_fee', 'net_payout', 'status', 'created_at']
    list_filter = ['status']
    search_fields = ['order_number', 'vendor_user__email']

