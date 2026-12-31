import React, { useState, useEffect } from 'react';
import {
  Package,
  Plus,
  Search,
  Upload,
  Download,
  Filter,
  Tag,
  ToggleLeft,
  ToggleRight,
  Edit3,
  Trash2,
  Image as ImageIcon,
  Layers,
  Sparkles,
  DollarSign,
  AlertTriangle,
  CheckCircle2,
  X,
  Grid,
  List,
  SlidersHorizontal,
  FileSpreadsheet,
  Shirt,
  Scissors
} from 'lucide-react';
import { PRODUCTS_CATALOG } from '../data/mockData';
import { ProductItem, DetailedVendorProduct, VendorVariantStock } from '../types';
import { fetchProductsApi, deleteProductApi } from '../services/api';
import { LoadingSkeleton, EmptyState, ErrorBanner } from '../components/ui/StatePanel';

export const VendorProductsView: React.FC<{ setWorkspace?: (ws: any) => void }> = ({ setWorkspace }) => {
  const [products, setProducts] = useState<DetailedVendorProduct[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadProducts = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const prods = await fetchProductsApi();
      if (Array.isArray(prods)) {
        if (prods.length > 0) {
          // Map frontend ProductItem to DetailedVendorProduct
          const mapped: DetailedVendorProduct[] = prods.map(p => ({
            id: p.id,
            name: p.name,
            category: p.category,
            basePrice: p.basePrice,
            printPrice: p.printPrice,
            msrp: p.basePrice + p.printPrice * 2,
            rating: p.rating,
            reviewsCount: p.reviewsCount,
            image: p.image,
            mockup3D: p.mockup3D || p.image,
            colors: p.colors,
            sizes: p.sizes,
            printArea: p.printArea,
            dpi: p.dpi,
            description: p.description,
            isCustomizable: p.isCustomizable,
            isAiReady: p.isAiReady,
            surfaces: p.surfaces,
            fabricType: (p as any).fabricType || 'Standard',
            gsm: (p as any).gsm || 200,
            fitType: (p as any).fitType || 'REGULAR',
            sku: p.id,
            available: true,
            status: 'ACTIVE',
            stockTotal: 100,
            galleryImages: [p.image],
            variants: []
          }));
          setProducts(mapped);
          localStorage.setItem('vendor_products', JSON.stringify(mapped));
        } else {
          // If API returns empty list, show empty list and clear local cache
          setProducts([]);
          localStorage.removeItem('vendor_products');
        }
        setIsLoading(false);
        return;
      }
    } catch (e) {
      console.error('API fetch failed, falling back to localStorage', e);
      setLoadError('Unable to reach Django API. Showing cached local inventory if available.');
    }

    // Fallback to localStorage only if API request failed
    const stored = localStorage.getItem('vendor_products');
    if (stored) {
      setProducts(JSON.parse(stored));
    } else {
      setProducts([]);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    loadProducts();

    // Optional WebSocket for Real-time Dashboard Sync when a backend WS URL is configured
    const wsUrl = (import.meta as any).env?.VITE_WS_URL;
    if (!wsUrl) return;
    try {
      const ws = new WebSocket(wsUrl);
      ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.type === 'metrics_update' && data.message.event === 'product_added') {
          loadProducts(); // Refresh products when a new product is added
        }
      };
      return () => ws.close();
    } catch {
      // Ignore WS errors if backend is not running
    }
  }, []);

  // Listen to custom event from VendorAddProductView
  useEffect(() => {
    const handleLocalAdd = () => loadProducts();
    window.addEventListener('vendor_product_added', handleLocalAdd);
    return () => window.removeEventListener('vendor_product_added', handleLocalAdd);
  }, []);

  // Modals
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<DetailedVendorProduct | null>(null);
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvParsedCount, setCsvParsedCount] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<'basic' | 'images' | 'variants' | 'printSpecs' | 'margin'>('basic');

  // Notification Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Filtered Products
  const filteredProducts = products.filter(p => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.fabricType && p.fabricType.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = selectedCategory === 'ALL' || p.category === selectedCategory;
    const matchesStatus =
      selectedStatus === 'ALL' ||
      (selectedStatus === 'ACTIVE' && p.available) ||
      (selectedStatus === 'DRAFT' && !p.available) ||
      (selectedStatus === 'LOW_STOCK' && p.variants.some(v => v.stockCount <= v.lowStockThreshold));
    return matchesSearch && matchesCategory && matchesStatus;
  });

  // Metrics
  const activeCount = products.filter(p => p.available).length;
  const totalStock = products.reduce((sum, p) => sum + p.stockTotal, 0);
  const lowStockCount = products.filter(p => p.variants.some(v => v.stockCount <= v.lowStockThreshold)).length;

  // Toggle availability
  const toggleAvailability = (id: string) => {
    setProducts(prev =>
      prev.map(p => {
        if (p.id === id) {
          const next = !p.available;
          showToast(`Product "${p.name}" is now ${next ? 'Active in Store' : 'Hidden as Draft'}`);
          return { ...p, available: next, status: next ? 'ACTIVE' : 'DRAFT' };
        }
        return p;
      })
    );
  };

  // Delete product
  const handleDeleteProduct = async (id: string) => {
    const p = products.find(prod => prod.id === id);
    try {
      await deleteProductApi(id);
      setProducts(prev => {
        const next = prev.filter(prod => prod.id !== id);
        if (next.length === 0) {
          localStorage.removeItem('vendor_products');
        } else {
          localStorage.setItem('vendor_products', JSON.stringify(next));
        }
        return next;
      });
      showToast(`Product "${p?.name || id}" deleted successfully`);
    } catch (err: any) {
      console.error('Backend delete error:', err);
      showToast(err?.message || 'Failed to delete product. Please check permissions.');
    }
  };

  const handleOpenCreateModal = () => {
    if (setWorkspace) {
      setWorkspace('vendor-add-product');
    }
  };

  const handleOpenEditModal = (p: DetailedVendorProduct) => {
    setEditingProduct({ ...p });
    setActiveTab('basic');
    setIsEditModalOpen(true);
  };

  const handleSaveProduct = () => {
    if (!editingProduct || !editingProduct.name.trim()) {
      showToast('Please provide a valid product name before saving.');
      return;
    }

    setProducts(prev => {
      const exists = prev.some(p => p.id === editingProduct.id);
      if (exists) {
        return prev.map(p => (p.id === editingProduct.id ? editingProduct : p));
      }
      return [editingProduct, ...prev];
    });

    setIsEditModalOpen(false);
    showToast(`Saved product "${editingProduct.name}" to vendor catalog`);
  };

  // CSV Handle
  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setCsvFile(file);
      setCsvParsedCount(3); // Simulated parsed items
    }
  };

  const handleCommitCsvImport = () => {
    if (!csvFile) return;
    const importedSample: DetailedVendorProduct = {
      id: `csv_${Date.now()}`,
      name: 'Bulk Imported Organic Canvas Tote',
      category: 'Accessories',
      basePrice: 8.50,
      printPrice: 4.00,
      msrp: 19.99,
      rating: 4.8,
      reviewsCount: 0,
      image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?q=80&w=400&auto=format&fit=crop',
      mockup3D: 'https://images.unsplash.com/photo-1544816155-12df9643f363?q=80&w=400&auto=format&fit=crop',
      colors: [{ name: 'Natural Tan', hex: '#d7ccc8', bgClass: 'bg-amber-100' }],
      sizes: ['ONE_SIZE'],
      printArea: 'Front (30x35 cm)',
      dpi: 300,
      description: 'Imported heavy canvas eco-friendly tote bag.',
      isCustomizable: true,
      isAiReady: true,
      surfaces: ['Front'],
      fabricType: '100% Organic Canvas',
      gsm: 300,
      fitType: 'REGULAR',
      sku: 'VND-CSV-TOTE',
      available: true,
      status: 'ACTIVE',
      stockTotal: 500,
      galleryImages: [],
      variants: [],
    };

    setProducts(prev => [importedSample, ...prev]);
    setIsCsvModalOpen(false);
    setCsvFile(null);
    showToast(`Successfully imported ${csvParsedCount} products from ${csvFile.name}!`);
  };

  return (
    <div className="flex-1 overflow-auto bg-slate-50 p-6 select-text">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-3 rounded-xl shadow-xl border border-slate-800 flex items-center gap-2 animate-in fade-in slide-in-from-bottom-4">
          <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Package className="w-5 h-5 text-blue-600" />
            Vendor Product & Stock Management
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Add new custom products, edit specs, update colorway gallery images, manage inventory matrix, and import bulk stock CSVs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsCsvModalOpen(true)}
            className="flex items-center gap-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold px-3.5 py-2.5 rounded-lg shadow-xs transition-all"
          >
            <FileSpreadsheet className="w-4 h-4 text-green-600" />
            Bulk CSV Sync
          </button>
          <button
            onClick={handleOpenCreateModal}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2.5 rounded-lg shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            Add New Product
          </button>
        </div>
      </div>

      {/* Overview Metrics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <span className="text-xs text-slate-500 font-medium">Total Products</span>
          <div className="text-2xl font-bold text-slate-900 mt-1">{products.length}</div>
          <span className="text-[10px] text-green-600 font-medium mt-1 block">
            {activeCount} active in storefront
          </span>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <span className="text-xs text-slate-500 font-medium">Total Unit Inventory</span>
          <div className="text-2xl font-bold text-slate-900 mt-1">{totalStock.toLocaleString()}</div>
          <span className="text-[10px] text-slate-400 mt-1 block">Across all size/color SKUs</span>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <span className="text-xs text-slate-500 font-medium">Low Stock Alerts</span>
          <div className="text-2xl font-bold text-amber-600 mt-1">{lowStockCount}</div>
          <span className="text-[10px] text-amber-700 font-medium mt-1 block">Requires re-order restocking</span>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <span className="text-xs text-slate-500 font-medium">Platform Fee Status</span>
          <div className="text-2xl font-bold text-purple-600 mt-1">15% Fee</div>
          <span className="text-[10px] text-slate-400 mt-1 block">Standard vendor tier rate</span>
        </div>
      </div>

      {/* Toolbar: Search, Category, Status, View Toggle */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-6 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="flex flex-1 items-center gap-3 w-full md:w-auto">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by title, SKU, GSM or fabric..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>

          {/* Category Filter */}
          <select
            value={selectedCategory}
            onChange={e => setSelectedCategory(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white text-slate-700"
          >
            <option value="ALL">All Categories</option>
            <option value="Apparel">Apparel</option>
            <option value="Drinkware">Drinkware</option>
            <option value="Accessories">Accessories</option>
            <option value="Headwear">Headwear</option>
            <option value="Home & Living">Home & Living</option>
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={e => setSelectedStatus(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white text-slate-700"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active in Store</option>
            <option value="DRAFT">Draft / Hidden</option>
            <option value="LOW_STOCK">Low Stock Alert</option>
          </select>
        </div>

        {/* View Toggle Mode */}
        <div className="flex items-center gap-1 border border-slate-200 p-1 rounded-lg bg-slate-50 shrink-0">
          <button
            onClick={() => setViewMode('grid')}
            className={`p-1.5 rounded text-xs transition-all ${
              viewMode === 'grid' ? 'bg-white shadow-xs text-blue-600 font-semibold' : 'text-slate-500 hover:text-slate-900'
            }`}
            title="Grid View"
          >
            <Grid className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('table')}
            className={`p-1.5 rounded text-xs transition-all ${
              viewMode === 'table' ? 'bg-white shadow-xs text-blue-600 font-semibold' : 'text-slate-500 hover:text-slate-900'
            }`}
            title="Data Table View"
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {loadError && (
        <div className="mb-4">
          <ErrorBanner tone="warning" message={loadError} onRetry={loadProducts} />
        </div>
      )}

      {/* Grid View / Table View or Empty State */}
      {isLoading ? (
        <LoadingSkeleton variant="cards" count={4} label="Loading vendor products" />
      ) : filteredProducts.length > 0 ? (
        viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProducts.map(product => {
              const hasLowStock = product.variants.some(v => v.stockCount <= v.lowStockThreshold);

              return (
                <div
                  key={product.id}
                  className={`bg-white rounded-xl border transition-all overflow-hidden flex flex-col justify-between ${
                    product.available ? 'border-slate-200 shadow-xs hover:shadow-md' : 'border-slate-200 opacity-60 bg-slate-50/50'
                  }`}
                >
                  <div>
                    {/* Top Image Box */}
                    <div className="relative aspect-4/3 overflow-hidden bg-slate-100 group">
                      <img
                        src={product.image}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute top-3 left-3 flex flex-wrap gap-1">
                        <span className="text-[10px] font-mono font-bold bg-slate-900/80 text-white px-2 py-0.5 rounded backdrop-blur-xs">
                          {product.sku}
                        </span>
                        {product.gsm && (
                          <span className="text-[10px] font-semibold bg-blue-900/80 text-blue-200 px-2 py-0.5 rounded backdrop-blur-xs">
                            {product.gsm} GSM
                          </span>
                        )}
                      </div>

                      {!product.available && (
                        <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center">
                          <span className="text-white text-xs font-semibold bg-slate-900/80 px-3 py-1 rounded-full border border-slate-700">
                            Hidden Draft
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Body Content */}
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-bold text-slate-900 truncate" title={product.name}>{product.name}</h3>
                          <span className="text-xs text-slate-500 truncate block" title={`${product.category} • ${product.fabricType || 'Standard'}`}>{product.category} • {product.fabricType || 'Standard'}</span>
                        </div>
                        <span className={`text-[10px] px-2 py-0.5 rounded font-mono font-bold shrink-0 ${
                          hasLowStock ? 'bg-amber-100 text-amber-800 border border-amber-200' : 'bg-green-100 text-green-800'
                        }`}>
                          {hasLowStock ? 'Low Stock' : `${product.stockTotal} Units`}
                        </span>
                      </div>

                      {/* Price Breakdown */}
                      <div className="my-3 p-2.5 rounded-lg bg-slate-50 border border-slate-100 grid grid-cols-3 gap-1 text-center text-xs">
                        <div>
                          <span className="text-[10px] text-slate-400 block">Base Wholesale</span>
                          <strong className="text-slate-900">${product.basePrice.toFixed(2)}</strong>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block">Print Cost</span>
                          <strong className="text-slate-900">${product.printPrice.toFixed(2)}</strong>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block">Retail MSRP</span>
                          <strong className="text-blue-600">${product.msrp.toFixed(2)}</strong>
                        </div>
                      </div>

                      {/* Color Swatches & Sizes */}
                      <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                        <div className="flex items-center gap-1">
                          {product.colors.map(c => (
                            <span
                              key={c.name}
                              className="w-3.5 h-3.5 rounded-full border border-slate-300 inline-block"
                              style={{ backgroundColor: c.hex }}
                              title={c.name}
                            />
                          ))}
                        </div>
                        <span className="text-[10px] font-mono text-slate-400">
                          {product.sizes.join(', ')}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Footer Controls */}
                  <div className="p-3 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleAvailability(product.id)}
                        className="flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                        title={product.available ? 'Hide from storefront' : 'Make public'}
                      >
                        {product.available ? (
                          <ToggleRight className="w-6 h-6 text-green-600" />
                        ) : (
                          <ToggleLeft className="w-6 h-6 text-slate-300" />
                        )}
                        <span className="text-[11px]">{product.available ? 'Active' : 'Draft'}</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenEditModal(product)}
                        className="p-1.5 rounded-md hover:bg-slate-200 text-slate-600 hover:text-blue-600 transition-colors"
                        title="Edit Product & Specs"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteProduct(product.id)}
                        className="p-1.5 rounded-md hover:bg-red-50 text-slate-400 hover:text-red-600 transition-colors"
                        title="Delete Product"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Data Table View */
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-100 font-mono uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">SKU</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Fabric / GSM</th>
                    <th className="px-4 py-3">Base Cost</th>
                    <th className="px-4 py-3">Print Cost</th>
                    <th className="px-4 py-3">MSRP</th>
                    <th className="px-4 py-3">Stock Units</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProducts.map(p => (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3 font-medium text-slate-900 flex items-center gap-3">
                        <img src={p.image} alt={p.name} className="w-8 h-8 rounded object-cover border border-slate-200" />
                        <span className="font-bold">{p.name}</span>
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-500">{p.sku}</td>
                      <td className="px-4 py-3 text-slate-600">{p.category}</td>
                      <td className="px-4 py-3 text-slate-600">{p.fabricType || 'Standard'} ({p.gsm || 200} GSM)</td>
                      <td className="px-4 py-3 font-medium text-slate-900">${p.basePrice.toFixed(2)}</td>
                      <td className="px-4 py-3 text-slate-600">${p.printPrice.toFixed(2)}</td>
                      <td className="px-4 py-3 font-bold text-blue-600">${p.msrp.toFixed(2)}</td>
                      <td className="px-4 py-3 font-mono font-medium">{p.stockTotal}</td>
                      <td className="px-4 py-3">
                        <button onClick={() => toggleAvailability(p.id)} className="flex items-center gap-1">
                          {p.available ? (
                            <span className="bg-green-100 text-green-800 px-2 py-0.5 rounded text-[10px] font-bold">ACTIVE</span>
                          ) : (
                            <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-[10px] font-bold">DRAFT</span>
                          )}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => handleOpenEditModal(p)} className="p-1 text-slate-500 hover:text-blue-600">
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleDeleteProduct(p.id)} className="p-1 text-slate-400 hover:text-red-600">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : (
        <EmptyState
          icon={Package}
          title="No products found"
          description={
            products.length === 0
              ? 'Your catalog is currently empty. Add a product manually or import from a CSV file.'
              : 'No products match your current search and filter criteria.'
          }
          actionLabel="Add Product"
          onAction={handleOpenCreateModal}
        />
      )}

      {/* Product Edit / Creation Multi-Tab Modal */}
      {isEditModalOpen && editingProduct && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base flex items-center gap-2">
                  <Package className="w-5 h-5 text-blue-400" />
                  {editingProduct.name ? `Edit "${editingProduct.name}"` : 'Create New Vendor Product'}
                </h3>
                <span className="text-xs text-slate-400 font-mono">{editingProduct.sku}</span>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Tabs Bar */}
            <div className="flex border-b border-slate-200 bg-slate-50 px-6 gap-2 pt-2">
              {[
                { id: 'basic', label: 'Basic Info & Pricing', icon: Tag },
                { id: 'images', label: 'Image Gallery', icon: ImageIcon },
                { id: 'variants', label: 'Colorways & Stock Matrix', icon: Layers },
                { id: 'printSpecs', label: 'Print Specs & Bounds', icon: Scissors },
                { id: 'margin', label: 'Profit Calculator', icon: DollarSign },
              ].map(tab => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-all ${
                      isActive
                        ? 'border-blue-600 text-blue-600 bg-white rounded-t-lg'
                        : 'border-transparent text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-auto flex-1 space-y-4">
              {/* TAB 1: Basic Info */}
              {activeTab === 'basic' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Product Title *</label>
                      <input
                        type="text"
                        value={editingProduct.name}
                        onChange={e => setEditingProduct({ ...editingProduct, name: e.target.value })}
                        placeholder="e.g. Heavyweight 240 GSM Oversized Tee"
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-blue-500/20"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">SKU Code</label>
                      <input
                        type="text"
                        value={editingProduct.sku}
                        onChange={e => setEditingProduct({ ...editingProduct, sku: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono focus:ring-2 focus:ring-blue-500/20"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                      <select
                        value={editingProduct.category}
                        onChange={e => setEditingProduct({ ...editingProduct, category: e.target.value as any })}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                      >
                        <option value="Apparel">Apparel</option>
                        <option value="Drinkware">Drinkware</option>
                        <option value="Accessories">Accessories</option>
                        <option value="Headwear">Headwear</option>
                        <option value="Home & Living">Home & Living</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Base Cost ($)</label>
                      <input
                        type="number"
                        step="0.5"
                        value={editingProduct.basePrice}
                        onChange={e => setEditingProduct({ ...editingProduct, basePrice: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-bold"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Retail MSRP ($)</label>
                      <input
                        type="number"
                        step="0.5"
                        value={editingProduct.msrp}
                        onChange={e => setEditingProduct({ ...editingProduct, msrp: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-bold text-blue-600"
                      />
                    </div>
                  </div>

                  {/* Fabric Specs */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <Shirt className="w-4 h-4 text-blue-600" />
                      Fabric & Textile Specifications
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500">Fabric Composition</label>
                        <input
                          type="text"
                          value={editingProduct.fabricType || ''}
                          onChange={e => setEditingProduct({ ...editingProduct, fabricType: e.target.value })}
                          placeholder="100% Ring-Spun Cotton"
                          className="w-full px-2.5 py-1.5 rounded border border-slate-200 text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500">Fabric Weight (GSM)</label>
                        <input
                          type="number"
                          value={editingProduct.gsm || 240}
                          onChange={e => setEditingProduct({ ...editingProduct, gsm: Number(e.target.value) })}
                          className="w-full px-2.5 py-1.5 rounded border border-slate-200 text-xs bg-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500">Garment Fit</label>
                        <select
                          value={editingProduct.fitType || 'OVERSIZED'}
                          onChange={e => setEditingProduct({ ...editingProduct, fitType: e.target.value as any })}
                          className="w-full px-2.5 py-1.5 rounded border border-slate-200 text-xs bg-white"
                        >
                          <option value="OVERSIZED">OVERSIZED</option>
                          <option value="REGULAR">REGULAR FIT</option>
                          <option value="SLIM">SLIM FIT</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: Image Gallery */}
              {activeTab === 'images' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Main Cover Product Image URL</label>
                    <input
                      type="text"
                      value={editingProduct.image}
                      onChange={e => setEditingProduct({ ...editingProduct, image: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono"
                    />
                    <div className="mt-2 w-24 h-24 rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                      <img src={editingProduct.image} alt="Preview" className="w-full h-full object-cover" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Additional Gallery Images</label>
                    <div className="grid grid-cols-4 gap-2">
                      {editingProduct.galleryImages.map((img, i) => (
                        <div key={i} className="relative aspect-square rounded-lg border border-slate-200 overflow-hidden group">
                          <img src={img} alt="Gallery" className="w-full h-full object-cover" />
                          <button
                            onClick={() =>
                              setEditingProduct({
                                ...editingProduct,
                                galleryImages: editingProduct.galleryImages.filter((_, idx) => idx !== i),
                              })
                            }
                            className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-0.5 text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: Variants & Stock */}
              {activeTab === 'variants' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-900">Colorway & Size Inventory Matrix</h4>
                    <span className="text-xs text-slate-500 font-mono">Total Stock: {editingProduct.stockTotal} Units</span>
                  </div>

                  <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 border-b border-slate-200 font-mono text-[10px] text-slate-500 uppercase">
                        <tr>
                          <th className="p-2.5">Colorway</th>
                          <th className="p-2.5">Size</th>
                          <th className="p-2.5">SKU</th>
                          <th className="p-2.5">Stock Quantity</th>
                          <th className="p-2.5">Low Alert Threshold</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {editingProduct.variants.map((v, i) => (
                          <tr key={i}>
                            <td className="p-2.5 font-medium flex items-center gap-1.5">
                              <span className="w-3 h-3 rounded-full border" style={{ backgroundColor: v.colorHex }} />
                              {v.colorName}
                            </td>
                            <td className="p-2.5 font-mono">{v.size}</td>
                            <td className="p-2.5 font-mono text-slate-400">{v.sku}</td>
                            <td className="p-2.5">
                              <input
                                type="number"
                                value={v.stockCount}
                                onChange={e => {
                                  const updated = [...editingProduct.variants];
                                  updated[i].stockCount = Number(e.target.value);
                                  const total = updated.reduce((sum, item) => sum + item.stockCount, 0);
                                  setEditingProduct({ ...editingProduct, variants: updated, stockTotal: total });
                                }}
                                className="w-20 px-2 py-1 border border-slate-200 rounded text-xs font-bold"
                              />
                            </td>
                            <td className="p-2.5">
                              <input
                                type="number"
                                value={v.lowStockThreshold}
                                onChange={e => {
                                  const updated = [...editingProduct.variants];
                                  updated[i].lowStockThreshold = Number(e.target.value);
                                  setEditingProduct({ ...editingProduct, variants: updated });
                                }}
                                className="w-16 px-2 py-1 border border-slate-200 rounded text-xs"
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 4: Print Specs */}
              {activeTab === 'printSpecs' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Front Print Width (cm)</label>
                      <input
                        type="number"
                        value={editingProduct.printAreaSpecs?.frontWidthCm || 35}
                        onChange={e =>
                          setEditingProduct({
                            ...editingProduct,
                            printAreaSpecs: {
                              ...editingProduct.printAreaSpecs!,
                              frontWidthCm: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Front Print Height (cm)</label>
                      <input
                        type="number"
                        value={editingProduct.printAreaSpecs?.frontHeightCm || 45}
                        onChange={e =>
                          setEditingProduct({
                            ...editingProduct,
                            printAreaSpecs: {
                              ...editingProduct.printAreaSpecs!,
                              frontHeightCm: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Required Print Target DPI</label>
                    <input
                      type="number"
                      value={editingProduct.dpi}
                      onChange={e => setEditingProduct({ ...editingProduct, dpi: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono"
                    />
                  </div>
                </div>
              )}

              {/* TAB 5: Profit Margin Calculator */}
              {activeTab === 'margin' && (
                <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 text-white space-y-4">
                  <h4 className="text-sm font-bold flex items-center gap-2 text-green-400">
                    <DollarSign className="w-5 h-5" />
                    Gross Seller Margin Breakdown
                  </h4>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-3 rounded-lg bg-slate-800/80 border border-slate-700">
                      <span className="text-slate-400 block text-[10px]">Retail Price</span>
                      <strong className="text-lg text-white">${editingProduct.msrp.toFixed(2)}</strong>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-800/80 border border-slate-700">
                      <span className="text-slate-400 block text-[10px]">Base Blank Cost</span>
                      <strong className="text-lg text-slate-300">-${editingProduct.basePrice.toFixed(2)}</strong>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-800/80 border border-slate-700">
                      <span className="text-slate-400 block text-[10px]">15% Platform Fee</span>
                      <strong className="text-lg text-purple-300">-${(editingProduct.msrp * 0.15).toFixed(2)}</strong>
                    </div>
                    <div className="p-3 rounded-lg bg-green-950/80 border border-green-700">
                      <span className="text-green-300 block text-[10px]">Estimated Net Payout</span>
                      <strong className="text-xl text-green-400">
                        +${(editingProduct.msrp - editingProduct.basePrice - editingProduct.msrp * 0.15).toFixed(2)}
                      </strong>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveProduct}
                className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-5 py-2.5 rounded-lg shadow-sm transition-all"
              >
                Save Product Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk CSV Sync Modal */}
      {isCsvModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-green-600" />
                Bulk Product CSV Import
              </h3>
              <button onClick={() => setIsCsvModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Upload a standard `.csv` file containing product catalog headers (`Name`, `SKU`, `BasePrice`, `MSRP`, `FabricType`, `GSM`).
            </p>

            <div className="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center hover:border-blue-500 transition-colors bg-slate-50">
              <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <label className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer block">
                Click to choose CSV file
                <input type="file" accept=".csv,.json" onChange={handleCsvUpload} className="hidden" />
              </label>
              {csvFile && (
                <div className="mt-3 text-xs font-mono bg-green-100 text-green-800 p-2 rounded border border-green-200">
                  {csvFile.name} ({csvParsedCount} items parsed)
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setIsCsvModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
              >
                Cancel
              </button>
              <button
                onClick={handleCommitCsvImport}
                disabled={!csvFile}
                className="bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white text-xs font-semibold px-4 py-2 rounded-lg shadow-xs"
              >
                Confirm Bulk Import
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
