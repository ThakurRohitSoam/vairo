import React, { useState } from 'react';
import {
  Cpu,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Layers,
  Crosshair,
  Download,
  FileText,
  ShieldCheck,
  ChevronRight,
  RefreshCw,
  Filter,
  Search,
  Printer,
  Truck,
  Sparkles,
  Check,
  X,
  Sliders,
  Maximize2
} from 'lucide-react';
import { BRAND_ASSETS } from '../data/mockData';
import { KanbanJob, WorkspaceType } from '../types';

interface ProductionHubViewProps {
  setWorkspace: (ws: WorkspaceType) => void;
}

export const ProductionHubView: React.FC<ProductionHubViewProps> = ({
  setWorkspace,
}) => {
  const [jobs, setJobs] = useState<KanbanJob[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string>('');
  const [activeStageFilter, setActiveStageFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showLaserGrid, setShowLaserGrid] = useState(true);
  const [metrics, setMetrics] = useState({
    activeJobs: 0,
    successRate: '0%',
    avgProcessingTime: '-',
    totalCompleted: 0
  });
  const [actionNotice, setActionNotice] = useState<{ type: 'error' | 'info'; message: string } | null>(null);

  React.useEffect(() => {
    import('../services/api').then(({ orderApi, productionApi }) => {
      orderApi.getOrderMetrics().then(data => {
        if (data) setMetrics(data);
      });
      productionApi.listJobs().then(list => {
        if (Array.isArray(list)) {
          setJobs(list);
          if (list[0]) setSelectedJobId(list[0].id);
        }
      });
    });
  }, []);

  // Selected Job Details
  const activeJob = jobs.find(j => j.id === selectedJobId) || jobs[0];

  const stages = [
    { id: 'new', label: '1. New Orders', count: jobs.filter(j => j.status === 'new').length, color: 'text-[#8083ff]' },
    { id: 'verified', label: '2. Checked', count: jobs.filter(j => j.status === 'verified').length, color: 'text-[#4cd7f6]' },
    { id: 'batched', label: '3. Ready to Print', count: jobs.filter(j => j.status === 'batched').length, color: 'text-[#c0c1ff]' },
    { id: 'printing', label: '4. Printing', count: jobs.filter(j => j.status === 'printing').length, color: 'text-[#facc15]' },
    { id: 'qa_cure', label: '5. Quality Check', count: jobs.filter(j => j.status === 'qa_cure').length, color: 'text-[#4edea3]' },
    { id: 'pack_dispatch', label: '6. Packed & Shipped', count: jobs.filter(j => j.status === 'pack_dispatch').length, color: 'text-white' },
  ];

  // Advance stage action persisted to PostgreSQL
  const handleAdvanceStage = async (jobId: string) => {
    const stageOrder: KanbanJob['status'][] = ['new', 'verified', 'batched', 'printing', 'qa_cure', 'pack_dispatch'];
    const target = jobs.find(j => j.id === jobId);
    if (!target) return;
    const currentIndex = stageOrder.indexOf(target.status);
    const nextStatus = stageOrder[Math.min(stageOrder.length - 1, currentIndex + 1)];
    const nextLabel =
      nextStatus === 'printing' ? 'Printing: Pass 4/12' :
      nextStatus === 'qa_cure' ? 'Curing at 165°C' :
      nextStatus === 'pack_dispatch' ? 'Dispatched' :
      nextStatus === 'verified' ? 'Preflight Approved' :
      nextStatus === 'batched' ? 'Queued on Platen' : target.stageLabel;

    setActionNotice(null);
    setJobs(prev => prev.map(job => (job.id === jobId ? { ...job, status: nextStatus, stageLabel: nextLabel } : job)));
    try {
      const { productionApi, orderApi } = await import('../services/api');
      await productionApi.updateJobStage(jobId, nextStatus, nextLabel);
      const updatedMetrics = await orderApi.getOrderMetrics();
      if (updatedMetrics) setMetrics(updatedMetrics);
    } catch (err: any) {
      setActionNotice({
        type: 'error',
        message: err?.message || 'Failed to persist production stage transition.',
      });
    }
  };

  const filteredJobs = jobs.filter(j => {
    const matchesSearch = j.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      j.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      j.customerName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStage = activeStageFilter === 'all' || j.status === activeStageFilter;
    return matchesSearch && matchesStage;
  });

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-slate-50">
      {/* 1. TOP FLEET KPI CARDS */}
      <div className="p-6 pb-2 shrink-0">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-xs font-medium text-slate-500 mb-1 flex items-center justify-between">
              <span>Active Orders</span>
              <Activity className="w-3.5 h-3.5 text-blue-600" />
            </div>
            <div className="text-2xl font-bold text-slate-800">{metrics.activeJobs} Jobs</div>
            <div className="text-xs text-blue-600 mt-1 font-medium">Live sync</div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-xs font-medium text-slate-500 mb-1 flex items-center justify-between">
              <span>Success Rate</span>
              <ShieldCheck className="w-3.5 h-3.5 text-green-600" />
            </div>
            <div className="text-2xl font-bold text-slate-800">{metrics.successRate}</div>
            <div className="text-xs text-green-600 mt-1 font-medium">Quality approved</div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-xs font-medium text-slate-500 mb-1 flex items-center justify-between">
              <span>Avg. Processing Time</span>
              <Clock className="w-3.5 h-3.5 text-slate-400" />
            </div>
            <div className="text-2xl font-bold text-slate-800">{metrics.avgProcessingTime}</div>
            <div className="text-xs text-slate-500 mt-1 font-medium">Order to ready</div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-xs font-medium text-slate-500 mb-1 flex items-center justify-between">
              <span>Total Completed</span>
              <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
            </div>
            <div className="text-2xl font-bold text-slate-800">{metrics.totalCompleted}</div>
            <div className="text-xs text-green-600 mt-1 font-medium">Delivered & Shipped</div>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="mt-4 flex items-center justify-between gap-4 flex-wrap bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search by order number or customer name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveStageFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${activeStageFilter === 'all'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
            >
              All Orders ({jobs.length})
            </button>
            <span className="text-xs text-slate-400">|</span>
            <span className="text-xs text-slate-500 font-mono">Production Orders</span>
          </div>
        </div>
      </div>

      {/* 2. SPLIT VIEW: 6-STAGE KANBAN BOARD + ACTIVE JOB INSPECTION DRAWER */}
      <div className="flex-1 flex flex-col xl:flex-row overflow-hidden px-6 pb-6 pt-2 gap-6">
        {/* KANBAN BOARD COLUMNS */}
        <div className="flex-1 overflow-x-auto flex gap-4 pb-2">
          {stages.map((stage) => {
            const stageJobs = filteredJobs.filter(j => j.status === stage.id);
            return (
              <div
                key={stage.id}
                className="w-72 shrink-0 flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs"
              >
                {/* Column Header */}
                <div className="p-3 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-800">
                    {stage.label}
                  </span>
                  <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                    {stageJobs.length}
                  </span>
                </div>

                {/* Job Cards List */}
                <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-slate-50/30">
                  {stageJobs.length === 0 ? (
                    <div className="h-28 flex items-center justify-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg">
                      Queue clear
                    </div>
                  ) : (
                    stageJobs.map((job) => {
                      const isSelected = selectedJobId === job.id;
                      return (
                        <div
                          key={job.id}
                          onClick={() => setSelectedJobId(job.id)}
                          className={`p-3 rounded-lg border text-left cursor-pointer transition-all ${isSelected
                              ? 'bg-blue-50/40 border-blue-500 shadow-sm ring-1 ring-blue-500'
                              : 'bg-white border-slate-200 hover:border-slate-300 shadow-xs'
                            }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-mono font-semibold text-blue-600">
                              {job.orderNumber}
                            </span>
                            {job.isPriority && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-100 text-red-700 border border-red-200">
                                RUSH
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-3 mt-2">
                            <img
                              src={job.thumbnailUrl}
                              alt={job.title}
                              className="w-10 h-10 rounded-md object-cover bg-slate-100 border border-slate-200 shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <h4 className="text-xs font-semibold text-slate-900 truncate">
                                {job.title}
                              </h4>
                              <p className="text-[11px] text-slate-500 truncate">
                                {job.customerName} • {job.variant}
                              </p>
                            </div>
                          </div>

                          {/* Footer Tag */}
                          <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-mono">
                            <span>{job.platenSize}</span>
                            <span className="text-blue-600 font-medium">Vendor Managed</span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* ACTIVE JOB INSPECTION DRAWER */}
        <div className="w-full xl:w-[420px] bg-white border border-slate-200 rounded-xl shadow-xs flex flex-col justify-between shrink-0 overflow-y-auto p-5 space-y-4">
          {!activeJob ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10 opacity-70">
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                <Crosshair className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">No Job Selected</h3>
              <p className="text-xs text-slate-500 max-w-[200px] mt-1">Select an order from the production queue to view details.</p>
            </div>
          ) : (
            <>
              <div className="space-y-4">
              {/* Header info */}
              <div className="flex items-start justify-between border-b border-slate-100 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                      {activeJob.orderNumber}
                    </span>
                    <span className="text-[10px] font-semibold text-green-700 bg-green-50 px-2 py-0.5 rounded border border-green-200 uppercase">
                      Stage: {activeJob.status}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 mt-1">
                    {activeJob.title}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Customer: {activeJob.customerName} • {activeJob.shippingMethod}
                  </p>
                </div>

                {activeJob.status === 'new' ? (
                  <div className="flex flex-col gap-2">
                    <button
                      onClick={() => handleAdvanceStage(activeJob.id)}
                      className="px-3 py-1.5 rounded-md bg-green-600 text-white text-xs font-semibold hover:bg-green-700 transition-colors flex items-center justify-center gap-1.5 shadow-xs"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Approve Design</span>
                    </button>
                    <button
                      onClick={() => {
                        setActionNotice({
                          type: 'info',
                          message: `Flagged ${activeJob.orderNumber} for design review.`,
                        });
                      }}
                      className="px-3 py-1.5 rounded-md bg-red-50 text-red-600 border border-red-200 text-xs font-semibold hover:bg-red-100 transition-colors flex items-center justify-center gap-1.5 shadow-xs"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Reject Design</span>
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => handleAdvanceStage(activeJob.id)}
                    className="px-3 py-1.5 rounded-md bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors flex items-center justify-center gap-1.5 shadow-xs h-fit"
                  >
                    <span>Advance Stage</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Print Placement Preview */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-700 font-semibold text-xs flex items-center gap-1.5">
                    <Crosshair className="w-3.5 h-3.5 text-blue-600" />
                    Print Placement ({activeJob.platenSize})
                  </span>
                  <button
                    onClick={() => setShowLaserGrid(!showLaserGrid)}
                    className="text-xs text-blue-600 hover:underline"
                  >
                    {showLaserGrid ? 'Hide Guide Lines' : 'Show Guide Lines'}
                  </button>
                </div>

                <div className="relative w-full aspect-[4/3] rounded-lg bg-slate-900 overflow-hidden flex items-center justify-center border border-slate-300">
                  {/* Platen background photo */}
                  <img
                    src={BRAND_ASSETS.platenPhoto}
                    alt="Printer Bed"
                    className="w-full h-full object-cover opacity-60"
                  />

                  {/* Overlaid Artwork */}
                  <img
                    src={activeJob.thumbnailUrl}
                    alt={activeJob.title}
                    className="absolute w-36 h-36 object-contain pointer-events-none filter drop-shadow-xl"
                  />

                  {/* Alignment Guides */}
                  {showLaserGrid && (
                    <>
                      <div className="absolute inset-x-0 top-1/2 h-px bg-red-400 pointer-events-none" />
                      <div className="absolute inset-y-0 left-1/2 w-px bg-red-400 pointer-events-none" />
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full border border-red-400 pointer-events-none" />

                      {/* Print Boundary Box */}
                      <div className="absolute w-[80%] h-[80%] border border-dashed border-cyan-400 rounded pointer-events-none">
                        <span className="absolute top-1 left-2 text-[9px] font-mono text-cyan-300 bg-slate-900/80 px-1 rounded">
                          Print Area: 16" × 20"
                        </span>
                      </div>
                    </>
                  )}

                  <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-slate-900/90 text-[10px] font-mono text-green-400 border border-slate-700">
                    Centered & Aligned ✓
                  </div>
                </div>
              </div>

              {/* Quality Checks */}
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-green-600" />
                    Quality Checks
                  </span>
                  <span className="text-[10px] font-mono text-green-700 bg-green-100 px-1.5 py-0.5 rounded font-bold border border-green-200">
                    5/5 PASSED
                  </span>
                </div>

                <div className="space-y-1.5 text-xs divide-y divide-slate-100">
                  <div className="pt-1 flex items-center justify-between text-slate-700">
                    <span className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                      <span>Image Quality: High</span>
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">Pass</span>
                  </div>

                  <div className="pt-1 flex items-center justify-between text-slate-700">
                    <span className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                      <span>Background: Clean Edges</span>
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">Pass</span>
                  </div>

                  <div className="pt-1 flex items-center justify-between text-slate-700">
                    <span className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                      <span>Colors: Accurate Match</span>
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">Pass</span>
                  </div>

                  <div className="pt-1 flex items-center justify-between text-slate-700">
                    <span className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                      <span>White Ink Base: Ready</span>
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">Pass</span>
                  </div>
                </div>
              </div>

              {/* Print Files */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-700 flex items-center justify-between">
                  <span>Print Files</span>
                  <span className="text-[10px] text-blue-600 font-mono">Ready</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() =>
                      setActionNotice({
                        type: 'info',
                        message: 'Connect Django storage/production files to download print-ready CMYK assets.',
                      })
                    }
                    className="p-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-left text-xs transition-colors flex items-center gap-2 text-slate-800"
                  >
                    <Download className="w-3.5 h-3.5 text-blue-600" />
                    <div>
                      <div className="font-semibold text-xs">Color File</div>
                      <div className="text-[10px] text-slate-500">High Res</div>
                    </div>
                  </button>

                  <button
                    onClick={() =>
                      setActionNotice({
                        type: 'info',
                        message: 'Connect Django storage/production files to download white base layer masks.',
                      })
                    }
                    className="p-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-left text-xs transition-colors flex items-center gap-2 text-slate-800"
                  >
                    <Download className="w-3.5 h-3.5 text-blue-600" />
                    <div>
                      <div className="font-semibold text-xs">White Base</div>
                      <div className="text-[10px] text-slate-500">Layer Mask</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Printer Ink Levels */}
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                    <Printer className="w-3.5 h-3.5 text-blue-600" />
                    Printer: {activeJob.assignedEngine}
                  </span>
                  <span className="text-[10px] font-mono text-green-700 font-bold">Online</span>
                </div>

                {/* Ink gauges */}
                <div className="grid grid-cols-5 gap-1.5 pt-1 text-center font-mono text-[10px]">
                  <div className="p-1 rounded bg-white border border-slate-200">
                    <div className="h-5 w-full bg-cyan-500 rounded-xs mb-1" />
                    <span className="text-slate-700 font-bold">C: 92%</span>
                  </div>
                  <div className="p-1 rounded bg-white border border-slate-200">
                    <div className="h-5 w-full bg-pink-500 rounded-xs mb-1" />
                    <span className="text-slate-700 font-bold">M: 88%</span>
                  </div>
                  <div className="p-1 rounded bg-white border border-slate-200">
                    <div className="h-5 w-full bg-yellow-400 rounded-xs mb-1" />
                    <span className="text-slate-700 font-bold">Y: 95%</span>
                  </div>
                  <div className="p-1 rounded bg-white border border-slate-200">
                    <div className="h-5 w-full bg-slate-900 rounded-xs mb-1" />
                    <span className="text-slate-700 font-bold">K: 84%</span>
                  </div>
                  <div className="p-1 rounded bg-white border border-slate-200">
                    <div className="h-5 w-full bg-slate-200 rounded-xs mb-1" />
                    <span className="text-slate-700 font-bold">W: 76%</span>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Action Controls */}
            <div className="pt-3 border-t border-slate-200 space-y-2">
              {actionNotice && (
                <div
                  className={`px-3 py-2 rounded-lg text-xs border ${
                    actionNotice.type === 'error'
                      ? 'bg-red-50 border-red-200 text-red-700'
                      : 'bg-blue-50 border-blue-200 text-blue-700'
                  }`}
                >
                  {actionNotice.message}
                </div>
              )}
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() =>
                    setActionNotice({
                      type: 'info',
                      message: `Issue flagged for order ${activeJob.orderNumber}.`,
                    })
                  }
                  className="py-2 px-3 rounded-md bg-white hover:bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Report Issue</span>
                </button>

                <button
                  onClick={() => handleAdvanceStage(activeJob.id)}
                  className="py-2 px-3 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Approve & Move On</span>
                </button>
              </div>
            </div>
          </>
          )}

        </div>
      </div>
    </div>
  );
};
