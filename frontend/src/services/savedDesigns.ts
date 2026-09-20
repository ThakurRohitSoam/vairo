/**
 * savedDesigns.ts
 *
 * Lightweight localStorage adapter for saved customer designs.
 *
 * Designed as a drop-in swap point: when the Django REST API is ready,
 * replace the localStorage read/write in each function with an API call.
 * The callers (SavedDesignsView, CustomerApp) will not need to change.
 */

import { SavedDesign } from '../types';

const STORAGE_KEY = 'vairo_saved_designs';
const LEGACY_STORAGE_KEY = 'customcraft_saved_designs';

/**
 * Read the full list of saved designs from localStorage.
 * Seeds from INITIAL_SAVED_DESIGNS on first run so new users see examples.
 * Returns [] on any parse error.
 */
export function listDesigns(): SavedDesign[] {
  try {
    let raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      raw = localStorage.getItem(LEGACY_STORAGE_KEY);
    }
    if (raw === null) {
      return [];
    }
    return JSON.parse(raw) as SavedDesign[];
  } catch {
    return [];
  }
}

/**
 * Persist a new design (prepend so latest appears first).
 * If a design with the same id already exists it is replaced in-place.
 */
export function saveDesign(design: SavedDesign): void {
  const current = listDesigns();
  const idx = current.findIndex(d => d.id === design.id);
  let updated: SavedDesign[];
  if (idx >= 0) {
    updated = current.map(d => (d.id === design.id ? design : d));
  } else {
    updated = [design, ...current];
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
}

/**
 * Remove a design by id.
 */
export function deleteDesign(id: string): void {
  const current = listDesigns();
  const updated = current.filter(d => d.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
}
