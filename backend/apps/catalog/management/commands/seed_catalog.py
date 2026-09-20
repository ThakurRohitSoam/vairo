from django.core.management.base import BaseCommand
from apps.catalog.models import Category, Product, ProductImage, ProductVariant
from apps.templates_engine.models import ProductTemplate, PrintableArea


class Command(BaseCommand):
    help = 'Seeds initial development catalog products, variants, templates, and printable areas.'

    def handle(self, *args, **options):
        self.stdout.write("Seeding catalog data...")

        # 1. Create Categories
        categories_data = [
            {"name": "Apparel", "slug": "apparel", "description": "Customizable shirts, hoodies, and wearables.", "ordering": 1},
            {"name": "Drinkware", "slug": "drinkware", "description": "Mugs, cups, and tumblers.", "ordering": 2},
            {"name": "Accessories", "slug": "accessories", "description": "Tote bags, phone cases, and pins.", "ordering": 3},
            {"name": "Headwear", "slug": "headwear", "description": "Caps, beanies, and hats.", "ordering": 4},
            {"name": "Home & Living", "slug": "home-living", "description": "Pillows, posters, and home decor.", "ordering": 5},
        ]
        categories = {}
        for cdata in categories_data:
            cat, _ = Category.objects.get_or_create(slug=cdata['slug'], defaults=cdata)
            categories[cdata['slug']] = cat

        # 2. Seed Products
        products_data = [
            {
                "product_id": "prod-tee-01",
                "name": "Oversized Streetwear T-Shirt",
                "slug": "oversized-streetwear-t-shirt",
                "category": categories['apparel'],
                "description": "Heavyweight 240 GSM 100% organic cotton tee with drop shoulders and a relaxed fit.",
                "base_price": 24.99,
                "print_price": 5.00,
                "rating": 4.9,
                "reviews_count": 128,
                "image": "https://lh3.googleusercontent.com/aida-public/AKbWuh6hFp-0mK6v3x1f5y_tee.jpg",
                "variants": [
                    {"color_name": "Black", "color_hex": "#111827", "size": "S", "sku": "TSH-BLK-S"},
                    {"color_name": "Black", "color_hex": "#111827", "size": "M", "sku": "TSH-BLK-M"},
                    {"color_name": "Black", "color_hex": "#111827", "size": "L", "sku": "TSH-BLK-L"},
                    {"color_name": "Black", "color_hex": "#111827", "size": "XL", "sku": "TSH-BLK-XL"},
                    {"color_name": "White", "color_hex": "#FFFFFF", "size": "S", "sku": "TSH-WHT-S"},
                    {"color_name": "White", "color_hex": "#FFFFFF", "size": "M", "sku": "TSH-WHT-M"},
                    {"color_name": "White", "color_hex": "#FFFFFF", "size": "L", "sku": "TSH-WHT-L"},
                ],
                "surfaces": [
                    {"name": "Front", "identifier": "front", "width": 3600, "height": 4800, "safe": {"x": 300, "y": 400, "width": 3000, "height": 4000}},
                    {"name": "Back", "identifier": "back", "width": 3600, "height": 4800, "safe": {"x": 300, "y": 400, "width": 3000, "height": 4000}},
                    {"name": "Left Sleeve", "identifier": "left_sleeve", "width": 1800, "height": 1800, "safe": {"x": 100, "y": 100, "width": 1600, "height": 1600}},
                    {"name": "Right Sleeve", "identifier": "right_sleeve", "width": 1800, "height": 1800, "safe": {"x": 100, "y": 100, "width": 1600, "height": 1600}},
                ]
            },
            {
                "product_id": "prod-hoodie-01",
                "name": "Heavyweight Pullover Hoodie",
                "slug": "heavyweight-pullover-hoodie",
                "category": categories['apparel'],
                "description": "Premium 400 GSM fleece hoodie with double-layered hood and front pouch pocket.",
                "base_price": 49.99,
                "print_price": 7.50,
                "rating": 4.8,
                "reviews_count": 94,
                "image": "https://lh3.googleusercontent.com/aida-public/AKbWuh6hFp-0mK6v3x1f5y_hoodie.jpg",
                "variants": [
                    {"color_name": "Black", "color_hex": "#111827", "size": "M", "sku": "HUD-BLK-M"},
                    {"color_name": "Black", "color_hex": "#111827", "size": "L", "sku": "HUD-BLK-L"},
                    {"color_name": "Heather Grey", "color_hex": "#9CA3AF", "size": "M", "sku": "HUD-GRY-M"},
                    {"color_name": "Heather Grey", "color_hex": "#9CA3AF", "size": "L", "sku": "HUD-GRY-L"},
                ],
                "surfaces": [
                    {"name": "Front", "identifier": "front", "width": 3600, "height": 4200, "safe": {"x": 300, "y": 300, "width": 3000, "height": 3600}},
                    {"name": "Back", "identifier": "back", "width": 3600, "height": 4800, "safe": {"x": 300, "y": 400, "width": 3000, "height": 4000}},
                    {"name": "Pocket", "identifier": "pocket", "width": 2400, "height": 1600, "safe": {"x": 200, "y": 200, "width": 2000, "height": 1200}},
                ]
            },
            {
                "product_id": "prod-tote-01",
                "name": "Organic Canvas Tote Bag",
                "slug": "organic-canvas-tote-bag",
                "category": categories['accessories'],
                "description": "Heavy-duty 12oz organic cotton canvas tote with reinforced handles.",
                "base_price": 14.99,
                "print_price": 4.00,
                "rating": 4.7,
                "reviews_count": 52,
                "image": "https://lh3.googleusercontent.com/aida-public/AKbWuh6hFp-0mK6v3x1f5y_tote.jpg",
                "variants": [
                    {"color_name": "Natural", "color_hex": "#F3F4F6", "size": "OS", "sku": "TOT-NAT-OS"},
                    {"color_name": "Black", "color_hex": "#111827", "size": "OS", "sku": "TOT-BLK-OS"},
                ],
                "surfaces": [
                    {"name": "Front", "identifier": "front", "width": 3000, "height": 3600, "safe": {"x": 200, "y": 200, "width": 2600, "height": 3200}},
                    {"name": "Back", "identifier": "back", "width": 3000, "height": 3600, "safe": {"x": 200, "y": 200, "width": 2600, "height": 3200}},
                ]
            },
            {
                "product_id": "prod-mug-01",
                "name": "Custom Ceramic Mug (11oz)",
                "slug": "custom-ceramic-mug-11oz",
                "category": categories['drinkware'],
                "description": "Glossy white ceramic mug featuring high-resolution full-wrap dye sublimation print.",
                "base_price": 11.99,
                "print_price": 3.50,
                "rating": 4.9,
                "reviews_count": 210,
                "image": "https://lh3.googleusercontent.com/aida-public/AKbWuh6hFp-0mK6v3x1f5y_mug.jpg",
                "variants": [
                    {"color_name": "White", "color_hex": "#FFFFFF", "size": "11oz", "sku": "MUG-WHT-11OZ"},
                    {"color_name": "Black", "color_hex": "#111827", "size": "11oz", "sku": "MUG-BLK-11OZ"},
                ],
                "surfaces": [
                    {"name": "Main Wrap Area", "identifier": "main_wrap", "width": 2700, "height": 1100, "safe": {"x": 100, "y": 50, "width": 2500, "height": 1000}},
                ]
            }
        ]

        for pinfo in products_data:
            surfaces = pinfo.pop("surfaces")
            variants = pinfo.pop("variants")
            img_url = pinfo.pop("image")

            product, created = Product.objects.get_or_create(
                product_id=pinfo['product_id'],
                defaults=pinfo
            )

            # Product primary image
            ProductImage.objects.get_or_create(
                product=product,
                image_url=img_url,
                defaults={"is_primary": True, "alt_text": product.name}
            )

            # Product variants
            for vdata in variants:
                ProductVariant.objects.get_or_create(
                    product=product,
                    sku=vdata['sku'],
                    defaults=vdata
                )

            # Product Template & Printable Areas
            template, _ = ProductTemplate.objects.get_or_create(
                product=product,
                defaults={"name": f"{product.name} Template", "description": f"Standard printable template for {product.name}"}
            )

            for sdata in surfaces:
                PrintableArea.objects.get_or_create(
                    template=template,
                    surface_identifier=sdata['identifier'],
                    defaults={
                        "name": sdata['name'],
                        "width": sdata['width'],
                        "height": sdata['height'],
                        "safe_area": sdata['safe'],
                        "bleed": {"top": 5, "bottom": 5, "left": 5, "right": 5},
                        "max_resolution_dpi": 300,
                        "supported_formats": ["png", "jpg", "svg"],
                        "supported_print_methods": ["DTG", "Sublimation"],
                        "pricing_config": {"base_print_fee": float(product.print_price)}
                    }
                )

        self.stdout.write(self.style.SUCCESS("Successfully seeded catalog, variants, and printable area templates!"))
