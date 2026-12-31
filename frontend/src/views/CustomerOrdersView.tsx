import React, { useState, useEffect, useCallback } from 'react';
import { Package, Truck, CheckCircle2, ExternalLink, ArrowRight } from 'lucide-react';
import { orderApi } from '../services/api';
import { LoadingSkeleton, EmptyState, ErrorBanner } from '../components/ui/StatePanel';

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
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [paymentNotice, setPaymentNotice] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await orderApi.getOrders();
      setOrders(Array.isArray(data) ? data : []);
    } catch {
      setErrorMsg('Unable to load orders from the Django backend. Check that your server is running.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const statusTone = (status: string) => {
    switch (status) {
      case 'SHIPPED':
        return 'text-blue-700';
      case 'DELIVERED':
      case 'DESIGN_APPROVED':
        return 'text-emerald-700';
      case 'CANCELLED':
        return 'text-red-600';
      default:
        return 'text-on-surface-variant';
    }
  };

  return (
    <div className="flex-1 bg-surface-container-low overflow-y-auto p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="border-b border-surface-container-high pb-5">
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-on-surface tracking-tight">
            Orders
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Track production progress, design approvals, and shipments.
          </p>
        </div>

        {errorMsg && (
          <ErrorBanner message={errorMsg} onRetry={loadOrders} />
        )}

        {paymentNotice && (
          <ErrorBanner
            tone="info"
            message={paymentNotice}
          />
        )}

        {loading ? (
          <LoadingSkeleton variant="list" count={3} label="Loading your orders" />
        ) : orders.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No orders yet"
            description="Orders placed through checkout will appear here with live production and shipping details."
          />
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="bg-surface rounded-2xl border border-surface-container-high overflow-hidden"
              >
                {order.status === 'DESIGN_APPROVED' && (
                  <div className="bg-emerald-50 border-b border-emerald-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-sm font-semibold text-emerald-950">
                          Design approved by vendor
                        </h4>
                        <p className="text-xs text-emerald-800 mt-0.5">
                          Ready for payment confirmation and production dispatch.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setPaymentNotice(
                          `Payment intent ready for order ${order.order_number}. Connect your payment provider in Django settings to complete checkout.`
                        )
                      }
                      className="shrink-0 min-h-[40px] bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-lg text-xs font-medium transition-colors inline-flex items-center gap-2 justify-center"
                    >
                      <span>Proceed to payment</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}

                <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-surface-container bg-surface-container-low/60">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2.5 text-sm">
                      <span className="font-mono font-semibold text-on-surface tabular-nums">
                        {order.order_number}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className={`text-xs font-medium ${statusTone(order.status)}`}>
                        {order.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <p className="text-xs text-on-surface-variant tabular-nums">
                      Placed {new Date(order.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <div className="text-base font-semibold font-mono text-on-surface tabular-nums">
                      ${order.total_amount}
                    </div>
                    <p className="text-xs text-on-surface-variant tabular-nums">
                      {order.items.length} {order.items.length === 1 ? 'item' : 'items'}
                    </p>
                  </div>
                </div>

                <div className="p-5 divide-y divide-surface-container">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="py-3 flex items-center gap-4 first:pt-0 last:pb-0"
                    >
                      {item.thumbnail_url ? (
                        <img
                          src={item.thumbnail_url}
                          alt={item.product_name}
                          className="w-12 h-12 rounded-lg object-cover border border-surface-container-high bg-surface-container shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-lg bg-surface-container border border-surface-container-high flex items-center justify-center text-on-surface-variant shrink-0">
                          <Package className="w-5 h-5" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <h5 className="text-sm font-medium text-on-surface truncate">
                          {item.product_name}
                        </h5>
                        <p className="text-xs text-on-surface-variant tabular-nums">
                          Qty {item.quantity}
                        </p>
                      </div>
                      <div className="text-sm font-mono font-medium text-on-surface shrink-0 tabular-nums">
                        ${item.unit_price}
                      </div>
                    </div>
                  ))}
                </div>

                {order.status === 'SHIPPED' && order.tracking_number && (
                  <div className="bg-surface-container-low border-t border-surface-container px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <span className="inline-flex items-center gap-2 text-on-surface-variant">
                      <Truck className="w-4 h-4" />
                      <span>
                        Carrier: <strong className="text-on-surface">{order.carrier_name || 'Standard'}</strong>
                      </span>
                    </span>
                    <span className="font-mono text-primary inline-flex items-center gap-1.5 tabular-nums">
                      {order.tracking_number}
                      <ExternalLink className="w-3.5 h-3.5" />
                    </span>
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
