import React, { useState, useEffect, useCallback } from 'react';
import {
  ShoppingBag,
  ArrowRight,
  Box,
  Check,
  Camera,
  MapPin,
  Star,
  UserCheck,
  Calculator,
  X,
  Upload,
} from 'lucide-react';
import { ProductItem, WorkspaceType } from '../types';
import { PRODUCTS_CATALOG } from '../data/mockData';
import { fetchProductsApi, checkBackendHealth } from '../services/api';
import { LoadingSkeleton, EmptyState, ErrorBanner } from '../components/ui/StatePanel';

interface CatalogViewProps {
  onSelectProduct: (product: ProductItem) => void;
  setWorkspace: (ws: WorkspaceType) => void;
}

export const CatalogView: React.FC<CatalogViewProps> = ({
  onSelectProduct,
  setWorkspace,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [isBackendConnected, setIsBackendConnected] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  // Facet filters
  const [selectedGsm, setSelectedGsm] = useState<string>('all');
  const [selectedFabric, setSelectedFabric] = useState<string>('all');
  const [selectedFit, setSelectedFit] = useState<string>('all');

  // Feature modals
  const [pincode, setPincode] = useState<string>(() => {
    try {
      return localStorage.getItem('vairo_pincode') || '';
    } catch {
      return '';
    }
  });
  const [appliedPincode, setAppliedPincode] = useState<string>(() => {
    try {
      return localStorage.getItem('vairo_pincode') || '';
    } catch {
      return '';
    }
  });
  const [pincodeSlaResult, setPincodeSlaResult] = useState<string | null>(null);
  const [isFitPredictorOpen, setIsFitPredictorOpen] = useState<boolean>(false);
  const [isVisualSearchOpen, setIsVisualSearchOpen] = useState<boolean>(false);
  const [selectedReviewProduct, setSelectedReviewProduct] = useState<ProductItem | null>(null);

  // Fit Predictor state
  const [userHeightCm, setUserHeightCm] = useState<number>(175);
  const [userWeightKg, setUserWeightKg] = useState<number>(70);
  const [fitPreference, setFitPreference] = useState<'OVERSIZED' | 'REGULAR' | 'SLIM'>('REGULAR');
  const [recommendedSize, setRecommendedSize] = useState<string | null>(null);

  // Visual AI Search state
  const [aiSearchPrompt, setAiSearchPrompt] = useState<string>('');
  const [aiSearchUploaded, setAiSearchUploaded] = useState<boolean>(false);

  const categories = [
    { id: 'all', label: 'All' },
    { id: 'apparel', label: 'Apparel' },
    { id: 'drinkware', label: 'Drinkware' },
    { id: 'accessories', label: 'Accessories' },
  ];

  const loadCatalog = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const health = await checkBackendHealth();
      if (health && health.status === 'ok') {
        setIsBackendConnected(true);
        const apiCategory = selectedCategory === 'all' ? undefined : selectedCategory;
        const apiPincode = appliedPincode.length >= 5 ? appliedPincode : undefined;
        const apiProducts = await fetchProductsApi({
          category: apiCategory,
          pincode: apiPincode,
        });

        const filteredApi = apiProducts.filter((p) => {
          if (selectedGsm !== 'all' && p.gsm && p.gsm.toString() !== selectedGsm) return false;
          if (
            selectedFabric !== 'all' &&
            p.fabricType &&
            !p.fabricType.toLowerCase().includes(selectedFabric.toLowerCase())
          ) {
            return false;
          }
          if (
            selectedFit !== 'all' &&
            p.fitType &&
            p.fitType.toLowerCase() !== selectedFit.toLowerCase()
          ) {
            return false;
          }
          return true;
        });

        setProducts(filteredApi);
        setIsLoading(false);
        return;
      }
    } catch {
      // handled below as disconnected preview mode
    }

    setIsBackendConnected(false);
    setErrorMsg(
      'Showing preview sample catalog because the Django API server is not reachable right now.'
    );

    const filteredMock = PRODUCTS_CATALOG.filter((p) => {
      if (
        selectedCategory !== 'all' &&
        p.category.toLowerCase() !== selectedCategory.toLowerCase()
      ) {
        return false;
      }
      if (selectedGsm !== 'all' && p.gsm && p.gsm.toString() !== selectedGsm) {
        return false;
      }
      if (
        selectedFabric !== 'all' &&
        p.fabricType &&
        !p.fabricType.toLowerCase().includes(selectedFabric.toLowerCase())
      ) {
        return false;
      }
      if (
        selectedFit !== 'all' &&
        p.fitType &&
        p.fitType.toLowerCase() !== selectedFit.toLowerCase()
      ) {
        return false;
      }
      return true;
    });

    setProducts(filteredMock);
    setIsLoading(false);
  }, [selectedCategory, selectedGsm, selectedFabric, selectedFit, appliedPincode]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    const syncPincode = () => {
      try {
        const stored = localStorage.getItem('vairo_pincode') || '';
        setPincode(stored);
        setAppliedPincode(stored);
      } catch {
        // ignore storage errors
      }
    };
    window.addEventListener('vairo_pincode_updated', syncPincode);
    return () => window.removeEventListener('vairo_pincode_updated', syncPincode);
  }, []);

  const handlePincodeCheck = () => {
    const cleaned = pincode.trim();
    if (cleaned.length >= 5) {
      try {
        localStorage.setItem('vairo_pincode', cleaned);
      } catch {
        // ignore
      }
      setAppliedPincode(cleaned);
      setPincodeSlaResult(`Filtering catalog availability for postal code ${cleaned}.`);
    } else if (cleaned.length === 0) {
      try {
        localStorage.removeItem('vairo_pincode');
      } catch {
        // ignore
      }
      setAppliedPincode('');
      setPincodeSlaResult('Postal code filter cleared.');
    } else {
      setPincodeSlaResult('Enter a valid 5–6 digit postal code.');
    }
  };

  const handleClearFilters = () => {
    setSelectedCategory('all');
    setSelectedGsm('all');
    setSelectedFabric('all');
    setSelectedFit('all');
  };

  const handlePredictFit = () => {
    let size = 'M';
    if (userHeightCm > 180 || userWeightKg > 80) size = 'L';
    if (userHeightCm > 188 || userWeightKg > 92) size = 'XL';
    if (fitPreference === 'OVERSIZED') {
      if (size === 'M') size = 'L';
      else if (size === 'L') size = 'XL';
    }
    setRecommendedSize(size);
  };

  const handleCustomize = (product: ProductItem) => {
    onSelectProduct(product);
    setWorkspace('customization-studio');
  };

  const handlePreview3D = (product: ProductItem) => {
    onSelectProduct(product);
    setWorkspace('3d-lab');
  };

  return (
    <div className="flex-1 flex flex-col overflow-y-auto bg-surface-container-low p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-surface-container-high pb-5">
        <div>
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-on-surface tracking-tight">
            Product Catalog
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Select a blank garment or accessory to customize in 2D and preview in real 3D.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setIsVisualSearchOpen(true)}
            className="min-h-[40px] px-3.5 py-2 rounded-lg bg-surface hover:bg-surface-container border border-surface-container-high text-xs font-medium text-on-surface flex items-center gap-1.5 transition-colors"
          >
            <Camera className="w-3.5 h-3.5 text-primary" />
            <span>Visual Match</span>
          </button>
          <button
            type="button"
            onClick={() => setIsFitPredictorOpen(true)}
            className="min-h-[40px] px-3.5 py-2 rounded-lg bg-surface hover:bg-surface-container border border-surface-container-high text-xs font-medium text-on-surface flex items-center gap-1.5 transition-colors"
          >
            <Calculator className="w-3.5 h-3.5 text-primary" />
            <span>Size Guide</span>
          </button>
        </div>
      </div>

      {/* Backend preview-mode notice */}
      {!isBackendConnected && errorMsg && (
        <ErrorBanner
          tone="warning"
          title="Preview sample data"
          message={errorMsg}
          onRetry={loadCatalog}
        />
      )}

      {/* Filter Bar */}
      <div className="bg-surface border border-surface-container-high rounded-xl p-3 sm:p-4 flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1 bg-surface-container p-1 rounded-lg">
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCategory(c.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedCategory === c.id
                    ? 'bg-primary text-white'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 flex-wrap text-xs">
            <select
              aria-label="Filter by GSM weight"
              value={selectedGsm}
              onChange={(e) => setSelectedGsm(e.target.value)}
              className="h-9 bg-surface-container-low border border-surface-container-high rounded-lg px-2.5 text-xs font-medium text-on-surface focus:outline-none"
            >
              <option value="all">All weights</option>
              <option value="180">180 GSM</option>
              <option value="240">240 GSM</option>
              <option value="280">280 GSM</option>
              <option value="450">450 GSM</option>
            </select>

            <select
              aria-label="Filter by fabric"
              value={selectedFabric}
              onChange={(e) => setSelectedFabric(e.target.value)}
              className="h-9 bg-surface-container-low border border-surface-container-high rounded-lg px-2.5 text-xs font-medium text-on-surface focus:outline-none"
            >
              <option value="all">All fabrics</option>
              <option value="cotton">Cotton</option>
              <option value="french terry">French Terry</option>
            </select>

            <select
              aria-label="Filter by fit"
              value={selectedFit}
              onChange={(e) => setSelectedFit(e.target.value)}
              className="h-9 bg-surface-container-low border border-surface-container-high rounded-lg px-2.5 text-xs font-medium text-on-surface focus:outline-none"
            >
              <option value="all">All fits</option>
              <option value="oversized">Oversized</option>
              <option value="regular">Regular</option>
              <option value="slim">Slim</option>
            </select>
          </div>
        </div>

        {/* Postal Code Filter */}
        <div className="flex items-center gap-2 bg-surface-container-low border border-surface-container-high rounded-lg p-1 self-start xl:self-auto">
          <MapPin className="w-4 h-4 text-primary shrink-0 ml-2" />
          <input
            type="text"
            placeholder="Postal code"
            aria-label="Check delivery postal code"
            value={pincode}
            onChange={(e) => setPincode(e.target.value)}
            className="w-28 bg-transparent text-xs font-medium text-on-surface focus:outline-none tabular-nums"
          />
          <button
            type="button"
            onClick={handlePincodeCheck}
            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-md text-xs font-medium transition-colors whitespace-nowrap"
          >
            Apply
          </button>
        </div>
      </div>

      {pincodeSlaResult && (
        <div className="px-4 py-2.5 bg-blue-50 border border-blue-200 rounded-lg text-xs font-medium text-blue-900 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <Check className="w-4 h-4 text-primary shrink-0" />
            {pincodeSlaResult}
          </span>
          <button
            type="button"
            onClick={() => setPincodeSlaResult(null)}
            className="text-blue-600 hover:text-blue-900"
            aria-label="Dismiss postal code message"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* States: Loading / Empty / Grid */}
      {isLoading ? (
        <LoadingSkeleton variant="cards" count={6} label="Loading product catalog" />
      ) : products.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="No matching products"
          description="No items match your current filters. Clear filters to browse the full catalog or jump straight into the studio."
          actionLabel="Clear filters"
          onAction={handleClearFilters}
          secondaryActionLabel="Open Design Editor"
          onSecondaryAction={() => setWorkspace('customization-studio')}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((p) => {
            const imgFailed = Boolean(failedImages[p.id]);
            const specLine = [
              p.gsm ? `${p.gsm} GSM` : null,
              p.fabricType || null,
              p.fitType ? p.fitType.toLowerCase() : null,
            ]
              .filter(Boolean)
              .join(' · ');

            return (
              <article
                key={p.id}
                className="group bg-surface border border-surface-container-high hover:border-slate-300 rounded-xl overflow-hidden transition-all duration-200 flex flex-col justify-between"
              >
                {/* Media Frame */}
                <div className="relative aspect-[4/3] bg-surface-container p-6 flex items-center justify-center overflow-hidden border-b border-surface-container-high">
                  {!imgFailed && p.image ? (
                    <img
                      src={p.image}
                      alt={p.name}
                      onError={() => setFailedImages((prev) => ({ ...prev, [p.id]: true }))}
                      className="w-full h-full object-contain group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-on-surface-variant gap-2">
                      <Box className="w-10 h-10 opacity-40" />
                      <span className="text-xs font-medium">{p.category}</span>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => handlePreview3D(p)}
                    className="absolute bottom-3 right-3 px-3 py-1.5 rounded-lg bg-slate-900/90 hover:bg-slate-900 text-white text-xs font-medium flex items-center gap-1.5 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
                  >
                    <Box className="w-3.5 h-3.5" />
                    <span>3D Preview</span>
                  </button>
                </div>

                {/* Card Copy */}
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-on-surface-variant">
                      <span className="font-medium text-primary">{p.category}</span>
                      <button
                        type="button"
                        onClick={() => setSelectedReviewProduct(p)}
                        className="inline-flex items-center gap-1 hover:text-on-surface tabular-nums"
                      >
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>{p.rating}</span>
                        <span>({p.reviewsCount})</span>
                      </button>
                    </div>

                    <h3 className="text-base font-display font-semibold text-on-surface truncate" title={p.name}>
                      {p.name}
                    </h3>

                    {specLine && (
                      <p className="text-xs text-on-surface-variant capitalize">{specLine}</p>
                    )}

                    <p className="text-xs text-on-surface-variant line-clamp-2 leading-relaxed">
                      {p.description}
                    </p>

                    <div className="flex items-center gap-1.5 pt-1">
                      {p.colors.slice(0, 6).map((c) => (
                        <span
                          key={c.name}
                          className="w-3.5 h-3.5 rounded-full border border-slate-300"
                          style={{ backgroundColor: c.hex }}
                          title={c.name}
                        />
                      ))}
                      <span className="text-[11px] text-on-surface-variant ml-1 tabular-nums">
                        {p.colors.length} {p.colors.length === 1 ? 'color' : 'colors'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-surface-container flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[11px] text-on-surface-variant block">
                        Blank + print
                      </span>
                      <span className="text-base font-semibold text-on-surface font-mono tabular-nums">
                        ${(p.basePrice + p.printPrice).toFixed(2)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCustomize(p)}
                      className="min-h-[40px] px-3.5 py-2 rounded-lg bg-primary hover:bg-primary-container text-white text-xs font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <span>Customize</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Fit Predictor Modal */}
      {isFitPredictorOpen && (
        <div className="fixed inset-0 bg-slate-950/50 flex items-center justify-center z-50 p-4">
          <div className="bg-surface rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4 border border-surface-container-high">
            <div className="flex items-center justify-between border-b border-surface-container pb-3">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-primary" />
                <h2 className="text-base font-display font-semibold text-on-surface">
                  Size &amp; Fit Predictor
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsFitPredictorOpen(false)}
                className="p-1 text-on-surface-variant hover:text-on-surface"
                aria-label="Close size predictor"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-on-surface block mb-1.5 tabular-nums">
                  Height: {userHeightCm} cm
                </label>
                <input
                  type="range"
                  min="150"
                  max="210"
                  value={userHeightCm}
                  onChange={(e) => setUserHeightCm(Number(e.target.value))}
                  className="w-full accent-primary"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-on-surface block mb-1.5 tabular-nums">
                  Weight: {userWeightKg} kg
                </label>
                <input
                  type="range"
                  min="45"
                  max="120"
                  value={userWeightKg}
                  onChange={(e) => setUserWeightKg(Number(e.target.value))}
                  className="w-full accent-primary"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-on-surface block mb-1.5">
                  Preferred fit
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['SLIM', 'REGULAR', 'OVERSIZED'] as const).map((fit) => (
                    <button
                      key={fit}
                      type="button"
                      onClick={() => setFitPreference(fit)}
                      className={`min-h-[40px] rounded-lg text-xs font-medium border transition-colors ${
                        fitPreference === fit
                          ? 'bg-primary text-white border-primary'
                          : 'bg-surface-container-low border-surface-container-high text-on-surface hover:bg-surface-container'
                      }`}
                    >
                      {fit.charAt(0) + fit.slice(1).toLowerCase()}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={handlePredictFit}
                className="w-full min-h-[44px] bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-lg text-sm transition-colors"
              >
                Calculate Size
              </button>

              {recommendedSize && (
                <div className="p-4 bg-surface-container-low border border-surface-container-high rounded-xl text-center">
                  <span className="text-xs text-on-surface-variant block">Recommended size</span>
                  <span className="text-2xl font-display font-bold text-on-surface font-mono">
                    {recommendedSize}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Visual Search Modal */}
      {isVisualSearchOpen && (
        <div className="fixed inset-0 bg-slate-950/50 flex items-center justify-center z-50 p-4">
          <div className="bg-surface rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-4 border border-surface-container-high">
            <div className="flex items-center justify-between border-b border-surface-container pb-3">
              <div className="flex items-center gap-2">
                <Camera className="w-5 h-5 text-primary" />
                <h2 className="text-base font-display font-semibold text-on-surface">
                  Visual Product Match
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsVisualSearchOpen(false)}
                className="p-1 text-on-surface-variant hover:text-on-surface"
                aria-label="Close visual match"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setAiSearchUploaded(true)}
              className="w-full border-2 border-dashed border-surface-container-highest hover:border-primary rounded-xl p-6 text-center bg-surface-container-low transition-colors"
            >
              <Upload className="w-7 h-7 text-primary mx-auto mb-2" />
              <span className="text-xs font-medium text-on-surface block">
                {aiSearchUploaded
                  ? 'Reference garment selected'
                  : 'Select a reference image (PNG, JPG, WebP)'}
              </span>
            </button>

            <input
              type="text"
              placeholder="Or describe attributes (e.g. heavy 280 GSM cotton tee)"
              value={aiSearchPrompt}
              onChange={(e) => setAiSearchPrompt(e.target.value)}
              className="w-full bg-surface-container-low border border-surface-container-high rounded-lg px-3 py-2.5 text-sm text-on-surface focus:outline-none"
            />

            <button
              type="button"
              onClick={() => {
                setIsVisualSearchOpen(false);
                setSelectedCategory('all');
                if (aiSearchPrompt.includes('280')) setSelectedGsm('280');
              }}
              className="w-full min-h-[44px] bg-primary hover:bg-primary-container text-white font-medium rounded-lg text-sm transition-colors"
            >
              Filter Matching Blanks
            </button>
          </div>
        </div>
      )}

      {/* Reviews Modal */}
      {selectedReviewProduct && (
        <div className="fixed inset-0 bg-slate-950/50 flex items-center justify-center z-50 p-4">
          <div className="bg-surface rounded-2xl p-6 max-w-xl w-full shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto border border-surface-container-high">
            <div className="flex items-center justify-between border-b border-surface-container pb-3">
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-display font-semibold text-on-surface truncate">
                  {selectedReviewProduct.name}
                </h2>
                <p className="text-xs text-on-surface-variant flex items-center gap-1 mt-0.5 tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  <span>{selectedReviewProduct.rating}</span>
                  <span>·</span>
                  <span>{selectedReviewProduct.reviewsCount} reviews</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReviewProduct(null)}
                className="p-1 text-on-surface-variant hover:text-on-surface"
                aria-label="Close reviews"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 bg-surface-container-low rounded-xl border border-surface-container space-y-2 text-xs">
              <div className="flex justify-between text-on-surface font-medium tabular-nums">
                <span>True to size</span>
                <span>88%</span>
              </div>
              <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden">
                <div className="bg-primary h-full w-[88%]" />
              </div>
              <div className="flex justify-between text-on-surface-variant tabular-nums">
                <span>Runs small 8%</span>
                <span>Runs large 4%</span>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3.5 border border-surface-container-high rounded-xl space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-medium text-on-surface">
                    <UserCheck className="w-3.5 h-3.5 text-primary" />
                    Marcus K. · Verified
                  </span>
                  <span className="text-on-surface-variant tabular-nums">178 cm · Size L</span>
                </div>
                <p className="text-on-surface-variant leading-relaxed">
                  Heavyweight fabric holds its structure nicely and the DTG ink sits flat with clean detail.
                </p>
              </div>
              <div className="p-3.5 border border-surface-container-high rounded-xl space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-medium text-on-surface">
                    <UserCheck className="w-3.5 h-3.5 text-primary" />
                    Elena R. · Verified
                  </span>
                  <span className="text-on-surface-variant tabular-nums">165 cm · Size M</span>
                </div>
                <p className="text-on-surface-variant leading-relaxed">
                  Relaxed fit matches the size chart accurately. Colors held up after washing.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
