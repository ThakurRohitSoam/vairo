import React, { useState } from 'react';
import { ArrowRight, Layers, Box, Sparkles, Truck } from 'lucide-react';
import { BRAND_ASSETS } from '../data/mockData';

interface LandingViewProps {
  onOpenCustomerAuth: () => void;
  onOpenVendorAuth: () => void;
  videoSrc?: string;
}

export const LandingView: React.FC<LandingViewProps> = ({
  onOpenCustomerAuth,
  onOpenVendorAuth,
  videoSrc,
}) => {
  const [heroImgError, setHeroImgError] = useState(false);

  const pillars = [
    {
      icon: Sparkles,
      title: 'AI Artwork Studio',
      desc: 'Generate high-resolution graphics tuned for direct-to-garment and embroidery output.',
    },
    {
      icon: Layers,
      title: 'Live 2D & 3D Editor',
      desc: 'Upload, position, resize, and rotate artwork with real-time PBR garment previews.',
    },
    {
      icon: Box,
      title: 'Interactive 3D Stage',
      desc: 'Inspect fabric weave, print finish, lighting, and colorways from every angle.',
    },
    {
      icon: Truck,
      title: 'Direct Fulfillment',
      desc: 'Every order routes straight to production with print-ready specs and tracking.',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-white font-sans">
      {/* Top Bar — clean 3-zone header */}
      <header className="fixed top-0 inset-x-0 z-30 h-16 px-6 lg:px-12 flex items-center justify-between bg-slate-950/80 backdrop-blur-md border-b border-white/10">
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white font-display font-bold text-sm">
            V
          </div>
          <span className="font-display font-semibold tracking-tight text-base whitespace-nowrap">
            Vairo
          </span>
        </div>

        <nav className="hidden md:flex items-center gap-8 text-sm text-slate-300">
          <a href="#capabilities" className="hover:text-white transition-colors whitespace-nowrap">
            Platform
          </a>
          <button
            type="button"
            onClick={onOpenVendorAuth}
            className="hover:text-white transition-colors whitespace-nowrap"
          >
            For Vendors
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenVendorAuth}
            className="hidden sm:inline-flex text-sm text-slate-300 hover:text-white transition-colors whitespace-nowrap px-3 py-2"
          >
            Vendor login
          </button>
          <button
            type="button"
            onClick={onOpenCustomerAuth}
            className="inline-flex items-center gap-2 bg-primary hover:bg-primary-container text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors whitespace-nowrap min-h-[40px]"
          >
            <span>Open Studio</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative flex items-center min-h-[92vh] pt-16 overflow-hidden">
        {videoSrc ? (
          <video
            src={videoSrc}
            autoPlay
            loop
            muted
            playsInline
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : !heroImgError ? (
          <img
            src={BRAND_ASSETS.tshirtRender}
            alt="Custom printed garment preview"
            onError={() => setHeroImgError(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-950 to-blue-950/60" />
        )}

        <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/80 to-slate-950/35" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-slate-950/40" />

        <div className="relative z-10 max-w-6xl mx-auto w-full px-6 lg:px-12 py-20">
          <div className="max-w-2xl space-y-6">
            <p className="text-xs font-mono uppercase tracking-[0.2em] text-blue-400">
              Custom Print-on-Demand Studio
            </p>
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-display font-bold tracking-tight leading-[1.06] text-white">
              Design garments.
              <br />
              Preview in real 3D.
            </h1>
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
              Build custom apparel, totes, and drinkware with layered artwork, typography, fabric finishes, and instant print-ready exports.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onOpenCustomerAuth}
                className="min-h-[48px] inline-flex items-center gap-2 bg-primary hover:bg-primary-container text-white font-medium text-sm sm:text-base px-6 py-3 rounded-lg transition-colors"
              >
                <span>Start Designing</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenVendorAuth}
                className="min-h-[48px] inline-flex items-center gap-2 bg-white/10 hover:bg-white/15 border border-white/15 text-white font-medium text-sm sm:text-base px-6 py-3 rounded-lg transition-colors"
              >
                <span>Vendor Portal</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Strip */}
      <section
        id="capabilities"
        className="border-t border-white/10 bg-slate-950 px-6 lg:px-12 py-20"
      >
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {pillars.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="space-y-3">
                  <div className="w-10 h-10 rounded-lg bg-slate-900 border border-white/10 flex items-center justify-center text-blue-400">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h2 className="text-base font-display font-semibold text-white">
                    {item.title}
                  </h2>
                  <p className="text-sm text-slate-400 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-white/10 py-6 px-6 lg:px-12">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} Vairo. All rights reserved.</span>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={onOpenCustomerAuth}
              className="hover:text-slate-200 transition-colors"
            >
              Customer Sign In
            </button>
            <button
              type="button"
              onClick={onOpenVendorAuth}
              className="hover:text-slate-200 transition-colors"
            >
              Vendor Portal
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
