from decimal import Decimal
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from apps.catalog.models import Category, Product, ProductVariant
from apps.cart.models import Cart, CartItem, CartStatus
from apps.customization.models import Design
from apps.customization.services import DesignService

User = get_user_model()


class CartBugRegressionTests(APITestCase):

    def setUp(self):
        self.user = User.objects.create_user(
            email='cart_tester@vairo.ai',
            username='cart_tester',
            password='Password123!'
        )
        self.category = Category.objects.create(name='Apparel', slug='apparel')
        self.product = Product.objects.create(
            name='Custom T-Shirt',
            slug='custom-t-shirt-cart',
            category=self.category,
            base_price=Decimal('24.99'),
            print_price=Decimal('5.00'),
            is_customizable=True
        )
        self.variant = ProductVariant.objects.create(
            product=self.product,
            color_name='Midnight Black',
            color_hex='#111827',
            size='L',
            price_adjustment=Decimal('2.00'),
            stock_quantity=50
        )

    def test_add_item_to_cart_and_persistence_across_requests(self):
        """
        Regression Test: Verifies adding a product to cart creates a Cart & CartItem
        persisted in PostgreSQL that survives across API calls and page refreshes.
        """
        self.client.force_authenticate(user=self.user)
        payload = {
            'product_id': str(self.product.id),
            'variant_id': str(self.variant.id),
            'quantity': 2,
            'options': {
                'color': 'Midnight Black',
                'size': 'L',
                'designTitle': 'Cyber Dragon'
            }
        }

        # Step 1: Add item to cart
        response = self.client.post('/api/v1/cart/items/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['total_items'], 2)

        # Authoritative server-side price check:
        # unit_price = 24.99 + 2.00 (variant) = 26.99
        # print_fee / customization_price = 5.00
        # subtotal = (26.99 + 5.00) * 2 = 63.98
        self.assertEqual(Decimal(str(response.data['grand_total'])), Decimal('63.98'))

        # Step 2: Simulate page refresh / subsequent GET /api/v1/cart/
        get_res = self.client.get('/api/v1/cart/')
        self.assertEqual(get_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(get_res.data['items']), 1)
        item = get_res.data['items'][0]
        self.assertEqual(item['quantity'], 2)
        self.assertEqual(Decimal(str(item['subtotal'])), Decimal('63.98'))

        # Step 3: Verify PostgreSQL database records
        db_cart = Cart.objects.get(user=self.user, status=CartStatus.ACTIVE)
        self.assertEqual(db_cart.items.count(), 1)
        db_item = db_cart.items.first()
        self.assertEqual(db_item.quantity, 2)

    def test_cart_quantity_update_and_removal(self):
        self.client.force_authenticate(user=self.user)
        add_res = self.client.post('/api/v1/cart/items/', {
            'product_id': str(self.product.id),
            'quantity': 1
        }, format='json')
        item_id = add_res.data['items'][0]['id']

        # Update quantity
        patch_res = self.client.patch(f'/api/v1/cart/items/{item_id}/', {'quantity': 3}, format='json')
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_res.data['items'][0]['quantity'], 3)

        # Remove item
        del_res = self.client.delete(f'/api/v1/cart/items/{item_id}/')
        self.assertEqual(del_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(del_res.data['items']), 0)
