from rest_framework import serializers
from apps.cart.models import Cart, CartItem
from apps.catalog.serializers import ProductSerializer


class CartItemSerializer(serializers.ModelSerializer):
  product_name = serializers.ReadOnlyField(source='product.name')
  design_title = serializers.SerializerMethodField()
  color = serializers.SerializerMethodField()
  color_hex = serializers.SerializerMethodField()
  size = serializers.SerializerMethodField()
  thumbnail_url = serializers.SerializerMethodField()
  print_fee = serializers.DecimalField(
      source='customization_price',
      max_digits=10,
      decimal_places=2,
      read_only=True,
  )

  class Meta:
    model = CartItem
    fields = [
        'id',
        'cart',
        'product',
        'product_name',
        'variant',
        'design',
        'design_version',
        'quantity',
        'unit_price',
        'customization_price',
        'print_fee',
        'subtotal',
        'metadata',
        'design_title',
        'color',
        'color_hex',
        'size',
        'thumbnail_url',
        'created_at',
        'updated_at',
    ]
    read_only_fields = [
        'id',
        'cart',
        'unit_price',
        'customization_price',
        'print_fee',
        'subtotal',
        'created_at',
        'updated_at',
    ]

  def get_design_title(self, obj) -> str:
    return obj.metadata.get(
        'designTitle', obj.design.name if obj.design else 'Standard Artwork'
    )

  def get_color(self, obj) -> str:
    return obj.metadata.get('color', 'Standard')

  def get_color_hex(self, obj) -> str:
    return obj.metadata.get('colorHex', '#111827')

  def get_size(self, obj) -> str:
    return obj.metadata.get('size', 'M')

  def get_thumbnail_url(self, obj) -> str:
    return obj.metadata.get('thumbnailUrl', '')


class CartSerializer(serializers.ModelSerializer):
  items = CartItemSerializer(many=True, read_only=True)
  total_items = serializers.ReadOnlyField()
  grand_total = serializers.DecimalField(
      max_digits=10, decimal_places=2, read_only=True
  )

  class Meta:
    model = Cart
    fields = [
        'id',
        'user',
        'session_key',
        'status',
        'items',
        'total_items',
        'grand_total',
        'created_at',
        'updated_at',
    ]
    read_only_fields = [
        'id',
        'user',
        'session_key',
        'status',
        'created_at',
        'updated_at',
    ]


class AddCartItemSerializer(serializers.Serializer):
  product_id = serializers.UUIDField()
  variant_id = serializers.UUIDField(required=False, allow_null=True)
  design_id = serializers.UUIDField(required=False, allow_null=True)
  quantity = serializers.IntegerField(default=1, min_value=1)
  options = serializers.DictField(required=False, default=dict)
