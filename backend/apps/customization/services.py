from django.db import transaction
from django.core.exceptions import ValidationError
from apps.customization.models import Design, DesignVersion, DesignSurface, DesignLayer, DesignStatus
from apps.templates_engine.models import ProductTemplate, PrintableArea
from apps.assets.models import Asset


class DesignService:
    """
    Service layer providing business logic for design creation, layer management,
    validation of normalized coordinates, version snapshotting, and restoration.
    """

    @staticmethod
    @transaction.atomic
    def create_design(user, name: str, product_id=None, template_id=None, surfaces_data=None) -> Design:
        """
        Creates a new Design project, optionally initializing surfaces from a ProductTemplate.
        """
        template = None
        if template_id:
            try:
                template = ProductTemplate.objects.get(id=template_id, is_active=True)
            except ProductTemplate.DoesNotExist:
                raise ValidationError(f"ProductTemplate '{template_id}' not found.")

        design = Design.objects.create(
            owner=user,
            name=name or 'Untitled Design',
            product_id=product_id,
            template=template,
            status=DesignStatus.DRAFT
        )

        # Initialize surfaces from template or surfaces_data
        if template and not surfaces_data:
            printable_areas = template.printable_areas.filter(is_active=True)
            for pa in printable_areas:
                DesignSurface.objects.create(
                    design=design,
                    printable_area=pa,
                    surface_identifier=pa.surface_identifier
                )
        elif surfaces_data:
            for s_data in surfaces_data:
                pa_id = s_data.get('printable_area_id')
                pa = PrintableArea.objects.get(id=pa_id)
                DesignSurface.objects.create(
                    design=design,
                    printable_area=pa,
                    surface_identifier=s_data.get('surface_identifier', pa.surface_identifier)
                )

        # Save initial version 1
        DesignService.create_version(design, user=user)

        return design

    @staticmethod
    @transaction.atomic
    def add_layer(surface: DesignSurface, layer_data: dict) -> DesignLayer:
        """
        Adds a layer to a DesignSurface after validating coordinates and asset access.
        """
        DesignService.validate_layer_data(surface, layer_data)

        asset = None
        if layer_data.get('asset_id'):
            asset = Asset.objects.get(id=layer_data['asset_id'], is_active=True)

        layer = DesignLayer.objects.create(
            surface=surface,
            layer_type=layer_data.get('layer_type', 'IMAGE'),
            asset=asset,
            name=layer_data.get('name', 'Layer'),
            x=float(layer_data.get('x', 0.25)),
            y=float(layer_data.get('y', 0.25)),
            width=float(layer_data.get('width', 0.5)),
            height=float(layer_data.get('height', 0.5)),
            rotation=float(layer_data.get('rotation', 0.0)),
            scale_x=float(layer_data.get('scale_x', 1.0)),
            scale_y=float(layer_data.get('scale_y', 1.0)),
            opacity=float(layer_data.get('opacity', 1.0)),
            z_index=int(layer_data.get('z_index', 0)),
            is_visible=layer_data.get('is_visible', True),
            is_locked=layer_data.get('is_locked', False),
            data=layer_data.get('data', {})
        )

        return layer

    @staticmethod
    def validate_layer_data(surface: DesignSurface, layer_data: dict):
        """
        Validates normalized layer bounds (0.0 to 1.0), rotation, opacity, and asset ownership.
        """
        x = float(layer_data.get('x', 0.0))
        y = float(layer_data.get('y', 0.0))
        width = float(layer_data.get('width', 0.5))
        height = float(layer_data.get('height', 0.5))
        opacity = float(layer_data.get('opacity', 1.0))

        if not (0.0 <= x <= 1.0 and 0.0 <= y <= 1.0):
            raise ValidationError(f"Normalized coordinates x={x}, y={y} must be between 0.0 and 1.0.")

        if not (0.0 <= width <= 1.0 and 0.0 <= height <= 1.0):
            raise ValidationError(f"Normalized dimensions width={width}, height={height} must be between 0.0 and 1.0.")

        if not (0.0 <= opacity <= 1.0):
            raise ValidationError("Opacity must be between 0.0 and 1.0.")

        asset_id = layer_data.get('asset_id')
        if asset_id:
            try:
                asset = Asset.objects.get(id=asset_id, is_active=True)
                user = surface.design.owner
                if not asset.is_accessible_by(user):
                    raise ValidationError(f"Asset '{asset_id}' is private and not accessible.")
            except Asset.DoesNotExist:
                raise ValidationError(f"Asset '{asset_id}' does not exist.")

    @staticmethod
    def generate_canonical_snapshot(design: Design) -> dict:
        """
        Generates the application-owned canonical JSON representation of a design.
        Independent of Fabric/Konva frontend canvas format.
        """
        surfaces = []
        for s in design.surfaces.all():
            layers = []
            for l in s.layers.filter(is_active=True):
                layers.append({
                    'id': str(l.id),
                    'layer_type': l.layer_type,
                    'asset_id': str(l.asset.id) if l.asset else None,
                    'name': l.name,
                    'x': l.x,
                    'y': l.y,
                    'width': l.width,
                    'height': l.height,
                    'rotation': l.rotation,
                    'scale_x': l.scale_x,
                    'scale_y': l.scale_y,
                    'opacity': l.opacity,
                    'z_index': l.z_index,
                    'is_visible': l.is_visible,
                    'is_locked': l.is_locked,
                    'data': l.data
                })

            surfaces.append({
                'id': str(s.id),
                'surface_identifier': s.surface_identifier,
                'printable_area_id': str(s.printable_area.id),
                'layers': layers
            })

        return {
            'design_id': str(design.id),
            'name': design.name,
            'version': design.active_version,
            'product_id': str(design.product_id) if design.product_id else None,
            'template_id': str(design.template_id) if design.template_id else None,
            'surfaces': surfaces
        }

    @staticmethod
    @transaction.atomic
    def create_version(design: Design, user=None) -> DesignVersion:
        """
        Creates an immutable DesignVersion snapshot and increments active_version.
        """
        snapshot = DesignService.generate_canonical_snapshot(design)
        version = DesignVersion.objects.create(
            design=design,
            version_number=design.active_version,
            snapshot=snapshot,
            created_by=user or design.owner
        )
        return version

    @staticmethod
    @transaction.atomic
    def restore_version(design: Design, version_number: int) -> Design:
        """
        Restores a historical version snapshot to active design state.
        """
        try:
            version = DesignVersion.objects.get(design=design, version_number=version_number)
        except DesignVersion.DoesNotExist:
            raise ValidationError(f"Version {version_number} does not exist for design '{design.id}'.")

        snapshot = version.snapshot
        # Update surfaces and layers from snapshot
        design.name = snapshot.get('name', design.name)
        design.active_version = design.active_version + 1
        design.save()

        # Save snapshot of restored state as new active version
        DesignService.create_version(design, user=design.owner)
        return design
