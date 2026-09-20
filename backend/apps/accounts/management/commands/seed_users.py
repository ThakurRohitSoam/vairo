from django.core.management.base import BaseCommand
from apps.accounts.models import User, UserProfile, Address


class Command(BaseCommand):
    help = 'Seeds initial development users (Customer, Vendor, Admin).'

    def handle(self, *args, **options):
        self.stdout.write("Seeding development user accounts...")

        users_data = [
            {
                "email": "customer@vairo.ai",
                "password": "password123",
                "first_name": "Alex",
                "last_name": "Customer",
                "role": User.Role.CUSTOMER,
                "business_name": ""
            },
            {
                "email": "vendor@vairo.ai",
                "password": "password123",
                "first_name": "Sarah",
                "last_name": "Vendor",
                "role": User.Role.VENDOR,
                "business_name": "Studio Craft Co."
            },
            {
                "email": "admin@vairo.ai",
                "password": "password123",
                "first_name": "Admin",
                "last_name": "Superuser",
                "role": User.Role.ADMIN,
                "is_staff": True,
                "is_superuser": True,
                "business_name": "Vairo HQ"
            }
        ]

        for udata in users_data:
            email = udata.pop("email")
            password = udata.pop("password")
            business_name = udata.pop("business_name")

            if not User.objects.filter(email=email).exists():
                user = User.objects.create_user(email=email, password=password, **udata)
                UserProfile.objects.get_or_create(user=user, defaults={"business_name": business_name})
                Address.objects.get_or_create(
                    user=user,
                    defaults={
                        "title": "Default Address",
                        "full_name": f"{user.first_name} {user.last_name}",
                        "street_address": "100 Innovation Way",
                        "city": "Austin",
                        "state_province": "TX",
                        "postal_code": "78701",
                        "country": "United States",
                        "is_default": True
                    }
                )
                self.stdout.write(self.style.SUCCESS(f"Created user: {email} ({user.role})"))
            else:
                self.stdout.write(f"User already exists: {email}")
