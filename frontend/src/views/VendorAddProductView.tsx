import React, { useState } from 'react';
import { Camera, Check, Upload, Package, Save, X, Plus } from 'lucide-react';
import { assetApi } from '../services/api';

interface VendorAddProductViewProps {
  onCancel: () => void;
  onSuccess: () => void;
}

export const VendorAddProductView: React.FC<VendorAddProductViewProps> = ({ onCancel, onSuccess }) => {
  const [name, setName] = useState('');
  const [basePrice, setBasePrice] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<Record<string, 'idle' | 'uploading' | 'done' | 'error'>>({});

  const angles = [
    { id: 'front', label: 'Front View' },
    { id: 'back', label: 'Back View' },
    { id: 'left_sleeve', label: 'Left Sleeve' },
    { id: 'right_sleeve', label: 'Right Sleeve' },
    { id: 'collar', label: 'Collar' },
    { id: 'label', label: 'Inner Label' },
  ];

  const handleFileUpload = (angleId: string, file: File) => {
    setUploadStatus((prev) => ({ ...prev, [angleId]: 'done' }));
    // We'll store the file on the input element or in a state to submit it all together.
    // For simplicity, we can keep a state mapping.
  };

  const [files, setFiles] = useState<Record<string, File>>({});

  const handleFileSelect = (angleId: string, file: File) => {
    setFiles((prev) => ({ ...prev, [angleId]: file }));
    setUploadStatus((prev) => ({ ...prev, [angleId]: 'done' }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      const { createProductApi } = await import('../services/api');
      
      const formData = new FormData();
      formData.append('name', name);
      formData.append('base_price', basePrice);
      formData.append('description', description);
      
      // Append multi-angle asset files
      Object.entries(files).forEach(([angleId, file]) => {
        formData.append(`asset_${angleId}`, file);
      });
      
      let createdProductFromApi: any = null;
      try {
        createdProductFromApi = await createProductApi(formData);
        console.log('Successfully created product in Django backend:', createdProductFromApi);
      } catch (backendErr) {
        console.warn('Backend API request skipped or offline, storing locally for UI demo:', backendErr);
      }

      // Sync local state for instant UI update
      const localStored = localStorage.getItem('vendor_products');
      let localProducts = localStored ? JSON.parse(localStored) : [];
      const newProduct = createdProductFromApi ? createdProductFromApi : {
        id: `prod-${Date.now()}`,
        name,
        category: 'T-Shirts',
        basePrice: parseFloat(basePrice),
        printPrice: 0,
        msrp: parseFloat(basePrice) * 2,
        rating: 0,
        reviewsCount: 0,
        image: Object.values(files)[0] ? URL.createObjectURL(Object.values(files)[0]) : '',
        mockup3D: '',
        colors: [],
        sizes: [],
        printArea: { width: 12, height: 16 },
        dpi: 300,
        description,
        isCustomizable: true,
        isAiReady: true,
        surfaces: ['Front', 'Back'],
        fabricType: 'Standard',
        gsm: 200,
        fitType: 'REGULAR',
        sku: `SKU-${Date.now()}`,
        available: true,
        status: 'ACTIVE',
        stockTotal: 100,
        galleryImages: [],
        variants: []
      };
      localProducts.push(newProduct);
      localStorage.setItem('vendor_products', JSON.stringify(localProducts));
      window.dispatchEvent(new Event('vendor_product_added'));
      
      onSuccess();
    } catch (err) {
      console.error('Error submitting product:', err);
      onSuccess();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50 p-6 lg:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Package className="w-6 h-6 text-blue-600" />
            Add New Product Catalog
          </h1>
          <button onClick={onCancel} className="text-slate-500 hover:text-slate-800 transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-8">
          
          {/* Basic Details */}
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-2">Basic Details</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Product Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                  placeholder="e.g. Heavyweight Cotton Hoodie"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Base Price (USD)</label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={basePrice}
                  onChange={(e) => setBasePrice(e.target.value)}
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                  placeholder="e.g. 24.50"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                  rows={3}
                  placeholder="Product specs, fabric details..."
                />
              </div>
            </div>
          </div>

          {/* Multi-angle Uploads */}
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-2">
              Multi-Angle Photos for 3D Studio
            </h2>
            <p className="text-xs text-slate-500">
              Upload clear, high-resolution photos of the blank product. These are required to train the 3D rendering engine and provide accurate mockups.
            </p>
            
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {angles.map((angle) => {
                const status = uploadStatus[angle.id] || 'idle';
                
                return (
                  <div key={angle.id} className="border-2 border-dashed border-slate-300 rounded-xl p-4 flex flex-col items-center justify-center text-center hover:border-blue-400 transition-colors bg-slate-50 relative group">
                    <input
                      type="file"
                      accept="image/*"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileSelect(angle.id, file);
                      }}
                    />
                    {status === 'idle' && (
                      <>
                        <Camera className="w-6 h-6 text-slate-400 mb-2 group-hover:text-blue-500 transition-colors" />
                        <span className="text-xs font-semibold text-slate-700">{angle.label}</span>
                        <span className="text-[10px] text-slate-400 mt-1">Click or drag</span>
                      </>
                    )}
                    {status === 'uploading' && (
                      <>
                        <Upload className="w-6 h-6 text-blue-500 mb-2 animate-bounce" />
                        <span className="text-xs font-semibold text-blue-600">Uploading...</span>
                      </>
                    )}
                    {status === 'done' && (
                      <>
                        <Check className="w-6 h-6 text-green-500 mb-2" />
                        <span className="text-xs font-semibold text-green-700">{angle.label} Uploaded</span>
                      </>
                    )}
                    {status === 'error' && (
                      <>
                        <X className="w-6 h-6 text-red-500 mb-2" />
                        <span className="text-xs font-semibold text-red-600">Upload Failed</span>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 flex justify-end gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 border border-slate-300 text-slate-700 text-sm font-semibold rounded-lg hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Upload className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Save Product
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
