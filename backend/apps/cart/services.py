from decimal import Decimal
from django.db import transaction
from django.core.exceptions import ValidationError
from apps.cart.models import Cart, CartItem, CartStatus
from apps.catalog.models import Product, ProductVariant
from apps.customization.models import Design


class CartService:
    """
    Service layer providing authoritative server-side pricing, product & design validation,
    cart persistence, item quantity mutations, and subtotal calculations.
    """

    @staticmethod
    def get_or_create_cart(user=None, session_key: str = '') -> Cart:
        """
        Fetches or initializes active Cart object for authenticated user or guest session.
        """
        if user and user.is_authenticated:
            cart, _ = Cart.objects.get_or_create(
                user=user,
                status=CartStatus.ACTIVE,
                defaults={'session_key': session_key}
            )
            return cart

        if not session_key:
            import uuid
            session_key = str(uuid.uuid4())

        cart, _ = Cart.objects.get_or_create(
            user=None,
            session_key=session_key,
            status=CartStatus.ACTIVE
        )
        return cart

    @staticmethod
    @transaction.atomic
    def add_item(cart: Cart, product_id: str, variant_id=None, design_id=None, quantity: int = 1, options: dict = None) -> CartItem:
        """
        Adds a product/customized product to Cart.
        Calculates authoritative server-side prices and validates ownership/bounds.
        """
        options = options or {}
        quantity = max(1, int(quantity))

        try:
            product = Product.objects.get(id=product_id, is_active=True)
        except Product.DoesNotExist:
            raise ValidationError(f"Product '{product_id}' not found or inactive.")

        variant = None
        if variant_id:
            try:
                variant = ProductVariant.objects.get(id=variant_id, product=product, is_active=True)
            except ProductVariant.DoesNotExist:
                raise ValidationError(f"ProductVariant '{variant_id}' invalid for product '{product.name}'.")

        design = None
        design_version = None
        if design_id:
            try:
                design = Design.objects.get(id=design_id, is_active=True)
                if cart.user and not (cart.user.is_staff or design.owner_id == cart.user.id):
                    raise ValidationError("You do not have permission to use this private design.")
                design_version = design.versions.order_by('-version_number').first()
            except Design.DoesNotExist:
                raise ValidationError(f"Design '{design_id}' not found.")

        # Authoritative Server-side Price Calculations
        base_price = Decimal(str(product.base_price))
        variant_adjust = Decimal(str(variant.price_adjustment)) if variant and hasattr(variant, 'price_adjustment') else Decimal('0.00')
        print_fee = Decimal(str(product.print_price)) if (design or product.is_customizable) else Decimal('0.00')

        unit_price = base_price + variant_adjust
        customization_price = print_fee

        # Extract metadata
        color_name = options.get('color') or (variant.color_name if variant else 'Standard')
        color_hex = options.get('colorHex') or (variant.color_hex if variant else '#111827')
        size = options.get('size') or (variant.size if variant else 'M')
        design_title = options.get('designTitle') or (design.name if design else 'Standard Product')
        thumbnail_url = options.get('thumbnailUrl') or (design.thumbnail_asset.storage_key if design and design.thumbnail_asset else product.images.first().image_url if product.images.exists() else '')

        template = getattr(product, 'template', None)
        platen_size = 'Standard'
        if template and template.printable_areas.exists():
            platen_size = template.printable_areas.first().surface_identifier

        metadata = {
            'color': color_name,
            'variantColor': color_name,
            'colorHex': color_hex,
            'variantHex': color_hex,
            'size': size,
            'variantSize': size,
            'designTitle': design_title,
            'thumbnailUrl': thumbnail_url,
            'customThumbnailUrl': thumbnail_url,
            'platenSize': platen_size
        }

        # Check if item already exists in cart
        existing_item = CartItem.objects.filter(
            cart=cart,
            product=product,
            variant=variant,
            design=design
        ).first()

        if existing_item:
            existing_item.quantity += quantity
            existing_item.unit_price = unit_price
            existing_item.customization_price = customization_price
            existing_item.metadata.update(metadata)
            existing_item.save()
            return existing_item

        item = CartItem.objects.create(
            cart=cart,
            product=product,
            variant=variant,
            design=design,
            design_version=design_version,
            quantity=quantity,
            unit_price=unit_price,
            customization_price=customization_price,
            metadata=metadata
        )
        return item

    @staticmethod
    def update_item(cart_item: CartItem, quantity: int) -> CartItem:
        """
        Updates quantity of a CartItem.
        """
        quantity = max(1, int(quantity))
        cart_item.quantity = quantity
        cart_item.save()
        return cart_item

    @staticmethod
    def remove_item(cart_item: CartItem):
        """
        Deletes a CartItem from cart.
        """
        cart_item.delete()

    @staticmethod
    def clear_cart(cart: Cart):
        """
        Clears all items in cart.
        """
        cart.items.all().delete()

    @staticmethod
    def recalculate_cart(cart: Cart) -> Cart:
        """
        Refreshes cart and returns it.
        """
        cart.refresh_from_db()
        return cart
