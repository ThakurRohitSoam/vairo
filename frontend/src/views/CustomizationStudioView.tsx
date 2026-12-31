import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Box,
  Camera,
  Check,
  Copy,
  Crosshair,
  Download,
  Eye,
  EyeOff,
  Grid,
  Layers,
  Lock,
  Palette,
  Redo2,
  RotateCcw,
  RotateCw,
  Save,
  ShoppingBag,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import { ProductItem, DesignLayer, WorkspaceType } from '../types';
import { COLORWAYS, DEFAULT_BLANK_PRODUCT } from '../data/mockData';
import { assetApi, designApi } from '../services/api';
import {
  ProductScene3D,
  ProductScene3DHandle,
  LightingPreset,
} from '../components/three/ProductScene3D';
import {
  GarmentMaterialType,
  PrintTechniqueType,
  resolveModelManifest,
} from '../components/three/productModels';
import { composeSurfaceCanvas, downloadDataUrl } from '../components/three/designComposer';

type DesignSurfacesState = Record<string, DesignLayer[]>;

interface CustomizationStudioViewProps {
  product: ProductItem;
  setWorkspace: (ws: WorkspaceType) => void;
  onAddToCart: (
    product: ProductItem,
    selectedColor: string,
    selectedHex: string,
    selectedSize: string,
    designTitle: string,
    thumbnail: string
  ) => void;
  onOpenPrintReadyModal: () => void;
  onSelectProduct: (product: ProductItem) => void;
  designSurfaces: DesignSurfacesState;
  onChangeDesignSurfaces: React.Dispatch<React.SetStateAction<DesignSurfacesState>>;
  frontCanvas: HTMLCanvasElement | null;
  backCanvas: HTMLCanvasElement | null;
  textureRevision: number;
  selectedColorHex: string;
  onChangeColorHex: (hex: string) => void;
  selectedMaterial: GarmentMaterialType;
  onChangeMaterial: (mat: GarmentMaterialType) => void;
  selectedPrintTechnique: PrintTechniqueType;
  onChangePrintTechnique: (tech: PrintTechniqueType) => void;
  activeDesignTitle: string;
  onChangeDesignTitle: (title: string) => void;
  onDesignSaved?: () => void;
}

type DragMode = 'move' | 'resize' | 'rotate';

interface DragState {
  mode: DragMode;
  layerId: string;
  startX: number;
  startY: number;
  origX: number;
  origY: number;
  origW: number;
  origH: number;
  origRot: number;
  centerX: number;
  centerY: number;
  rectW: number;
  rectH: number;
}

const FONT_OPTIONS = [
  'Plus Jakarta Sans',
  'Inter',
  'JetBrains Mono',
  'Georgia',
  'Impact',
];

const MAX_HISTORY = 30;

export const CustomizationStudioView: React.FC<CustomizationStudioViewProps> = ({
  product,
  setWorkspace,
  onAddToCart,
  designSurfaces,
  onChangeDesignSurfaces,
  frontCanvas,
  backCanvas,
  textureRevision,
  selectedColorHex,
  onChangeColorHex,
  selectedMaterial,
  onChangeMaterial,
  selectedPrintTechnique,
  onChangePrintTechnique,
  activeDesignTitle,
  onChangeDesignTitle,
  onDesignSaved,
}) => {
  const activeProduct = product || DEFAULT_BLANK_PRODUCT;
  const manifest = resolveModelManifest(activeProduct);
  const safeColors =
    activeProduct.colors && activeProduct.colors.length > 0 ? activeProduct.colors : COLORWAYS;
  const safeSizes =
    activeProduct.sizes && activeProduct.sizes.length > 0 ? activeProduct.sizes : ['S', 'M', 'L', 'XL'];

  const [selectedSurface, setSelectedSurface] = useState<'Front' | 'Back'>('Front');
  const [selectedSize, setSelectedSize] = useState<string>(safeSizes[2] || safeSizes[0] || 'L');
  const [viewMode, setViewMode] = useState<'split' | '2d' | '3d'>('split');
  const [mobilePanel, setMobilePanel] = useState<'add' | 'layers' | 'style' | 'export' | null>('add');
  const [lightingPreset] = useState<LightingPreset>('studio');
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [showSafeArea, setShowSafeArea] = useState<boolean>(true);

  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(
    () => (designSurfaces.Front && designSurfaces.Front[0]?.id) || null
  );

  // Undo / Redo stacks
  const [past, setPast] = useState<DesignSurfacesState[]>([]);
  const [future, setFuture] = useState<DesignSurfacesState[]>([]);

  // Status feedback (replaces window.alert)
  const [statusNotice, setStatusNotice] = useState<{ tone: 'ok' | 'err' | 'info'; text: string } | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isUploading, setIsUploading] = useState<boolean>(false);

  const sceneRef = useRef<ProductScene3DHandle | null>(null);
  const platenRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const snapshotBeforeDragRef = useRef<DesignSurfacesState | null>(null);

  const layers = designSurfaces[selectedSurface] || [];
  const selectedLayer = layers.find((l) => l.id === selectedLayerId) || null;
  const selectedColorObj =
    safeColors.find((c) => c.hex.toLowerCase() === selectedColorHex.toLowerCase()) || safeColors[0];

  const notify = useCallback((text: string, tone: 'ok' | 'err' | 'info' = 'ok') => {
    setStatusNotice({ text, tone });
    window.setTimeout(() => {
      setStatusNotice((curr) => (curr?.text === text ? null : curr));
    }, 3200);
  }, []);

  // Switch 3D camera automatically when flipping Front/Back
  const handleSelectSurface = (surface: 'Front' | 'Back') => {
    setSelectedSurface(surface);
    const nextLayers = designSurfaces[surface] || [];
    setSelectedLayerId(nextLayers[0]?.id || null);
    sceneRef.current?.setCameraPreset(surface === 'Back' ? 'back' : 'front');
  };

  // Commit change with undo history
  const commitSurfaces = useCallback(
    (updater: (prev: DesignSurfacesState) => DesignSurfacesState) => {
      onChangeDesignSurfaces((prev) => {
        const next = updater(prev);
        setPast((h) => [...h.slice(-(MAX_HISTORY - 1)), prev]);
        setFuture([]);
        return next;
      });
    },
    [onChangeDesignSurfaces]
  );

  const updateLayer = (layerId: string, patch: Partial<DesignLayer>, skipHistory = false) => {
    const apply = (prev: DesignSurfacesState): DesignSurfacesState => ({
      ...prev,
      [selectedSurface]: (prev[selectedSurface] || []).map((l) =>
        l.id === layerId ? { ...l, ...patch } : l
      ),
    });
    if (skipHistory) {
      onChangeDesignSurfaces(apply);
    } else {
      commitSurfaces(apply);
    }
  };

  const handleUndo = useCallback(() => {
    setPast((prevPast) => {
      if (prevPast.length === 0) return prevPast;
      const previous = prevPast[prevPast.length - 1];
      setFuture((f) => [designSurfaces, ...f.slice(0, MAX_HISTORY - 1)]);
      onChangeDesignSurfaces(previous);
      return prevPast.slice(0, -1);
    });
  }, [designSurfaces, onChangeDesignSurfaces]);

  const handleRedo = useCallback(() => {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture;
      const next = prevFuture[0];
      setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), designSurfaces]);
      onChangeDesignSurfaces(next);
      return prevFuture.slice(1);
    });
  }, [designSurfaces, onChangeDesignSurfaces]);

  const handleResetSurface = () => {
    commitSurfaces((prev) => ({
      ...prev,
      [selectedSurface]: [],
    }));
    setSelectedLayerId(null);
    notify(`Cleared all layers on ${selectedSurface}.`, 'info');
  };

  // Keyboard shortcuts for Undo / Redo / Delete
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  // Direct pointer interaction (mouse + touch) on 2D platen
  const beginDrag = (e: React.PointerEvent, layer: DesignLayer, mode: DragMode) => {
    e.stopPropagation();
    setSelectedLayerId(layer.id);
    if (layer.isLocked || !platenRef.current) return;

    const rect = platenRef.current.getBoundingClientRect();
    const centerX = rect.left + (layer.x / 100) * rect.width;
    const centerY = rect.top + (layer.y / 100) * rect.height;

    snapshotBeforeDragRef.current = designSurfaces;
    dragRef.current = {
      mode,
      layerId: layer.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: layer.x,
      origY: layer.y,
      origW: layer.width,
      origH: layer.height,
      origRot: layer.rotation || 0,
      centerX,
      centerY,
      rectW: rect.width,
      rectH: rect.height,
    };

    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    e.preventDefault();

    if (d.mode === 'move') {
      const dxPct = ((e.clientX - d.startX) / Math.max(1, d.rectW)) * 100;
      const dyPct = ((e.clientY - d.startY) / Math.max(1, d.rectH)) * 100;
      updateLayer(
        d.layerId,
        {
          x: Math.max(8, Math.min(92, d.origX + dxPct)),
          y: Math.max(8, Math.min(92, d.origY + dyPct)),
        },
        true
      );
    } else if (d.mode === 'resize') {
      const dx = e.clientX - d.startX;
      const dy = e.clientY - d.startY;
      const delta = (dx + dy) * 0.85;
      const nextSize = Math.max(40, Math.min(300, d.origW + delta));
      const ratio = d.origH / Math.max(1, d.origW);
      updateLayer(
        d.layerId,
        {
          width: nextSize,
          height: Math.max(24, nextSize * ratio),
        },
        true
      );
    } else if (d.mode === 'rotate') {
      const startAngle = Math.atan2(d.startY - d.centerY, d.startX - d.centerX);
      const currAngle = Math.atan2(e.clientY - d.centerY, e.clientX - d.centerX);
      const deg = Math.round((d.origRot + ((currAngle - startAngle) * 180) / Math.PI + 360) % 360);
      updateLayer(d.layerId, { rotation: deg }, true);
    }
  };

  const endDrag = () => {
    if (dragRef.current && snapshotBeforeDragRef.current) {
      const before = snapshotBeforeDragRef.current;
      setPast((h) => [...h.slice(-(MAX_HISTORY - 1)), before]);
      setFuture([]);
    }
    dragRef.current = null;
    snapshotBeforeDragRef.current = null;
  };

  // Add image layer (instant preview + optional Django upload)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const localUrl = URL.createObjectURL(file);
    const newId = `layer-img-${Date.now()}`;
    const newLayer: DesignLayer = {
      id: newId,
      type: 'image',
      name: file.name.replace(/\.[^.]+$/, '').slice(0, 22),
      content: localUrl,
      x: 50,
      y: 44,
      width: 160,
      height: 160,
      rotation: 0,
      scale: 1,
      opacity: 100,
      isVisible: true,
      isLocked: false,
      zIndex: layers.length + 1,
    };

    commitSurfaces((prev) => ({
      ...prev,
      [selectedSurface]: [...(prev[selectedSurface] || []), newLayer],
    }));
    setSelectedLayerId(newId);
    notify(`Added "${newLayer.name}" to ${selectedSurface}.`, 'ok');

    // Best-effort sync to Django asset storage if authenticated & reachable
    setIsUploading(true);
    try {
      const uploaded = await assetApi.directUpload(file, 'CUSTOMER_UPLOAD');
      if (uploaded?.download_url) {
        updateLayer(newId, { content: uploaded.download_url }, true);
      }
    } catch {
      // Keep local blob URL silently for instant preview when Django is offline
    } finally {
      setIsUploading(false);
    }
  };

  const handleAddText = () => {
    const newId = `layer-txt-${Date.now()}`;
    const isLightGarment = ['#ffffff', '#f8fafc', '#f5f5f4', '#e5e7eb', '#d7ccc8'].includes(
      selectedColorHex.toLowerCase()
    );
    const newLayer: DesignLayer = {
      id: newId,
      type: 'text',
      name: 'Custom Text',
      content: 'YOUR TEXT',
      x: 50,
      y: 55,
      width: 180,
      height: 40,
      rotation: 0,
      scale: 1,
      opacity: 100,
      color: isLightGarment ? '#0f172a' : '#ffffff',
      fontSize: 20,
      fontFamily: 'Plus Jakarta Sans',
      letterSpacing: 2,
      isVisible: true,
      isLocked: false,
      zIndex: layers.length + 1,
    };
    commitSurfaces((prev) => ({
      ...prev,
      [selectedSurface]: [...(prev[selectedSurface] || []), newLayer],
    }));
    setSelectedLayerId(newId);
  };

  const handleDuplicateLayer = (layer: DesignLayer) => {
    const copy: DesignLayer = {
      ...layer,
      id: `layer-${Date.now()}`,
      name: `${layer.name} copy`,
      x: Math.min(86, layer.x + 5),
      y: Math.min(86, layer.y + 5),
      zIndex: layers.length + 1,
    };
    commitSurfaces((prev) => ({
      ...prev,
      [selectedSurface]: [...(prev[selectedSurface] || []), copy],
    }));
    setSelectedLayerId(copy.id);
  };

  const handleDeleteLayer = (layerId: string) => {
    commitSurfaces((prev) => ({
      ...prev,
      [selectedSurface]: (prev[selectedSurface] || []).filter((l) => l.id !== layerId),
    }));
    if (selectedLayerId === layerId) setSelectedLayerId(null);
  };

  const handleReorderLayer = (layerId: string, dir: 'up' | 'down') => {
    commitSurfaces((prev) => {
      const sorted = [...(prev[selectedSurface] || [])].sort((a, b) => a.zIndex - b.zIndex);
      const idx = sorted.findIndex((l) => l.id === layerId);
      if (idx === -1) return prev;
      const swapIdx = dir === 'up' ? idx + 1 : idx - 1;
      if (swapIdx < 0 || swapIdx >= sorted.length) return prev;
      [sorted[idx], sorted[swapIdx]] = [sorted[swapIdx], sorted[idx]];
      return {
        ...prev,
        [selectedSurface]: sorted.map((l, i) => ({ ...l, zIndex: i + 1 })),
      };
    });
  };

  const handleCenterSelected = () => {
    if (!selectedLayer) return;
    updateLayer(selectedLayer.id, { x: 50, y: 46, rotation: 0 });
  };

  // Save design to Django backend
  const handleSaveDesign = async () => {
    setIsSaving(true);
    try {
      const mockupThumb = sceneRef.current?.captureSnapshot() || undefined;
      await designApi.createDesign({
        name: activeDesignTitle || `${activeProduct.name} Custom`,
        product_id: activeProduct.id,
        thumbnail_url: mockupThumb,
        metadata: {
          colorHex: selectedColorHex,
          colorName: selectedColorObj?.name,
          material: selectedMaterial,
          printTechnique: selectedPrintTechnique,
          size: selectedSize,
          surfaces: designSurfaces,
        },
        surfaces_data: Object.entries(designSurfaces).map(([surfaceName, surfaceLayers]) => ({
          surface_identifier: surfaceName.toLowerCase(),
          layers: surfaceLayers,
        })),
      });
      onDesignSaved?.();
      notify('Design saved to your account.', 'ok');
    } catch (err: any) {
      notify(err?.message || 'Sign in with Django running to save designs.', 'err');
    } finally {
      setIsSaving(false);
    }
  };

  // Export transparent print artwork PNG (2048×2560)
  const handleExportPrintPng = async () => {
    const outCanvas = await composeSurfaceCanvas(layers, undefined, {
      width: 2048,
      height: 2560,
      transparent: true,
    });
    const slug = (activeDesignTitle || 'vairo-design').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadDataUrl(outCanvas.toDataURL('image/png'), `${slug}-${selectedSurface.toLowerCase()}-print.png`);
    notify(`Exported ${selectedSurface} print PNG (2048×2560).`, 'ok');
  };

  // Export 3D mockup PNG snapshot
  const handleExportMockupPng = () => {
    const dataUrl = sceneRef.current?.captureSnapshot();
    if (!dataUrl) {
      notify('Switch to Split or 3D view to capture a mockup snapshot.', 'info');
      return;
    }
    const slug = (activeDesignTitle || 'vairo-design').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadDataUrl(dataUrl, `${slug}-3d-mockup.png`);
    notify('Exported 3D mockup PNG.', 'ok');
  };

  const handleAddToCartClick = () => {
    const snap = sceneRef.current?.captureSnapshot();
    onAddToCart(
      activeProduct,
      selectedColorObj?.name || 'Custom',
      selectedColorHex,
      selectedSize,
      activeDesignTitle || 'Custom Design',
      snap || activeProduct.image
    );
  };

  const sortedLayers = [...layers].sort((a, b) => a.zIndex - b.zIndex);
  const totalPrice = activeProduct.basePrice + activeProduct.printPrice;

  const panelContent = (activeTab: 'add' | 'layers' | 'style' | 'export') => {
    if (activeTab === 'add') {
      return (
        <div className="space-y-4">
          <div>
            <label className="block text-[11px] font-medium uppercase tracking-wider text-on-surface-variant mb-1.5">
              Design Title
            </label>
            <input
              type="text"
              value={activeDesignTitle}
              onChange={(e) => onChangeDesignTitle(e.target.value)}
              placeholder="Name your design"
              className="w-full h-10 px-3 rounded-lg bg-surface-container-low border border-surface-container-high text-xs text-on-surface"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="min-h-[44px] flex items-center justify-center gap-2 rounded-lg border border-surface-container-high bg-surface hover:bg-surface-container-low text-xs font-medium text-on-surface cursor-pointer transition-colors">
              <Upload className="w-4 h-4 text-primary" />
              <span>{isUploading ? 'Uploading...' : 'Upload Art'}</span>
              <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
            </label>

            <button
              type="button"
              onClick={handleAddText}
              className="min-h-[44px] flex items-center justify-center gap-2 rounded-lg border border-surface-container-high bg-surface hover:bg-surface-container-low text-xs font-medium text-on-surface transition-colors"
            >
              <Type className="w-4 h-4 text-primary" />
              <span>Add Text</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setWorkspace('ai-studio')}
            className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-xs font-medium text-primary transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            <span>Generate with AI Studio</span>
          </button>

          {selectedLayer && (
            <div className="pt-3 border-t border-surface-container space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-on-surface truncate">
                  {selectedLayer.name}
                </span>
                <button
                  type="button"
                  onClick={handleCenterSelected}
                  className="text-[11px] font-medium text-primary hover:underline inline-flex items-center gap-1"
                >
                  <Crosshair className="w-3 h-3" />
                  Center
                </button>
              </div>

              {selectedLayer.type === 'text' && (
                <div className="space-y-2.5">
                  <input
                    type="text"
                    value={selectedLayer.content}
                    onChange={(e) => updateLayer(selectedLayer.id, { content: e.target.value })}
                    className="w-full h-9 px-2.5 rounded-lg border border-surface-container-high bg-surface text-xs"
                    aria-label="Text content"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      aria-label="Font family"
                      value={selectedLayer.fontFamily || 'Plus Jakarta Sans'}
                      onChange={(e) => updateLayer(selectedLayer.id, { fontFamily: e.target.value })}
                      className="h-9 rounded-lg border border-surface-container-high bg-surface px-2 text-xs"
                    >
                      {FONT_OPTIONS.map((f) => (
                        <option key={f} value={f}>{f}</option>
                      ))}
                    </select>
                    <input
                      type="color"
                      aria-label="Text color"
                      value={selectedLayer.color || '#ffffff'}
                      onChange={(e) => updateLayer(selectedLayer.id, { color: e.target.value })}
                      className="w-full h-9 rounded-lg border border-surface-container-high bg-surface p-0.5 cursor-pointer"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-on-surface-variant">
                    <label className="space-y-1">
                      <span>Font size ({selectedLayer.fontSize || 18}px)</span>
                      <input
                        type="range"
                        min={10}
                        max={48}
                        value={selectedLayer.fontSize || 18}
                        onChange={(e) => updateLayer(selectedLayer.id, { fontSize: Number(e.target.value) })}
                        className="w-full accent-primary"
                      />
                    </label>
                    <label className="space-y-1">
                      <span>Spacing ({selectedLayer.letterSpacing || 0}px)</span>
                      <input
                        type="range"
                        min={0}
                        max={14}
                        value={selectedLayer.letterSpacing || 0}
                        onChange={(e) => updateLayer(selectedLayer.id, { letterSpacing: Number(e.target.value) })}
                        className="w-full accent-primary"
                      />
                    </label>
                  </div>
                </div>
              )}

              <div className="space-y-2.5 text-[11px] text-on-surface-variant">
                <label className="block space-y-1">
                  <span className="flex justify-between tabular-nums">
                    <span>Scale</span>
                    <span>{Math.round(selectedLayer.width)} px</span>
                  </span>
                  <input
                    type="range"
                    min={40}
                    max={280}
                    value={selectedLayer.width}
                    onChange={(e) => {
                      const nextW = Number(e.target.value);
                      const ratio = selectedLayer.height / Math.max(1, selectedLayer.width);
                      updateLayer(selectedLayer.id, { width: nextW, height: Math.max(24, nextW * ratio) });
                    }}
                    className="w-full accent-primary"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="flex justify-between tabular-nums">
                    <span>Rotation</span>
                    <span>{Math.round(selectedLayer.rotation)}°</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    value={selectedLayer.rotation}
                    onChange={(e) => updateLayer(selectedLayer.id, { rotation: Number(e.target.value) })}
                    className="w-full accent-primary"
                  />
                </label>

                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      updateLayer(selectedLayer.id, { rotation: (selectedLayer.rotation + 270) % 360 })
                    }
                    className="py-1.5 rounded-md border border-surface-container-high bg-surface hover:bg-surface-container-low text-on-surface"
                  >
                    −90°
                  </button>
                  <button
                    type="button"
                    onClick={() => updateLayer(selectedLayer.id, { rotation: 0 })}
                    className="py-1.5 rounded-md border border-surface-container-high bg-surface hover:bg-surface-container-low text-on-surface"
                  >
                    0°
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateLayer(selectedLayer.id, { rotation: (selectedLayer.rotation + 90) % 360 })
                    }
                    className="py-1.5 rounded-md border border-surface-container-high bg-surface hover:bg-surface-container-low text-on-surface"
                  >
                    +90°
                  </button>
                </div>

                <label className="block space-y-1">
                  <span className="flex justify-between tabular-nums">
                    <span>Opacity</span>
                    <span>{selectedLayer.opacity}%</span>
                  </span>
                  <input
                    type="range"
                    min={15}
                    max={100}
                    value={selectedLayer.opacity}
                    onChange={(e) => updateLayer(selectedLayer.id, { opacity: Number(e.target.value) })}
                    className="w-full accent-primary"
                  />
                </label>
              </div>
            </div>
          )}
        </div>
      );
    }

    if (activeTab === 'layers') {
      return (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-on-surface-variant">
            <span>{selectedSurface} Layers ({sortedLayers.length})</span>
            {sortedLayers.length > 0 && (
              <button
                type="button"
                onClick={handleResetSurface}
                className="text-red-600 hover:underline normal-case font-medium"
              >
                Clear surface
              </button>
            )}
          </div>
          {sortedLayers.length === 0 ? (
            <p className="text-xs text-on-surface-variant py-6 text-center border border-dashed border-surface-container-high rounded-xl">
              No layers on {selectedSurface}. Upload artwork or add text to begin.
            </p>
          ) : (
            <div className="space-y-1.5">
              {[...sortedLayers].reverse().map((layer) => {
                const active = layer.id === selectedLayerId;
                return (
                  <div
                    key={layer.id}
                    onClick={() => setSelectedLayerId(layer.id)}
                    className={`p-2 rounded-lg border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      active
                        ? 'bg-blue-50 border-primary text-on-surface'
                        : 'bg-surface border-surface-container-high text-on-surface-variant hover:bg-surface-container-low'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {layer.type === 'image' ? (
                        <img
                          src={layer.content}
                          alt={layer.name}
                          className="w-7 h-7 rounded object-cover border border-surface-container-high shrink-0 bg-surface-container"
                        />
                      ) : (
                        <div className="w-7 h-7 rounded bg-surface-container flex items-center justify-center text-xs font-bold shrink-0">
                          T
                        </div>
                      )}
                      <span className="text-xs font-medium truncate text-on-surface">{layer.name}</span>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); handleReorderLayer(layer.id, 'up'); }}
                        className="p-1 hover:text-on-surface"
                        aria-label="Bring layer forward"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); handleReorderLayer(layer.id, 'down'); }}
                        className="p-1 hover:text-on-surface"
                        aria-label="Send layer backward"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateLayer(layer.id, { isVisible: !layer.isVisible });
                        }}
                        className="p-1 hover:text-on-surface"
                        aria-label={layer.isVisible ? 'Hide layer' : 'Show layer'}
                      >
                        {layer.isVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-red-500" />}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateLayer(layer.id, { isLocked: !layer.isLocked });
                        }}
                        className="p-1 hover:text-on-surface"
                        aria-label={layer.isLocked ? 'Unlock layer' : 'Lock layer'}
                      >
                        {layer.isLocked ? <Lock className="w-3.5 h-3.5 text-amber-600" /> : <Unlock className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); handleDuplicateLayer(layer); }}
                        className="p-1 hover:text-on-surface"
                        aria-label="Duplicate layer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); handleDeleteLayer(layer.id); }}
                        className="p-1 hover:text-red-600"
                        aria-label="Delete layer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    if (activeTab === 'style') {
      return (
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-on-surface-variant uppercase text-[11px] tracking-wider">Color</span>
              <span className="text-on-surface font-medium">{selectedColorObj?.name || selectedColorHex}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {safeColors.map((c) => {
                const active = c.hex.toLowerCase() === selectedColorHex.toLowerCase();
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => onChangeColorHex(c.hex)}
                    title={c.name}
                    aria-label={`Select color ${c.name}`}
                    className={`w-8 h-8 rounded-full border transition-transform ${
                      active ? 'border-primary ring-2 ring-primary/35 scale-110' : 'border-slate-300'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-[11px] uppercase tracking-wider text-on-surface-variant font-medium">
              Material
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {(['cotton', 'fleece', 'canvas', 'polyester', 'ceramic'] as GarmentMaterialType[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onChangeMaterial(m)}
                  className={`min-h-[38px] rounded-lg border text-xs font-medium capitalize transition-colors ${
                    selectedMaterial === m
                      ? 'bg-primary text-white border-primary'
                      : 'bg-surface border-surface-container-high text-on-surface hover:bg-surface-container-low'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-[11px] uppercase tracking-wider text-on-surface-variant font-medium">
              Print finish
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {(['dtg', 'puff', 'embroidery', 'foil'] as PrintTechniqueType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => onChangePrintTechnique(t)}
                  className={`min-h-[38px] rounded-lg border text-xs font-medium uppercase transition-colors ${
                    selectedPrintTechnique === t
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-surface border-surface-container-high text-on-surface hover:bg-surface-container-low'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-[11px] uppercase tracking-wider text-on-surface-variant font-medium">
              Size
            </span>
            <div className="flex flex-wrap gap-1.5">
              {safeSizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSelectedSize(s)}
                  className={`min-h-[38px] min-w-[42px] px-2.5 rounded-lg border font-mono text-xs font-medium transition-colors ${
                    selectedSize === s
                      ? 'bg-primary text-white border-primary'
                      : 'bg-surface border-surface-container-high text-on-surface hover:bg-surface-container-low'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={handleSaveDesign}
          disabled={isSaving}
          className="w-full min-h-[44px] rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{isSaving ? 'Saving...' : 'Save Design to Account'}</span>
        </button>
        <button
          type="button"
          onClick={handleExportPrintPng}
          className="w-full min-h-[44px] rounded-lg border border-surface-container-high bg-surface hover:bg-surface-container-low text-on-surface text-xs font-medium flex items-center justify-center gap-2 transition-colors"
        >
          <Download className="w-4 h-4 text-primary" />
          <span>Export {selectedSurface} Print PNG</span>
        </button>
        <button
          type="button"
          onClick={handleExportMockupPng}
          className="w-full min-h-[44px] rounded-lg border border-surface-container-high bg-surface hover:bg-surface-container-low text-on-surface text-xs font-medium flex items-center justify-center gap-2 transition-colors"
        >
          <Camera className="w-4 h-4 text-primary" />
          <span>Export 3D Mockup PNG</span>
        </button>
        <button
          type="button"
          onClick={() => setWorkspace('3d-lab')}
          className="w-full min-h-[44px] rounded-lg border border-surface-container-high bg-surface hover:bg-surface-container-low text-on-surface text-xs font-medium flex items-center justify-center gap-2 transition-colors"
        >
          <Box className="w-4 h-4 text-primary" />
          <span>Open Fullscreen 3D Lab</span>
        </button>
      </div>
    );
  };

  return (
    <div
      className="flex flex-col h-full w-full bg-surface-container-low overflow-hidden"
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      {/* Top Studio Toolbar */}
      <div className="shrink-0 h-13 px-3 sm:px-5 bg-surface border-b border-surface-container-high flex items-center justify-between gap-2 overflow-x-auto">
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center bg-surface-container p-0.5 rounded-lg">
            {(['Front', 'Back'] as const).map((surf) => (
              <button
                key={surf}
                type="button"
                onClick={() => handleSelectSurface(surf)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  selectedSurface === surf
                    ? 'bg-primary text-white'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {surf}
              </button>
            ))}
          </div>

          <div className="h-5 w-px bg-surface-container-high hidden sm:block" />

          <button
            type="button"
            onClick={handleUndo}
            disabled={past.length === 0}
            className="p-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container disabled:opacity-35 transition-colors"
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={future.length === 0}
            className="p-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container disabled:opacity-35 transition-colors"
            title="Redo (Ctrl+Shift+Z)"
            aria-label="Redo"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowGrid((g) => !g)}
            className={`hidden sm:inline-flex p-2 rounded-lg transition-colors ${
              showGrid ? 'bg-blue-50 text-primary' : 'text-on-surface-variant hover:text-on-surface'
            }`}
            title="Toggle grid"
            aria-label="Toggle alignment grid"
          >
            <Grid className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowSafeArea((s) => !s)}
            className={`hidden sm:inline-flex p-2 rounded-lg transition-colors ${
              showSafeArea ? 'bg-blue-50 text-primary' : 'text-on-surface-variant hover:text-on-surface'
            }`}
            title="Toggle print safe area"
            aria-label="Toggle print safe zone"
          >
            <Crosshair className="w-4 h-4" />
          </button>
        </div>

        {/* Center view switcher (Split / 2D / 3D) */}
        <div className="flex items-center bg-surface-container p-0.5 rounded-lg shrink-0">
          {(
            [
              { id: '2d', label: '2D' },
              { id: 'split', label: 'Split' },
              { id: '3d', label: '3D' },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setViewMode(mode.id)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                viewMode === mode.id
                  ? 'bg-surface text-on-surface shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleSaveDesign}
            disabled={isSaving}
            className="hidden sm:inline-flex h-9 px-3 rounded-lg border border-surface-container-high bg-surface hover:bg-surface-container-low text-xs font-medium text-on-surface items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5 text-primary" />
            <span>{isSaving ? 'Saving' : 'Save'}</span>
          </button>
          <button
            type="button"
            onClick={handleAddToCartClick}
            className="h-9 px-3.5 rounded-lg bg-primary hover:bg-primary-container text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span className="tabular-nums">${totalPrice.toFixed(2)}</span>
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* Desktop Left Sidebar Controls */}
        <aside className="hidden lg:flex w-72 shrink-0 flex-col bg-surface border-r border-surface-container-high overflow-y-auto p-4 space-y-6">
          {panelContent('add')}
          <div className="pt-4 border-t border-surface-container">{panelContent('layers')}</div>
          <div className="pt-4 border-t border-surface-container">{panelContent('style')}</div>
          <div className="pt-4 border-t border-surface-container">{panelContent('export')}</div>
        </aside>

        {/* Central Stage: 2D Interactive Platen + Live 3D WebGL Preview */}
        <div className="flex-1 grid min-w-0 min-h-0 overflow-hidden"
          style={{
            gridTemplateColumns:
              viewMode === 'split'
                ? 'repeat(auto-fit, minmax(290px, 1fr))'
                : '1fr',
          }}
        >
          {/* 2D Artwork Platen */}
          {(viewMode === '2d' || viewMode === 'split') && (
            <div className="relative flex flex-col items-center justify-center p-4 sm:p-6 bg-slate-100 border-b lg:border-b-0 lg:border-r border-surface-container-high min-h-[260px] overflow-hidden">
              <span className="absolute top-3 left-3 text-[11px] font-mono text-slate-500">
                {selectedSurface} · {manifest.printAreaLabel}
              </span>

              <div
                ref={platenRef}
                onPointerDown={() => setSelectedLayerId(null)}
                className="relative w-full max-w-[300px] aspect-[4/5] rounded-xl overflow-visible shadow-sm border border-slate-300 select-none"
                style={{
                  backgroundColor: selectedColorHex,
                  touchAction: 'none',
                }}
              >
                {showGrid && (
                  <div
                    className="pointer-events-none absolute inset-0 opacity-20 rounded-xl"
                    style={{
                      backgroundImage: 'radial-gradient(circle, #94a3b8 1px, transparent 1px)',
                      backgroundSize: '20px 20px',
                    }}
                  />
                )}

                {showSafeArea && (
                  <div className="pointer-events-none absolute inset-3 border border-dashed border-blue-400/75 rounded-lg" />
                )}

                {sortedLayers
                  .filter((l) => l.isVisible)
                  .map((layer) => {
                    const isSelected = layer.id === selectedLayerId;
                    return (
                      <div
                        key={layer.id}
                        onPointerDown={(e) => beginDrag(e, layer, 'move')}
                        style={{
                          left: `${layer.x}%`,
                          top: `${layer.y}%`,
                          width: `${layer.width}px`,
                          height: `${layer.height}px`,
                          transform: `translate(-50%, -50%) rotate(${layer.rotation || 0}deg)`,
                          opacity: (layer.opacity ?? 100) / 100,
                          zIndex: layer.zIndex,
                          touchAction: 'none',
                        }}
                        className={`absolute flex items-center justify-center ${
                          layer.isLocked ? 'cursor-not-allowed' : 'cursor-move'
                        } ${isSelected ? 'ring-2 ring-primary' : ''}`}
                      >
                        {layer.type === 'image' ? (
                          <img
                            src={layer.content}
                            alt={layer.name}
                            draggable={false}
                            className="w-full h-full object-contain pointer-events-none"
                          />
                        ) : (
                          <span
                            className="w-full text-center font-bold leading-tight pointer-events-none whitespace-pre-wrap"
                            style={{
                              color: layer.color || '#ffffff',
                              fontSize: `${layer.fontSize || 18}px`,
                              fontFamily: layer.fontFamily || 'Plus Jakarta Sans',
                              letterSpacing: `${layer.letterSpacing || 0}px`,
                            }}
                          >
                            {layer.content}
                          </span>
                        )}

                        {isSelected && !layer.isLocked && (
                          <>
                            <button
                              type="button"
                              aria-label="Rotate layer"
                              onPointerDown={(e) => beginDrag(e, layer, 'rotate')}
                              className="absolute -top-7 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center shadow cursor-grab active:cursor-grabbing"
                              style={{ touchAction: 'none' }}
                            >
                              <RotateCw className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              aria-label="Resize layer"
                              onPointerDown={(e) => beginDrag(e, layer, 'resize')}
                              className="absolute -bottom-2.5 -right-2.5 w-5 h-5 rounded-full bg-primary border-2 border-white shadow cursor-nwse-resize"
                              style={{ touchAction: 'none' }}
                            />
                          </>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* Live 3D WebGL Preview */}
          {(viewMode === '3d' || viewMode === 'split') && (
            <div className="relative bg-[#eef2f6] min-h-[260px] overflow-hidden">
              <ProductScene3D
                ref={sceneRef}
                product={activeProduct}
                colorHex={selectedColorHex}
                materialType={selectedMaterial}
                printTechnique={selectedPrintTechnique}
                lightingPreset={lightingPreset}
                frontCanvas={frontCanvas}
                backCanvas={backCanvas}
                textureRevision={textureRevision}
              />
              <span className="pointer-events-none absolute top-3 left-3 text-[11px] font-mono text-slate-600">
                Live 3D Preview · Drag to rotate
              </span>
              <button
                type="button"
                onClick={() => sceneRef.current?.setCameraPreset('reset')}
                className="absolute top-2.5 right-2.5 p-2 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                title="Reset 3D view"
                aria-label="Reset 3D camera"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Inline status toast */}
        {statusNotice && (
          <div
            role="status"
            className={`absolute top-4 right-4 z-40 px-3.5 py-2 rounded-lg text-xs font-medium shadow-lg flex items-center gap-2 ${
              statusNotice.tone === 'err'
                ? 'bg-red-700 text-white'
                : statusNotice.tone === 'info'
                  ? 'bg-slate-800 text-white'
                  : 'bg-emerald-700 text-white'
            }`}
          >
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span>{statusNotice.text}</span>
          </div>
        )}
      </div>

      {/* Mobile Collapsible Bottom Tool Dock */}
      <div className="lg:hidden shrink-0 bg-surface border-t border-surface-container-high">
        {mobilePanel && (
          <div className="max-h-60 overflow-y-auto p-4 border-b border-surface-container">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
                {mobilePanel}
              </span>
              <button
                type="button"
                onClick={() => setMobilePanel(null)}
                className="p-1 text-on-surface-variant"
                aria-label="Close panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {panelContent(mobilePanel)}
          </div>
        )}
        <div className="grid grid-cols-4">
          {(
            [
              { id: 'add', label: 'Add', icon: Upload },
              { id: 'layers', label: 'Layers', icon: Layers },
              { id: 'style', label: 'Style', icon: Palette },
              { id: 'export', label: 'Export', icon: Download },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = mobilePanel === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMobilePanel(active ? null : tab.id)}
                className={`min-h-[52px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                  active ? 'text-primary bg-blue-50/70' : 'text-on-surface-variant'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
