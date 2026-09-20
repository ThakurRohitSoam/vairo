import React from 'react';
import { Sparkles, Truck, Zap, Play } from 'lucide-react';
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
  const features = [
    {
      icon: Sparkles,
      title: 'AI-powered design',
      desc: 'Generate stunning artwork in seconds with our built-in AI studio.',
    },
    {
      icon: Zap,
      title: 'Print-on-demand',
      desc: 'Every order is printed fresh — no inventory, no waste.',
    },
    {
      icon: Truck,
      title: 'Ships in 48 hrs',
      desc: 'Express fulfilment with real-time order tracking.',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-white font-sans">
      {/* ── Hero Section ─────────────────────────────────────────────── */}
      <section className="relative flex items-center justify-center min-h-screen overflow-hidden">
        {/* Video / Poster */}
        {videoSrc ? (
          <video
            src={videoSrc}
            autoPlay
            loop
            muted
            playsInline
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          /* Placeholder when no video is provided yet */
          <div
            className="absolute inset-0 w-full h-full bg-cover bg-center"
            style={{ backgroundImage: `url(${BRAND_ASSETS.tshirtRender})` }}
          >
            {/* Dim the poster so text is readable */}
            <div className="absolute inset-0 bg-slate-950/60" />
            {/* "Video coming soon" badge */}
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-slate-900/70 border border-slate-700 text-slate-300 text-xs px-3 py-1.5 rounded-full backdrop-blur-sm">
              <Play className="w-3 h-3 text-blue-400" />
              Video coming soon
            </div>
          </div>
        )}

        {/* Gradient overlay — fades to dark at bottom */}
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/30 via-transparent to-slate-950" />

        {/* Hero Text */}
        <div className="relative z-10 text-center px-6 max-w-3xl mx-auto">
          <h1 className="text-5xl md:text-7xl font-display font-bold tracking-tight mb-4 text-white drop-shadow-lg">
            Vairo
          </h1>

          <p className="text-lg md:text-2xl text-slate-200 font-light mb-10 drop-shadow">
            Design. Print. Wear.
          </p>

          <button
            onClick={onOpenCustomerAuth}
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-base px-8 py-3.5 rounded-lg shadow-lg transition-colors"
          >
            Shop &amp; Customize →
          </button>
        </div>
      </section>



      {/* ── Footer ────────────────────────────────────────────────────── */}
      <footer className="bg-slate-950 border-t border-slate-800 py-5 px-6 flex items-center justify-between text-xs text-slate-500">
        <span>© {new Date().getFullYear()} Vairo. All rights reserved.</span>
        <button
          onClick={onOpenVendorAuth}
          className="hover:text-slate-300 transition-colors"
        >
          Vendor Login →
        </button>
      </footer>
    </div>
  );
};
