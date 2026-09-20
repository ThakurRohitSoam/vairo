import os
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.base")
django.setup()

from apps.accounts.models import User
from apps.catalog.models import Category, Vendor, Product, ProductImage, ProductVariant, VendorType

def seed_catalog():
    print("Creating admin/vendor user...")
    vendor_user, created = User.objects.get_or_create(
        email='vendor@vairo.ai',
        defaults={'role': 'vendor'}
    )
    if created:
        vendor_user.set_password('vairo123')
        vendor_user.save()

    print("Creating categories...")
    apparel_cat, _ = Category.objects.get_or_create(name='Apparel', defaults={'slug': 'apparel'})
    drinkware_cat, _ = Category.objects.get_or_create(name='Drinkware', defaults={'slug': 'drinkware'})
    acc_cat, _ = Category.objects.get_or_create(name='Accessories', defaults={'slug': 'accessories'})
    headwear_cat, _ = Category.objects.get_or_create(name='Headwear', defaults={'slug': 'headwear'})

    print("Creating vendors...")
    vendor1, _ = Vendor.objects.get_or_create(
        business_name='Apex Mills & POD Studio',
        defaults={'user': vendor_user, 'vendor_type': VendorType.HYBRID, 'is_pan_india': True}
    )
    vendor2, _ = Vendor.objects.get_or_create(
        business_name='Textile craft Co.',
        defaults={'user': vendor_user, 'vendor_type': VendorType.PRINT_HOUSE, 'is_pan_india': True}
    )

    print("Seed categories and vendor completed without mock products!")

if __name__ == '__main__':
    seed_catalog()
