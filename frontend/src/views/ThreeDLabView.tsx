import React, { useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Info,
  Layers,
  RotateCcw,
  RotateCw,
  Share2,
  ShoppingBag,
  Users,
  X,
  Upload,
} from 'lucide-react';
import { ProductItem, WorkspaceType, TeamRosterItem } from '../types';
import { BRAND_ASSETS, COLORWAYS, DEFAULT_BLANK_PRODUCT } from '../data/mockData';
import {
  ProductScene3D,
  ProductScene3DHandle,
  LightingPreset,
  CameraPreset,
} from '../components/three/ProductScene3D';
import {
  GarmentMaterialType,
  PrintTechniqueType,
  PRODUCT_MODEL_MANIFEST,
  resolveModelManifest,
} from '../components/three/productModels';
import { downloadDataUrl } from '../components/three/designComposer';

interface ThreeDLabViewProps {
  product: ProductItem;
  setWorkspace: (ws: WorkspaceType) => void;
  onAddToCart: (
    product: ProductItem,
    colorName: string,
    colorHex: string,
    size: string,
    title: string,
    thumb: string
  ) => void;
  onOpenShareModal: () => void;
  activeDesignTitle?: string;
  activeArtworkUrl?: string;
  /** Optional live canvases lifted from Design Studio */
  frontCanvas?: HTMLCanvasElement | null;
  backCanvas?: HTMLCanvasElement | null;
  textureRevision?: number;
  selectedColorHex?: string;
  onChangeColorHex?: (hex: string) => void;
  selectedMaterial?: GarmentMaterialType;
  onChangeMaterial?: (mat: GarmentMaterialType) => void;
  selectedPrintTechnique?: PrintTechniqueType;
  onChangePrintTechnique?: (tech: PrintTechniqueType) => void;
}

export const ThreeDLabView: React.FC<ThreeDLabViewProps> = ({
  product,
  setWorkspace,
  onAddToCart,
  onOpenShareModal,
  activeDesignTitle = 'Custom Artwork',
  activeArtworkUrl = BRAND_ASSETS.activeArtwork,
  frontCanvas = null,
  backCanvas = null,
  textureRevision = 0,
  selectedColorHex,
  onChangeColorHex,
  selectedMaterial,
  onChangeMaterial,
  selectedPrintTechnique,
  onChangePrintTechnique,
}) => {
  const activeProduct = product || DEFAULT_BLANK_PRODUCT;
  const manifest = resolveModelManifest(activeProduct);
  const safeColors =
    activeProduct.colors && activeProduct.colors.length > 0 ? activeProduct.colors : COLORWAYS;
  const safeSizes =
    activeProduct.sizes && activeProduct.sizes.length > 0 ? activeProduct.sizes : ['S', 'M', 'L', 'XL'];

  const sceneRef = useRef<ProductScene3DHandle | null>(null);

  const [localColorHex, setLocalColorHex] = useState(safeColors[0]?.hex || '#111827');
  const [localMaterial, setLocalMaterial] = useState<GarmentMaterialType>(manifest.defaultMaterial);
  const [localTechnique, setLocalTechnique] = useState<PrintTechniqueType>('dtg');
  const [selectedSize, setSelectedSize] = useState(safeSizes[2] || safeSizes[0] || 'L');

  const colorHex = selectedColorHex ?? localColorHex;
  const materialType = selectedMaterial ?? localMaterial;
  const printTechnique = selectedPrintTechnique ?? localTechnique;

  const setColorHex = (hex: string) => {
    setLocalColorHex(hex);
    onChangeColorHex?.(hex);
  };
  const setMaterialType = (m: GarmentMaterialType) => {
    setLocalMaterial(m);
    onChangeMaterial?.(m);
  };
  const setPrintTechnique = (t: PrintTechniqueType) => {
    setLocalTechnique(t);
    onChangePrintTechnique?.(t);
  };

  const selectedColorObj =
    safeColors.find((c) => c.hex.toLowerCase() === colorHex.toLowerCase()) || safeColors[0];

  const [lightingPreset, setLightingPreset] = useState<LightingPreset>('studio');
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [dockOpen, setDockOpen] = useState<boolean>(true);
  const [dockTab, setDockTab] = useState<'style' | 'camera' | 'lighting'>('style');
  const [modelInfo, setModelInfo] = useState<{
    source: 'glb' | 'procedural';
    modelPath: string;
    label: string;
  }>({ source: 'procedural', modelPath: manifest.glbPath, label: manifest.label });
  const [showModelsDrawer, setShowModelsDrawer] = useState<boolean>(false);
  const [showRosterModal, setShowRosterModal] = useState<boolean>(false);
  const [rosterItems, setRosterItems] = useState<TeamRosterItem[]>([
    { id: 'r1', name: 'PLAYER ONE', number: '10', size: 'L' },
    { id: 'r2', name: 'CAPTAIN', number: '07', size: 'M' },
  ]);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSnapshot = () => {
    const dataUrl = sceneRef.current?.captureSnapshot();
    if (!dataUrl) {
      setNotice('Could not capture snapshot on this device.');
      return;
    }
    const slug = activeProduct.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadDataUrl(dataUrl, `${slug}-3d-preview.png`);
    setNotice('3D snapshot downloaded as PNG.');
    setTimeout(() => setNotice(null), 2600);
  };

  const handleAddToCart = () => {
    const snap = sceneRef.current?.captureSnapshot();
    onAddToCart(
      activeProduct,
      selectedColorObj?.name || 'Custom',
      colorHex,
      selectedSize,
      activeDesignTitle,
      snap || activeArtworkUrl || activeProduct.image
    );
  };

  const handleRosterCsv = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const lines = String(reader.result || '')
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      const parsed: TeamRosterItem[] = lines.slice(1).map((line, i) => {
        const [name = 'PLAYER', number = String(i + 1), size = 'L'] = line.split(',').map((s) => s.trim());
        return { id: `csv-${i}-${Date.now()}`, name, number, size };
      });
      if (parsed.length > 0) setRosterItems(parsed);
    };
    reader.readAsText(file);
  };

  const cameraButtons: { id: CameraPreset; label: string }[] = [
    { id: 'front', label: 'Front' },
    { id: 'back', label: 'Back' },
    { id: 'side', label: 'Side' },
    { id: 'three-quarter', label: '3/4' },
    { id: 'reset', label: 'Reset' },
  ];

  const isDarkStage = lightingPreset === 'darkroom';

  return (
    <div
      className={`relative flex-1 flex flex-col w-full h-full overflow-hidden ${
        isDarkStage ? 'bg-slate-900 text-white' : 'bg-[#eef2f6] text-slate-900'
      }`}
    >
      {/* Full-viewport 3D WebGL stage */}
      <div className="flex-1 relative min-h-0">
        <ProductScene3D
          ref={sceneRef}
          product={activeProduct}
          colorHex={colorHex}
          materialType={materialType}
          printTechnique={printTechnique}
          lightingPreset={lightingPreset}
          autoRotate={autoRotate}
          frontCanvas={frontCanvas}
          backCanvas={backCanvas}
          textureRevision={textureRevision}
          fallbackArtworkUrl={activeArtworkUrl}
          onModelLoaded={setModelInfo}
        />

        {/* Minimal corner product readout (unboxed typography, zero backdrop-filter) */}
        <div className="pointer-events-none absolute top-4 left-4 right-4 flex items-start justify-between gap-4">
          <div className="pointer-events-auto max-w-xs">
            <h1
              className={`text-sm sm:text-base font-display font-semibold tracking-tight ${
                isDarkStage ? 'text-white' : 'text-slate-900'
              }`}
            >
              {activeProduct.name}
            </h1>
            <p
              className={`text-[11px] font-mono ${
                isDarkStage ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              {modelInfo.source === 'glb' ? 'Loaded GLB model' : 'Built-in 3D model'} · Drag to orbit
            </p>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowModelsDrawer(true)}
              className={`min-h-[38px] px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                isDarkStage
                  ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
              title="3D GLB model status"
            >
              <Info className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Models</span>
            </button>
            <button
              type="button"
              onClick={handleSnapshot}
              className={`min-h-[38px] px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                isDarkStage
                  ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
              aria-label="Export 3D snapshot PNG"
            >
              <Camera className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Snapshot</span>
            </button>
            <button
              type="button"
              onClick={onOpenShareModal}
              className={`min-h-[38px] px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                isDarkStage
                  ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
              aria-label="Share 3D preview"
            >
              <Share2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {notice && (
          <div className="absolute top-16 right-4 bg-slate-900 text-white text-xs px-3 py-2 rounded-lg shadow-lg">
            {notice}
          </div>
        )}
      </div>

      {/* Collapsible Bottom Control Dock — solid surface, zero mid-screen occlusion */}
      <div
        className={`shrink-0 border-t ${
          isDarkStage
            ? 'bg-slate-950 border-slate-800 text-slate-200'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        <div className="px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1 overflow-x-auto">
            {(['style', 'camera', 'lighting'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setDockTab(tab);
                  setDockOpen(true);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize whitespace-nowrap transition-colors ${
                  dockOpen && dockTab === tab
                    ? 'bg-primary text-white'
                    : isDarkStage
                      ? 'text-slate-400 hover:text-white hover:bg-slate-900'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {tab}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowRosterModal(true)}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                isDarkStage
                  ? 'text-slate-400 hover:text-white hover:bg-slate-900'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Team CSV</span>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setWorkspace('customization-studio')}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                isDarkStage
                  ? 'border-slate-700 text-slate-200 hover:bg-slate-900'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Edit artwork</span>
            </button>
            <button
              type="button"
              onClick={handleAddToCart}
              className="min-h-[38px] px-3.5 py-2 rounded-lg bg-primary hover:bg-primary-container text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="tabular-nums">
                Add · ${(activeProduct.basePrice + activeProduct.printPrice).toFixed(2)}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setDockOpen((prev) => !prev)}
              className={`p-2 rounded-lg border transition-colors ${
                isDarkStage
                  ? 'border-slate-800 text-slate-400 hover:text-white'
                  : 'border-slate-200 text-slate-600 hover:text-slate-900'
              }`}
              aria-label={dockOpen ? 'Collapse 3D controls' : 'Expand 3D controls'}
            >
              {dockOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {dockOpen && (
          <div
            className={`px-4 pb-4 pt-2 border-t flex flex-wrap items-center gap-x-6 gap-y-3 text-xs ${
              isDarkStage ? 'border-slate-800/80' : 'border-slate-100'
            }`}
          >
            {dockTab === 'style' && (
              <>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] uppercase tracking-wider text-slate-500">Color</span>
                  <div className="flex items-center gap-1.5">
                    {safeColors.slice(0, 7).map((c) => {
                      const active = c.hex.toLowerCase() === colorHex.toLowerCase();
                      return (
                        <button
                          key={c.name}
                          type="button"
                          onClick={() => setColorHex(c.hex)}
                          title={c.name}
                          aria-label={`Color ${c.name}`}
                          className={`w-6 h-6 rounded-full border transition-transform ${
                            active
                              ? 'border-primary ring-2 ring-primary/40 scale-110'
                              : 'border-slate-300'
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[11px] uppercase tracking-wider text-slate-500">Material</span>
                  <select
                    aria-label="Garment material"
                    value={materialType}
                    onChange={(e) => setMaterialType(e.target.value as GarmentMaterialType)}
                    className={`h-8 rounded-md border px-2 text-xs font-medium ${
                      isDarkStage
                        ? 'bg-slate-900 border-slate-700 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  >
                    <option value="cotton">Cotton</option>
                    <option value="fleece">Fleece</option>
                    <option value="canvas">Canvas</option>
                    <option value="polyester">Polyester</option>
                    <option value="ceramic">Ceramic</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[11px] uppercase tracking-wider text-slate-500">Finish</span>
                  <div className="flex items-center gap-1">
                    {(['dtg', 'puff', 'embroidery', 'foil'] as PrintTechniqueType[]).map((tech) => (
                      <button
                        key={tech}
                        type="button"
                        onClick={() => setPrintTechnique(tech)}
                        className={`px-2.5 py-1 rounded-md border text-xs font-medium uppercase transition-colors ${
                          printTechnique === tech
                            ? 'bg-primary text-white border-primary'
                            : isDarkStage
                              ? 'border-slate-700 text-slate-300 hover:bg-slate-900'
                              : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {tech}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] uppercase tracking-wider text-slate-500">Size</span>
                  {safeSizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSelectedSize(s)}
                      className={`px-2 py-1 rounded-md border font-mono text-xs transition-colors ${
                        selectedSize === s
                          ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900'
                          : isDarkStage
                            ? 'border-slate-700 text-slate-300 hover:bg-slate-900'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </>
            )}

            {dockTab === 'camera' && (
              <>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {cameraButtons.map((btn) => (
                    <button
                      key={btn.id}
                      type="button"
                      onClick={() => sceneRef.current?.setCameraPreset(btn.id)}
                      className={`px-3 py-1.5 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                        isDarkStage
                          ? 'border-slate-700 text-slate-200 hover:bg-slate-900'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {btn.id === 'reset' && <RotateCcw className="w-3.5 h-3.5" />}
                      <span>{btn.label}</span>
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setAutoRotate((prev) => !prev)}
                  className={`px-3 py-1.5 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                    autoRotate
                      ? 'bg-primary text-white border-primary'
                      : isDarkStage
                        ? 'border-slate-700 text-slate-200 hover:bg-slate-900'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>{autoRotate ? 'Spinning' : 'Auto-rotate'}</span>
                </button>
              </>
            )}

            {dockTab === 'lighting' && (
              <div className="flex items-center gap-2 flex-wrap">
                {(
                  [
                    { id: 'studio', label: 'Soft Studio' },
                    { id: 'warm', label: 'Warm Daylight' },
                    { id: 'darkroom', label: 'Darkroom Rim' },
                  ] as const
                ).map((env) => (
                  <button
                    key={env.id}
                    type="button"
                    onClick={() => setLightingPreset(env.id)}
                    className={`px-3 py-1.5 rounded-md border text-xs font-medium transition-colors ${
                      lightingPreset === env.id
                        ? 'bg-primary text-white border-primary'
                        : isDarkStage
                          ? 'border-slate-700 text-slate-200 hover:bg-slate-900'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {env.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* GLB Models Info Modal */}
      {showModelsDrawer && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white text-slate-900 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-display font-semibold">3D Model Files (GLB)</h2>
              <button
                type="button"
                onClick={() => setShowModelsDrawer(false)}
                className="p-1 text-slate-400 hover:text-slate-900"
                aria-label="Close model info"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              The viewer automatically checks for real <code className="font-mono">.glb</code> assets under{' '}
              <code className="font-mono">frontend/public/models/</code> and falls back to built-in multi-part 3D studio models when missing.
            </p>
            <div className="divide-y divide-slate-100 text-xs">
              {PRODUCT_MODEL_MANIFEST.map((m) => (
                <div key={m.productId} className="py-2.5 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">{m.label}</span>
                    <code className="font-mono text-[11px] text-primary">{m.glbPath}</code>
                  </div>
                  <p className="text-slate-500">{m.notes}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Team Roster CSV Modal */}
      {showRosterModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white text-slate-900 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-display font-semibold">Team Roster CSV</h2>
              <button
                type="button"
                onClick={() => setShowRosterModal(false)}
                className="p-1 text-slate-400 hover:text-slate-900"
                aria-label="Close team roster modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <label className="flex items-center justify-center gap-2 border border-dashed border-slate-300 rounded-xl p-4 text-xs font-medium text-slate-700 hover:border-primary cursor-pointer">
              <Upload className="w-4 h-4 text-primary" />
              <span>Upload CSV (name, number, size)</span>
              <input type="file" accept=".csv,text/csv" onChange={handleRosterCsv} className="hidden" />
            </label>
            <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 text-xs">
              {rosterItems.map((r) => (
                <div key={r.id} className="py-2 flex items-center justify-between font-mono">
                  <span>{r.name}</span>
                  <span>#{r.number} · {r.size}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
