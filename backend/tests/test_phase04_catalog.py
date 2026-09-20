from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework import status
from apps.catalog.models import Category, Product, ProductImage, ProductVariant


class CatalogTest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.category = Category.objects.create(
            name="Apparel",
            slug="apparel",
            description="Wearables and shirts"
        )
        self.product = Product.objects.create(
            product_id="prod-tee-01",
            name="Streetwear Oversized Tee",
            slug="streetwear-oversized-tee",
            category=self.category,
            base_price=29.99,
            print_price=5.00,
            status=Product.Status.ACTIVE
        )
        self.image = ProductImage.objects.create(
            product=self.product,
            image_url="https://example.com/tee.jpg",
            is_primary=True
        )
        self.variant = ProductVariant.objects.create(
            product=self.product,
            color_name="Black",
            color_hex="#000000",
            size="M",
            sku="TEE-BLK-M",
            price_adjustment=0.00
        )

        # Inactive/Draft product
        self.draft_product = Product.objects.create(
            product_id="prod-draft-01",
            name="Draft Unreleased Hoodie",
            slug="draft-unreleased-hoodie",
            category=self.category,
            base_price=50.00,
            status=Product.Status.DRAFT
        )

    def test_list_categories(self):
        response = self.client.get('/api/v1/categories/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        results = response.json()['results']
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]['slug'], 'apparel')

    def test_list_products_excludes_drafts(self):
        response = self.client.get('/api/v1/products/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        results = response.json()['results']
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]['product_id'], 'prod-tee-01')

    def test_retrieve_product_by_slug_and_product_id(self):
        # By slug
        resp_slug = self.client.get('/api/v1/products/streetwear-oversized-tee/')
        self.assertEqual(resp_slug.status_code, status.HTTP_200_OK)

        # By product_id
        resp_id = self.client.get('/api/v1/products/prod-tee-01/')
        self.assertEqual(resp_id.status_code, status.HTTP_200_OK)
        self.assertEqual(resp_id.json()['name'], "Streetwear Oversized Tee")

    def test_product_category_filtering(self):
        response = self.client.get('/api/v1/products/?category=apparel')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.json()['results']), 1)

    def test_product_search(self):
        response = self.client.get('/api/v1/products/?search=Streetwear')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.json()['results']), 1)

        empty_search = self.client.get('/api/v1/products/?search=NonExistentItem')
        self.assertEqual(empty_search.status_code, status.HTTP_200_OK)
        self.assertEqual(len(empty_search.json()['results']), 0)
