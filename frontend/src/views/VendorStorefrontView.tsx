import React, { useState, useEffect } from 'react';
import { Store, Image, ShieldCheck, MapPin, Clock, CreditCard, Save, CheckCircle2, Upload } from 'lucide-react';
import { VendorStorefrontProfile } from '../types';
import { vendorApi } from '../services/api';

export const VendorStorefrontView: React.FC = () => {
  const [profile, setProfile] = useState<VendorStorefrontProfile | null>(null);

  const [savedSuccess, setSavedSuccess] = useState(false);
  const [newPincode, setNewPincode] = useState('');

  useEffect(() => {
    vendorApi.getStorefront().then((data) => {
      if (data) setProfile(data);
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    try {
      await vendorApi.saveStorefront(profile);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to save storefront:', err);
    }
  };

  const addPincode = () => {
    if (profile && newPincode.trim() && !profile.warehousePincodes.includes(newPincode.trim())) {
      setProfile(prev => prev ? ({
        ...prev,
        warehousePincodes: [...prev.warehousePincodes, newPincode.trim()],
      }) : null);
      setNewPincode('');
    }
  };

  const removePincode = (code: string) => {
    if (!profile) return;
    setProfile(prev => prev ? ({
      ...prev,
      warehousePincodes: prev.warehousePincodes.filter(c => c !== code),
    }) : null);
  };

  if (!profile) {
    return (
      <div className="flex-1 overflow-auto bg-slate-50 p-6 flex items-center justify-center">
        <div className="flex flex-col items-center justify-center text-center max-w-sm">
          <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mb-6">
            <Store className="w-10 h-10 text-blue-600" />
          </div>
          <h3 className="text-xl font-bold text-slate-800 mb-2">Setup Your Storefront</h3>
          <p className="text-sm text-slate-500 mb-6">Create your brand profile to start receiving orders and showcase your certifications.</p>
          <button 
            onClick={() => setProfile({ brandName: '', tagline: '', description: '', logoUrl: '', bannerUrl: '', warehousePincodes: [], dispatchSlaHours: 24, certifications: [], contactEmail: '', contactPhone: '', bankDetails: { accountName: '', accountNumber: '', bankName: '', ifscCode: '' } })}
            className="px-6 py-3 bg-blue-600 text-white font-semibold rounded-xl"
          >
            Create Store Profile
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto bg-slate-50 p-6">
      {/* View Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Store className="w-5 h-5 text-blue-600" />
            Storefront & Brand Settings
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage your seller brand profile, warehouse dispatch SLAs, certifications, and payout bank account details.
          </p>
        </div>

        <button
          onClick={handleSave}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2.5 rounded-lg shadow-sm transition-all"
        >
          <Save className="w-4 h-4" />
          Save Changes
        </button>
      </div>

      {savedSuccess && (
        <div className="mb-6 p-4 rounded-xl bg-green-50 border border-green-200 text-green-800 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0" />
          <span>Vendor storefront profile and payout settings saved successfully!</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Form (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Brand Identity Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <h2 className="text-sm font-semibold text-slate-900 mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
              <Store className="w-4 h-4 text-slate-500" />
              Brand Identity & Overview
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Brand / Store Name</label>
                <input
                  type="text"
                  value={profile.brandName}
                  onChange={e => setProfile({ ...profile, brandName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Tagline</label>
                <input
                  type="text"
                  value={profile.tagline}
                  onChange={e => setProfile({ ...profile, tagline: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Brand Description / Story</label>
                <textarea
                  rows={3}
                  value={profile.description}
                  onChange={e => setProfile({ ...profile, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Brand Logo Image URL</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={profile.logoUrl}
                      onChange={e => setProfile({ ...profile, logoUrl: e.target.value })}
                      className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Store Banner URL</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={profile.bannerUrl}
                      onChange={e => setProfile({ ...profile, bannerUrl: e.target.value })}
                      className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Fulfillment & Warehouse SLA */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <h2 className="text-sm font-semibold text-slate-900 mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-slate-500" />
              Warehouse Locations & SLA Coverage
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Dispatch SLA Guarantee</label>
                <select
                  value={profile.dispatchSlaHours}
                  onChange={e => setProfile({ ...profile, dispatchSlaHours: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
                >
                  <option value={12}>12 Hours (Super Express Dispatch)</option>
                  <option value={24}>24 Hours (Next Day Dispatch Guaranteed)</option>
                  <option value={48}>48 Hours (Standard Fulfillment Window)</option>
                  <option value={72}>72 Hours (Custom Print Batch Window)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Serviced Pincodes for Same/Next-Day SLA</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    placeholder="Enter pincode (e.g. 110001)"
                    value={newPincode}
                    onChange={e => setNewPincode(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={addPincode}
                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium rounded-lg"
                  >
                    Add Code
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {profile.warehousePincodes.map(code => (
                    <span
                      key={code}
                      className="inline-flex items-center gap-1 bg-slate-100 border border-slate-200 px-2 py-1 rounded text-xs font-mono text-slate-700"
                    >
                      {code}
                      <button
                        onClick={() => removePincode(code)}
                        className="text-slate-400 hover:text-red-500 font-bold ml-1"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Payout Bank Account Details */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <h2 className="text-sm font-semibold text-slate-900 mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-slate-500" />
              Settlement Payout Account
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Beneficiary Account Name</label>
                <input
                  type="text"
                  value={profile.bankDetails.accountName}
                  onChange={e => setProfile({
                    ...profile,
                    bankDetails: { ...profile.bankDetails, accountName: e.target.value },
                  })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Bank Name</label>
                <input
                  type="text"
                  value={profile.bankDetails.bankName}
                  onChange={e => setProfile({
                    ...profile,
                    bankDetails: { ...profile.bankDetails, bankName: e.target.value },
                  })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Account Number</label>
                <input
                  type="text"
                  value={profile.bankDetails.accountNumber}
                  onChange={e => setProfile({
                    ...profile,
                    bankDetails: { ...profile.bankDetails, accountNumber: e.target.value },
                  })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">IFSC / SWIFT Code</label>
                <input
                  type="text"
                  value={profile.bankDetails.ifscCode}
                  onChange={e => setProfile({
                    ...profile,
                    bankDetails: { ...profile.bankDetails, ifscCode: e.target.value },
                  })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Live Preview Card (1 col) */}
        <div>
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm sticky top-6">
            <div className="p-3 bg-slate-900 text-white text-xs font-medium flex items-center justify-between">
              <span>Customer Storefront Preview</span>
              <span className="text-[10px] bg-green-500/20 text-green-300 px-2 py-0.5 rounded font-mono">VERIFIED SELLER</span>
            </div>

            {/* Banner */}
            <div className="h-28 bg-slate-200 relative overflow-hidden">
              <img
                src={profile.bannerUrl}
                alt="Banner"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 to-transparent" />
            </div>

            {/* Logo & Header */}
            <div className="px-4 pb-4 pt-0 relative">
              <div className="w-14 h-14 rounded-xl bg-white border-2 border-white shadow-md overflow-hidden -mt-7 mb-3">
                <img src={profile.logoUrl} alt="Logo" className="w-full h-full object-cover" />
              </div>

              <h3 className="font-bold text-slate-900 text-base">{profile.brandName}</h3>
              <p className="text-xs text-blue-600 font-medium mb-2">{profile.tagline}</p>
              <p className="text-xs text-slate-500 line-clamp-3 mb-4">{profile.description}</p>

              {/* Badges */}
              <div className="space-y-2 border-t border-slate-100 pt-3">
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>Dispatches in <strong className="text-slate-900">{profile.dispatchSlaHours} hrs</strong></span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>{profile.warehousePincodes.length} Metro Warehouses</span>
                </div>
              </div>

              {/* Certifications */}
              <div className="mt-4 pt-3 border-t border-slate-100">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-2">Quality Standards</span>
                <div className="flex flex-wrap gap-1">
                  {profile.certifications.map(cert => (
                    <span key={cert} className="inline-flex items-center gap-1 text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-medium">
                      <ShieldCheck className="w-3 h-3 text-green-600" />
                      {cert}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
