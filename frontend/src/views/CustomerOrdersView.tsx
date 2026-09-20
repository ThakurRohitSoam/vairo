import React, { useState, useEffect } from 'react';
import { Package, Truck, CheckCircle2, Clock, AlertCircle, ExternalLink, ArrowRight } from 'lucide-react';
import { orderApi } from '../services/api';

interface OrderItem {
  id: string;
  product_name: string;
  quantity: number;
  unit_price: string;
  thumbnail_url?: string;
}

interface Order {
  id: string;
  order_number: string;
  status: string;
  total_amount: string;
  created_at: string;
  items: OrderItem[];
  tracking_number?: string;
  carrier_name?: string;
}

export const CustomerOrdersView: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadOrders() {
      try {
        const data = await orderApi.getOrders();
        setOrders(data);
      } catch (err) {
        console.error('Failed to load orders', err);
      } finally {
        setLoading(false);
      }
    }
    loadOrders();
  }, []);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 bg-slate-50 overflow-y-auto p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Package className="w-6 h-6 text-blue-600" />
          My Orders
        </h1>

        {orders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-xs">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Package className="w-8 h-8 text-slate-400" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">No orders yet</h3>
            <p className="text-slate-500 mt-2">When you place an order, it will appear here.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div key={order.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                
                {order.status === 'DESIGN_APPROVED' && (
                  <div className="bg-emerald-50 border-b border-emerald-100 p-4 flex items-start sm:items-center justify-between flex-col sm:flex-row gap-4">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5 sm:mt-0" />
                      <div>
                        <h4 className="text-sm font-bold text-emerald-900">Your design has been approved by the vendor!</h4>
                        <p className="text-xs text-emerald-700 mt-0.5">You can now proceed to payment and finalize your order.</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => alert('Redirecting to payment for order: ' + order.id)}
                      className="shrink-0 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-2 shadow-sm w-full sm:w-auto justify-center"
                    >
                      Proceed to Payment
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}

                <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 bg-slate-50/50">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold text-slate-900">{order.order_number}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                        order.status === 'SHIPPED' ? 'bg-blue-100 text-blue-700 border border-blue-200' :
                        order.status === 'DELIVERED' ? 'bg-green-100 text-green-700 border border-green-200' :
                        order.status === 'DESIGN_APPROVED' ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' :
                        'bg-slate-200 text-slate-700 border border-slate-300'
                      }`}>
                        {order.status.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Placed on {new Date(order.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <div className="text-sm font-bold text-slate-900">${order.total_amount}</div>
                    <p className="text-xs text-slate-500">{order.items.length} items</p>
                  </div>
                </div>

                <div className="p-5 divide-y divide-slate-100">
                  {order.items.map((item) => (
                    <div key={item.id} className="py-3 flex items-center gap-4 first:pt-0 last:pb-0">
                      <div className="w-12 h-12 rounded bg-slate-100 border border-slate-200 shrink-0"></div>
                      <div className="flex-1 min-w-0">
                        <h5 className="text-sm font-semibold text-slate-900 truncate">{item.product_name}</h5>
                        <p className="text-xs text-slate-500">Qty: {item.quantity}</p>
                      </div>
                      <div className="text-sm font-medium text-slate-900 shrink-0">
                        ${item.unit_price}
                      </div>
                    </div>
                  ))}
                </div>

                {order.status === 'SHIPPED' && order.tracking_number && (
                  <div className="bg-slate-50 border-t border-slate-100 p-4 flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2 text-slate-700">
                      <Truck className="w-4 h-4 text-slate-400" />
                      <span>Shipped via <span className="font-semibold">{order.carrier_name}</span></span>
                    </div>
                    <div className="font-mono text-blue-600 bg-blue-50 px-2 py-1 rounded border border-blue-100 flex items-center gap-2 cursor-pointer hover:bg-blue-100 transition-colors">
                      {order.tracking_number}
                      <ExternalLink className="w-3.5 h-3.5" />
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
