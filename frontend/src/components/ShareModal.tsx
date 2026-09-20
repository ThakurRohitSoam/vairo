import React, { useState } from 'react';
import { X, Share2, Copy, Check, Download, QrCode, Globe } from 'lucide-react';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  designTitle: string;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  onClose,
  designTitle,
}) => {
  const [copied, setCopied] = useState(false);
  const shareUrl = `https://vairo.ai/view?proof=VAIRO-8942-3D`;

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#060e20]/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-[#0b1326] border border-[#2d3449] rounded-2xl shadow-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Share2 className="w-5 h-5 text-[#8083ff]" />
            <h3 className="text-sm font-bold text-white font-display">
              Share 3D Interactive Proof
            </h3>
          </div>
          <button onClick={onClose} className="p-1 rounded text-[#c7c4d7] hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-[#c7c4d7]/70">
          Share your custom design "{designTitle}" with collaborators, clients, or on social media with live 360° AR orbit support.
        </p>

        {/* QR Code & WebXR simulation */}
        <div className="p-4 rounded-xl bg-[#131b2e] border border-[#222a3d] flex items-center gap-4">
          <div className="w-20 h-20 bg-white rounded-lg p-1.5 shrink-0 flex items-center justify-center">
            <div className="w-full h-full bg-[#060e20] rounded flex items-center justify-center text-white">
              <QrCode className="w-12 h-12 text-[#8083ff]" />
            </div>
          </div>
          <div>
            <div className="text-xs font-bold text-white">Scan for WebXR Mobile AR</div>
            <p className="text-[11px] text-[#c7c4d7]/70 mt-0.5">
              Point your iOS or Android camera at the QR code to project this garment into your room.
            </p>
          </div>
        </div>

        {/* Share Link input */}
        <div>
          <label className="block text-[11px] text-[#c7c4d7]/60 mb-1 font-mono uppercase">Direct Proof URL</label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              className="flex-1 px-3 py-2 rounded-xl bg-[#131b2e] border border-[#222a3d] text-xs text-white font-mono focus:outline-none"
            />
            <button
              onClick={handleCopy}
              className="px-3.5 py-2 rounded-xl bg-[#8083ff] text-white text-xs font-semibold hover:bg-[#8083ff]/90 transition-all flex items-center gap-1.5 shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        {/* Export options */}
        <div className="grid grid-cols-2 gap-2 pt-2">
          <button 
            onClick={() => { alert('High-resolution 300 DPI composite PNG snapshot saved!'); }}
            className="p-2.5 rounded-xl bg-[#131b2e] hover:bg-[#171f33] border border-[#222a3d] text-xs font-medium text-white flex items-center justify-center gap-2 transition-colors"
          >
            <Download className="w-4 h-4 text-[#4cd7f6]" />
            <span>Download 4K Proof</span>
          </button>
          <button 
            onClick={() => { alert('Web-embed iframe code copied to clipboard!'); }}
            className="p-2.5 rounded-xl bg-[#131b2e] hover:bg-[#171f33] border border-[#222a3d] text-xs font-medium text-white flex items-center justify-center gap-2 transition-colors"
          >
            <Globe className="w-4 h-4 text-[#4edea3]" />
            <span>Embed 3D Viewer</span>
          </button>
        </div>
      </div>
    </div>
  );
};
