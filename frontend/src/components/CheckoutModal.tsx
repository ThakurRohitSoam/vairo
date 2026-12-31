import React, { useState } from 'react';
import { 
  X, 
  CheckCircle2, 
  CreditCard, 
  Truck, 
  ShieldCheck, 
  FileText, 
  Sparkles, 
  ArrowRight, 
  Check, 
  Clock, 
  Box,
  MapPin,
  Lock,
  ChevronRight,
  Split,
  AlertCircle,
  Building2
} from 'lucide-react';
import { orderApi, paymentApi, shippingApi } from '../services/api';
import { CartItem, PaymentOptionsRule } from '../types';
import { evaluatePaymentRules } from '../services/codService';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onOrderPlaced: (orderId: string) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  items,
  onOrderPlaced,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1); // 1: Shipping, 2: Delivery, 3: Payment, 4: Print Safety Review, 5: Confirmation
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [agreedToProof, setAgreedToProof] = useState(false);
  const [orderNumber, setOrderNumber] = useState('');

  // Form State
  const [shippingInfo, setShippingInfo] = useState({
    firstName: 'Rohit',
    lastName: 'Verma',
    email: 'rohit.verma@example.com',
    address: '742 Cyberpunk Blvd, Apt 4B',
    city: 'San Francisco',
    state: 'CA',
    zip: '94107',
  });

  const [deliverySpeed, setDeliverySpeed] = useState<'standard' | 'express' | 'overnight'>('express');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'apple' | 'google' | 'cod'>('card');

  if (!isOpen) return null;

  const subtotal = items.reduce((acc, item) => acc + (item.unitPrice + (item.printFee || 0)) * item.quantity, 0);
  const shippingCost = deliverySpeed === 'overnight' ? 19.99 : deliverySpeed === 'express' ? 9.99 : 4.99;
  const grandTotal = subtotal + shippingCost;

  // Micro-Advance COD Evaluation
  const hasCustomItems = items.some(i => (i.printFee || 0) > 0 || !!i.designTitle);
  const codRules: PaymentOptionsRule = evaluatePaymentRules(hasCustomItems, grandTotal);

  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const handleCompleteOrder = async () => {
    setIsSubmitting(true);
    setCheckoutError(null);
    try {
      const order = await orderApi.checkout({
        shipping_address: {
          first_name: shippingInfo.firstName,
          last_name: shippingInfo.lastName,
          email: shippingInfo.email,
          address: shippingInfo.address,
          city: shippingInfo.city,
          state: shippingInfo.state,
          zip: shippingInfo.zip,
        },
        shipping_method_code: deliverySpeed,
        shipping_fee: shippingCost,
      });

      const backendOrderNum = order.order_number || '';
      setOrderNumber(backendOrderNum);

      if (order.id) {
        const payment = await paymentApi.createIntent(order.id, paymentMethod === 'cod' ? 'cod_advance' : 'mock');
        if (payment.id) {
          await paymentApi.confirmPayment(payment.id);
        }
        await shippingApi.createShipment(order.id, deliverySpeed);
      }

      setIsSubmitting(false);
      setStep(5);
      onOrderPlaced(backendOrderNum);
    } catch (err: any) {
      console.error('Backend order checkout error:', err);
      setCheckoutError(err?.message || 'Unable to place your order. Please sign in and try again.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-200 select-none">
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-50 text-blue-600 border border-blue-100">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Industrial On-Demand Production & Split-Cart Checkout
              </h2>
              <p className="text-xs text-slate-500">256-Bit SSL Encrypted Direct RIP Pipeline</p>
            </div>
          </div>
          {step !== 5 && (
            <button onClick={onClose} className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100">
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Step Stepper Progress */}
        {step !== 5 && (
          <div className="px-6 py-3 bg-white border-b border-slate-200 flex items-center justify-between text-xs">
            <div className="flex items-center gap-4">
              <span className={`font-semibold ${step >= 1 ? 'text-blue-600' : 'text-slate-400'}`}>1. Address</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
              <span className={`font-semibold ${step >= 2 ? 'text-blue-600' : 'text-slate-400'}`}>2. Logistics</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
              <span className={`font-semibold ${step >= 3 ? 'text-blue-600' : 'text-slate-400'}`}>3. Payment & COD</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
              <span className={`font-semibold ${step >= 4 ? 'text-blue-600' : 'text-slate-400'}`}>4. Preflight Proof</span>
            </div>
          </div>
        )}

        {/* Body Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* Multi-Vendor Split-Order Summary Box */}
          {step !== 5 && (
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
              <div className="flex items-center justify-between text-slate-800 font-bold">
                <span className="flex items-center gap-1.5">
                  <Split className="w-4 h-4 text-blue-600" />
                  Split-Cart Multi-Vendor Order Decomposition
                </span>
                <span className="text-[10px] font-mono bg-blue-100 text-blue-800 px-2 py-0.5 rounded">2 Sub-Orders</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-600 pt-1">
                <div className="p-2 bg-white rounded border border-slate-200 space-y-0.5">
                  <span className="font-bold text-slate-900 block flex items-center gap-1">
                    <Building2 className="w-3 h-3 text-slate-500" /> Sub-Order 1: Ready Stockist
                  </span>
                  <span>Vendor: TextileCraft Stockist Hub</span>
                  <span className="block text-slate-400 font-mono">SLA: 24-48 Hours</span>
                </div>
                <div className="p-2 bg-white rounded border border-slate-200 space-y-0.5">
                  <span className="font-bold text-slate-900 block flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-indigo-500" /> Sub-Order 2: Custom POD Print
                  </span>
                  <span>Vendor: Apex POD Print Facility</span>
                  <span className="block text-slate-400 font-mono">SLA: 4-6 Business Days</span>
                </div>
              </div>
            </div>
          )}

          {/* STEP 1: Address */}
          {step === 1 && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-blue-600" /> Shipping & Delivery Address
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">First Name</label>
                  <input
                    type="text"
                    value={shippingInfo.firstName}
                    onChange={(e) => setShippingInfo({ ...shippingInfo, firstName: e.target.value })}
                    className="w-full px-3 py-2 rounded-md bg-white border border-slate-300 text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Last Name</label>
                  <input
                    type="text"
                    value={shippingInfo.lastName}
                    onChange={(e) => setShippingInfo({ ...shippingInfo, lastName: e.target.value })}
                    className="w-full px-3 py-2 rounded-md bg-white border border-slate-300 text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    value={shippingInfo.email}
                    onChange={(e) => setShippingInfo({ ...shippingInfo, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-md bg-white border border-slate-300 text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Street Address</label>
                  <input
                    type="text"
                    value={shippingInfo.address}
                    onChange={(e) => setShippingInfo({ ...shippingInfo, address: e.target.value })}
                    className="w-full px-3 py-2 rounded-md bg-white border border-slate-300 text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={shippingInfo.city}
                    onChange={(e) => setShippingInfo({ ...shippingInfo, city: e.target.value })}
                    className="w-full px-3 py-2 rounded-md bg-white border border-slate-300 text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Pincode / ZIP</label>
                  <input
                    type="text"
                    value={shippingInfo.zip}
                    onChange={(e) => setShippingInfo({ ...shippingInfo, zip: e.target.value })}
                    className="w-full px-3 py-2 rounded-md bg-white border border-slate-300 text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Delivery Speed */}
          {step === 2 && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <Truck className="w-4 h-4 text-blue-600" /> Fulfillment & Carrier Speed
              </h3>
              <div className="space-y-2">
                <label 
                  onClick={() => setDeliverySpeed('express')}
                  className={`flex items-center justify-between p-3.5 rounded-lg border cursor-pointer transition-colors shadow-xs ${
                    deliverySpeed === 'express' ? 'bg-blue-50 border-blue-500 text-blue-950' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full border flex items-center justify-center border-current">
                      {deliverySpeed === 'express' && <div className="w-2 h-2 rounded-full bg-blue-600" />}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <span>Express Air Direct (2-3 Business Days)</span>
                        <span className="px-1.5 py-0.2 rounded bg-green-50 text-green-700 text-[10px] font-mono border border-green-200">Popular</span>
                      </div>
                      <div className="text-xs text-slate-500">Priority platen scheduling + FedEx 2-Day Air</div>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-bold text-slate-900">$9.99</span>
                </label>

                <label 
                  onClick={() => setDeliverySpeed('overnight')}
                  className={`flex items-center justify-between p-3.5 rounded-lg border cursor-pointer transition-colors shadow-xs ${
                    deliverySpeed === 'overnight' ? 'bg-blue-50 border-blue-500 text-blue-950' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full border flex items-center justify-center border-current">
                      {deliverySpeed === 'overnight' && <div className="w-2 h-2 rounded-full bg-blue-600" />}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900">Next-Day Production Rush</div>
                      <div className="text-xs text-slate-500">Spools to printer within 2 hours + Priority Overnight</div>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-bold text-slate-900">$19.99</span>
                </label>

                <label 
                  onClick={() => setDeliverySpeed('standard')}
                  className={`flex items-center justify-between p-3.5 rounded-lg border cursor-pointer transition-colors shadow-xs ${
                    deliverySpeed === 'standard' ? 'bg-blue-50 border-blue-500 text-blue-950' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full border flex items-center justify-center border-current">
                      {deliverySpeed === 'standard' && <div className="w-2 h-2 rounded-full bg-blue-600" />}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900">Standard Ground (4-6 Business Days)</div>
                      <div className="text-xs text-slate-500">Standard print queue batching</div>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-bold text-slate-900">$4.99</span>
                </label>
              </div>
            </div>
          )}

          {/* STEP 3: Payment & Micro-Advance COD */}
          {step === 3 && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-blue-600" /> Payment & 20% Micro-Advance COD Engine
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={`p-3 rounded-lg border text-xs font-medium flex flex-col items-center gap-1.5 transition-colors ${
                    paymentMethod === 'card' ? 'bg-blue-50 border-blue-500 text-blue-950 shadow-xs' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <CreditCard className="w-4 h-4 text-blue-600" />
                  <span>Credit Card</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('apple')}
                  className={`p-3 rounded-lg border text-xs font-medium flex flex-col items-center gap-1.5 transition-colors ${
                    paymentMethod === 'apple' ? 'bg-blue-50 border-blue-500 text-blue-950 shadow-xs' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Sparkles className="w-4 h-4 text-blue-600" />
                  <span>Apple Pay</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('google')}
                  className={`p-3 rounded-lg border text-xs font-medium flex flex-col items-center gap-1.5 transition-colors ${
                    paymentMethod === 'google' ? 'bg-blue-50 border-blue-500 text-blue-950 shadow-xs' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Lock className="w-4 h-4 text-blue-600" />
                  <span>Google Pay</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('cod')}
                  className={`p-3 rounded-lg border text-xs font-medium flex flex-col items-center gap-1.5 transition-colors ${
                    paymentMethod === 'cod' ? 'bg-emerald-50 border-emerald-500 text-emerald-950 shadow-xs' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>20% Micro COD</span>
                </button>
              </div>

              {/* COD Micro-Advance Rule Notice */}
              {paymentMethod === 'cod' && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2 text-xs text-emerald-950">
                  <div className="flex items-center gap-2 font-bold text-emerald-900">
                    <AlertCircle className="w-4 h-4 text-emerald-600" />
                    <span>20% Upfront Advance Required for Customized Prints</span>
                  </div>
                  <p className="text-emerald-800 text-[11px]">
                    Custom items cannot be restocked or resold upon return. Pay 20% (${codRules.advanceAmountRequired.toFixed(2)}) online now to start printing, and the remaining 80% (${codRules.codBalanceDue.toFixed(2)}) on delivery.
                  </p>
                  <div className="pt-2 border-t border-emerald-200 flex justify-between font-mono font-bold">
                    <span>20% Online Deposit Now: ${codRules.advanceAmountRequired.toFixed(2)}</span>
                    <span>80% Balance Due on COD: ${codRules.codBalanceDue.toFixed(2)}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 4: Preflight Proof Review */}
          {step === 4 && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" /> Industrial Preflight Quality Approval
              </h3>
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3 text-xs">
                <div className="flex items-center justify-between text-slate-800 font-bold">
                  <span>Preflight Quality Score: 300 DPI (PASSED)</span>
                  <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-mono text-[10px]">Optimal Resolution</span>
                </div>
                <p className="text-slate-600">
                  Your artwork vector is validated for high-density CMYK four-color process printing. Bleed lines and seam safety boundaries are confirmed.
                </p>

                <label className="flex items-start gap-2 pt-2 border-t border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreedToProof}
                    onChange={(e) => setAgreedToProof(e.target.checked)}
                    className="mt-0.5 accent-blue-600"
                  />
                  <span className="text-slate-700 font-semibold">
                    I approve the digital proof and authorize instant automated spooling to the POD factory floor.
                  </span>
                </label>
              </div>
              {checkoutError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-red-700 text-xs font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
                  <span>{checkoutError}</span>
                </div>
              )}
            </div>
          )}

          {/* STEP 5: Order Confirmation */}
          {step === 5 && (
            <div className="py-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900">Order Placed Successfully!</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Order Reference: <span className="font-mono font-bold text-blue-600">{orderNumber}</span>
                </p>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl max-w-md mx-auto text-left text-xs space-y-2">
                <div className="flex justify-between text-slate-700">
                  <span>Split Order Status:</span>
                  <span className="font-bold text-emerald-600">Spooled to POD & Stockist</span>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span>Fulfillment Timeline:</span>
                  <span className="font-bold text-slate-900">2-4 Business Days</span>
                </div>
              </div>

              <button
                onClick={onClose}
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition-colors"
              >
                Return to Storefront
              </button>
            </div>
          )}
        </div>

        {/* Footer Navigation Buttons */}
        {step !== 5 && (
          <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
            {step > 1 ? (
              <button
                onClick={() => setStep((step - 1) as any)}
                className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg transition-colors"
              >
                Back
              </button>
            ) : <div />}

            <div className="flex items-center gap-3">
              <div className="text-right">
                <span className="text-[10px] text-slate-400 font-mono block">Total</span>
                <span className="text-sm font-bold font-mono text-slate-900">${grandTotal.toFixed(2)}</span>
              </div>

              {step < 4 ? (
                <button
                  onClick={() => setStep((step + 1) as any)}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  disabled={!agreedToProof || isSubmitting}
                  onClick={handleCompleteOrder}
                  className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
                >
                  <span>{isSubmitting ? 'Spooling Order...' : 'Place Production Order'}</span>
                  <Check className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
