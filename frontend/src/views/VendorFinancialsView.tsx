import React, { useState, useEffect } from 'react';
import { DollarSign, Wallet, ArrowUpRight, Clock, CheckCircle2, AlertCircle, FileText, Download, ShieldCheck } from 'lucide-react';
import { VendorPayoutLedgerItem } from '../types';
import { vendorApi } from '../services/api';

export const VendorFinancialsView: React.FC = () => {
  const [ledger, setLedger] = useState<VendorPayoutLedgerItem[]>([]);

  const [payoutRequested, setPayoutRequested] = useState(false);

  const loadLedger = async () => {
    const rows = await vendorApi.getFinancials();
    setLedger(rows);
  };

  useEffect(() => {
    loadLedger();
  }, []);

  const totalGross = ledger.reduce((acc, item) => acc + item.grossAmount, 0);
  const totalFees = ledger.reduce((acc, item) => acc + item.platformFee, 0);
  const totalSettled = ledger.filter(i => i.status === 'SETTLED').reduce((acc, i) => acc + i.netPayout, 0);
  const pendingEscrow = ledger.filter(i => i.status === 'PENDING_DELIVERY').reduce((acc, i) => acc + i.netPayout, 0);

  const handleRequestPayout = async () => {
    try {
      await vendorApi.requestPayout();
      setPayoutRequested(true);
      await loadLedger();
      setTimeout(() => setPayoutRequested(false), 4000);
    } catch (err) {
      console.error('Failed to request payout:', err);
    }
  };

  return (
    <div className="flex-1 overflow-auto bg-slate-50 p-6">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Wallet className="w-5 h-5 text-green-600" />
            Vendor Earnings & Escrow Settlement
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track gross GMV revenue, 15% platform commission fees, customer delivery escrow holds, and initiate automated bank payouts.
          </p>
        </div>

        <button
          onClick={handleRequestPayout}
          disabled={totalSettled === 0}
          className="flex items-center gap-2 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white text-xs font-semibold px-4 py-2.5 rounded-lg shadow-sm transition-all shrink-0"
        >
          <ArrowUpRight className="w-4 h-4" />
          Request Immediate Payout (${totalSettled.toFixed(2)})
        </button>
      </div>

      {payoutRequested && (
        <div className="mb-6 p-4 rounded-xl bg-green-50 border border-green-200 text-green-800 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0" />
          <span>Payout request submitted! ${totalSettled.toFixed(2)} will be deposited to your registered bank account within 24 hours.</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Total Gross GMV</span>
            <DollarSign className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900">${totalGross.toFixed(2)}</div>
          <div className="text-[10px] text-slate-400 mt-1">Across 5 order settlements</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Available for Payout</span>
            <CheckCircle2 className="w-4 h-4 text-green-500" />
          </div>
          <div className="text-2xl font-bold text-green-600">${totalSettled.toFixed(2)}</div>
          <div className="text-[10px] text-green-700 font-medium mt-1">Ready for transfer</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Pending Escrow Hold</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-amber-600">${pendingEscrow.toFixed(2)}</div>
          <div className="text-[10px] text-amber-700 font-medium mt-1">Released on customer delivery</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Platform Fee (15%)</span>
            <ShieldCheck className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-bold text-purple-600">${totalFees.toFixed(2)}</div>
          <div className="text-[10px] text-slate-400 mt-1">Order routing & payment gateway</div>
        </div>
      </div>

      {/* Escrow Ledger Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <FileText className="w-4 h-4 text-slate-500" />
            Settlement Ledger & Order Breakdown
          </h2>
          <button className="text-xs text-blue-600 font-semibold flex items-center gap-1 hover:underline">
            <Download className="w-3 h-3" /> Export CSV
          </button>
        </div>

        {ledger.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 opacity-70">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
              <FileText className="w-8 h-8 text-slate-400" />
            </div>
            <h3 className="text-sm font-bold text-slate-800">No transactions yet</h3>
            <p className="text-xs text-slate-500 max-w-[250px] text-center mt-1">Your payout ledger will populate once orders are placed and processed.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-100 uppercase tracking-wider font-mono">
                <tr>
                  <th className="px-4 py-3">Payout ID</th>
                  <th className="px-4 py-3">Order ID</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Gross Amount</th>
                  <th className="px-4 py-3">15% Fee</th>
                  <th className="px-4 py-3">Net Payout</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ledger.map(item => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3.5 font-mono font-medium text-slate-900">{item.id}</td>
                    <td className="px-4 py-3.5 font-mono text-blue-600">{item.orderId}</td>
                    <td className="px-4 py-3.5 text-slate-600">{item.date}</td>
                    <td className="px-4 py-3.5 font-medium text-slate-900">${item.grossAmount.toFixed(2)}</td>
                    <td className="px-4 py-3.5 text-slate-500">-${item.platformFee.toFixed(2)}</td>
                    <td className="px-4 py-3.5 font-bold text-green-700">${item.netPayout.toFixed(2)}</td>
                    <td className="px-4 py-3.5">
                      {item.status === 'SETTLED' ? (
                        <span className="inline-flex items-center gap-1 bg-green-100 text-green-800 border border-green-200 px-2 py-0.5 rounded text-[10px] font-semibold">
                          <CheckCircle2 className="w-3 h-3 text-green-600" />
                          SETTLED
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-800 border border-amber-200 px-2 py-0.5 rounded text-[10px] font-semibold">
                          <Clock className="w-3 h-3 text-amber-600" />
                          PENDING DELIVERY
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
