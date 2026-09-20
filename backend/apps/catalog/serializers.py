from rest_framework import serializers
from .models import Category, Product, ProductImage, ProductVariant, Vendor, ProductReview


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'name', 'slug', 'description', 'ordering', 'created_at', 'updated_at']


class VendorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Vendor
        fields = [
            'id', 'business_name', 'vendor_type', 'gstin', 'kyc_status',
            'supported_print_techniques', 'average_sla_hours', 'warehouse_pincode', 'payout_escrow_days'
        ]


class ProductReviewSerializer(serializers.ModelSerializer):
    user_email = serializers.CharField(source='user.email', read_only=True)

    class Meta:
        model = ProductReview
        fields = [
            'id', 'product', 'user', 'user_email', 'rating', 'fit_feedback',
            'user_height_cm', 'user_weight_kg', 'review_text', 'media_urls',
            'is_verified_purchase', 'created_at'
        ]
        read_only_fields = ['id', 'user', 'created_at']


class ProductImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ['id', 'image_url', 'alt_text', 'is_primary', 'ordering']


class ProductVariantSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductVariant
        fields = ['id', 'color_name', 'color_hex', 'size', 'sku', 'price_adjustment', 'is_available', 'stock_quantity']


class ProductSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    category_id = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.all(), source='category', write_only=True
    )
    vendor = VendorSerializer(read_only=True)
    images = ProductImageSerializer(many=True, read_only=True)
    variants = ProductVariantSerializer(many=True, read_only=True)
    reviews = ProductReviewSerializer(many=True, read_only=True)

    class Meta:
        model = Product
        fields = [
            'id', 'product_id', 'name', 'slug', 'category', 'category_id', 'vendor',
            'description', 'fabric_type', 'gsm', 'fit_type', 'neckline', 'sleeve', 'wash_care',
            'status', 'base_price', 'print_price', 'is_customizable', 'is_ai_ready',
            'rating', 'reviews_count', 'metadata', 'images', 'variants', 'reviews',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'product_id', 'slug', 'rating', 'reviews_count', 'created_at', 'updated_at']
