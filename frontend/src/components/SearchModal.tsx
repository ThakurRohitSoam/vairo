import React, { useState, useEffect } from 'react';
import { Search, X, Layers, Sparkles, Box, ArrowRight, CornerDownLeft, Tag, ShoppingBag } from 'lucide-react';
import { PRODUCTS_CATALOG, AI_VARIATIONS, COMMUNITY_PROMPTS } from '../data/mockData';
import { WorkspaceType } from '../types';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectProduct: (productId: string) => void;
  onSelectPrompt: (promptText: string) => void;
  onSelectWorkspace: (ws: WorkspaceType) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  onSelectProduct,
  onSelectPrompt,
  onSelectWorkspace,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
        else onClose(); // parent handles toggle
      }
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const filteredProducts = PRODUCTS_CATALOG.filter(p => 
    p.name.toLowerCase().includes(query.toLowerCase()) || 
    p.category.toLowerCase().includes(query.toLowerCase())
  );

  const filteredVariations = AI_VARIATIONS.filter(v => 
    v.title.toLowerCase().includes(query.toLowerCase()) || 
    v.style.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-[#060e20]/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-2xl bg-[#0b1326] border border-[#2d3449] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
        {/* Input Header */}
        <div className="flex items-center px-4 py-3.5 border-b border-[#222a3d] gap-3">
          <Search className="w-5 h-5 text-[#8083ff]" />
          <input
            type="text"
            placeholder="Search products, designs, prompts, or shortcuts..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
            className="flex-1 bg-transparent text-sm text-white placeholder-[#c7c4d7]/60 focus:outline-none"
          />
          <button 
            onClick={onClose}
            className="p-1 rounded-lg text-[#c7c4d7] hover:text-white hover:bg-[#171f33]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Results Body */}
        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          {/* Quick Workspaces */}
          <div>
            <div className="text-[11px] font-mono uppercase text-[#c7c4d7]/60 px-2 mb-1.5">
              Workspaces & Tools
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              <button
                onClick={() => { onSelectWorkspace('customization-studio'); onClose(); }}
                className="flex items-center gap-2 p-2 rounded-xl bg-[#131b2e] hover:bg-[#171f33] border border-[#222a3d] text-left text-xs text-white group"
              >
                <Layers className="w-4 h-4 text-[#8083ff]" />
                <span className="truncate">2D Studio</span>
              </button>
              <button
                onClick={() => { onSelectWorkspace('ai-studio'); onClose(); }}
                className="flex items-center gap-2 p-2 rounded-xl bg-[#131b2e] hover:bg-[#171f33] border border-[#222a3d] text-left text-xs text-white group"
              >
                <Sparkles className="w-4 h-4 text-[#4cd7f6]" />
                <span className="truncate">AI Studio</span>
              </button>
              <button
                onClick={() => { onSelectWorkspace('3d-lab'); onClose(); }}
                className="flex items-center gap-2 p-2 rounded-xl bg-[#131b2e] hover:bg-[#171f33] border border-[#222a3d] text-left text-xs text-white group"
              >
                <Box className="w-4 h-4 text-[#4edea3]" />
                <span className="truncate">3D Lab</span>
              </button>
              <button
                onClick={() => { onSelectWorkspace('vendor-orders' as any); onClose(); }}
                className="flex items-center gap-2 p-2 rounded-xl bg-[#131b2e] hover:bg-[#171f33] border border-[#222a3d] text-left text-xs text-white group"
              >
                <ShoppingBag className="w-4 h-4 text-[#ffb4ab]" />
                <span className="truncate">Fulfillment</span>
              </button>
            </div>
          </div>

          {/* Products Search */}
          <div>
            <div className="text-[11px] font-mono uppercase text-[#c7c4d7]/60 px-2 mb-1.5 flex justify-between">
              <span>Apparel & Blanks ({filteredProducts.length})</span>
            </div>
            <div className="space-y-1">
              {filteredProducts.map((product) => (
                <button
                  key={product.id}
                  onClick={() => { onSelectProduct(product.id); onClose(); }}
                  className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-[#131b2e] text-left transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <img src={product.image} alt={product.name} className="w-10 h-10 rounded-lg object-cover bg-[#060e20] border border-[#222a3d]" />
                    <div>
                      <div className="text-xs font-semibold text-white group-hover:text-[#8083ff] transition-colors">
                        {product.name}
                      </div>
                      <div className="text-[11px] text-[#c7c4d7]/70">
                        {product.category} • Print Area {product.printArea} • ${product.basePrice.toFixed(2)}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs text-[#8083ff] opacity-0 group-hover:opacity-100 flex items-center gap-1 transition-opacity">
                    Load in Studio <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* AI Variations / Templates */}
          <div>
            <div className="text-[11px] font-mono uppercase text-[#c7c4d7]/60 px-2 mb-1.5">
              Generative Artworks & Variations
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {filteredVariations.map((art) => (
                <button
                  key={art.id}
                  onClick={() => { onSelectPrompt(art.title); onClose(); }}
                  className="flex items-center gap-2.5 p-2 rounded-xl bg-[#131b2e] hover:bg-[#171f33] border border-[#222a3d] text-left group"
                >
                  <img src={art.url} alt={art.title} className="w-11 h-11 rounded-lg object-cover border border-[#222a3d]" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-white truncate group-hover:text-[#4cd7f6]">
                      {art.title}
                    </div>
                    <div className="text-[10px] text-[#c7c4d7]/70 truncate">
                      {art.style} • {art.resolution}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Popular Community Prompts */}
          <div>
            <div className="text-[11px] font-mono uppercase text-[#c7c4d7]/60 px-2 mb-1.5">
              Popular Prompt Presets
            </div>
            <div className="space-y-1">
              {COMMUNITY_PROMPTS.map((cp, idx) => (
                <button
                  key={idx}
                  onClick={() => { onSelectPrompt(cp.prompt); onClose(); }}
                  className="w-full text-left p-2 rounded-xl bg-[#060e20] hover:bg-[#131b2e] border border-[#222a3d] text-xs text-[#c7c4d7] hover:text-white transition-all flex items-start gap-2 group"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#8083ff] shrink-0 mt-0.5" />
                  <span className="line-clamp-1 flex-1 font-mono text-[11px]">
                    {cp.prompt}
                  </span>
                  <span className="text-[10px] text-[#4cd7f6] shrink-0">
                    {cp.remixes} remixes
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-2 bg-[#060e20] border-t border-[#222a3d] flex items-center justify-between text-[11px] text-[#c7c4d7]/60">
          <div className="flex items-center gap-3">
            <span>Press <kbd className="px-1.5 py-0.5 rounded bg-[#131b2e] text-[#c7c4d7] font-mono border border-[#222a3d]">ESC</kbd> to close</span>
            <span>Navigate with arrows</span>
          </div>
          <span className="text-[#8083ff]">Vairo AI Universal Index</span>
        </div>
      </div>
    </div>
  );
};
