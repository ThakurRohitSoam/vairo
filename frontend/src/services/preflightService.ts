import { PreflightCheckResult } from '../types';

export function validateArtwork(
  imageWidthPx: number,
  imageHeightPx: number,
  printWidthInches: number = 12.0,
  printHeightInches: number = 16.0,
  hasHighChromaRGB: boolean = false,
  overlapsRestrictedBounds: boolean = false
): PreflightCheckResult {
  const calculatedDpiX = imageWidthPx / Math.max(printWidthInches, 0.1);
  const calculatedDpiY = imageHeightPx / Math.max(printHeightInches, 0.1);
  const minDpi = Math.floor(Math.min(calculatedDpiX, calculatedDpiY));

  const errors: string[] = [];
  const warnings: string[] = [];
  let status: 'PASSED' | 'WARNING' | 'FAILED' = 'PASSED';

  if (minDpi < 150) {
    status = 'FAILED';
    errors.push(`Critical resolution failure: ${minDpi} DPI is below factory threshold (150 DPI minimum).`);
  } else if (minDpi < 300) {
    status = 'WARNING';
    warnings.push(`Moderate quality warning: ${minDpi} DPI may print slightly pixelated. 300 DPI recommended.`);
  }

  if (hasHighChromaRGB) {
    warnings.push('Artwork contains neon/out-of-gamut RGB tones that will shift during CMYK conversion.');
  }

  if (overlapsRestrictedBounds) {
    status = 'FAILED';
    errors.push('Artwork crosses collar, seam, or zipper stitching boundaries.');
  }

  return {
    dpi: minDpi,
    isDpiValid: minDpi >= 300,
    cmykGamutWarning: hasHighChromaRGB,
    seamBoundaryOverlap: overlapsRestrictedBounds,
    status,
    errors,
    warnings,
    recommendedUpscale: minDpi < 300,
  };
}
