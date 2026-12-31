import React, { useState } from 'react';
import { 
  Sparkles, 
  Wand2, 
  Layers, 
  Sliders, 
  ArrowRight, 
  Check, 
  Copy, 
  Download, 
  RefreshCw, 
  Eye, 
  Scissors, 
  Box, 
  ShieldCheck, 
  ChevronRight,
  Maximize2
} from 'lucide-react';
import { 
  AI_VARIATIONS, 
  AESTHETIC_STYLES, 
  RECENT_GENERATIONS, 
  COMMUNITY_PROMPTS, 
  PRODUCTS_CATALOG,
  BRAND_ASSETS 
} from '../data/mockData';
import { ProductItem, WorkspaceType } from '../types';
import { aiApi } from '../services/api';

interface AIStudioViewProps {
  setWorkspace: (ws: WorkspaceType) => void;
  onApplyArtworkToStudio: (artworkUrl: string, artworkTitle: string) => void;
}

export const AIStudioView: React.FC<AIStudioViewProps> = ({
  setWorkspace,
  onApplyArtworkToStudio,
}) => {
  // Prompt Input state
  const [prompt, setPrompt] = useState(
    'Majestic Cyberpunk Bengal Tiger head, prismatic chromatic aberration, neon cyan and violet highlights, sharp vector silhouette, isolated clean alpha background'
  );
  const [negativePrompt, setNegativePrompt] = useState(
    'photographic noise, pixelation, blurry edges, halo fringes, watermark, jpeg compression artifacts'
  );
  const [showNegative, setShowNegative] = useState(false);
  const [selectedStyle, setSelectedStyle] = useState('style-cyber');
  const [isGenerating, setIsGenerating] = useState(false);

  // Active Selected Variant
  const [activeVariantId, setActiveVariantId] = useState('var-1');

  // Interactive Split Slider (Before / After Alpha Proofing)
  const [sliderPosition, setSliderPosition] = useState(50); // percentage

  // Quick applied feedback
  const [appliedToast, setAppliedToast] = useState<string | null>(null);

  const activeVariant = AI_VARIATIONS.find(v => v.id === activeVariantId) || AI_VARIATIONS[0];

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    setAppliedToast('Optimizing prompt with Gemini AI...');
    try {
      const styleName = AESTHETIC_STYLES.find(s => s.id === selectedStyle)?.name || selectedStyle;
      const gen = await aiApi.createGeneration({
        prompt,
        negative_prompt: negativePrompt,
        style: styleName,
        aspect_ratio: '1:1',
      });

      if (gen.prompt && gen.prompt !== prompt) {
        setPrompt(gen.prompt);
      }

      if (gen.output_asset_detail?.download_url) {
        onApplyArtworkToStudio(gen.output_asset_detail.download_url, gen.prompt);
        setAppliedToast('AI artwork generated successfully! Applied to Studio.');
      } else {
        setAppliedToast('Prompt optimized with Gemini and saved to your AI workspace!');
      }
    } catch (err: any) {
      console.warn('AI generation API error:', err);
      setAppliedToast(err.message || 'Could not reach AI service. Please try again.');
    } finally {
      setIsGenerating(false);
      setTimeout(() => setAppliedToast(null), 4000);
    }
  };

  const handleApplyToCanvas = (variant: typeof AI_VARIATIONS[0]) => {
    onApplyArtworkToStudio(variant.url, variant.title);
    setAppliedToast(`Applied "${variant.title}" to 2D Studio canvas!`);
    setTimeout(() => {
      setAppliedToast(null);
      setWorkspace('customization-studio');
    }, 900);
  };

  return (
    <div className="flex flex-col xl:flex-row h-full w-full overflow-y-auto xl:overflow-hidden bg-slate-50">
      {/* LEFT: PROMPT ENGINE & STYLE CONTROLS */}
      <div className="w-full xl:w-96 bg-white border-b xl:border-b-0 xl:border-r border-slate-200 p-4 lg:p-6 flex flex-col justify-between overflow-visible xl:overflow-y-auto shrink-0 space-y-6">
        <div className="space-y-5">
          {/* Header */}
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 mb-1">
              <Sparkles className="w-4 h-4" />
              <span>AI Art Generator</span>
            </div>
            <h1 className="text-xl font-bold text-slate-900">
              Create Your Design with AI
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Describe the artwork you want and AI will create it — ready to print on any product.
            </p>
          </div>

          {/* Prompt Box */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label className="font-medium text-slate-700 uppercase text-[11px]">Describe Your Design</label>
              <button
                onClick={() => setPrompt('Futuristic mecha dragon crest with gold foil filigree and holographic circuit runes')}
                className="text-xs text-blue-600 hover:underline"
              >
                Try an Example
              </button>
            </div>
            <textarea
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. A tiger with neon blue stripes on a dark background..."
              className="w-full p-3 rounded-md bg-white border border-slate-300 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 leading-relaxed resize-none font-sans"
            />
          </div>

          {/* Negative Prompt Toggle */}
          <div>
            <button
              onClick={() => setShowNegative(!showNegative)}
              className="text-xs text-slate-600 hover:text-slate-900 flex items-center gap-1.5 font-medium"
            >
              <span>{showNegative ? '− Hide exclusions' : '+ Exclude things from the design'}</span>
            </button>
            {showNegative && (
              <textarea
                rows={2}
                value={negativePrompt}
                onChange={(e) => setNegativePrompt(e.target.value)}
                className="w-full mt-2 p-2.5 rounded-md bg-red-50 border border-red-200 text-xs text-red-900 placeholder-red-400 focus:outline-none focus:ring-1 focus:ring-red-500 resize-none font-mono"
              />
            )}
          </div>

          {/* Aesthetic Styles Carousel/Grid */}
          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-700 uppercase flex items-center justify-between">
              <span>Art Style</span>
              <span className="text-xs text-blue-600 font-semibold">8 Styles</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {AESTHETIC_STYLES.map((style) => (
                <button
                  key={style.id}
                  onClick={() => setSelectedStyle(style.id)}
                  className={`p-2 rounded-md border text-left flex items-center gap-2.5 transition-colors ${
                    selectedStyle === style.id
                      ? 'bg-blue-50 border-blue-500 text-blue-950 font-medium shadow-xs'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <img src={style.preview} alt={style.name} className="w-7 h-7 rounded object-cover border border-slate-200" />
                  <span className="text-xs truncate">{style.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Generate Button */}
          <button
            onClick={handleGenerate}
            disabled={isGenerating || !prompt.trim()}
            className="w-full py-2.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold uppercase tracking-wider transition-colors flex items-center justify-center gap-2 shadow-xs disabled:opacity-40"
          >
            {isGenerating ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-white" />
                <span>Creating your designs...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-white" />
                <span>Generate 4 Design Options</span>
              </>
            )}
          </button>
        </div>

        {/* Community Trending Remixes Footer in Sidebar */}
        <div className="pt-4 border-t border-slate-200 space-y-2">
          <div className="text-xs font-medium uppercase text-slate-500">
            Popular Designs from Others
          </div>
          <div className="space-y-1.5">
            {COMMUNITY_PROMPTS.slice(0, 2).map((cp, idx) => (
              <button
                key={idx}
                onClick={() => setPrompt(cp.prompt)}
                className="w-full p-2.5 rounded-md bg-slate-50 hover:bg-slate-100 border border-slate-200 text-left transition-colors group"
              >
                <div className="flex items-center justify-between text-[10px] text-blue-600 font-mono mb-0.5">
                  <span>{cp.creator}</span>
                  <span>{cp.remixes} remixes</span>
                </div>
                <p className="text-xs text-slate-700 group-hover:text-slate-900 line-clamp-1">
                  {cp.prompt}
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* RIGHT: LIVE VARIATIONS & INTERACTIVE ALPHA PROOFING */}
      <div className="flex-1 flex flex-col overflow-visible xl:overflow-y-auto p-4 lg:p-6 space-y-6 bg-slate-50">
        {/* Toast Feedback */}
        {appliedToast && (
          <div className="p-3 rounded-md bg-green-50 border border-green-200 text-xs font-semibold text-green-800 flex items-center gap-2">
            <Check className="w-4 h-4 text-green-600" />
            <span>{appliedToast}</span>
          </div>
        )}

        {/* 1. Live Variations Quad Grid */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Your Design Options
              </h3>
              <p className="text-xs text-slate-500">
                Pick a design to preview or apply it directly to your product.
              </p>
            </div>
            <span className="text-xs font-mono text-green-700 bg-green-50 px-2.5 py-1 rounded-md border border-green-200 font-medium">
              Print-Ready Quality
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {AI_VARIATIONS.map((variant) => {
              const isSelected = activeVariantId === variant.id;
              return (
                <div
                  key={variant.id}
                  onClick={() => setActiveVariantId(variant.id)}
                  className={`group relative rounded-lg bg-white border p-3 cursor-pointer transition-colors shadow-xs ${
                    isSelected
                      ? 'border-blue-500 ring-2 ring-blue-500/20'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {/* Artwork Preview Box */}
                  <div className="relative aspect-square rounded-md bg-slate-50 border border-slate-200 overflow-hidden flex items-center justify-center">
                    <img
                      src={variant.url}
                      alt={variant.title}
                      className="w-full h-full object-contain p-2 group-hover:scale-105 transition-transform"
                    />

                    {/* Badge */}
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-white/90 text-blue-700 border border-slate-200 shadow-xs">
                      {variant.badge}
                    </span>

                    <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded text-[10px] font-mono bg-white/90 text-green-700 border border-slate-200 font-medium shadow-xs">
                      {variant.matchScore}% Match
                    </span>
                  </div>

                  {/* Details & Actions */}
                  <div className="mt-2.5 space-y-1.5">
                    <div className="text-xs font-bold text-slate-900 truncate">
                      {variant.title}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono truncate">
                      {variant.resolution}
                    </div>

                    <div className="flex items-center gap-1.5 pt-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleApplyToCanvas(variant);
                        }}
                        className="flex-1 py-1.5 px-2 rounded-md bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-1 shadow-xs"
                      >
                        <span>Apply to 2D</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 2. Interactive Zero-Artifact Alpha Vector Proofing (Split Slider) */}
        <div className="p-5 rounded-lg bg-white border border-slate-200 space-y-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-green-600" />
              <h3 className="text-sm font-bold text-slate-900">
                Background Removal Preview
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Drag the slider to compare the original image with the cleaned version — ready for crisp printing.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="text-red-600 font-medium">Original</span>
            <span className="text-slate-400">vs</span>
            <span className="text-green-600 font-medium">Cleaned</span>
          </div>
        </div>

          {/* Interactive Split Viewport Container */}
          <div className="relative w-full h-80 sm:h-96 rounded-md bg-slate-100 border border-slate-200 overflow-hidden select-none">
            {/* Background Checkered pattern for transparency proofing */}
            <div 
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage: `linear-gradient(45deg, #94a3b8 25%, transparent 25%), 
                                  linear-gradient(-45deg, #94a3b8 25%, transparent 25%), 
                                  linear-gradient(45deg, transparent 75%, #94a3b8 75%), 
                                  linear-gradient(-45deg, transparent 75%, #94a3b8 75%)`,
                backgroundSize: '20px 20px',
                backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
              }}
            />

            {/* Left Image: Raw Raster with halo fringes */}
            <div className="absolute inset-0 flex items-center justify-center p-8">
              <img
                src={BRAND_ASSETS.compareBefore}
                alt="Before Raster Proof"
                className="h-full object-contain filter contrast-125 brightness-90"
              />
              <div className="absolute top-4 left-4 px-2.5 py-1 rounded-md bg-white/95 border border-red-200 text-red-700 text-xs font-mono font-medium shadow-xs">
                BEFORE: Original
              </div>
            </div>

            {/* Right Image: Clean Alpha Vector Mask clipped by slider position */}
            <div 
              className="absolute inset-0 flex items-center justify-center p-8 overflow-hidden"
              style={{ clipPath: `inset(0 0 0 ${sliderPosition}%)` }}
            >
              <img
                src={BRAND_ASSETS.compareAfter}
                alt="After Clean Mask"
                className="h-full object-contain"
              />
              <div className="absolute top-4 right-4 px-2.5 py-1 rounded-md bg-white/95 border border-green-200 text-green-700 text-xs font-mono font-medium shadow-xs">
                AFTER: Clean Background Removed
              </div>
            </div>

            {/* Draggable Divider Line */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-blue-600 cursor-ew-resize z-20 shadow-md"
              style={{ left: `${sliderPosition}%` }}
            >
              <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-md font-bold text-xs">
                ↔
              </div>
            </div>

            {/* Range Input for dragging */}
            <input
              type="range"
              min="0"
              max="100"
              value={sliderPosition}
              onChange={(e) => setSliderPosition(Number(e.target.value))}
              className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-30"
            />
          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="p-3 rounded-md bg-slate-50 border border-slate-200">
            <span className="text-[10px] font-mono text-slate-500 uppercase block">Background</span>
            <span className="text-xs font-bold text-green-700 mt-0.5 block">Fully Removed</span>
          </div>
          <div className="p-3 rounded-md bg-slate-50 border border-slate-200">
            <span className="text-[10px] font-mono text-slate-500 uppercase block">Edge Quality</span>
            <span className="text-xs font-bold text-slate-900 mt-0.5 block">Clean & Sharp</span>
          </div>
          <div className="p-3 rounded-md bg-slate-50 border border-slate-200">
            <span className="text-[10px] font-mono text-slate-500 uppercase block">Image Quality</span>
            <span className="text-xs font-bold text-blue-600 mt-0.5 block">High Resolution</span>
          </div>
          <div className="p-3 rounded-md bg-slate-50 border border-slate-200">
            <span className="text-[10px] font-mono text-slate-500 uppercase block">Print Quality</span>
            <span className="text-xs font-bold text-slate-900 mt-0.5 block">Grade A+</span>
          </div>
        </div>
        </div>

        {/* 3. Recommended Merch Matrix (1-Click Projection) */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Try This Design on Other Products
              </h3>
              <p className="text-xs text-slate-500">
                See how "{activeVariant.title}" looks on our most popular items.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {PRODUCTS_CATALOG.slice(0, 4).map((p) => (
              <div
                key={p.id}
                className="p-3 rounded-lg bg-white border border-slate-200 hover:border-slate-300 transition-colors flex flex-col justify-between shadow-xs group"
              >
                <div className="relative aspect-square rounded-md bg-slate-50 border border-slate-200 overflow-hidden flex items-center justify-center">
                  <img src={p.image} alt={p.name} className="w-full h-full object-contain p-2" />
                  {/* Overlay small artwork watermark preview */}
                  <img 
                    src={activeVariant.url} 
                    alt={activeVariant.title} 
                    className="absolute w-16 h-16 object-contain pointer-events-none drop-shadow-md" 
                  />
                </div>

                <div className="mt-2 space-y-1">
                  <div className="text-xs font-bold text-slate-900 truncate">{p.name}</div>
                  <div className="text-[11px] font-mono text-slate-500 flex justify-between">
                    <span>{p.printArea}</span>
                    <span className="text-slate-900 font-semibold">${(p.basePrice + p.printPrice).toFixed(2)}</span>
                  </div>

                  <button
                    onClick={() => {
                      onApplyArtworkToStudio(activeVariant.url, activeVariant.title);
                      setWorkspace('customization-studio');
                    }}
                    className="w-full mt-2 py-1.5 rounded-md bg-slate-100 hover:bg-blue-600 hover:text-white text-slate-700 text-xs font-medium transition-colors flex items-center justify-center gap-1"
                  >
                    <span>Customize</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 4. Vault: Session Memory Generations */}
        <div className="p-4 rounded-lg bg-white border border-slate-200 space-y-3 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-900">
            Recent Designs ({RECENT_GENERATIONS.length})
          </span>
          <span className="text-[10px] font-mono text-slate-500">Saved in this session</span>
        </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {RECENT_GENERATIONS.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  onApplyArtworkToStudio(item.url, item.title);
                  setWorkspace('customization-studio');
                }}
                className="group relative aspect-square rounded-md bg-slate-50 border border-slate-200 overflow-hidden hover:border-blue-500 transition-colors p-1.5"
                title={`Use "${item.title}" in Design Editor`}
              >
                <img src={item.url} alt={item.title} className="w-full h-full object-contain group-hover:scale-105 transition-transform" />
                <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                  <span className="text-[10px] text-white font-mono bg-slate-800 px-1.5 py-0.5 rounded font-medium">Load</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
