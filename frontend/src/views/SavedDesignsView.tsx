import React, { useState, useCallback, useEffect } from 'react';
import { Bookmark, Trash2, ArrowRight, Download, Share2, Plus, Image as ImageIcon } from 'lucide-react';
import { WorkspaceType, ProductItem } from '../types';
import { designApi } from '../services/api';
import { LoadingSkeleton, EmptyState, ErrorBanner } from '../components/ui/StatePanel';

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
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const fetchDesigns = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await designApi.listDesigns();
      setDesigns(Array.isArray(data) ? data : []);
    } catch {
      setErrorMsg('Could not load saved designs. Sign in and verify the Django API is running.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDesigns();
  }, [fetchDesigns]);

  const handleDelete = async (id: string) => {
    try {
      await designApi.deleteDesign(id);
      setDesigns((prev) => prev.filter((d) => d.id !== id));
    } catch {
      setActionNotice('Unable to delete design right now. Please try again.');
    }
  };

  const handleOpenInStudio = (design: any) => {
    const thumb = design.thumbnail_url || design.thumbnailUrl || '';
    onApplyArtworkToStudio(thumb, design.name || design.title || 'Custom Design');
    setWorkspace('customization-studio');
  };

  const handleDownload = (design: any) => {
    const url = design.thumbnail_url || design.thumbnailUrl;
    if (!url) {
      setActionNotice('No downloadable artwork file is attached to this design yet.');
      return;
    }
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(design.name || design.title || 'vairo-design').replace(/\s+/g, '-').toLowerCase()}.png`;
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="flex-1 flex flex-col overflow-y-auto bg-surface-container-low p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-surface-container-high pb-5">
        <div>
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-on-surface tracking-tight">
            Saved Designs
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Reopen drafts in the Design Editor, download artwork, or share links.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setWorkspace('customization-studio')}
          className="min-h-[40px] px-4 py-2 bg-primary hover:bg-primary-container text-white rounded-lg text-xs font-medium transition-colors inline-flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New design</span>
        </button>
      </div>

      {errorMsg && <ErrorBanner message={errorMsg} onRetry={fetchDesigns} />}
      {actionNotice && <ErrorBanner tone="warning" message={actionNotice} />}

      {loading ? (
        <LoadingSkeleton variant="cards" count={3} label="Loading saved designs" />
      ) : designs.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No saved designs yet"
          description="Create custom artwork in the Design Editor or AI Art Studio and save it to access it from any session."
          actionLabel="Open Design Editor"
          onAction={() => setWorkspace('customization-studio')}
          secondaryActionLabel="Browse Catalog"
          onSecondaryAction={() => setWorkspace('explore-store')}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {designs.map((design) => {
            const thumb = design.thumbnail_url || design.thumbnailUrl || '';
            const imgFailed = !thumb || Boolean(failedImages[design.id]);
            const title = design.name || design.title || 'Untitled Design';
            const metaLine = [
              design.product_name || 'Custom product',
              design.color || null,
              design.size || null,
            ]
              .filter(Boolean)
              .join(' · ');

            return (
              <article
                key={design.id}
                className="group bg-surface border border-surface-container-high hover:border-slate-300 rounded-xl overflow-hidden transition-all duration-200 flex flex-col justify-between"
              >
                <div className="relative aspect-[4/3] bg-surface-container p-6 flex items-center justify-center overflow-hidden border-b border-surface-container-high">
                  {!imgFailed ? (
                    <img
                      src={thumb}
                      alt={title}
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [design.id]: true }))
                      }
                      className="w-full h-full object-contain group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-on-surface-variant gap-2">
                      <ImageIcon className="w-9 h-9 opacity-40" />
                      <span className="text-xs">No preview image</span>
                    </div>
                  )}

                  <div className="absolute bottom-3 right-3 flex items-center gap-1.5 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={onOpenShareModal}
                      className="p-2 rounded-lg bg-surface hover:bg-surface-container-low border border-surface-container-high text-on-surface-variant hover:text-on-surface"
                      aria-label={`Share ${title}`}
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownload(design)}
                      className="p-2 rounded-lg bg-surface hover:bg-surface-container-low border border-surface-container-high text-on-surface-variant hover:text-on-surface"
                      aria-label={`Download ${title}`}
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="p-5 space-y-4">
                  <div>
                    <p className="text-xs text-on-surface-variant truncate">{metaLine}</p>
                    <h3 className="text-base font-display font-semibold text-on-surface mt-1 truncate">
                      {title}
                    </h3>
                  </div>

                  <div className="pt-3 border-t border-surface-container flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleDelete(design.id)}
                      className="p-2 rounded-lg text-on-surface-variant hover:text-red-600 hover:bg-red-50 transition-colors"
                      aria-label={`Delete ${title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenInStudio(design)}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-primary text-white text-xs font-medium hover:bg-primary-container transition-colors inline-flex items-center gap-1.5"
                    >
                      <span>Edit in Studio</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
