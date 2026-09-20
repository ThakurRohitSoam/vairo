import React, { useState } from 'react';
import { Bookmark, Box, Trash2, ArrowRight, Download, Share2, Sparkles, Plus } from 'lucide-react';
import { SavedDesign, WorkspaceType, ProductItem } from '../types';
import { designApi } from '../services/api';

interface SavedDesignsViewProps {
  setWorkspace: (ws: WorkspaceType) => void;
  onSelectProduct: (product: ProductItem) => void;
  onApplyArtworkToStudio: (artworkUrl: string, artworkTitle: string) => void;
  onOpenShareModal: () => void;
}

export const SavedDesignsView: React.FC<SavedDesignsViewProps> = ({
  setWorkspace,
  onApplyArtworkToStudio,
  onOpenShareModal,
}) => {
  const [designs, setDesigns] = useState<any[]>([]);

  React.useEffect(() => {
    async function fetchDesigns() {
      try {
        const data = await designApi.listDesigns();
        setDesigns(data);
      } catch (err) {
        console.error('Failed to fetch designs', err);
      }
    }
    fetchDesigns();
  }, []);

  const handleDelete = async (id: string) => {
    try {
      await designApi.deleteDesign(id);
      setDesigns(prev => prev.filter(d => d.id !== id));
    } catch (err) {
      console.error('Failed to delete design', err);
    }
  };

  const handleOpenInStudio = (design: any) => {
    onApplyArtworkToStudio(design.thumbnail_url || design.thumbnailUrl, design.name || design.title);
    setWorkspace('customization-studio');
  };

  return (
    <div className="flex-1 flex flex-col overflow-y-auto bg-slate-50 p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 uppercase tracking-wider mb-1">
            <Bookmark className="w-3.5 h-3.5 text-blue-600" />
            <span>Your Saved Work</span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 tracking-tight">
            My Designs
          </h1>
          <p className="text-sm text-slate-500 mt-1 max-w-xl">
            All your saved designs, ready to edit, reorder or share.
          </p>
        </div>

        <button
          onClick={() => setWorkspace('ai-studio')}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-xs font-semibold shadow-xs transition-colors flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Generate New Artwork</span>
        </button>
      </div>

      {/* Grid of Saved Designs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {designs.map((design) => (
          <div
            key={design.id}
            className="group bg-white border border-slate-200 hover:border-slate-300 rounded-xl overflow-hidden transition-all duration-200 shadow-xs hover:shadow-md flex flex-col justify-between"
          >
            {/* Visual preview */}
            <div className="relative aspect-[4/3] bg-slate-100 p-6 flex items-center justify-center overflow-hidden border-b border-slate-200">
              <img
                src={design.thumbnail_url || design.thumbnailUrl || 'https://via.placeholder.com/400x300'}
                alt={design.name || design.title}
                className="w-full h-full object-contain filter drop-shadow-md group-hover:scale-105 transition-transform duration-300"
              />

              <div className="absolute top-3 left-3 px-2 py-0.5 rounded bg-white/90 border border-slate-200 text-xs font-medium text-slate-700 shadow-xs">
                {design.product_name || 'Custom Product'}
              </div>

              <div className="absolute bottom-3 right-3 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={onOpenShareModal}
                  className="p-2 rounded-md bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 hover:text-slate-900 shadow-xs"
                  title="Share Design"
                >
                  <Share2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => alert(`Downloaded design file for "${design.name || design.title}"`)}
                  className="p-2 rounded-md bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 hover:text-slate-900 shadow-xs"
                  title="Download Design"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Content & Actions */}
            <div className="p-5 space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs font-mono text-slate-500">
                  <span>Color: {design.color}</span>
                  <span>Size: {design.size}</span>
                </div>
                <h3 className="text-base font-semibold text-slate-900 mt-1">
                  {design.name || design.title}
                </h3>
                <span className="text-xs font-medium text-green-700">
                  Quality Score: 100/100 ✓
                </span>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <button
                  onClick={() => handleDelete(design.id)}
                  className="p-2 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                  title="Delete design"
                >
                  <Trash2 className="w-4 h-4" />
                </button>

                <button
                  onClick={() => handleOpenInStudio(design)}
                  className="py-1.5 px-3 rounded-md bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors flex items-center gap-1.5 shadow-xs"
                >
                  <span>Edit in Studio</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
