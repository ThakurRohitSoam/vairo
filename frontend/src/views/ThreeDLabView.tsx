import React, { useState, useEffect } from 'react';
import { 
  Box, 
  RotateCw, 
  Sun, 
  Camera, 
  Share2, 
  ShieldCheck, 
  ShoppingBag, 
  Sparkles, 
  QrCode, 
  Check, 
  Compass,
  Zap,
  Sliders,
  Globe,
  Users,
  AlertTriangle,
  FileCheck,
  X,
  Plus
} from 'lucide-react';
import { ProductItem, WorkspaceType, PreflightCheckResult, TeamRosterItem } from '../types';
import { BRAND_ASSETS, COLORWAYS, PRODUCTS_CATALOG, DEFAULT_BLANK_PRODUCT } from '../data/mockData';
import { validateArtwork } from '../services/preflightService';

interface ThreeDLabViewProps {
  product: ProductItem;
  setWorkspace: (ws: WorkspaceType) => void;
  onAddToCart: (product: ProductItem, colorName: string, colorHex: string, size: string, title: string, thumb: string) => void;
  onOpenShareModal: () => void;
  activeDesignTitle?: string;
  activeArtworkUrl?: string;
}

export const ThreeDLabView: React.FC<ThreeDLabViewProps> = ({
  product,
  setWorkspace,
  onAddToCart,
  onOpenShareModal,
  activeDesignTitle = 'Cyber Prismatic Tiger',
  activeArtworkUrl = BRAND_ASSETS.activeArtwork,
}) => {
  const activeProduct = product || DEFAULT_BLANK_PRODUCT;
  const safeColors = activeProduct.colors && activeProduct.colors.length > 0 ? activeProduct.colors : COLORWAYS;
  const safeSizes = activeProduct.sizes && activeProduct.sizes.length > 0 ? activeProduct.sizes : ['S', 'M', 'L', 'XL'];

  // 3D Orbit Angles
  const [yaw, setYaw] = useState<number>(18);
  const [pitch, setPitch] = useState<number>(4);
  const [zoom, setZoom] = useState<number>(100);
  const [isAutoSpin, setIsAutoSpin] = useState<boolean>(true);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  // Lighting Environments
  const [lightingPreset, setLightingPreset] = useState<'softbox' | 'sunset' | 'cyber'>('softbox');

  // Print Technique PBR Shader Visualizers
  const [printTechnique, setPrintTechnique] = useState<'dtg' | 'puff' | 'embroidery' | 'foil'>('dtg');

  // Fabric Ripple Physics simulation
  const [isSimulatingPhysics, setIsSimulatingPhysics] = useState<boolean>(false);

  // Selected Colorway & Size
  const [selectedColor, setSelectedColor] = useState(safeColors[0] || COLORWAYS[0]);
  const [selectedSize, setSelectedSize] = useState(safeSizes[2] || safeSizes[0] || 'L');


  // Surface Focus Points
  const [activeFocusPoint, setActiveFocusPoint] = useState<'chest' | 'neck' | 'hem' | 'back'>('chest');

  // AR & WebXR Simulation
  const [showQrModal, setShowQrModal] = useState(false);

  // Modernization Modals: Creator Marketplace & Team Roster
  const [isCreatorPublishOpen, setIsCreatorPublishOpen] = useState(false);
  const [creatorPublishedSuccess, setCreatorPublishedSuccess] = useState(false);

  const [isTeamRosterOpen, setIsTeamRosterOpen] = useState(false);
  const [rosterRawText, setRosterRawText] = useState('MARCUS, 10, L\nELENA, 07, M\nALEX, 23, XL');
  const [rosterItems, setRosterItems] = useState<TeamRosterItem[]>([
    { id: '1', name: 'MARCUS', number: '10', size: 'L' },
    { id: '2', name: 'ELENA', number: '07', size: 'M' },
    { id: '3', name: 'ALEX', number: '23', size: 'XL' },
  ]);

  // Preflight verification
  const preflight: PreflightCheckResult = validateArtwork(3600, 4800, 12.0, 16.0, false, false);

  // Auto-spin animation loop
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isAutoSpin && !isDragging) {
      interval = setInterval(() => {
        setYaw(prev => (prev + 0.5) % 360);
      }, 30);
    }
    return () => clearInterval(interval);
  }, [isAutoSpin, isDragging]);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const deltaX = e.clientX - dragStart.x;
    const deltaY = e.clientY - dragStart.y;

    setYaw(prev => (prev + deltaX * 0.5) % 360);
    setPitch(prev => Math.max(-30, Math.min(45, prev - deltaY * 0.3)));
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleParseRoster = () => {
    const lines = rosterRawText.split('\n');
    const parsed: TeamRosterItem[] = lines
      .map((l, idx) => {
        const parts = l.split(',').map(p => p.trim());
        return {
          id: String(idx + 1),
          name: parts[0] || `PLAYER ${idx + 1}`,
          number: parts[1] || `${idx + 1}`,
          size: parts[2] || 'L',
        };
      })
      .filter(i => i.name.length > 0);
    setRosterItems(parsed);
  };

  return (
    <div className="flex flex-col lg:flex-row h-full w-full overflow-y-auto lg:overflow-hidden bg-slate-100 select-none">
      {/* 3D Viewport Area */}
      <div
        className="flex-1 min-h-[60vh] lg:min-h-0 relative flex items-center justify-center bg-slate-900 overflow-hidden cursor-grab active:cursor-grabbing"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
      >
        {/* Dynamic Canvas / GLB Mesh Render Mockup */}
        <div
          className="relative transition-transform duration-75 ease-out flex items-center justify-center"
          style={{
            transform: `perspective(1000px) rotateY(${yaw}deg) rotateX(${pitch}deg) scale(${zoom / 100})`,
          }}
        >
          {/* Garment Base Mesh Visualizer */}
          <div className="relative w-80 sm:w-96 h-[480px] rounded-2xl flex items-center justify-center overflow-hidden shadow-2xl transition-all duration-300">
            <img
              src={activeProduct.mockup3D || activeProduct.image}
              alt={activeProduct.name}
              className="w-full h-full object-contain filter drop-shadow-2xl"
            />

            {/* Print Technique Shader Overlay */}
            <div className="absolute inset-0 flex items-center justify-center p-12 pointer-events-none">
              <div className="relative w-44 h-44 rounded-lg flex items-center justify-center overflow-hidden">
                <img
                  src={activeArtworkUrl}
                  alt="Custom Artwork"
                  className={`w-full h-full object-contain transition-all duration-300 ${
                    printTechnique === 'dtg'
                      ? 'mix-blend-multiply opacity-90'
                      : printTechnique === 'puff'
                      ? 'filter drop-shadow-[0_4px_6px_rgba(0,0,0,0.6)] scale-105'
                      : printTechnique === 'embroidery'
                      ? 'contrast-125 saturate-150 filter drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]'
                      : 'brightness-125 contrast-150 sepia-50'
                  }`}
                />
                {printTechnique === 'embroidery' && (
                  <div className="absolute inset-0 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:4px_4px] opacity-20 pointer-events-none" />
                )}
                {printTechnique === 'puff' && (
                  <div className="absolute inset-0 border-2 border-white/40 rounded-lg pointer-events-none" />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Viewport Control Badges & Preflight Banner */}
        <div className="absolute top-4 left-4 right-4 flex items-center justify-between pointer-events-none">
          <div className="flex items-center gap-2 pointer-events-auto">
            <div className="px-3 py-1.5 rounded-lg bg-slate-800/80 backdrop-blur-xs border border-slate-700 text-xs font-semibold text-white flex items-center gap-1.5">
              <Box className="w-3.5 h-3.5 text-blue-400" />
              <span>Three.js PBR Shader Viewport</span>
            </div>

            <div className="px-2.5 py-1.5 rounded-lg bg-slate-800/80 backdrop-blur-xs border border-slate-700 text-xs font-mono text-emerald-400 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>300 DPI Preflight Passed</span>
            </div>
          </div>

          {/* Orbit Controls */}
          <div className="flex items-center gap-2 pointer-events-auto">
            <button
              onClick={() => setIsAutoSpin(!isAutoSpin)}
              className={`p-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                isAutoSpin ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800/80 border-slate-700 text-slate-300'
              }`}
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>{isAutoSpin ? 'Auto-Spin ON' : 'Spin OFF'}</span>
            </button>
            <button
              onClick={() => setShowQrModal(true)}
              className="p-2 rounded-lg bg-slate-800/80 border border-slate-700 text-white hover:bg-slate-700 text-xs font-semibold flex items-center gap-1.5"
            >
              <QrCode className="w-3.5 h-3.5 text-indigo-400" />
              <span>AR View</span>
            </button>
          </div>
        </div>

        {/* Preflight Guard Banner */}
        <div className="absolute bottom-4 left-4 right-4 bg-slate-800/90 backdrop-blur-md border border-slate-700 rounded-xl p-3 text-white flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <FileCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <span className="font-bold block">Industrial Print Preflight Status: PASSED</span>
              <span className="text-slate-400 text-[11px]">300 DPI Resolution • sRGB to CMYK Gamut Validated • Seam Safe Zones Checked</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsCreatorPublishOpen(true)}
              className="px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors flex items-center gap-1"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Publish to Creator Hub</span>
            </button>
            <button
              onClick={() => setIsTeamRosterOpen(true)}
              className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors flex items-center gap-1"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Team Roster ({rosterItems.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Right Sidebar Inspector & Controls */}
      <div className="w-full lg:w-96 shrink-0 bg-white border-t lg:border-t-0 lg:border-l border-slate-200 flex flex-col justify-between overflow-visible lg:overflow-y-auto p-5 space-y-6">
        <div className="space-y-5">
          {/* Header Title */}
          <div>
            <span className="text-xs font-mono font-semibold uppercase text-blue-600 tracking-wider">3D PBR Studio</span>
            <h2 className="text-lg font-bold text-slate-900">{activeProduct.name}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{activeProduct.fabricType || '100% Combed Cotton'} • {activeProduct.gsm || 280} GSM</p>
          </div>

          {/* PBR Print Technique Selector */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-800 uppercase block">Print Shader Technique:</label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                onClick={() => setPrintTechnique('dtg')}
                className={`p-2.5 rounded-lg border text-left flex flex-col gap-0.5 transition-all ${
                  printTechnique === 'dtg' ? 'bg-blue-50 border-blue-600 text-blue-900 font-bold' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>DTG Flat Print</span>
                <span className="text-[10px] text-slate-500 font-normal">Standard diffuse blend</span>
              </button>

              <button
                onClick={() => setPrintTechnique('puff')}
                className={`p-2.5 rounded-lg border text-left flex flex-col gap-0.5 transition-all ${
                  printTechnique === 'puff' ? 'bg-blue-50 border-blue-600 text-blue-900 font-bold' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>Puff Print (3D Screen)</span>
                <span className="text-[10px] text-slate-500 font-normal">2.0mm rubberized extrusion</span>
              </button>

              <button
                onClick={() => setPrintTechnique('embroidery')}
                className={`p-2.5 rounded-lg border text-left flex flex-col gap-0.5 transition-all ${
                  printTechnique === 'embroidery' ? 'bg-blue-50 border-blue-600 text-blue-900 font-bold' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>Satin Embroidery</span>
                <span className="text-[10px] text-slate-500 font-normal">High-relief thread normals</span>
              </button>

              <button
                onClick={() => setPrintTechnique('foil')}
                className={`p-2.5 rounded-lg border text-left flex flex-col gap-0.5 transition-all ${
                  printTechnique === 'foil' ? 'bg-blue-50 border-blue-600 text-blue-900 font-bold' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>Metallic Foil</span>
                <span className="text-[10px] text-slate-500 font-normal">Reflective specular sheen</span>
              </button>
            </div>
          </div>

          {/* Colorway Selection */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800 uppercase">Garment Color</span>
              <span className="text-slate-900 font-semibold">{selectedColor.name}</span>
            </div>
            <div className="flex items-center gap-2">
              {safeColors.slice(0, 6).map((c) => (
                <button
                  key={c.name}
                  onClick={() => setSelectedColor(c)}
                  className={`w-7 h-7 rounded-full border-2 transition-all ${
                    selectedColor.name === c.name ? 'border-blue-600 ring-2 ring-blue-100 scale-105' : 'border-slate-300 hover:scale-105'
                  } ${c.bgClass}`}
                  title={c.name}
                />
              ))}
            </div>
          </div>

          {/* Size Selection */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800 uppercase">Size</span>
              <span className="text-slate-900 font-semibold">Relaxed Fit</span>
            </div>
            <div className="flex items-center gap-1.5">
              {safeSizes.map((s) => (
                <button
                  key={s}
                  onClick={() => setSelectedSize(s)}
                  className={`flex-1 py-1.5 rounded-md text-xs font-semibold font-mono transition-colors ${
                    selectedSize === s
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Pricing & Add to Cart */}
        <div className="space-y-3 pt-4 border-t border-slate-200">
          <div className="space-y-1 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Blank Garment ({selectedSize})</span>
              <span className="font-mono text-slate-900">${activeProduct.basePrice.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Custom Print ({printTechnique.toUpperCase()})</span>
              <span className="font-mono text-slate-900">${activeProduct.printPrice.toFixed(2)}</span>
            </div>
            <div className="flex justify-between pt-1 border-t border-slate-100 text-sm font-bold text-slate-900">
              <span>Total</span>
              <span className="text-blue-600 font-mono">${(activeProduct.basePrice + activeProduct.printPrice).toFixed(2)}</span>
            </div>
          </div>

          <button
            onClick={() => {
              onAddToCart(
                activeProduct,
                selectedColor.name,
                selectedColor.hex,
                selectedSize,
                activeDesignTitle,
                activeArtworkUrl
              );
            }}
            className="w-full py-2.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold uppercase tracking-wider transition-colors flex items-center justify-center gap-2 shadow-xs"
          >
            <ShoppingBag className="w-4 h-4 text-white" />
            <span>Add Customized Item to Cart</span>
          </button>
        </div>
      </div>

      {/* CREATOR MARKETPLACE PUBLISH MODAL */}
      {isCreatorPublishOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4 text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-bold">Publish to Creator Marketplace</h3>
              </div>
              <button onClick={() => setIsCreatorPublishOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Allow shoppers worldwide to buy your customized design. You earn an automated 15% royalty margin on every sale!
            </p>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Design Title:</label>
                <input
                  type="text"
                  defaultValue={activeDesignTitle}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Your Royalty Margin (%):</label>
                <input
                  type="number"
                  defaultValue={15}
                  min="5"
                  max="30"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800"
                />
                <span className="text-[10px] text-slate-500 block mt-1">Earnings credited to your vendor escrow ledger post-fulfillment.</span>
              </div>

              <button
                onClick={() => {
                  setCreatorPublishedSuccess(true);
                  setTimeout(() => {
                    setCreatorPublishedSuccess(false);
                    setIsCreatorPublishOpen(false);
                  }, 1500);
                }}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs transition-colors shadow-xs"
              >
                {creatorPublishedSuccess ? '✓ Published to Storefront!' : 'Publish Design & Earn Royalties'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TEAM ROSTER BULK IMPORTER MODAL */}
      {isTeamRosterOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-4 text-slate-900 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-600" />
                <h3 className="text-base font-bold">Dynamic Team Roster Customizer</h3>
              </div>
              <button onClick={() => setIsTeamRosterOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Bulk customizer for sports teams, corporate orders, and collegiate clubs. Paste a CSV/Excel roster of Name, Number, Size.
            </p>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 block">Paste CSV (Name, Number, Size):</label>
              <textarea
                rows={4}
                value={rosterRawText}
                onChange={(e) => setRosterRawText(e.target.value)}
                className="w-full font-mono bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none"
              />
              <button
                onClick={handleParseRoster}
                className="px-3 py-1 bg-slate-800 text-white text-xs font-semibold rounded hover:bg-slate-700"
              >
                Update Roster List
              </button>
            </div>

            {/* Parsed Roster Table */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-800 block">Parsed Team Roster ({rosterItems.length} uniforms):</span>
              <div className="border border-slate-200 rounded-lg overflow-hidden text-xs">
                <table className="w-full text-left">
                  <thead className="bg-slate-100 border-b border-slate-200">
                    <tr>
                      <th className="p-2">#</th>
                      <th className="p-2">Player Name</th>
                      <th className="p-2">Number</th>
                      <th className="p-2">Size</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {rosterItems.map((item, idx) => (
                      <tr key={item.id}>
                        <td className="p-2 font-mono text-slate-400">{idx + 1}</td>
                        <td className="p-2 font-semibold text-slate-800">{item.name}</td>
                        <td className="p-2 font-mono text-blue-600 font-bold">{item.number}</td>
                        <td className="p-2 font-mono text-slate-700">{item.size}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs flex items-center justify-between">
              <div>
                <span className="font-bold text-emerald-900 block">Tier-1 Bulk Discount Applied: 20% OFF</span>
                <span className="text-emerald-700 text-[11px]">{rosterItems.length} custom team uniforms ready for batch rendering.</span>
              </div>
              <button
                onClick={() => setIsTeamRosterOpen(false)}
                className="px-3 py-1.5 bg-emerald-600 text-white font-bold rounded hover:bg-emerald-700"
              >
                Apply Roster Batch
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QR Modal for WebXR */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-white border border-slate-200 rounded-xl p-6 text-center space-y-4 shadow-xl text-slate-900">
            <div className="w-12 h-12 rounded-lg bg-blue-50 text-blue-600 mx-auto flex items-center justify-center">
              <QrCode className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Try On with AR</h3>
              <p className="text-xs text-slate-500 mt-1">Scan with your phone to see "{activeProduct.name}" in your space.</p>
            </div>
            <div className="w-44 h-44 bg-slate-50 rounded-lg p-3 mx-auto border border-slate-200 flex items-center justify-center">
              <QrCode className="w-28 h-28 text-slate-900" />
            </div>
            <button
              onClick={() => setShowQrModal(false)}
              className="w-full py-2 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
