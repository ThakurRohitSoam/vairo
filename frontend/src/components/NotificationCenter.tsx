import React from 'react';
import { Bell, X, CheckCircle2, AlertTriangle, Sparkles, Cpu, Clock, Check } from 'lucide-react';

interface NotificationCenterProps {
  isOpen: boolean;
  onClose: () => void;
  onClearAll: () => void;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  isOpen,
  onClose,
  onClearAll,
}) => {
  if (!isOpen) return null;

  const notifications = [
    {
      id: 'notif-1',
      title: 'Platen Spooling Complete',
      time: '2 minutes ago',
      desc: 'Order #CC-8942 rasterized at 300.2 DPI. Platen 16x20 Pro loaded on Epson SureColor F3070 #01.',
      icon: Cpu,
      type: 'info',
    },
    {
      id: 'notif-2',
      title: 'Zero-Artifact Matting Succeeded',
      time: '8 minutes ago',
      desc: 'Cyber Tiger alpha mask cleaned with 0.00% halo fringe on dark garment background.',
      icon: Sparkles,
      type: 'success',
    },
    {
      id: 'notif-3',
      title: 'QA Conveyor Dryer Pass',
      time: '18 minutes ago',
      desc: 'Order #CC-8935 cured at 165°C. Delta E color deviation 0.4 measured. Passed final inspection.',
      icon: CheckCircle2,
      type: 'success',
    },
    {
      id: 'notif-4',
      title: 'Ink Cartridge Level Notice',
      time: '45 minutes ago',
      desc: 'White Ink Channel W1 on Brother GTX #2 at 18%. Automatic secondary reservoir engaged.',
      icon: AlertTriangle,
      type: 'warning',
    }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-[#060e20]/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-sm h-full bg-[#0b1326] border-l border-[#2d3449] shadow-2xl flex flex-col justify-between">
        <div className="flex items-center justify-between p-4 border-b border-[#222a3d] bg-[#131b2e]">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#8083ff]" />
            <h2 className="text-xs font-bold text-white font-display uppercase tracking-wider">
              Telemetry & Activity Center
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={onClearAll} 
              className="text-[10px] text-[#8083ff] hover:underline"
            >
              Clear All
            </button>
            <button 
              onClick={onClose} 
              className="p-1 rounded text-[#c7c4d7] hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
          {notifications.map((n) => {
            const Icon = n.icon;
            return (
              <div 
                key={n.id}
                className="p-3 rounded-xl bg-[#131b2e] border border-[#222a3d] hover:border-[#8083ff]/40 transition-colors"
              >
                <div className="flex items-start gap-2.5">
                  <div className={`p-1.5 rounded-lg shrink-0 ${
                    n.type === 'success' ? 'bg-[#00885d]/30 text-[#4edea3]' :
                    n.type === 'warning' ? 'bg-[#ffb4ab]/20 text-[#ffb4ab]' :
                    'bg-[#8083ff]/20 text-[#8083ff]'
                  }`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-semibold text-white truncate">{n.title}</h4>
                      <span className="text-[9px] text-[#c7c4d7]/60">{n.time}</span>
                    </div>
                    <p className="text-[11px] text-[#c7c4d7]/80 mt-1 leading-relaxed">
                      {n.desc}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="p-3 bg-[#060e20] border-t border-[#222a3d] text-center text-[10px] text-[#c7c4d7]/60">
          Connected to Vairo Cloud Fleet Broker v2.4
        </div>
      </div>
    </div>
  );
};
