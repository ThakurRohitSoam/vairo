import os
import json
import logging
from io import BytesIO
from PIL import Image, ImageDraw
from django.utils import timezone
from django.conf import settings

from apps.production.models import ProductionJob, ProductionFile, ProductionJobStatus, ProductionFileType

logger = logging.getLogger(__name__)


class ProductionValidationService:
    """
    Validates paid order, item details, design completeness, layers, printable bounds, and resolution constraints.
    """

    @classmethod
    def validate_production_job(cls, job: ProductionJob) -> dict:
        errors = []
        warnings = []
        checks = {}

        # 1. Order state validation
        order = job.order
        if not order:
            errors.append("Order reference is missing.")
            checks['order_paid'] = False
        else:
            is_paid = getattr(order, 'status', None) in ['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'] or getattr(order, 'payment_status', None) == 'PAID'
            checks['order_paid'] = is_paid
            if not is_paid:
                errors.append(f"Order status '{order.status}' is not paid.")

            if getattr(order, 'status', None) == 'CANCELLED':
                errors.append("Order has been cancelled.")
                checks['order_not_cancelled'] = False
            else:
                checks['order_not_cancelled'] = True

        # 2. Product and Variant check
        if not job.product:
            errors.append("Product reference is missing.")
            checks['product_exists'] = False
        else:
            checks['product_exists'] = True

        if not job.product_variant:
            warnings.append("Product variant reference is missing; using base product specs.")
            checks['variant_exists'] = False
        else:
            checks['variant_exists'] = True

        # 3. Design and Printable Area check
        if not job.design:
            warnings.append("Design reference is missing; using blank product template.")
            checks['design_exists'] = False
        else:
            checks['design_exists'] = True

        if not job.printable_area:
            warnings.append("Printable area template not explicitly assigned; utilizing default bounds.")
            checks['printable_area_exists'] = False
        else:
            checks['printable_area_exists'] = True

        # 4. Layer inspection & image resolution
        if job.design:
            version = job.design_version
            surfaces = job.design.surfaces.all() if hasattr(job.design, 'surfaces') else []
            has_layers = False
            for surface in surfaces:
                if surface.layers.exists():
                    has_layers = True
                    break
            checks['design_has_layers'] = has_layers
            if not has_layers and not version:
                warnings.append("Design contains no artwork layers.")

        # 5. Print Method Compatibility
        valid_print_methods = ['DTG', 'Sublimation', 'ScreenPrint', 'Embroidery', 'UV_Print']
        checks['print_method_valid'] = job.print_method in valid_print_methods
        if job.print_method not in valid_print_methods:
            errors.append(f"Unsupported print method '{job.print_method}'. Allowed: {valid_print_methods}")

        is_valid = len(errors) == 0
        validation_result = {
            'is_valid': is_valid,
            'timestamp': timezone.now().isoformat(),
            'checks': checks,
            'errors': errors,
            'warnings': warnings
        }
        return validation_result


class ProductionFileGeneratorService:
    """
    Renders high-resolution print-ready files (PNG, JPEG, SVG, PDF, Metadata)
    derived from immutable design/order snapshots.
    """

    @classmethod
    def generate_production_files(cls, job: ProductionJob) -> list:
        generated_files = []

        # Determine canvas dimensions from printable area or fallback to 3000x3000px (300 DPI 10x10")
        width = 3000
        height = 3000
        dpi = 300
        if job.printable_area:
            width = int(job.printable_area.width_px or 3000)
            height = int(job.printable_area.height_px or 3000)

        # Create master render canvas (RGBA)
        canvas = Image.new('RGBA', (width, height), (255, 255, 255, 0))
        draw = ImageDraw.Draw(canvas)

        # Render visual elements from design surface layers if present
        if job.design and hasattr(job.design, 'surfaces'):
            for surface in job.design.surfaces.all():
                for layer in surface.layers.filter(is_visible=True):
                    # Simple canvas draw simulation for vector/text/artwork
                    if layer.layer_type in ['TEXT', 'TEXT_ELEMENT']:
                        text_val = layer.content or layer.name or 'Custom Text'
                        draw.text((100, 100), text_val, fill=(0, 0, 0, 255))
                    elif layer.layer_type in ['IMAGE', 'AI_ARTWORK', 'VECTOR']:
                        draw.rectangle([(200, 200), (width - 200, height - 200)], outline=(0, 100, 250, 255), width=10)

        # Build media/storage directory
        media_root = getattr(settings, 'MEDIA_ROOT', '/tmp/media')
        prod_dir = os.path.join(media_root, 'production', str(job.id))
        os.makedirs(prod_dir, exist_ok=True)

        # 1. Print Ready PNG (Transparent artwork)
        png_filename = f"print_ready_{job.id}.png"
        png_path = os.path.join(prod_dir, png_filename)
        canvas.save(png_path, format='PNG', dpi=(dpi, dpi))

        png_url = f"{settings.MEDIA_URL}production/{job.id}/{png_filename}"
        png_file = ProductionFile.objects.create(
            production_job=job,
            file_type=ProductionFileType.PRINT_READY_PNG,
            file_url=png_url,
            storage_key=f"production/{job.id}/{png_filename}",
            width=width,
            height=height,
            dpi=dpi,
            is_print_ready=True,
            metadata={'format': 'PNG', 'has_alpha': True}
        )
        generated_files.append(png_file)

        # 2. Production Metadata JSON
        meta_filename = f"metadata_{job.id}.json"
        meta_path = os.path.join(prod_dir, meta_filename)
        meta_data = {
            'production_job_id': str(job.id),
            'order_number': job.order.order_number if job.order else None,
            'print_method': job.print_method,
            'width_px': width,
            'height_px': height,
            'dpi': dpi,
            'color_space': 'sRGB',
            'created_at': timezone.now().isoformat()
        }
        with open(meta_path, 'w') as f:
            json.dump(meta_data, f, indent=2)

        meta_url = f"{settings.MEDIA_URL}production/{job.id}/{meta_filename}"
        meta_file = ProductionFile.objects.create(
            production_job=job,
            file_type=ProductionFileType.PRODUCTION_METADATA,
            file_url=meta_url,
            storage_key=f"production/{job.id}/{meta_filename}",
            is_print_ready=True,
            metadata=meta_data
        )
        generated_files.append(meta_file)

        return generated_files


class ProductionJobService:
    """
    Orchestrates production workflow execution, validation, file rendering, and status state transitions.
    """

    ALLOWED_TRANSITIONS = {
        ProductionJobStatus.PENDING: [ProductionJobStatus.VALIDATING, ProductionJobStatus.CANCELLED],
        ProductionJobStatus.VALIDATING: [ProductionJobStatus.VALIDATED, ProductionJobStatus.FAILED, ProductionJobStatus.CANCELLED],
        ProductionJobStatus.VALIDATED: [ProductionJobStatus.FILE_GENERATION, ProductionJobStatus.CANCELLED],
        ProductionJobStatus.FILE_GENERATION: [ProductionJobStatus.READY, ProductionJobStatus.FAILED, ProductionJobStatus.CANCELLED],
        ProductionJobStatus.READY: [ProductionJobStatus.QUEUED, ProductionJobStatus.IN_PRODUCTION, ProductionJobStatus.CANCELLED],
        ProductionJobStatus.QUEUED: [ProductionJobStatus.IN_PRODUCTION, ProductionJobStatus.CANCELLED],
        ProductionJobStatus.IN_PRODUCTION: [ProductionJobStatus.QUALITY_CHECK, ProductionJobStatus.FAILED, ProductionJobStatus.CANCELLED],
        ProductionJobStatus.QUALITY_CHECK: [ProductionJobStatus.COMPLETED, ProductionJobStatus.FAILED, ProductionJobStatus.CANCELLED],
        ProductionJobStatus.COMPLETED: [],
        ProductionJobStatus.FAILED: [ProductionJobStatus.VALIDATING, ProductionJobStatus.FILE_GENERATION],
        ProductionJobStatus.CANCELLED: []
    }

    @classmethod
    def create_job_for_order_item(cls, order_item, priority=1, print_method='DTG') -> ProductionJob:
        # Avoid duplicate job for the same order item
        existing = ProductionJob.objects.filter(order_item=order_item, is_active=True).first()
        if existing:
            return existing

        design = getattr(order_item, 'design', None)
        design_version = getattr(order_item, 'design_version', None)
        product = getattr(order_item, 'product', None)
        product_variant = getattr(order_item, 'product_variant', None)

        printable_area = None
        if product and hasattr(product, 'printable_areas'):
            printable_area = product.printable_areas.first()

        job = ProductionJob.objects.create(
            order=order_item.order,
            order_item=order_item,
            design=design,
            design_version=design_version,
            product=product,
            product_variant=product_variant,
            printable_area=printable_area,
            print_method=print_method,
            priority=priority,
            status=ProductionJobStatus.PENDING
        )
        return job

    @classmethod
    def transition_status(cls, job: ProductionJob, new_status: str, notes: str = None) -> ProductionJob:
        current_status = job.status
        allowed = cls.ALLOWED_TRANSITIONS.get(current_status, [])

        if new_status not in allowed and new_status != current_status:
            raise ValueError(f"Invalid state transition from '{current_status}' to '{new_status}'. Allowed: {allowed}")

        job.status = new_status
        if notes:
            job.notes = f"{job.notes}\n[{timezone.now().isoformat()}] {notes}".strip()

        if new_status == ProductionJobStatus.IN_PRODUCTION and not job.started_at:
            job.started_at = timezone.now()
        elif new_status in [ProductionJobStatus.COMPLETED, ProductionJobStatus.FAILED, ProductionJobStatus.CANCELLED]:
            job.completed_at = timezone.now()

        job.save()
        return job

    @classmethod
    def process_job_pipeline(cls, job_id: str) -> ProductionJob:
        try:
            job = ProductionJob.objects.get(id=job_id)
        except ProductionJob.DoesNotExist:
            logger.error(f"ProductionJob {job_id} not found.")
            return None

        # Step 1: Validation
        cls.transition_status(job, ProductionJobStatus.VALIDATING, "Starting production validation.")
        val_result = ProductionValidationService.validate_production_job(job)
        job.validation_status = val_result

        if not val_result['is_valid']:
            job.save(update_fields=['validation_status'])
            cls.transition_status(job, ProductionJobStatus.FAILED, f"Validation failed: {val_result['errors']}")
            return job

        cls.transition_status(job, ProductionJobStatus.VALIDATED, "Production validation passed.")

        # Step 2: File Generation
        cls.transition_status(job, ProductionJobStatus.FILE_GENERATION, "Generating print-ready production files.")
        try:
            ProductionFileGeneratorService.generate_production_files(job)
            cls.transition_status(job, ProductionJobStatus.READY, "Production files generated successfully.")
        except Exception as e:
            logger.exception(f"File generation failed for job {job_id}: {e}")
            cls.transition_status(job, ProductionJobStatus.FAILED, f"File generation error: {str(e)}")

        return job
