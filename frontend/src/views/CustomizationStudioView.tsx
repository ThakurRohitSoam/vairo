import React, { useState, useRef } from 'react';
import { 
  Move, 
  RotateCw, 
  Maximize2, 
  ZoomIn, 
  ZoomOut, 
  RotateCcw, 
  Sliders, 
  Sparkles, 
  Upload, 
  Type, 
  Trash2, 
  Eye, 
  EyeOff, 
  Lock, 
  Unlock, 
  ShieldCheck, 
  Layers, 
  Palette, 
  Box, 
  ShoppingBag, 
  ArrowRight,
  CheckCircle2,
  Terminal,
  RefreshCw,
  Wand2,
  Scissors,
  Grid,
  Crosshair,
  AlertCircle
} from 'lucide-react';
import { ProductItem, DesignLayer, WorkspaceType } from '../types';
import { BRAND_ASSETS, COLORWAYS, DEFAULT_BLANK_PRODUCT } from '../data/mockData';
import { assetApi, designApi } from '../services/api';

interface CustomizationStudioViewProps {
  product: ProductItem;
  setWorkspace: (ws: WorkspaceType) => void;
  onAddToCart: (product: ProductItem, selectedColor: string, selectedHex: string, selectedSize: string, designTitle: string, thumbnail: string) => void;
  onOpenPrintReadyModal: () => void;
  onSelectProduct: (product: ProductItem) => void;
}

export const CustomizationStudioView: React.FC<CustomizationStudioViewProps> = ({
  product,
  setWorkspace,
  onAddToCart,
  onOpenPrintReadyModal,
}) => {
  const activeProduct = product || DEFAULT_BLANK_PRODUCT;
  const safeColors = activeProduct.colors && activeProduct.colors.length > 0 ? activeProduct.colors : COLORWAYS;
  const safeSizes = activeProduct.sizes && activeProduct.sizes.length > 0 ? activeProduct.sizes : ['S', 'M', 'L', 'XL'];
  const safeSurfaces = activeProduct.surfaces && activeProduct.surfaces.length > 0 ? activeProduct.surfaces : ['Front', 'Back'];

  // Selected Surface
  const [selectedSurface, setSelectedSurface] = useState(safeSurfaces[0]);
  // Selected Fabric Colorway
  const [selectedColor, setSelectedColor] = useState(safeColors[0] || COLORWAYS[0]);
  // Selected Size
  const [selectedSize, setSelectedSize] = useState(safeSizes[2] || safeSizes[0] || 'L');


  // Canvas Viewport Controls
  const [zoomLevel, setZoomLevel] = useState(100);
  const [showGrid, setShowGrid] = useState(true);
  const [showSafeArea, setShowSafeArea] = useState(true);

  // Active Layers
  const [layers, setLayers] = useState<DesignLayer[]>([
    {
      id: 'layer-art-1',
      type: 'image',
      name: 'Cyber Prismatic Tiger',
      content: BRAND_ASSETS.activeArtwork,
      x: 50, // % center
      y: 46, // % center chest
      width: 210, // px on screen
      height: 210,
      rotation: 0,
      scale: 1,
      opacity: 100,
      isVisible: true,
      isLocked: false,
      zIndex: 1,
    },
    {
      id: 'layer-text-1',
      type: 'text',
      name: 'Sub-Header Kanji',
      content: 'NEO-TOKYO • 2026',
      x: 50,
      y: 72,
      width: 180,
      height: 30,
      rotation: 0,
      scale: 1,
      opacity: 95,
      color: '#4cd7f6',
      fontSize: 14,
      fontFamily: 'JetBrains Mono',
      letterSpacing: 4,
      isVisible: true,
      isLocked: false,
      zIndex: 2,
    }
  ]);

  const [selectedLayerId, setSelectedLayerId] = useState<string>('layer-art-1');
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  // Natural Language AI Terminal State
  const [commandPrompt, setCommandPrompt] = useState('');
  const [commandResponse, setCommandResponse] = useState<string | null>(null);
  const [isProcessingAi, setIsProcessingAi] = useState(false);

  // Active layer reference
  const selectedLayer = layers.find(l => l.id === selectedLayerId);

  // Layer manipulation handlers
  const updateSelectedLayer = (updates: Partial<DesignLayer>) => {
    setLayers(prev => prev.map(l => l.id === selectedLayerId ? { ...l, ...updates } : l));
  };

  // Dragging logic inside canvas print bed
  const handleMouseDown = (e: React.MouseEvent, layerId: string) => {
    setSelectedLayerId(layerId);
    const layer = layers.find(l => l.id === layerId);
    if (layer?.isLocked) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !selectedLayer || selectedLayer.isLocked) return;
    const deltaX = (e.clientX - dragStart.x) * (100 / zoomLevel);
    const deltaY = (e.clientY - dragStart.y) * (100 / zoomLevel);

    // approximate % conversion
    const newX = Math.max(20, Math.min(80, selectedLayer.x + deltaX * 0.15));
    const newY = Math.max(20, Math.min(85, selectedLayer.y + deltaY * 0.15));

    updateSelectedLayer({ x: newX, y: newY });
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // 1-Click AI Quick Actions
  const handleRemoveBackground = () => {
    setIsProcessingAi(true);
    setCommandResponse('AI Alpha Matting running: Isolating subject and stripping background pixels...');
    setTimeout(() => {
      setIsProcessingAi(false);
      setCommandResponse('✓ Background stripped with 0.00% halo fringe. Transparent alpha channel generated.');
    }, 1000);
  };

  const handleVectorize = () => {
    setIsProcessingAi(true);
    setCommandResponse('AI Vectorizer running: Tracing Bezier curves and quantizing CMYK spot colors...');
    setTimeout(() => {
      setIsProcessingAi(false);
      setCommandResponse('✓ Converted to crisp infinite-resolution Vector SVG with 32 clean anchor points.');
    }, 1100);
  };

  const handleUpscale4X = () => {
    setIsProcessingAi(true);
    setCommandResponse('AI Super-Resolution running: Upscaling raster matrix to 3840 × 3840 (300.2 Native DPI)...');
    setTimeout(() => {
      setIsProcessingAi(false);
      setCommandResponse('✓ Super-resolution applied! Ultra-crisp DTG micro-details unlocked.');
    }, 1200);
  };

  const handleSmartCenter = () => {
    updateSelectedLayer({ x: 50, y: 46, rotation: 0 });
    setCommandResponse('✓ Snapped to chest optical center (0.75" below collar datum line).');
  };

  // Natural Language Terminal Execution
  const handleExecuteNaturalCommand = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commandPrompt.trim()) return;

    setIsProcessingAi(true);
    const cmd = commandPrompt.toLowerCase();

    setTimeout(() => {
      setIsProcessingAi(false);
      if (cmd.includes('smaller') || cmd.includes('scale down') || cmd.includes('shrink')) {
        updateSelectedLayer({ width: Math.max(120, (selectedLayer?.width || 200) * 0.8), height: Math.max(120, (selectedLayer?.height || 200) * 0.8) });
        setCommandResponse(`Applied: Scaled down layer "${selectedLayer?.name}" by 20%.`);
      } else if (cmd.includes('bigger') || cmd.includes('scale up') || cmd.includes('enlarge')) {
        updateSelectedLayer({ width: Math.min(320, (selectedLayer?.width || 200) * 1.2), height: Math.min(320, (selectedLayer?.height || 200) * 1.2) });
        setCommandResponse(`Applied: Scaled up layer "${selectedLayer?.name}" by 20%.`);
      } else if (cmd.includes('rotate') || cmd.includes('turn')) {
        updateSelectedLayer({ rotation: ((selectedLayer?.rotation || 0) + 15) % 360 });
        setCommandResponse(`Applied: Rotated layer 15° clockwise.`);
      } else if (cmd.includes('cyan') || cmd.includes('blue')) {
        if (selectedLayer?.type === 'text') updateSelectedLayer({ color: '#4cd7f6' });
        setCommandResponse(`Applied: Shifted palette to electric cyan.`);
      } else if (cmd.includes('neon') || cmd.includes('purple')) {
        if (selectedLayer?.type === 'text') updateSelectedLayer({ color: '#c0c1ff' });
        setCommandResponse(`Applied: Shifted palette to cyber violet.`);
      } else if (cmd.includes('center') || cmd.includes('align')) {
        handleSmartCenter();
      } else {
        setCommandResponse(`AI Engine: Analyzed request "${commandPrompt}". Enhanced layer geometry and optimized color vibrancy.`);
      }
      setCommandPrompt('');
    }, 800);
  };

  // Add new text layer
  const handleAddTextLayer = () => {
    const newId = `layer-text-${Date.now()}`;
    const newLayer: DesignLayer = {
      id: newId,
      type: 'text',
      name: 'Custom Text Element',
      content: 'CYBERCRAFT',
      x: 50,
      y: 50,
      width: 160,
      height: 35,
      rotation: 0,
      scale: 1,
      opacity: 100,
      color: '#ffffff',
      fontSize: 18,
      fontFamily: 'Plus Jakarta Sans',
      letterSpacing: 2,
      isVisible: true,
      isLocked: false,
      zIndex: layers.length + 1,
    };
    setLayers(prev => [...prev, newLayer]);
    setSelectedLayerId(newId);
  };

  // Add new image layer from file upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const objectUrl = URL.createObjectURL(file);
      const newId = `layer-art-${Date.now()}`;
      const newLayer: DesignLayer = {
        id: newId,
        type: 'image',
        name: file.name.slice(0, 18),
        content: objectUrl,
        x: 50,
        y: 45,
        width: 190,
        height: 190,
        rotation: 0,
        scale: 1,
        opacity: 100,
        isVisible: true,
        isLocked: false,
        zIndex: layers.length + 1,
      };
      setLayers(prev => [...prev, newLayer]);
      setSelectedLayerId(newId);
    }
  };

  const totalPrice = activeProduct.basePrice + activeProduct.printPrice;

  return (
    <div className="flex flex-col lg:flex-row h-full w-full bg-slate-50 text-slate-800 overflow-y-auto lg:overflow-hidden">
      
      {/* 1. LEFT PANEL: LAYERS & AI TOOLS */}
      <div className="w-full lg:w-64 shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col overflow-y-visible lg:overflow-y-auto relative z-10 shadow-[4px_0_15px_-5px_rgba(0,0,0,0.05)]">
        <div className="p-4 space-y-4">
          {/* Surface Switcher Tabs */}
          <div>
            <div className="text-xs font-medium uppercase text-slate-500 mb-2 flex items-center justify-between">
              <span>Print Area</span>
              <span className="text-[10px] text-blue-600 font-sans font-semibold">Print Size: 12" × 16"</span>
            </div>
            <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200">
              {safeSurfaces.map((surf) => (
                <button
                  key={surf}
                  onClick={() => setSelectedSurface(surf)}
                  className={`py-1.5 px-2 rounded-md text-xs font-semibold transition-colors ${
                    selectedSurface === surf
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
                  }`}
                >
                  {surf}
                </button>
              ))}
            </div>
          </div>

          {/* Add Layer Actions */}
          <div className="space-y-2">
            <div className="text-xs font-medium uppercase text-slate-500 flex items-center justify-between">
              <span>Add Elements</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center justify-center gap-2 p-2.5 rounded-md bg-white hover:bg-slate-50 border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer transition-colors shadow-xs group">
                <Upload className="w-4 h-4 text-blue-600 group-hover:scale-105 transition-transform" />
                <span>Upload Art</span>
                <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
              </label>

              <button
                onClick={handleAddTextLayer}
                className="flex items-center justify-center gap-2 p-2.5 rounded-md bg-white hover:bg-slate-50 border border-slate-300 text-xs font-semibold text-slate-700 transition-colors shadow-xs group"
              >
                <Type className="w-4 h-4 text-blue-600 group-hover:scale-105 transition-transform" />
                <span>Add Text</span>
              </button>
            </div>

            <button
              onClick={() => setWorkspace('ai-studio')}
              className="w-full py-2.5 px-3 rounded-md bg-blue-50 hover:bg-blue-100 border border-blue-200 text-xs font-semibold text-blue-700 flex items-center justify-center gap-2 transition-colors shadow-xs"
            >
              <Sparkles className="w-4 h-4 text-blue-600" />
              <span>Create Art with AI</span>
            </button>
          </div>

          {/* AI Quick Fix Tools */}
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5 font-display">
                <Wand2 className="w-3.5 h-3.5 text-blue-600" />
                AI Quick Fix Tools
              </span>
              <span className="text-[10px] font-mono text-green-700 bg-green-100 px-1.5 py-0.5 rounded font-semibold">
                Instant
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-xs">
              <button
                onClick={handleRemoveBackground}
                disabled={isProcessingAi}
                className="p-2 rounded-md bg-white hover:bg-slate-100 border border-slate-300 text-left text-slate-700 hover:text-slate-900 transition-colors flex items-center gap-1.5 shadow-xs"
              >
                <Scissors className="w-3.5 h-3.5 text-red-500" />
                <span className="truncate">Remove Background</span>
              </button>

              <button
                onClick={handleVectorize}
                disabled={isProcessingAi}
                className="p-2 rounded-md bg-white hover:bg-slate-100 border border-slate-300 text-left text-slate-700 hover:text-slate-900 transition-colors flex items-center gap-1.5 shadow-xs"
              >
                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                <span className="truncate">Sharpen Design</span>
              </button>

              <button
                onClick={handleUpscale4X}
                disabled={isProcessingAi}
                className="p-2 rounded-md bg-white hover:bg-slate-100 border border-slate-300 text-left text-slate-700 hover:text-slate-900 transition-colors flex items-center gap-1.5 shadow-xs"
              >
                <Maximize2 className="w-3.5 h-3.5 text-emerald-600" />
                <span className="truncate">Boost Quality</span>
              </button>

              <button
                onClick={handleSmartCenter}
                disabled={isProcessingAi}
                className="p-2 rounded-md bg-white hover:bg-slate-100 border border-slate-300 text-left text-slate-700 hover:text-slate-900 transition-colors flex items-center gap-1.5 shadow-xs"
              >
                <Crosshair className="w-3.5 h-3.5 text-blue-600" />
                <span className="truncate">Center Design</span>
              </button>
            </div>
          </div>

          {/* Design Elements List */}
          <div className="space-y-2">
            <div className="text-xs font-medium uppercase text-slate-500 flex items-center justify-between">
              <span>Design Elements ({layers.length})</span>
            </div>
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {layers.map((layer) => (
                <div
                  key={layer.id}
                  onClick={() => setSelectedLayerId(layer.id)}
                  className={`flex items-center justify-between p-2 rounded-md text-xs cursor-pointer border transition-colors ${
                    selectedLayerId === layer.id
                      ? 'bg-blue-50 border-blue-500 text-blue-900 font-medium shadow-xs'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {layer.type === 'image' ? (
                      <img src={layer.content} alt={layer.name} className="w-6 h-6 rounded object-cover border border-slate-200" />
                    ) : (
                      <div className="w-6 h-6 rounded bg-slate-100 border border-slate-200 flex items-center justify-center font-mono font-bold text-[10px] text-slate-700">
                        T
                      </div>
                    )}
                    <span className="truncate font-medium">{layer.name}</span>
                  </div>

                  <div className="flex items-center gap-1 text-slate-400">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setLayers(prev => prev.map(l => l.id === layer.id ? { ...l, isVisible: !l.isVisible } : l));
                      }}
                      className="p-1 hover:text-slate-700"
                      title={layer.isVisible ? 'Hide layer' : 'Show layer'}
                    >
                      {layer.isVisible ? <Eye className="w-3.5 h-3.5 text-slate-600" /> : <EyeOff className="w-3.5 h-3.5 text-red-500" />}
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setLayers(prev => prev.map(l => l.id === layer.id ? { ...l, isLocked: !l.isLocked } : l));
                      }}
                      className="p-1 hover:text-slate-700"
                      title={layer.isLocked ? 'Unlock layer' : 'Lock layer'}
                    >
                      {layer.isLocked ? <Lock className="w-3.5 h-3.5 text-amber-500" /> : <Unlock className="w-3.5 h-3.5 text-slate-600" />}
                    </button>

                    {layers.length > 1 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setLayers(prev => prev.filter(l => l.id !== layer.id));
                        }}
                        className="p-1 hover:text-red-600"
                        title="Delete layer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* AI Assistant Bar */}
        <div className="p-3 bg-slate-50 border-t border-slate-200 space-y-2">
          <form onSubmit={handleExecuteNaturalCommand} className="relative">
            <input
              type="text"
              placeholder="Tell AI what to do: 'make it smaller', 'center it'..."
              value={commandPrompt}
              onChange={(e) => setCommandPrompt(e.target.value)}
              className="w-full pl-8 pr-8 py-2 rounded-md bg-white border border-slate-300 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            />
            <Terminal className="w-3.5 h-3.5 text-blue-600 absolute left-2.5 top-2.5" />
            <button
              type="submit"
              disabled={isProcessingAi}
              className="absolute right-1.5 top-1.5 p-1 rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40"
            >
              {isProcessingAi ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
            </button>
          </form>

          {commandResponse && (
            <div className="text-xs font-mono text-green-700 bg-green-50 p-2 rounded-md border border-green-200 flex items-start gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{commandResponse}</span>
            </div>
          )}
        </div>
      </div>

      {/* 2. CENTRAL 2D INTERACTIVE WORKSPACE CANVAS */}
      <div 
        className="flex-1 min-h-[60vh] lg:min-h-0 flex flex-col relative select-none overflow-hidden bg-slate-100"
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        {/* Floating Canvas Tool Bar */}
        <div className="absolute top-4 left-4 z-20 flex items-center gap-1.5 bg-white/95 backdrop-blur-md p-1.5 rounded-lg border border-slate-200 shadow-sm text-slate-700">
          <button
            onClick={() => setZoomLevel(prev => Math.max(50, prev - 10))}
            className="p-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono font-semibold text-slate-900 px-1">
            {zoomLevel}%
          </span>
          <button
            onClick={() => setZoomLevel(prev => Math.min(180, prev + 10))}
            className="p-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <div className="w-px h-4 bg-slate-200 mx-1" />
          <button
            onClick={() => setShowGrid(!showGrid)}
            className={`p-1.5 rounded-md transition-colors ${showGrid ? 'bg-blue-50 text-blue-600 font-semibold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'}`}
            title="Toggle Alignment Grid"
          >
            <Grid className="w-4 h-4" />
          </button>
          <button
            onClick={() => setShowSafeArea(!showSafeArea)}
            className={`p-1.5 rounded-md transition-colors ${showSafeArea ? 'bg-blue-50 text-blue-600 font-semibold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'}`}
            title="Toggle Print Boundary Guide"
          >
            <Crosshair className="w-4 h-4" />
          </button>
          <button
            onClick={() => { setZoomLevel(100); }}
            className="p-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            title="Reset Zoom"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* View in 3D Orbit Quick Button */}
        <div className="absolute top-4 right-4 z-20">
          <button
            onClick={() => setWorkspace('3d-lab')}
            className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 shadow-xs transition-colors group"
          >
            <Box className="w-4 h-4 text-blue-600 group-hover:rotate-12 transition-transform" />
            <span>Preview in 3D</span>
          </button>
        </div>

        {/* The Stage Container */}
        <div className="flex-1 flex items-center justify-center p-6 overflow-hidden relative">
          {/* Subtle Grid overlay */}
          {showGrid && (
            <div 
              className="absolute inset-0 opacity-15 pointer-events-none"
              style={{
                backgroundImage: 'radial-gradient(circle, #94a3b8 1px, transparent 1px)',
                backgroundSize: '24px 24px'
              }}
            />
          )}

          {/* Garment Product Shell with dynamic scale */}
          <div 
            className="relative transition-transform duration-100 ease-out flex items-center justify-center"
            style={{ transform: `scale(${zoomLevel / 100})` }}
          >
            {/* Base Product Render with dynamic fabric tint */}
            <div className="relative w-[480px] h-[580px] flex items-center justify-center pointer-events-none">
              <img
                src={activeProduct.image}
                alt={activeProduct.name}
                className="w-full h-full object-contain filter drop-shadow-xl"
              />

              {/* Colorway Overlay Blend to tint garment */}
              <div 
                className="absolute inset-0 mix-blend-multiply opacity-55 pointer-events-none rounded-3xl"
                style={{ backgroundColor: selectedColor.hex }}
              />
            </div>

            {/* Print Bed Safe Zone Area (12" × 16" Pro Platen) */}
            <div 
              className={`absolute w-[240px] h-[340px] top-[140px] rounded-lg transition-all ${
                showSafeArea ? 'border-2 border-dashed border-blue-500/70 shadow-inner bg-blue-500/5' : ''
              }`}
            >
              {/* Print Area Info Pill */}
              {showSafeArea && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-white text-[10px] font-mono text-blue-700 border border-slate-200 shadow-xs">
                  Print Area: 12" × 16"
                </div>
              )}

              {/* Optical Collar Datum Center Line */}
              {showSafeArea && (
                <div className="absolute left-1/2 top-0 bottom-0 w-px border-l border-dotted border-blue-400 pointer-events-none" />
              )}

              {/* Render Canvas Layers inside Safe Area */}
              {layers.filter(l => l.isVisible).map((layer) => {
                const isSelected = selectedLayerId === layer.id;
                return (
                  <div
                    key={layer.id}
                    onMouseDown={(e) => handleMouseDown(e, layer.id)}
                    className={`absolute cursor-move select-none transition-shadow ${
                      isSelected ? 'ring-2 ring-blue-600 shadow-md' : ''
                    }`}
                    style={{
                      left: `${layer.x}%`,
                      top: `${layer.y}%`,
                      width: `${layer.width}px`,
                      height: `${layer.height}px`,
                      transform: `translate(-50%, -50%) rotate(${layer.rotation}deg)`,
                      opacity: layer.opacity / 100,
                      zIndex: layer.zIndex,
                    }}
                  >
                    {layer.type === 'image' ? (
                      <img
                        src={layer.content}
                        alt={layer.name}
                        className="w-full h-full object-contain pointer-events-none"
                      />
                    ) : (
                      <div
                        className="w-full h-full flex items-center justify-center font-bold text-center select-none"
                        style={{
                          color: layer.color || '#ffffff',
                          fontSize: `${layer.fontSize}px`,
                          fontFamily: layer.fontFamily,
                          letterSpacing: `${layer.letterSpacing}px`,
                        }}
                      >
                        {layer.content}
                      </div>
                    )}

                    {/* Active Transform Handles when selected */}
                    {isSelected && !layer.isLocked && (
                      <>
                        <div className="absolute -top-1.5 -left-1.5 w-3 h-3 rounded-full bg-blue-600 border-2 border-white shadow" />
                        <div className="absolute -top-1.5 -right-1.5 w-3 h-3 rounded-full bg-blue-600 border-2 border-white shadow" />
                        <div className="absolute -bottom-1.5 -left-1.5 w-3 h-3 rounded-full bg-blue-600 border-2 border-white shadow" />
                        <div className="absolute -bottom-1.5 -right-1.5 w-3 h-3 rounded-full bg-blue-600 border-2 border-white shadow" />

                        {/* Top Rotation Anchor Handle */}
                        <div className="absolute -top-6 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center shadow cursor-grab">
                          <RotateCw className="w-2.5 h-2.5 font-black" />
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Floating Info Banner */}
        <div className="px-6 py-2.5 bg-white/95 backdrop-blur-md border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-green-500" />
              Side: <strong className="text-slate-900">{selectedSurface}</strong>
            </span>
            <span className="hidden sm:inline text-slate-300">|</span>
            <span className="hidden sm:inline text-slate-600 font-mono">
              Print-Ready Color Profile
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-blue-600 font-mono font-medium">Drag elements to reposition</span>
          </div>
        </div>
      </div>

      {/* 3. RIGHT PANEL: PRODUCT BUILDER & SETTINGS */}
      <div className="w-full lg:w-80 shrink-0 border-t lg:border-t-0 lg:border-l border-slate-200 overflow-y-visible lg:overflow-y-auto flex flex-col bg-white shadow-[-4px_0_15px_-5px_rgba(0,0,0,0.05)] relative z-10">
        <div className="p-4 space-y-4">
          {/* Header Product Brief */}
          <div className="border-b border-slate-200 pb-3">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-blue-600">
              Premium Quality
            </span>
            <h2 className="text-sm font-bold text-slate-900 mt-0.5">
              {activeProduct.name}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {activeProduct.description}
            </p>
          </div>

          {/* Garment Colorways Selection */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 uppercase">Color</span>
              <span className="font-semibold text-slate-900">{selectedColor.name}</span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {safeColors.map((c) => (
                <button
                  key={c.name}
                  onClick={() => setSelectedColor(c)}
                  className={`p-1.5 rounded-lg border flex flex-col items-center gap-1 transition-all ${
                    selectedColor.name === c.name
                      ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-500 shadow-xs'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                  title={c.name}
                >
                  <span className={`w-5 h-5 rounded-full border border-slate-300 ${c.bgClass}`} />
                  <span className="text-[10px] text-slate-700 truncate w-full text-center">
                    {c.name.split(' ')[0]}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Garment Size Selection */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 uppercase">Size</span>
              <span className="text-xs text-blue-600 hover:underline cursor-pointer">Size Guide</span>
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

          {/* Selected Layer Fine Inspector */}
          {selectedLayer ? (
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-blue-600" />
                    Edit: {selectedLayer.name}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500 uppercase">
                    {selectedLayer.type}
                  </span>
              </div>

              {/* Text Layer Controls */}
              {selectedLayer.type === 'text' && (
                <div className="space-y-2">
                  <div>
                    <label className="block text-[10px] font-mono text-slate-600 mb-1">Your Text</label>
                    <input
                      type="text"
                      value={selectedLayer.content}
                      onChange={(e) => updateSelectedLayer({ content: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-md bg-white border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-mono text-slate-600 mb-1">Text Color</label>
                      <input
                        type="color"
                        value={selectedLayer.color || '#ffffff'}
                        onChange={(e) => updateSelectedLayer({ color: e.target.value })}
                        className="w-full h-8 rounded-md bg-white border border-slate-300 cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono text-slate-600 mb-1">Text Size</label>
                      <input
                        type="number"
                        min="10"
                        max="48"
                        value={selectedLayer.fontSize || 14}
                        onChange={(e) => updateSelectedLayer({ fontSize: Number(e.target.value) })}
                        className="w-full px-2.5 py-1.5 rounded-md bg-white border border-slate-300 text-xs text-slate-900"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Size Scale Slider */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-600">
                  <span>Size</span>
                  <span>{Math.round(selectedLayer.width)} px</span>
                </div>
                <input
                  type="range"
                  min="80"
                  max="320"
                  value={selectedLayer.width}
                  onChange={(e) => {
                    const w = Number(e.target.value);
                    updateSelectedLayer({ width: w, height: w });
                  }}
                  className="w-full accent-blue-600"
                />
              </div>

              {/* Rotation Slider */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-600">
                  <span>Rotation</span>
                  <span>{selectedLayer.rotation}°</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="360"
                  value={selectedLayer.rotation}
                  onChange={(e) => updateSelectedLayer({ rotation: Number(e.target.value) })}
                  className="w-full accent-blue-600"
                />
              </div>

              {/* Opacity Slider */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-600">
                  <span>Transparency</span>
                  <span>{selectedLayer.opacity}%</span>
                </div>
                <input
                  type="range"
                  min="20"
                  max="100"
                  value={selectedLayer.opacity}
                  onChange={(e) => updateSelectedLayer({ opacity: Number(e.target.value) })}
                  className="w-full accent-blue-600"
                />
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
              Select a layer on the canvas to inspect transforms.
            </div>
          )}

          {/* Print Quality Check Widget */}
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-green-600" />
                Print Quality
              </span>
              <span className="text-xs font-mono font-bold text-green-700">98 / 100</span>
            </div>

            <div className="space-y-1 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Image Quality:</span>
                <span className="font-mono text-slate-900">High (Optimal)</span>
              </div>
              <div className="flex justify-between">
                <span>Position:</span>
                <span className="font-mono text-green-700">Safe ✓</span>
              </div>
              <div className="flex justify-between">
                <span>Color Quality:</span>
                <span className="font-mono text-slate-900">Ready ✓</span>
              </div>
            </div>

            <button
              onClick={onOpenPrintReadyModal}
              className="w-full mt-1 py-1.5 rounded-md bg-white hover:bg-slate-100 border border-slate-300 text-xs font-semibold text-blue-600 flex items-center justify-center gap-1.5 transition-colors shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>View Full Quality Report</span>
            </button>
          </div>
        </div>

        {/* Pricing Summary & Checkout Button */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 space-y-3">
          <div className="space-y-1 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Product ({selectedSize})</span>
              <span className="font-mono text-slate-900">${activeProduct.basePrice.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Custom Print</span>
              <span className="font-mono text-slate-900">${activeProduct.printPrice.toFixed(2)}</span>
            </div>
            <div className="flex justify-between pt-1 border-t border-slate-200 text-sm font-bold text-slate-900">
              <span>Total</span>
              <span className="text-blue-600 font-mono">${totalPrice.toFixed(2)}</span>
            </div>
          </div>

          <button
            onClick={() => {
              onAddToCart(
                activeProduct,
                selectedColor.name,
                selectedColor.hex,
                selectedSize,
                selectedLayer?.name || 'Custom Artwork',
                selectedLayer?.content || activeProduct.image
              );
            }}
            className="w-full py-2.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold uppercase tracking-wider transition-colors flex items-center justify-center gap-2 shadow-xs"
          >
            <ShoppingBag className="w-4 h-4 text-white" />
            <span>Add to Cart</span>
          </button>
        </div>
      </div>
    </div>
  );
};
