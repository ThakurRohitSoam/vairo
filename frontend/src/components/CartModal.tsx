import React from 'react';
import { 
  ShoppingBag, 
  X, 
  Trash2, 
  Plus, 
  Minus, 
  ArrowRight, 
  ShieldCheck, 
  Sparkles,
  Layers,
  ChevronRight
} from 'lucide-react';
import { CartItem } from '../types';

interface CartModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (id: string, newQty: number) => void;
  onRemoveItem: (id: string) => void;
  onCheckout: () => void;
  onOpenStudioItem: (productId: string) => void;
}

export const CartModal: React.FC<CartModalProps> = ({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onCheckout,
  onOpenStudioItem,
}) => {
  if (!isOpen) return null;

  const subtotal = items.reduce((acc, item) => {
    const itemUnitPrice = Number(item.unitPrice) || 0;
    const itemPrintFee = Number(item.printFee) || 0;
    const itemQty = Number(item.quantity) || 1;
    return acc + (itemUnitPrice + itemPrintFee) * itemQty;
  }, 0);

  const estimatedShipping = subtotal > 60 || subtotal === 0 ? 0 : 7.99;
  const grandTotal = subtotal + estimatedShipping;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-md h-full bg-white border-l border-slate-200 shadow-xl flex flex-col justify-between">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-blue-50 text-blue-600 border border-blue-100">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Your Custom Bag ({items.reduce((sum, i) => sum + (i.quantity || 1), 0)})
              </h2>
              <p className="text-xs text-slate-500">Custom printed items in your cart</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Items List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-500">
              <div className="w-16 h-16 rounded-full bg-white border border-slate-200 flex items-center justify-center mb-3 shadow-xs">
                <ShoppingBag className="w-8 h-8 text-blue-600" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 mb-1">Your cart is empty</h3>
              <p className="text-xs text-slate-500 mb-4">Browse products and create your own custom design — upload artwork or generate one with AI.</p>
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-md bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors shadow-xs"
              >
                Start Designing Now
              </button>
            </div>
          ) : (
            items.map((item) => {
              const uPrice = Number(item.unitPrice) || 0;
              const pFee = Number(item.printFee) || 0;
              const qty = Number(item.quantity) || 1;
              const itemTotal = (uPrice + pFee) * qty;
              const thumb = item.customThumbnailUrl || item.thumbnailUrl || 'https://lh3.googleusercontent.com/aida-public/AKbWuh6hFp-0mK6v3x1f5y_tee.jpg';
              const colorName = item.variantColor || item.color || 'Standard';
              const colorHex = item.variantHex || item.colorHex || '#111827';
              const size = item.variantSize || item.size || 'M';

              return (
                <div 
                  key={item.id} 
                  className="p-3 rounded-lg bg-white border border-slate-200 hover:border-slate-300 transition-colors flex gap-3 shadow-xs"
                >
                  {/* Visual Thumbnail */}
                  <div 
                    onClick={() => { onOpenStudioItem(item.productId); onClose(); }}
                    className="relative w-20 h-20 rounded-md bg-slate-100 border border-slate-200 overflow-hidden shrink-0 cursor-pointer group"
                    title="Edit in 2D Studio"
                  >
                    <img 
                      src={thumb} 
                      alt={item.productName} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform" 
                    />
                    <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                      <span className="text-[10px] text-white font-mono bg-slate-800 px-1.5 py-0.5 rounded">Edit</span>
                    </div>
                  </div>

                  {/* Details */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-1">
                        <h4 className="text-xs font-bold text-slate-900 truncate">
                          {item.productName}
                        </h4>
                        <button 
                          onClick={() => onRemoveItem(item.id)}
                          className="text-slate-400 hover:text-red-600 p-0.5 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="text-xs text-blue-600 font-medium truncate mt-0.5">
                        {item.designTitle}
                      </div>

                      <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <span className="w-2.5 h-2.5 rounded-full border border-slate-300 inline-block" style={{ backgroundColor: colorHex }} />
                          {colorName}
                        </span>
                        <span>•</span>
                        <span>Size: {size}</span>
                      </div>
                    </div>

                    {/* Pricing and Quantity */}
                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100">
                      <div className="text-xs font-bold text-slate-900 font-mono">
                        ${itemTotal.toFixed(2)}
                        <span className="text-[10px] font-normal text-slate-500 block font-sans">
                          (${uPrice.toFixed(2)} + ${pFee.toFixed(2)} print)
                        </span>
                      </div>

                    <div className="flex items-center gap-1.5 bg-slate-50 p-1 rounded-md border border-slate-200">
                      <button 
                        onClick={() => onUpdateQuantity(item.id, Math.max(1, item.quantity - 1))}
                        className="p-1 rounded text-slate-600 hover:text-slate-900 hover:bg-slate-200"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-xs font-mono font-semibold text-slate-900 px-1">
                        {item.quantity}
                      </span>
                      <button 
                        onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                        className="p-1 rounded text-slate-600 hover:text-slate-900 hover:bg-slate-200"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Summary & Checkout Button */}
        {items.length > 0 && (
          <div className="p-4 bg-white border-t border-slate-200 space-y-3">
            {/* Free shipping progress */}
            <div className="p-2.5 rounded-md bg-slate-50 border border-slate-200">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-700">
                  {subtotal >= 60 ? '🎉 Free Express Shipping Unlocked!' : `Add $${(60 - subtotal).toFixed(2)} for Free Shipping`}
                </span>
                <span className="text-green-700 font-mono font-bold">
                  {Math.min(100, Math.round((subtotal / 60) * 100))}%
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                <div 
                  className="h-full bg-blue-600 transition-all duration-300"
                  style={{ width: `${Math.min(100, (subtotal / 60) * 100)}%` }}
                />
              </div>
            </div>

            {/* Calculations */}
            <div className="space-y-1.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Subtotal ({items.reduce((s, i) => s + i.quantity, 0)} custom items)</span>
                <span className="text-slate-900 font-mono">${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Estimated Shipping</span>
                <span className="text-slate-900 font-mono">
                  {estimatedShipping === 0 ? <span className="text-green-700 font-bold">FREE</span> : `$${estimatedShipping.toFixed(2)}`}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-bold text-slate-900">
                <span>Estimated Total</span>
                <span className="text-blue-600 font-mono">${grandTotal.toFixed(2)}</span>
              </div>
            </div>

            {/* Pre-Flight Guarantee */}
            <div className="flex items-center gap-2 text-xs text-green-800 bg-green-50 p-2 rounded-md border border-green-200">
              <ShieldCheck className="w-4 h-4 shrink-0 text-green-600" />
              <span>100% quality guaranteed — every order is checked before printing.</span>
            </div>

            {/* Checkout Action */}
            <button
              onClick={onCheckout}
              className="w-full py-2.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold uppercase tracking-wider transition-colors flex items-center justify-center gap-2 shadow-xs"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4 text-white" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
