import React, { useState } from 'react';
import { Settings, Cpu, Shield, Sliders, CheckCircle2, Save, Terminal, AlertCircle } from 'lucide-react';

export const SettingsView: React.FC = () => {
  const [iccProfile, setIccProfile] = useState('epson_ultrachrome_dg');
  const [underbaseChoke, setUnderbaseChoke] = useState('2.0');
  const [curingTemp, setCuringTemp] = useState('165');
  const [curingTime, setCuringTime] = useState('90');
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  return (
    <div className="flex-1 flex flex-col overflow-y-auto bg-slate-50 p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="border-b border-slate-200 pb-5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase text-blue-600 tracking-wider mb-1">
          <Settings className="w-4 h-4 text-blue-600" />
          <span>Engine & RIP Driver Configurations</span>
        </div>
        <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 tracking-tight">
          Fleet Settings & Calibrations
        </h1>
        <p className="text-sm text-slate-500 mt-1 max-w-xl">
          Hardware telemetry thresholds, spectrophotometer Delta E tolerance, and conveyor dryer thermodynamic profiles.
        </p>
      </div>

      {savedSuccess && (
        <div className="p-3 rounded-lg bg-green-50 border border-green-200 text-xs font-semibold text-green-700 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-green-600" />
          <span>Fleet calibration settings updated across all 6 engine spoolers.</span>
        </div>
      )}

      <form onSubmit={handleSave} className="max-w-3xl space-y-6">
        {/* ICC & Color Management */}
        <div className="p-6 rounded-xl bg-white border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <Sliders className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900">
              RIP Color Calibration & Underbase
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Target ICC Color Profile
              </label>
              <select
                value={iccProfile}
                onChange={(e) => setIccProfile(e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-white border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="epson_ultrachrome_dg">Epson UltraChrome DG (CMYK+W)</option>
                <option value="brother_gtx_innobella">Brother Innobella Textile v3</option>
                <option value="gracol_2013">GRACoL 2013 Commercial Platen</option>
                <option value="srgb_iec">sRGB IEC61966-2.1 Web Gamut</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                White Underbase Choke Inset (px)
              </label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="5.0"
                value={underbaseChoke}
                onChange={(e) => setUnderbaseChoke(e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-white border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              />
              <span className="text-[11px] text-slate-500 mt-1 block">
                Prevents white edge bleed on dark textiles.
              </span>
            </div>
          </div>
        </div>

        {/* Conveyor Thermal Profiles */}
        <div className="p-6 rounded-xl bg-white border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <Cpu className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900">
              Forced Air Conveyor Dryer Thermodynamic Profiles
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Curing Chamber Temperature (°C)
              </label>
              <input
                type="number"
                value={curingTemp}
                onChange={(e) => setCuringTemp(e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-white border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Dwell Belt Residence Time (seconds)
              </label>
              <input
                type="number"
                value={curingTime}
                onChange={(e) => setCuringTime(e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-white border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors flex items-center gap-2 shadow-xs"
        >
          <Save className="w-4 h-4" />
          <span>Save Fleet Telemetry Configuration</span>
        </button>
      </form>
    </div>
  );
};
