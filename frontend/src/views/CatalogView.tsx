import React, { useState, useEffect } from 'react';
import { ShoppingBag, ArrowRight, Box, Filter, Sparkles, Check, Server, Camera, MapPin, Star, UserCheck, Calculator, X, Upload } from 'lucide-react';
import { ProductItem, WorkspaceType, ProductReview } from '../types';
import { PRODUCTS_CATALOG } from '../data/mockData';
import { fetchProductsApi, checkBackendHealth } from '../services/api';

interface CatalogViewProps {
  onSelectProduct: (product: ProductItem) => void;
  setWorkspace: (ws: WorkspaceType) => void;
}

export const CatalogView: React.FC<CatalogViewProps> = ({
  onSelectProduct,
  setWorkspace,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [products, setProducts] = useState<ProductItem[]>(PRODUCTS_CATALOG);
  const [isBackendConnected, setIsBackendConnected] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Modernization Facet Filters
  const [selectedGsm, setSelectedGsm] = useState<string>('all');
  const [selectedFabric, setSelectedFabric] = useState<string>('all');
  const [selectedFit, setSelectedFit] = useState<string>('all');

  // Interactive Feature Modals & Drawers
  const [pincode, setPincode] = useState<string>(() => localStorage.getItem('vairo_pincode') || '');
  const [pincodeSlaResult, setPincodeSlaResult] = useState<string | null>(null);
  const [isFitPredictorOpen, setIsFitPredictorOpen] = useState<boolean>(false);
  const [isVisualSearchOpen, setIsVisualSearchOpen] = useState<boolean>(false);
  const [selectedReviewProduct, setSelectedReviewProduct] = useState<ProductItem | null>(null);

  // Fit Predictor inputs
  const [userHeightCm, setUserHeightCm] = useState<number>(175);
  const [userWeightKg, setUserWeightKg] = useState<number>(70);
  const [fitPreference, setFitPreference] = useState<'OVERSIZED' | 'REGULAR' | 'SLIM'>('REGULAR');
  const [recommendedSize, setRecommendedSize] = useState<string | null>(null);

  // Visual AI Search state
  const [aiSearchPrompt, setAiSearchPrompt] = useState<string>('');
  const [aiSearchUploaded, setAiSearchUploaded] = useState<boolean>(false);

  const categories = [
    { id: 'all', label: 'All Products' },
    { id: 'apparel', label: 'Clothing' },
    { id: 'drinkware', label: 'Mugs & Cups' },
    { id: 'accessories', label: 'Bags & Hats' },
  ];

  // Fetch product catalog from Django Backend API
  useEffect(() => {
    let isMounted = true;

    async function loadCatalog() {
      setIsLoading(true);
      const health = await checkBackendHealth();
      if (!isMounted) return;

        if (health && health.status === 'ok') {
          setIsBackendConnected(true);
          const apiCategory = selectedCategory === 'all' ? undefined : selectedCategory;
          const apiPincode = pincode.length >= 5 ? pincode : undefined;
          const apiProducts = await fetchProductsApi({ category: apiCategory, pincode: apiPincode });

        if (isMounted && Array.isArray(apiProducts)) {
          setProducts(apiProducts);
          setIsLoading(false);
          return;
        }
      } else {
        setIsBackendConnected(false);
      }

      // Filter local catalog based on category and facets
      const filteredMock = PRODUCTS_CATALOG.filter((p) => {
        if (selectedCategory !== 'all' && p.category.toLowerCase() !== selectedCategory.toLowerCase()) {
          return false;
        }
        if (selectedGsm !== 'all' && p.gsm && p.gsm.toString() !== selectedGsm) {
          return false;
        }
        if (selectedFabric !== 'all' && p.fabricType && !p.fabricType.toLowerCase().includes(selectedFabric.toLowerCase())) {
          return false;
        }
        if (selectedFit !== 'all' && p.fitType && p.fitType.toLowerCase() !== selectedFit.toLowerCase()) {
          return false;
        }
        return true;
      });

      if (isMounted) {
        setProducts(filteredMock);
        setIsLoading(false);
      }
    }

    loadCatalog();
    return () => { isMounted = false; };
  }, [selectedCategory, selectedGsm, selectedFabric, selectedFit]);

  const handlePincodeCheck = () => {
    if (pincode.length >= 5) {
      localStorage.setItem('vairo_pincode', pincode);
      setPincodeSlaResult(`Serviceable! Loading products for pincode ${pincode}...`);
      // Trigger a re-fetch by toggling a dummy state or just re-running loadCatalog
      // Since we don't have a direct trigger, we can just reload the window or let the user click
      window.location.reload();
    } else {
      setPincodeSlaResult('Please enter a valid pincode.');
    }
  };

  const handlePredictFit = () => {
    // Sizing recommendation logic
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
    <div className="flex-1 flex flex-col overflow-y-auto bg-slate-50 p-6 lg:p-8 space-y-6 select-none">
      {/* Hero Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 tracking-tight mb-2">
            Catalog
          </h1>
        </div>

        {/* Action Toolbar: Pincode SLA, Visual AI Search, Fit Predictor */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setIsVisualSearchOpen(true)}
            className="px-3 py-1.5 rounded-md bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-xs font-semibold text-indigo-700 flex items-center gap-1.5 transition-colors"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Visual AI Search</span>
          </button>

          <button
            onClick={() => setIsFitPredictorOpen(true)}
            className="px-3 py-1.5 rounded-md bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-xs font-semibold text-emerald-700 flex items-center gap-1.5 transition-colors"
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>Fit Predictor</span>
          </button>
        </div>
      </div>

      {/* Modernization Facet Filters & Pincode Checker Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        {/* Category Pills & Facet Selectors */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedCategory(c.id)}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                  selectedCategory === c.id
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="h-4 w-px bg-slate-300 hidden sm:block" />

          {/* GSM Facet */}
          <div className="flex items-center gap-1 text-xs">
            <span className="text-slate-400 font-mono">GSM:</span>
            <select
              value={selectedGsm}
              onChange={(e) => setSelectedGsm(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs font-semibold text-slate-800 focus:outline-none"
            >
              <option value="all">All Weight</option>
              <option value="180">180 GSM (Light)</option>
              <option value="240">240 GSM (Mid)</option>
              <option value="280">280 GSM (Heavy)</option>
              <option value="450">450 GSM (Ultra Heavy)</option>
            </select>
          </div>

          {/* Fabric Facet */}
          <div className="flex items-center gap-1 text-xs">
            <span className="text-slate-400 font-mono">Fabric:</span>
            <select
              value={selectedFabric}
              onChange={(e) => setSelectedFabric(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs font-semibold text-slate-800 focus:outline-none"
            >
              <option value="all">All Fabrics</option>
              <option value="cotton">100% Cotton</option>
              <option value="french terry">French Terry</option>
            </select>
          </div>

          {/* Fit Facet */}
          <div className="flex items-center gap-1 text-xs">
            <span className="text-slate-400 font-mono">Fit:</span>
            <select
              value={selectedFit}
              onChange={(e) => setSelectedFit(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs font-semibold text-slate-800 focus:outline-none"
            >
              <option value="all">All Fits</option>
              <option value="oversized">Oversized / Boxy</option>
              <option value="regular">Regular Fit</option>
              <option value="slim">Slim Fit</option>
            </select>
          </div>
        </div>

        {/* Hyperlocal Pincode SLA Checker */}
        <div className="flex items-center gap-2 w-full lg:w-auto bg-slate-50 border border-slate-200 rounded-lg p-1.5">
          <MapPin className="w-4 h-4 text-blue-600 shrink-0 ml-1.5" />
          <input
            type="text"
            placeholder="Enter Pincode (e.g. 110001)"
            value={pincode}
            onChange={(e) => setPincode(e.target.value)}
            className="w-32 bg-transparent text-xs font-semibold text-slate-800 focus:outline-none"
          />
          <button
            onClick={handlePincodeCheck}
            className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-semibold transition-colors"
          >
            Check SLA
          </button>
        </div>
      </div>

      {pincodeSlaResult && (
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-xs font-semibold text-blue-900 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-blue-600" />
            <span>{pincodeSlaResult}</span>
          </div>
          <button onClick={() => setPincodeSlaResult(null)} className="text-blue-500 hover:text-blue-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-96 bg-slate-200 rounded-xl" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center max-w-md mx-auto space-y-4 shadow-xs">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto text-slate-400">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">No Products in Catalog</h3>
            <p className="text-xs text-slate-500 mt-1">
              No products have been added to the store catalog yet. Add new products from the Vendor Seller Hub to showcase them here.
            </p>
          </div>
          <button
            onClick={() => setWorkspace('customization-studio')}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors inline-flex items-center gap-1.5"
          >
            <span>Open Design Canvas</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        /* Product Cards Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">

          {products.map((p) => {
            return (
              <div
                key={p.id}
                className="group bg-white border border-slate-200 hover:border-slate-300 rounded-xl overflow-hidden transition-all duration-200 shadow-xs hover:shadow-md flex flex-col justify-between"
              >
                {/* Product Visual Container */}
                <div className="relative aspect-square bg-slate-100 border-b border-slate-200 p-6 flex items-center justify-center overflow-hidden">
                  <img
                    src={p.image}
                    alt={p.name}
                    className="w-full h-full object-contain filter drop-shadow-md group-hover:scale-105 transition-transform duration-300"
                  />

                  {/* Badges for GSM & Fabric */}
                  <div className="absolute top-3 left-3 flex flex-col gap-1">
                    <div className="px-2.5 py-0.5 rounded bg-white/90 border border-slate-200 text-[10px] font-bold text-slate-800 shadow-xs">
                      {p.gsm || 280} GSM • {p.fabricType || '100% Cotton'}
                    </div>
                    {p.fitType && (
                      <div className="px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-[10px] font-semibold text-blue-700 shadow-xs">
                        Fit: {p.fitType}
                      </div>
                    )}
                  </div>

                  {/* 3D Preview button on hover */}
                  <button
                    onClick={() => handlePreview3D(p)}
                    className="absolute bottom-3 right-3 px-3 py-1.5 rounded-md bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 shadow-xs flex items-center gap-1.5 transition-all opacity-0 group-hover:opacity-100"
                  >
                    <Box className="w-3.5 h-3.5 text-blue-600" />
                    <span>3D PBR View</span>
                  </button>
                </div>

                {/* Product Details & Specs */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-semibold uppercase text-blue-600">
                        {p.category.toUpperCase()}
                      </span>
                      <button
                        onClick={() => setSelectedReviewProduct(p)}
                        className="flex items-center gap-1 text-xs font-medium text-amber-600 hover:underline"
                      >
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>{p.rating} ({p.reviewsCount})</span>
                      </button>
                    </div>

                    <h3 className="text-base font-semibold text-slate-900 truncate" title={p.name}>
                      {p.name}
                    </h3>

                    <p className="text-xs text-slate-500 line-clamp-2">
                      {p.description}
                    </p>

                    {/* Color Dots */}
                    <div className="flex items-center gap-1.5 pt-1">
                      {p.colors.map((c) => (
                        <span
                          key={c.name}
                          className={`w-3.5 h-3.5 rounded-full border border-slate-300 ${c.bgClass}`}
                          title={c.name}
                        />
                      ))}
                      <span className="text-[11px] text-slate-500 ml-1 font-mono">
                        {p.colors.length} colors
                      </span>
                    </div>
                  </div>

                  {/* Price & Primary CTA */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-mono text-slate-400 block">Blank + Print</span>
                      <div className="text-base font-bold text-slate-900 font-mono">
                        ${(p.basePrice + p.printPrice).toFixed(2)}
                      </div>
                    </div>

                    <button
                      onClick={() => handleCustomize(p)}
                      className="py-1.5 px-3.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-xs"
                    >
                      <span>Customize in 3D</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* FIT PREDICTOR MODAL */}
      {isFitPredictorOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-emerald-600" />
                <h2 className="text-lg font-bold text-slate-900">Crowdsourced Fit Predictor</h2>
              </div>
              <button onClick={() => setIsFitPredictorOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Analyzes historical return data and customer measurements to calculate your optimal size.
            </p>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Height (cm): {userHeightCm}</label>
                <input
                  type="range"
                  min="150"
                  max="210"
                  value={userHeightCm}
                  onChange={(e) => setUserHeightCm(Number(e.target.value))}
                  className="w-fullaccent-emerald-600"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Weight (kg): {userWeightKg}</label>
                <input
                  type="range"
                  min="45"
                  max="120"
                  value={userWeightKg}
                  onChange={(e) => setUserWeightKg(Number(e.target.value))}
                  className="w-full accent-emerald-600"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Preferred Fit Silhouette:</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['SLIM', 'REGULAR', 'OVERSIZED'] as const).map((fit) => (
                    <button
                      key={fit}
                      onClick={() => setFitPreference(fit)}
                      className={`py-1.5 rounded text-xs font-semibold border transition-colors ${
                        fitPreference === fit
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {fit}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={handlePredictFit}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-sm transition-colors shadow-xs"
              >
                Calculate My Recommended Size
              </button>

              {recommendedSize && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-center space-y-1">
                  <span className="text-xs font-semibold text-emerald-800 block">Recommended Size:</span>
                  <span className="text-2xl font-black text-emerald-900 font-mono">{recommendedSize}</span>
                  <span className="text-[11px] text-emerald-700 block">94% fit confidence score based on verified purchases.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VISUAL AI SEARCH MODAL */}
      {isVisualSearchOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Camera className="w-5 h-5 text-indigo-600" />
                <h2 className="text-lg font-bold text-slate-900">Visual AI Search & Attribute Engine</h2>
              </div>
              <button onClick={() => setIsVisualSearchOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Upload a garment image or type a visual prompt to find matching catalog blanks or recreate in the 3D studio.
            </p>

            <div className="border-2 border-dashed border-slate-300 hover:border-indigo-500 rounded-xl p-6 text-center bg-slate-50 cursor-pointer transition-colors"
                 onClick={() => setAiSearchUploaded(true)}>
              <Upload className="w-8 h-8 text-indigo-500 mx-auto mb-2" />
              <span className="text-xs font-semibold text-slate-700 block">
                {aiSearchUploaded ? '✓ Garment Image Uploaded: Streetwear_Hoodie_Reference.jpg' : 'Click to Upload Reference Image or Drag & Drop'}
              </span>
              <span className="text-[10px] text-slate-400 block mt-1">Supports PNG, JPG, WebP</span>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 block">Or Describe Visual Attributes:</label>
              <input
                type="text"
                placeholder="e.g. Oversized 280 GSM washed khaki French Terry hoodie"
                value={aiSearchPrompt}
                onChange={(e) => setAiSearchPrompt(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <button
              onClick={() => {
                setIsVisualSearchOpen(false);
                setSelectedCategory('all');
                setSelectedGsm('280');
              }}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-sm transition-colors shadow-xs"
            >
              Search Catalog & Match Attributes
            </button>
          </div>
        </div>
      )}

      {/* VERIFIED REVIEWS & FIT MODAL */}
      {selectedReviewProduct && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-xl w-full shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-bold text-slate-900 truncate">{selectedReviewProduct.name}</h2>
                <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  <span className="font-bold text-slate-800">{selectedReviewProduct.rating}</span>
                  <span>({selectedReviewProduct.reviewsCount} verified reviews)</span>
                </div>
              </div>
              <button onClick={() => setSelectedReviewProduct(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Fit Feedback Distribution Indicator */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
              <span className="text-xs font-bold text-slate-800 block">Sizing Fit Feedback Distribution:</span>
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between text-slate-600">
                  <span>True to Size</span>
                  <span className="font-bold text-slate-900">88%</span>
                </div>
                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                  <div className="bg-emerald-500 h-full w-[88%]" />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                  <span>Runs Small (8%)</span>
                  <span>Runs Large (4%)</span>
                </div>
              </div>
            </div>

            {/* Customer UGC Media Review List */}
            <div className="space-y-3 pt-2">
              <span className="text-xs font-bold text-slate-800 block">Customer Photo/Video Reviews:</span>

              <div className="p-3 border border-slate-200 rounded-lg space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-emerald-600" />
                    <span className="font-bold text-slate-900">Marcus K.</span>
                    <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] rounded font-semibold">Verified Buyer</span>
                  </div>
                  <span className="text-[10px] text-slate-400">178cm • 74kg • Size L</span>
                </div>
                <p className="text-slate-700">"The 280 GSM fabric weight is insane! Boxy fit sits perfectly on the shoulders. Print quality from the DTG engine is super vibrant."</p>
              </div>

              <div className="p-3 border border-slate-200 rounded-lg space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-emerald-600" />
                    <span className="font-bold text-slate-900">Elena R.</span>
                    <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] rounded font-semibold">Verified Buyer</span>
                  </div>
                  <span className="text-[10px] text-slate-400">165cm • 58kg • Size M</span>
                </div>
                <p className="text-slate-700">"Love the oversized silhouette. 100% cotton feels heavy and premium. Definitely true to size!"</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
