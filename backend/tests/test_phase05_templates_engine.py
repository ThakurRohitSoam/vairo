from django.test import TestCase
from django.core.exceptions import ValidationError
from rest_framework.test import APIClient
from rest_framework import status
from apps.catalog.models import Category, Product
from apps.templates_engine.models import ProductTemplate, PrintableArea


class TemplatesEngineTest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.category = Category.objects.create(name="Apparel", slug="apparel")
        self.product = Product.objects.create(
            product_id="prod-tee-01",
            name="Oversized T-Shirt",
            slug="oversized-t-shirt",
            category=self.category,
            base_price=25.00
        )
        self.template = ProductTemplate.objects.create(
            product=self.product,
            name="T-Shirt Template"
        )
        self.printable_area = PrintableArea.objects.create(
            template=self.template,
            name="Front",
            surface_identifier="front",
            width=3600,
            height=4800,
            safe_area={"x": 300, "y": 400, "width": 3000, "height": 4000},
            bleed={"top": 5, "bottom": 5, "left": 5, "right": 5},
            max_resolution_dpi=300
        )

    def test_list_templates_and_printable_areas_api(self):
        resp_templates = self.client.get('/api/v1/templates/')
        self.assertEqual(resp_templates.status_code, status.HTTP_200_OK)
        self.assertEqual(len(resp_templates.json()['results']), 1)

        resp_areas = self.client.get('/api/v1/printable-areas/')
        self.assertEqual(resp_areas.status_code, status.HTTP_200_OK)
        self.assertEqual(len(resp_areas.json()['results']), 1)
        self.assertEqual(resp_areas.json()['results'][0]['surface_identifier'], 'front')

    def test_printable_area_negative_dimension_validation(self):
        """
        Width <= 0 or Height <= 0 should raise ValidationError.
        """
        invalid_area = PrintableArea(
            template=self.template,
            name="Invalid",
            surface_identifier="invalid_back",
            width=0,
            height=4800,
            max_resolution_dpi=300
        )
        with self.assertRaises(ValidationError):
            invalid_area.save()

    def test_safe_area_exceeding_printable_bounds_validation(self):
        """
        Safe area extending beyond printable area dimensions must raise ValidationError.
        """
        invalid_safe_area = PrintableArea(
            template=self.template,
            name="Back Exceeded",
            surface_identifier="back_exceeded",
            width=3600,
            height=4800,
            safe_area={"x": 500, "y": 500, "width": 3500, "height": 4000}, # 500+3500 = 4000 > 3600
            max_resolution_dpi=300
        )
        with self.assertRaises(ValidationError):
            invalid_safe_area.save()

    def test_unique_surface_identifier_constraint(self):
        """
        Duplicate surface identifier on the same template must fail.
        """
        duplicate_area = PrintableArea(
            template=self.template,
            name="Front Duplicate",
            surface_identifier="front",
            width=3600,
            height=4800,
            max_resolution_dpi=300
        )
        with self.assertRaises(Exception):
            duplicate_area.save()
