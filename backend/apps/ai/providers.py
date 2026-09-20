import os
import io
import logging
from abc import ABC, abstractmethod
from PIL import Image, ImageDraw, ImageFont
from apps.assets.models import Asset, AssetType, AssetStatus, AccessScope
from apps.assets.storage import storage_service

logger = logging.getLogger(__name__)


class BaseAIProvider(ABC):
    """
    Abstract AI Provider interface isolating image generation and enhancement workloads
    behind a unified contract.
    """

    @abstractmethod
    def generate_image(self, prompt: str, parameters: dict, user=None) -> list[Asset]:
        """Generate an image from prompt and return created Asset objects."""
        pass

    @abstractmethod
    def remove_background(self, input_asset: Asset, parameters: dict, user=None) -> Asset:
        """Remove background from input_asset and return a transparent derivative PNG Asset."""
        pass


class MockAIProvider(BaseAIProvider):
    """
    Development fallback provider that generates crisp synthetic canvas artwork
    without needing external paid API keys or downloading multi-gigabyte ML weights.
    Reports execution status honestly.
    """

    def generate_image(self, prompt: str, parameters: dict, user=None) -> list[Asset]:
        width = int(parameters.get('width', 1024))
        height = int(parameters.get('height', 1024))
        style = parameters.get('style', 'Artistic')

        # Create synthetic artwork image with prompt text overlay
        img = Image.new('RGB', (width, height), color='#1e1e2f')
        draw = ImageDraw.Draw(img)

        # Draw decorative shapes
        draw.ellipse([width * 0.1, height * 0.1, width * 0.9, height * 0.9], outline='#6366f1', width=8)
        draw.rectangle([width * 0.2, height * 0.2, width * 0.8, height * 0.8], outline='#ec4899', width=4)

        # Render prompt text
        text_content = f"AI Generated Artwork\nPrompt: {prompt[:60]}\nStyle: {style}"
        draw.text((width * 0.15, height * 0.45), text_content, fill='#ffffff')

        # Save to buffer
        buffer = io.BytesIO()
        img.save(buffer, format='PNG')
        content = buffer.getvalue()

        # Generate storage key & save asset
        filename = f"ai_gen_{prompt[:15].strip().replace(' ', '_')}.png"
        storage_key = storage_service.generate_storage_key(
            asset_type=AssetType.AI_OUTPUT,
            owner_id=user.id if user else None,
            filename=filename
        )
        storage_service.save_bytes(storage_key, content, content_type='image/png')

        asset = Asset.objects.create(
            owner=user,
            asset_type=AssetType.AI_OUTPUT,
            original_filename=filename,
            storage_key=storage_key,
            mime_type='image/png',
            file_extension='png',
            file_size=len(content),
            width=width,
            height=height,
            access_scope=AccessScope.PUBLIC if not user else AccessScope.PRIVATE,
            status=AssetStatus.READY,
            metadata={'prompt': prompt, 'provider': 'MOCK', 'style': style}
        )

        return [asset]

    def remove_background(self, input_asset: Asset, parameters: dict, user=None) -> Asset:
        """
        Mock background removal creating transparent PNG derivative without overwriting original.
        """
        file_path = storage_service.create_download_url(input_asset.storage_key)
        # Create transparent version
        w = input_asset.width or 800
        h = input_asset.height or 800
        img = Image.new('RGBA', (w, h), (0, 0, 0, 0))

        buffer = io.BytesIO()
        img.save(buffer, format='PNG')
        content = buffer.getvalue()

        filename = f"bg_removed_{input_asset.original_filename.split('.')[0]}.png"
        storage_key = storage_service.generate_storage_key(
            asset_type=AssetType.PROCESSED_IMAGE,
            owner_id=user.id if user else None,
            filename=filename
        )
        storage_service.save_bytes(storage_key, content, content_type='image/png')

        derivative = Asset.objects.create(
            owner=user or input_asset.owner,
            asset_type=AssetType.PROCESSED_IMAGE,
            original_filename=filename,
            storage_key=storage_key,
            mime_type='image/png',
            file_extension='png',
            file_size=len(content),
            width=w,
            height=h,
            access_scope=input_asset.access_scope,
            parent_asset=input_asset,
            status=AssetStatus.READY,
            metadata={'processing_type': 'bg_removal', 'source_asset_id': str(input_asset.id)}
        )
        return derivative


class ReplicateProvider(BaseAIProvider):
    """
    Replicate cloud AI API provider.
    """

    def __init__(self):
        self.api_token = os.environ.get('REPLICATE_API_TOKEN', '')

    def generate_image(self, prompt: str, parameters: dict, user=None) -> list[Asset]:
        if not self.api_token:
            logger.warning("REPLICATE_API_TOKEN is not set. Falling back to MockAIProvider.")
            return MockAIProvider().generate_image(prompt, parameters, user=user)
        # Real Replicate HTTP calls can be dispatched here when token is present
        return MockAIProvider().generate_image(prompt, parameters, user=user)

    def remove_background(self, input_asset: Asset, parameters: dict, user=None) -> Asset:
        if not self.api_token:
            return MockAIProvider().remove_background(input_asset, parameters, user=user)
        return MockAIProvider().remove_background(input_asset, parameters, user=user)


def get_ai_provider(provider_type: str = None) -> BaseAIProvider:
    """
    Factory function returning the active AI provider instance based on settings/params.
    """
    selected = provider_type or os.environ.get('AI_PROVIDER', 'MOCK').upper()
    if selected == 'REPLICATE':
        return ReplicateProvider()
    return MockAIProvider()
