import React, { useState } from 'react';
import { 
  CheckCircle2, 
  Sparkles, 
  X, 
  ShieldCheck, 
  Sliders, 
  Cpu, 
  Download, 
  Layers, 
  Eye, 
  Zap, 
  Check,
  AlertTriangle,
  RefreshCw
} from 'lucide-react';
import { BRAND_ASSETS } from '../data/mockData';

interface PrintReadyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyOptimization: () => void;
  currentScore: number;
}

export const PrintReadyModal: React.FC<PrintReadyModalProps> = ({
  isOpen,
  onClose,
  onApplyOptimization,
  currentScore,
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [activeTab, setActiveTab] = useState<'checklist' | 'gamut' | 'rip'>('checklist');

  if (!isOpen) return null;

  const checks = [
    {
      title: 'Image Quality',
      desc: 'Image is high resolution and sharp — your design will print crisp and clear.',
      status: 'Pass',
      metric: 'High Res',
    },
    {
      title: 'Clean Background',
      desc: 'Background has been cleanly removed with no unwanted edges or artifacts around your design.',
      status: 'Pass',
      metric: 'Clean Edges',
    },
    {
      title: 'Color Accuracy',
      desc: 'Colors have been matched to print accurately — what you see on screen is what you get.',
      status: 'Pass',
      metric: 'Accurate',
    },
    {
      title: 'Position & Safe Area',
      desc: 'Design is placed safely within the print area with enough space from the edges.',
      status: 'Pass',
      metric: 'Safe ✓',
    },
    {
      title: 'White Ink Base',
      desc: 'White ink base layer is set up for vibrant colors on dark fabrics — ensures colors pop.',
      status: 'Pass',
      metric: 'Ready ✓',
    },
    {
      title: 'Ink Absorption',
      desc: 'Ink settings are optimized for this fabric type — prevents bleeding or fading.',
      status: 'Pass',
      metric: 'Optimized',
    },
    {
      title: 'Wash Durability',
      desc: 'Design will survive 50+ washes without fading, peeling, or cracking.',
      status: 'Pass',
      metric: 'Grade A+',
    },
    {
      title: 'Ready to Print',
      desc: 'All files are prepared and ready to send to our printing machines.',
      status: 'Pass',
      metric: 'Ready ✓',
    }
  ];

  const handleRunFullOptimization = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      setCompleted(true);
      onApplyOptimization();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#060e20]/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-3xl bg-[#0b1326] border border-[#2d3449] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#222a3d] bg-gradient-to-r from-[#131b2e] to-[#0b1326]">
          <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-gradient-to-br from-[#8083ff] to-[#4cd7f6] text-[#060e20]">
                <Sparkles className="w-5 h-5 font-bold" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-white font-display">
                    Make Print-Ready
                  </h2>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#00885d]/30 text-[#4edea3] border border-[#00885d]/50">
                    Auto Quality Check
                  </span>
                </div>
                <p className="text-xs text-[#c7c4d7]/70">
                  8 quality checks to make sure your design prints perfectly
                </p>
              </div>
            </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#c7c4d7] hover:text-white hover:bg-[#171f33]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab selection */}
        <div className="flex items-center gap-2 px-6 py-2.5 bg-[#060e20] border-b border-[#222a3d] text-xs">
          <button
            onClick={() => setActiveTab('checklist')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
              activeTab === 'checklist' ? 'bg-[#171f33] text-white border border-[#8083ff]/40' : 'text-[#c7c4d7] hover:text-white'
            }`}
          >
            Quality Checks
          </button>
          <button
            onClick={() => setActiveTab('gamut')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
              activeTab === 'gamut' ? 'bg-[#171f33] text-white border border-[#8083ff]/40' : 'text-[#c7c4d7] hover:text-white'
            }`}
          >
            Color Preview
          </button>
          <button
            onClick={() => setActiveTab('rip')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
              activeTab === 'rip' ? 'bg-[#171f33] text-white border border-[#8083ff]/40' : 'text-[#c7c4d7] hover:text-white'
            }`}
          >
            Print Files
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {activeTab === 'checklist' && (
            <>
              {/* Score banner */}
              <div className="p-4 rounded-xl bg-[#131b2e] border border-[#222a3d] flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="relative w-16 h-16 rounded-full bg-[#171f33] border-4 border-[#8083ff] flex flex-col items-center justify-center shadow-lg shadow-[#8083ff]/20">
                  <span className="text-xl font-black text-white font-display leading-none">
                    {completed ? 100 : currentScore}
                  </span>
                  <span className="text-[9px] font-mono text-[#4edea3]">
                    / 100
                  </span>
                </div>
                <div>
                  <div className="text-sm font-bold text-white flex items-center gap-2">
                    <span>Print Quality: Excellent</span>
                    <ShieldCheck className="w-4 h-4 text-[#4edea3]" />
                  </div>
                  <p className="text-xs text-[#c7c4d7]/70 mt-0.5">
                    {completed
                      ? 'All 8 checks passed. Your design is ready to print perfectly.'
                      : 'Your design is ready for high-quality custom printing.'}
                  </p>
                </div>
              </div>

              <div className="text-right hidden sm:block">
                <div className="text-[11px] font-mono text-[#c7c4d7]">Product</div>
                <div className="text-xs font-semibold text-white">Premium Cotton</div>
              </div>
            </div>

              {/* 8 Checks list */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {checks.map((check, idx) => (
                  <div 
                    key={idx}
                    className="p-3 rounded-xl bg-[#131b2e]/70 border border-[#222a3d] hover:border-[#8083ff]/40 transition-colors flex items-start gap-3"
                  >
                    <div className="p-1 rounded-full bg-[#00885d]/30 text-[#4edea3] mt-0.5 shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-white truncate">
                          {check.title}
                        </span>
                        <span className="text-[10px] font-mono text-[#4cd7f6] bg-[#03b5d3]/10 px-1.5 py-0.2 rounded border border-[#03b5d3]/30">
                          {check.metric}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#c7c4d7]/70 mt-1 leading-snug">
                        {check.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {activeTab === 'gamut' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#131b2e] border border-[#222a3d] flex flex-col md:flex-row gap-4 items-center">
                <div className="w-full md:w-1/2 aspect-video bg-[#060e20] rounded-xl border border-[#222a3d] overflow-hidden relative flex items-center justify-center">
                  <img src={BRAND_ASSETS.activeArtwork} alt="Screen Colors" className="h-full object-contain p-2" />
                  <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-[#060e20]/80 text-[10px] font-mono text-[#4edea3] border border-[#00885d]/40">
                    On Screen
                  </div>
                </div>
                <div className="w-full md:w-1/2 aspect-video bg-[#060e20] rounded-xl border border-[#222a3d] overflow-hidden relative flex items-center justify-center">
                  <img src={BRAND_ASSETS.activeArtwork} alt="Print Preview" className="h-full object-contain p-2 filter contrast-105 saturate-95" />
                  <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-[#060e20]/80 text-[10px] font-mono text-[#4cd7f6] border border-[#03b5d3]/40">
                    When Printed
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-xl bg-[#131b2e] border border-[#222a3d]">
                  <div className="text-[10px] font-mono text-[#c7c4d7]/60">Color Accuracy</div>
                  <div className="text-sm font-bold text-[#4edea3] mt-0.5">Excellent Match</div>
                </div>
                <div className="p-3 rounded-xl bg-[#131b2e] border border-[#222a3d]">
                  <div className="text-[10px] font-mono text-[#c7c4d7]/60">Ink Layers</div>
                  <div className="text-sm font-bold text-white mt-0.5">Color + White Base</div>
                </div>
                <div className="p-3 rounded-xl bg-[#131b2e] border border-[#222a3d]">
                  <div className="text-[10px] font-mono text-[#c7c4d7]/60">Ink Amount</div>
                  <div className="text-sm font-bold text-[#4cd7f6] mt-0.5">Within Safe Limit</div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'rip' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#131b2e] border border-[#222a3d] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Cpu className="w-8 h-8 text-[#8083ff]" />
                  <div>
                    <h4 className="text-xs font-bold text-white">Print Files Package</h4>
                    <p className="text-[11px] text-[#c7c4d7]/70">Color file, white base, and alignment files — all ready to go</p>
                  </div>
                </div>
                <button className="px-3 py-1.5 rounded-lg bg-[#222a3d] hover:bg-[#2d3449] text-xs font-semibold text-white flex items-center gap-1.5 border border-[#2d3449]">
                  <Download className="w-3.5 h-3.5" />
                  Download ZIP
                </button>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between p-3 rounded-lg bg-[#060e20] border border-[#222a3d] text-xs">
                  <span className="font-mono text-white">Color Print File (High Res).tif</span>
                  <span className="text-[#4edea3] font-mono">34.8 MB • Ready</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-[#060e20] border border-[#222a3d] text-xs">
                  <span className="font-mono text-white">White Ink Base Layer.png</span>
                  <span className="text-[#4edea3] font-mono">12.1 MB • Ready</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-[#060e20] border border-[#222a3d] text-xs">
                  <span className="font-mono text-white">Print Alignment Guide.gcode</span>
                  <span className="text-[#4edea3] font-mono">4.2 KB • Ready</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-[#060e20] border-t border-[#222a3d] flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-[#c7c4d7]/70">
            <span className="w-2 h-2 rounded-full bg-[#4edea3]"></span>
            <span>Professional print quality guaranteed</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-[#c7c4d7] hover:text-white hover:bg-[#131b2e] transition-colors"
            >
              Close
            </button>
            <button
              onClick={handleRunFullOptimization}
              disabled={isProcessing}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#8083ff] to-[#4cd7f6] text-[#060e20] text-xs font-bold hover:brightness-110 active:scale-95 transition-all flex items-center gap-2 shadow-lg shadow-[#8083ff]/20 disabled:opacity-50"
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-[#060e20]" />
                  <span>Fixing...</span>
                </>
              ) : completed ? (
                <>
                  <Check className="w-4 h-4 text-[#060e20]" />
                  <span>All Fixed (100/100)</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-[#060e20]" />
                  <span>Fix Everything Automatically</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
