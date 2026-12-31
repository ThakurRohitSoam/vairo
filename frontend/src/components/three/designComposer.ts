import { DesignLayer } from '../../types';

const imageCache = new Map<string, HTMLImageElement>();
const pendingLoads = new Map<string, Promise<HTMLImageElement | null>>();

export function loadImageCached(url: string): Promise<HTMLImageElement | null> {
  if (!url) return Promise.resolve(null);
  const cached = imageCache.get(url);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }
  const existing = pendingLoads.get(url);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    if (!url.startsWith('blob:') && !url.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      imageCache.set(url, img);
      pendingLoads.delete(url);
      resolve(img);
    };
    img.onerror = () => {
      pendingLoads.delete(url);
      resolve(null);
    };
    img.src = url;
  });

  pendingLoads.set(url, promise);
  return promise;
}

export interface ComposeOptions {
  width?: number;
  height?: number;
  transparent?: boolean;
  backgroundColor?: string;
}

/**
 * Renders a surface's DesignLayer list onto an offscreen canvas.
 * Layers store x/y as percentages (0–100) relative to the printable area,
 * and width/height relative to a 240×300 preview platen reference box.
 */
export async function composeSurfaceCanvas(
  layers: DesignLayer[],
  targetCanvas?: HTMLCanvasElement,
  options: ComposeOptions = {}
): Promise<HTMLCanvasElement> {
  const width = options.width ?? 1024;
  const height = options.height ?? 1280;
  const canvas = targetCanvas ?? document.createElement('canvas');

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.clearRect(0, 0, width, height);
  if (!options.transparent && options.backgroundColor) {
    ctx.fillStyle = options.backgroundColor;
    ctx.fillRect(0, 0, width, height);
  }

  const visibleLayers = [...layers]
    .filter((l) => l.isVisible)
    .sort((a, b) => a.zIndex - b.zIndex);

  // Reference preview platen dimensions matching the 2D studio canvas
  const refW = 240;
  const refH = 300;
  const scaleX = width / refW;
  const scaleY = height / refH;

  // Preload image layers in parallel
  const loadedImages = new Map<string, HTMLImageElement>();
  await Promise.all(
    visibleLayers
      .filter((l) => l.type === 'image' && l.content)
      .map(async (layer) => {
        const img = await loadImageCached(layer.content);
        if (img) loadedImages.set(layer.id, img);
      })
  );

  for (const layer of visibleLayers) {
    const cx = (layer.x / 100) * width;
    const cy = (layer.y / 100) * height;
    const drawW = layer.width * (layer.scale || 1) * scaleX;
    const drawH = layer.height * (layer.scale || 1) * scaleY;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(((layer.rotation || 0) * Math.PI) / 180);
    ctx.globalAlpha = Math.max(0, Math.min(1, (layer.opacity ?? 100) / 100));

    if (layer.type === 'image') {
      const img = loadedImages.get(layer.id);
      if (img) {
        const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
        const boxAspect = drawW / Math.max(1, drawH);
        let rw = drawW;
        let rh = drawH;
        if (imgAspect > boxAspect) {
          rh = drawW / imgAspect;
        } else {
          rw = drawH * imgAspect;
        }
        ctx.drawImage(img, -rw / 2, -rh / 2, rw, rh);
      }
    } else if (layer.type === 'text') {
      const fontSize = Math.max(10, (layer.fontSize || 16) * scaleX);
      const fontFamily = layer.fontFamily || 'Plus Jakarta Sans';
      ctx.font = `700 ${fontSize}px "${fontFamily}", "Inter", sans-serif`;
      ctx.fillStyle = layer.color || '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const text = layer.content || '';
      const tracking = (layer.letterSpacing || 0) * scaleX;

      if (tracking > 0.1 && text.length > 1) {
        // Manual letter-spacing for broad browser compatibility
        const chars = Array.from(text);
        const widths = chars.map((ch) => ctx.measureText(ch).width);
        const total = widths.reduce((sum, w) => sum + w, 0) + tracking * (chars.length - 1);
        let cursor = -total / 2;
        chars.forEach((ch, idx) => {
          const w = widths[idx];
          ctx.fillText(ch, cursor + w / 2, 0);
          cursor += w + tracking;
        });
      } else {
        ctx.fillText(text, 0, 0);
      }
    }

    ctx.restore();
  }

  return canvas;
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
