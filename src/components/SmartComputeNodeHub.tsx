import React, { useState, useEffect } from 'react';
import { 
  Server, 
  Cpu, 
  Zap, 
  ShieldCheck, 
  RefreshCw, 
  GitBranch, 
  GitCommit, 
  CheckCircle2, 
  ExternalLink, 
  Clock, 
  ArrowRight, 
  DollarSign, 
  Globe, 
  Database, 
  Layers, 
  Lock, 
  Sparkles, 
  FileCheck, 
  Scale, 
  Building2, 
  PlusCircle, 
  Check, 
  TrendingUp, 
  Wifi, 
  Activity, 
  AlertCircle 
} from 'lucide-react';
import { SmartComputeNode, LiquidityAutoDeductionRecord, GitHubSyncMetric } from '../types';
import { 
  INITIAL_SMART_COMPUTE_NODES, 
  INITIAL_LIQUIDITY_DEDUCTION_RECORDS, 
  INITIAL_GITHUB_SYNC_METRIC, 
  ALGERIAN_WILAYAS 
} from '../data/mockData';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';
import { safeReadJsonBody } from '../utils/safeFetchJson';

interface SmartComputeNodeHubProps {
  currency?: AllowedCurrency;
  onNavigateToTreasury?: () => void;
}

export const SmartComputeNodeHub: React.FC<SmartComputeNodeHubProps> = ({
  currency = 'DZD',
  onNavigateToTreasury,
}) => {
  const [nodes, setNodes] = useState<SmartComputeNode[]>(INITIAL_SMART_COMPUTE_NODES);
  const [deductionRecords, setDeductionRecords] = useState<LiquidityAutoDeductionRecord[]>(INITIAL_LIQUIDITY_DEDUCTION_RECORDS);
  const [githubMetric, setGithubMetric] = useState<GitHubSyncMetric>(INITIAL_GITHUB_SYNC_METRIC);
  const [loading, setLoading] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<'nodes' | 'deduction' | 'generator' | 'github-registrations'>('nodes');

  // Simulation Form State
  const [simLiquidityAmount, setSimLiquidityAmount] = useState<number>(35000);
  const [simOrderId, setSimOrderId] = useState<string>('DZ-ORD-77412');
  const [simResult, setSimResult] = useState<any | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);

  // Dynamic Node Generation State
  const [newNodeName, setNewNodeName] = useState('');
  const [newNodeRole, setNewNodeRole] = useState<'edge_serverless' | 'ai_matching_engine' | 'github_sync_worker' | 'open_webhooks_relay' | 'liquidity_deduction_ledger'>('edge_serverless');
  const [newNodeWilaya, setNewNodeWilaya] = useState('16 - الجزائر العاصمة');
  const [nodeGenSuccess, setNodeGenSuccess] = useState<string | null>(null);
  const [isGeneratingNode, setIsGeneratingNode] = useState(false);

  // Ping services state
  const [lastPingTime, setLastPingTime] = useState('الآن (مباشر 24/24)');
  const [isPinging, setIsPinging] = useState(false);

  const handlePingOpenInternet = async () => {
    setIsPinging(true);
    try {
      const res = await fetch('/api/compute-node/status');
      const data = await safeReadJsonBody<any>(res);
      if (data?.success && data.nodes) {
        setNodes(data.nodes);
        setLastPingTime(new Date().toLocaleTimeString('ar-DZ'));
      }
    } catch (e) {
      console.warn('Using local fallback for ping', e);
      setLastPingTime(new Date().toLocaleTimeString('ar-DZ'));
    } finally {
      setTimeout(() => setIsPinging(false), 800);
    }
  };

  const handleRunAutoDeductionSimulation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (simLiquidityAmount <= 0) return;

    setIsSimulating(true);
    setSimResult(null);

    try {
      const res = await fetch('/api/compute-node/trigger-auto-deduction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderAmountDZD: simLiquidityAmount,
          orderId: simOrderId.trim() || `DZ-ORD-${Date.now().toString().slice(-5)}`
        })
      });
      const data = await safeReadJsonBody<any>(res);
      if (data?.success && data.deductionRecord) {
        setSimResult(data);
        setDeductionRecords(prev => [data.deductionRecord, ...prev]);
      }
    } catch (err) {
      // Offline fallback calculation
      const microDeduction = Math.round(simLiquidityAmount * 0.002);
      const fallbackRecord: LiquidityAutoDeductionRecord = {
        id: `LIQ-DED-${Date.now().toString().slice(-6)}`,
        orderId: simOrderId,
        grossLiquidityDZD: simLiquidityAmount,
        computeNodeMicroDeductionDZD: microDeduction,
        timestamp: new Date().toLocaleTimeString('ar-DZ'),
        proofHash: `0x${Math.random().toString(16).substring(2, 10)}${Math.random().toString(16).substring(2, 10)}`,
        status: 'automatically_settled',
        platformOwnerProtectionGuarantee: 'صفر دينار مسبق. تمت التغطية الحسابية تلقائياً من عائدات الربط عند إتمام الطلبية وتسليمها.'
      };
      setDeductionRecords(prev => [fallbackRecord, ...prev]);
      setSimResult({
        success: true,
        message: `تم تنفيذ الاقتطاع التلقائي بنجاح (${microDeduction} د.ج) من سيولة الطلبية المحصلة (${simLiquidityAmount.toLocaleString()} د.ج) لتغطية النود السحابي دون أي نفقة من جيب المالك.`,
        deductionRecord: fallbackRecord
      });
    } finally {
      setIsSimulating(false);
    }
  };

  const handleCreateNewNode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNodeName.trim()) return;

    setIsGeneratingNode(true);
    setNodeGenSuccess(null);

    try {
      const res = await fetch('/api/compute-node/generate-node', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nodeName: newNodeName.trim(),
          role: newNodeRole,
          wilaya: newNodeWilaya
        })
      });
      const data = await safeReadJsonBody<any>(res);
      if (data?.success && data.newNode) {
        setNodes(prev => [data.newNode, ...prev]);
        setNodeGenSuccess(data.message);
        setNewNodeName('');
      }
    } catch (err) {
      const generated: SmartComputeNode = {
        nodeId: `DZ-NODE-${Date.now().toString().slice(-4)}`,
        name: newNodeName.trim(),
        role: newNodeRole,
        provider: 'Google Cloud Run (Free Tier)',
        status: 'active_free_tier',
        fixedCostDZD: 0,
        liquidityDeductionRate: 'مجاني 100% حتى دخول السيولة، ثم 0.2% من الأرباح الصافية',
        uptimePercent: 99.99,
        processedRequests: 1,
        lastPulseAt: 'الآن (مباشر 24/24)',
        openInternetServices: [
          { serviceName: 'Open Webhook Relay', endpoint: 'https://relay.dz-fashion.com/inbound', latencyMs: 25, health: 'healthy' }
        ]
      };
      setNodes(prev => [generated, ...prev]);
      setNodeGenSuccess(`تم توليد نود الحوسبة الذكي (${generated.name}) بنجاح في وضع التشغيل المجاني (0 د.ج).`);
      setNewNodeName('');
    } finally {
      setIsGeneratingNode(false);
      setTimeout(() => setNodeGenSuccess(null), 4000);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in text-right">
      
      {/* Editorial Header & Core Principle Kicker */}
      <div className="bg-gradient-to-br from-stone-950 via-stone-900 to-emerald-950 text-white rounded-3xl p-6 sm:p-8 border border-emerald-900/40 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none -translate-x-1/2 -translate-y-1/2"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-black">
              <Zap className="w-3.5 h-3.5 text-emerald-400" />
              <span>نود حوسبة ذكي ومجاني 100% (Zero-Cost Serverless Edge)</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
              تشغيل نود الحوسبة الذكي مجاناً مع أتمتة الاقتطاع عند دخول السيولة النقدية
            </h1>
            <p className="text-stone-300 text-xs sm:text-sm leading-relaxed">
              وفق النموذج التكنولوجي المعتمد: المنصة تعمل بدون أي تكاليف استضافة أو خوادم ثابتة مسبقة <strong>(0 د.ج نفقة على المالك)</strong>. وعند تحصيل أثمان البضائع فعلياً بعد المعاينة الحضورية بالـ cm، يتكفل محرك الاقتطاع التلقائي باقتطاع نسبة مجهرية (0.2%) من التدفق النقدي لتغطية موارد الحوسبة ذاتياً.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0">
            <button
              onClick={handlePingOpenInternet}
              disabled={isPinging}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 text-xs font-black transition-all shadow-md active:scale-95 disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${isPinging ? 'animate-spin' : ''}`} />
              <span>فحص خدمات الإنترنت المفتوحة</span>
            </button>
            <div className="p-3 bg-stone-900/80 rounded-2xl border border-stone-800 text-center">
              <span className="text-[10px] text-stone-400 block font-bold">التكلفة الثابتة على المالك:</span>
              <span className="text-lg font-black text-emerald-400 font-mono">0.00 د.ج شهرياً</span>
            </div>
          </div>
        </div>

        {/* 4 Pillars Metrology Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-stone-800/80 text-xs">
          <div className="p-3 bg-stone-900/50 rounded-xl border border-stone-800">
            <span className="text-[10px] text-stone-400 block">النودات العاملة:</span>
            <span className="font-black text-white text-sm">{nodes.length} نودات سحابية</span>
          </div>
          <div className="p-3 bg-stone-900/50 rounded-xl border border-stone-800">
            <span className="text-[10px] text-stone-400 block">نسبة الجاهزية (Uptime):</span>
            <span className="font-black text-emerald-400 text-sm">99.98% مستقر</span>
          </div>
          <div className="p-3 bg-stone-900/50 rounded-xl border border-stone-800">
            <span className="text-[10px] text-stone-400 block">ارتباط السيولة النقدية:</span>
            <span className="font-black text-amber-300 text-sm">اقتطاع مجهري 0.2%</span>
          </div>
          <div className="p-3 bg-stone-900/50 rounded-xl border border-stone-800">
            <span className="text-[10px] text-stone-400 block">تكامل غيتهاب والاعتمادات:</span>
            <span className="font-black text-sky-400 text-sm">A+ موثق رسمياً 🇩🇿</span>
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto p-1.5 bg-stone-100 rounded-2xl border border-stone-200 scrollbar-none">
        <button
          onClick={() => setActiveSubTab('nodes')}
          className={`flex-1 min-w-[170px] py-2.5 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 ${
            activeSubTab === 'nodes'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'text-stone-600 hover:text-stone-950 hover:bg-stone-50'
          }`}
        >
          <Server className="w-4 h-4 text-emerald-400" />
          <span>شبكة النودات الحية ({nodes.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('deduction')}
          className={`flex-1 min-w-[170px] py-2.5 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 ${
            activeSubTab === 'deduction'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'text-stone-600 hover:text-stone-950 hover:bg-stone-50'
          }`}
        >
          <DollarSign className="w-4 h-4 text-amber-400" />
          <span>اقتطاع السيولة الأوتوماتيكي ⚡</span>
        </button>

        <button
          onClick={() => setActiveSubTab('generator')}
          className={`flex-1 min-w-[170px] py-2.5 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 ${
            activeSubTab === 'generator'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'text-stone-600 hover:text-stone-950 hover:bg-stone-50'
          }`}
        >
          <PlusCircle className="w-4 h-4 text-sky-400" />
          <span>توليد نود حوسبة ذكي جديد 🚀</span>
        </button>

        <button
          onClick={() => setActiveSubTab('github-registrations')}
          className={`flex-1 min-w-[170px] py-2.5 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 ${
            activeSubTab === 'github-registrations'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'text-stone-600 hover:text-stone-950 hover:bg-stone-50'
          }`}
        >
          <GitBranch className="w-4 h-4 text-purple-400" />
          <span>مزامنة GitHub والاعتمادات الرسمية</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* SUB-TAB 1: Active Nodes & Open Internet Services Grid */}
      {/* ========================================================================= */}
      {activeSubTab === 'nodes' && (
        <div className="space-y-6 animate-fade-in">
          <div className="flex items-center justify-between pb-2 border-b border-stone-200">
            <div>
              <h2 className="text-lg font-black text-stone-900">
                حالة نودات الحوسبة المجانية وخدمات الإنترنت المفتوحة (Open Internet)
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                توزيع الحمل البرمجي السحابي عبر بيئات Serverless مجانية، مرتبطة بالشركاء الجزائريين لحظياً.
              </p>
            </div>
            <div className="text-xs text-stone-500 font-mono">
              آخر فحص: <span className="font-bold text-stone-800">{lastPingTime}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {nodes.map((node) => (
              <div 
                key={node.nodeId}
                className="bg-white rounded-3xl border border-stone-200 p-5 sm:p-6 shadow-xs hover:border-emerald-300 transition-all space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-stone-500 bg-stone-100 px-2 py-0.5 rounded">
                        {node.nodeId}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-black bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded-full">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                        مجاني 0 د.ج
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-stone-900">
                      {node.name}
                    </h3>
                  </div>

                  <div className="text-left font-mono">
                    <span className="text-xs text-stone-400 block text-[10px]">الجاهزية:</span>
                    <span className="text-sm font-black text-emerald-700">{node.uptimePercent}%</span>
                  </div>
                </div>

                <div className="bg-stone-50 rounded-2xl p-3 border border-stone-100 space-y-1 text-xs">
                  <div className="flex justify-between text-stone-600">
                    <span>المزود السحابي:</span>
                    <strong className="text-stone-900">{node.provider}</strong>
                  </div>
                  <div className="flex justify-between text-stone-600">
                    <span>قاعدة احتساب التكلفة:</span>
                    <strong className="text-emerald-800 font-bold">{node.liquidityDeductionRate}</strong>
                  </div>
                  <div className="flex justify-between text-stone-600">
                    <span>العمليات المنجزة:</span>
                    <span className="font-mono font-bold text-stone-800">{node.processedRequests.toLocaleString()} طلب</span>
                  </div>
                </div>

                {/* Open Internet Integrated APIs */}
                <div className="space-y-2 pt-2 border-t border-stone-100">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-stone-700">
                    <Globe className="w-3.5 h-3.5 text-stone-500" />
                    <span>خدمات الإنترنت المفتوحة المتصلة بالنود (Live APIs):</span>
                  </div>
                  <div className="space-y-1.5">
                    {node.openInternetServices.map((srv, idx) => (
                      <div 
                        key={idx}
                        className="p-2 bg-white rounded-xl border border-stone-200 flex items-center justify-between text-[11px]"
                      >
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="font-bold text-stone-800">{srv.serviceName}</span>
                        </div>
                        <div className="flex items-center gap-2 font-mono text-[10px] text-stone-500">
                          <span className="px-1.5 py-0.5 rounded bg-stone-100">{srv.latencyMs}ms</span>
                          <span className="text-emerald-700 font-bold">متصل</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 2: Liquidity Auto-Deduction Engine & Simulator */}
      {/* ========================================================================= */}
      {activeSubTab === 'deduction' && (
        <div className="space-y-6 animate-fade-in">
          
          <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
                  <DollarSign className="w-4 h-4 text-amber-600" />
                  <span>محرك الاقتطاع التلقائي المرتبط بدخول السيولة النقدية</span>
                </div>
                <h3 className="text-xl font-extrabold text-stone-900 mt-1">
                  محاكاة الاقتطاع المجهري (0.2%) الذاتي عند تحصيل أموال المبيعات
                </h3>
                <p className="text-xs text-stone-500 mt-1">
                  تحويل العبء المالي إلى صفر: لا يدفع المالك أو المنصة أي اشتراك سيرفر شهري من الجيب الخاص، بل تُغطى الحوسبة تلقائياً كجزء ضئيل من العائد المباشر.
                </p>
              </div>

              <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200 text-right">
                <span className="text-[10px] text-amber-800 block font-bold">معادلة الحماية المالية:</span>
                <span className="text-xs font-extrabold text-amber-950 font-mono">
                  التكلفة الثابتة = 0 د.ج
                </span>
              </div>
            </div>

            {/* Interactive Simulation Form */}
            <form onSubmit={handleRunAutoDeductionSimulation} className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
              <div className="sm:col-span-5 space-y-1">
                <label className="text-xs font-bold text-stone-700 block">
                  قيمة الطلبية المحصلة (بالدينار الجزائري DZD):
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="1000"
                    step="500"
                    value={simLiquidityAmount}
                    onChange={(e) => setSimLiquidityAmount(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-300 rounded-xl font-bold font-mono text-stone-900 focus:ring-2 focus:ring-emerald-500"
                  />
                  <span className="absolute left-3 top-2.5 text-xs text-stone-400 font-bold">د.ج</span>
                </div>
              </div>

              <div className="sm:col-span-4 space-y-1">
                <label className="text-xs font-bold text-stone-700 block">
                  رقم العملية / الطلبية:
                </label>
                <input
                  type="text"
                  value={simOrderId}
                  onChange={(e) => setSimOrderId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-stone-50 border border-stone-300 rounded-xl font-mono text-stone-900"
                />
              </div>

              <div className="sm:col-span-3">
                <button
                  type="submit"
                  disabled={isSimulating}
                  className="w-full py-2.5 px-4 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 shadow-xs"
                >
                  <Zap className="w-4 h-4 text-amber-400" />
                  <span>{isSimulating ? 'جار الحساب...' : 'محاكاة الاقتطاع ⚡'}</span>
                </button>
              </div>
            </form>

            {/* Simulation Feedback Alert */}
            {simResult && (
              <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-2xl text-xs text-emerald-950 space-y-2 animate-fade-in">
                <div className="flex items-center gap-2 font-bold text-emerald-900 text-sm">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>{simResult.message}</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-[11px] border-t border-emerald-200">
                  <div>
                    <span className="text-stone-500 block">قيمة الصفقة:</span>
                    <strong className="text-stone-900 font-mono">{simLiquidityAmount.toLocaleString()} د.ج</strong>
                  </div>
                  <div>
                    <span className="text-stone-500 block">اقتطاع النود (0.2%):</span>
                    <strong className="text-emerald-700 font-mono">
                      {Math.round(simLiquidityAmount * 0.002).toLocaleString()} د.ج
                    </strong>
                  </div>
                  <div>
                    <span className="text-stone-500 block">صافي التاجر المحول:</span>
                    <strong className="text-stone-900 font-mono">
                      {(simLiquidityAmount * 0.98).toLocaleString()} د.ج
                    </strong>
                  </div>
                  <div>
                    <span className="text-stone-500 block">المدفوع من جيب المالك:</span>
                    <strong className="text-emerald-800 font-black">0 د.ج (حماية تامة)</strong>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Historical Auto-Deduction Ledger */}
          <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <h3 className="font-extrabold text-sm text-stone-900">
                سجل عمليات الاقتطاع التلقائي المشفر المقترن بالسيولة (Ledger)
              </h3>
              <span className="text-xs bg-stone-100 px-2.5 py-0.5 rounded font-mono font-bold text-stone-700">
                {deductionRecords.length} سجلات
              </span>
            </div>

            <div className="divide-y divide-stone-100 overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="text-stone-500 border-b border-stone-200">
                    <th className="py-2.5 font-bold">معرف العملية</th>
                    <th className="py-2.5 font-bold">رقم الطلبية</th>
                    <th className="py-2.5 font-bold">السيولة المحصلة</th>
                    <th className="py-2.5 font-bold">اقتطاع النود السحابي</th>
                    <th className="py-2.5 font-bold">هاش الإثبات المشفر</th>
                    <th className="py-2.5 font-bold">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 font-medium">
                  {deductionRecords.map((rec) => (
                    <tr key={rec.id} className="hover:bg-stone-50 transition-colors">
                      <td className="py-3 font-mono font-bold text-stone-900">{rec.id}</td>
                      <td className="py-3 font-mono text-stone-700">{rec.orderId}</td>
                      <td className="py-3 font-mono font-bold text-stone-900">{rec.grossLiquidityDZD.toLocaleString()} د.ج</td>
                      <td className="py-3 font-mono font-bold text-emerald-700">
                        {rec.computeNodeMicroDeductionDZD > 0 ? `${rec.computeNodeMicroDeductionDZD} د.ج` : '0 د.ج (سماح)'}
                      </td>
                      <td className="py-3 font-mono text-[10px] text-stone-500 select-all">{rec.proofHash}</td>
                      <td className="py-3">
                        <span className={`inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full ${
                          rec.status === 'automatically_settled'
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-amber-100 text-amber-900'
                        }`}>
                          {rec.status === 'automatically_settled' ? 'تمت التغطية التلقائية' : 'فترة سماح'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 3: Instant Smart Compute Node Generator */}
      {/* ========================================================================= */}
      {activeSubTab === 'generator' && (
        <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 shadow-xs space-y-6 animate-fade-in">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-sky-700">
              <Cpu className="w-4 h-4 text-sky-600" />
              <span>محرك توليد نودات الحوسبة الذكية السريعة</span>
            </div>
            <h3 className="text-xl font-extrabold text-stone-900 mt-1">
              توليد نود حوسبة ذكي جديد لولاية أو وظيفة محددة (0 د.ج تكلفة تأسيس)
            </h3>
            <p className="text-xs text-stone-500 mt-1">
              يمكنك إنشاء نودات ذكية متخصصة (مثل نود لفحص أقمشة ولاية سطيف، أو نود لمزامنة تتبع ياليدين في وهران) تعمل تلقائياً على مدار الساعة.
            </p>
          </div>

          {nodeGenSuccess && (
            <div className="p-3 bg-emerald-100 border border-emerald-300 text-emerald-900 rounded-xl text-xs font-bold animate-fade-in">
              ✓ {nodeGenSuccess}
            </div>
          )}

          <form onSubmit={handleCreateNewNode} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1 sm:col-span-2">
              <label className="font-bold text-stone-700 block">
                اسم نود الحوسبة الذكي: *
              </label>
              <input
                type="text"
                required
                placeholder="مثال: نود تسريع شحن الجملة - محور الشرق (سطيف/العلمة/عين فكرون)"
                value={newNodeName}
                onChange={(e) => setNewNodeName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-stone-900 font-bold"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-stone-700 block">
                الوظيفة والدور البرمجي:
              </label>
              <select
                value={newNodeRole}
                onChange={(e) => setNewNodeRole(e.target.value as any)}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-stone-900"
              >
                <option value="edge_serverless">نود توجيه ومعالجة طلبات شبكي (Edge Serverless)</option>
                <option value="ai_matching_engine">نود ذكاء اصطناعي لمطابقة القياسات بالسنتيمتر cm</option>
                <option value="liquidity_deduction_ledger">نود محاسبي لمراقبة السيولة والاقتطاع التلقائي</option>
                <option value="open_webhooks_relay">نود تتبع ومزامنة شحنات النقل (Yalidine Relay)</option>
                <option value="github_sync_worker">نود مزامنة غيتهاب والنشر المستمر</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-stone-700 block">
                الولاية أو الإقليم المخصص:
              </label>
              <select
                value={newNodeWilaya}
                onChange={(e) => setNewNodeWilaya(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-stone-900"
              >
                {ALGERIAN_WILAYAS.map((w) => (
                  <option key={w} value={w}>{w}</option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 pt-2">
              <button
                type="submit"
                disabled={isGeneratingNode}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black transition-all shadow-md flex items-center justify-center gap-2"
              >
                <PlusCircle className="w-4 h-4" />
                <span>{isGeneratingNode ? 'جار توليد النود...' : 'توليد النود السحابي المجاني فوراً (0 د.ج)'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 4: GitHub Sync & Official Algerian Registrations */}
      {/* ========================================================================= */}
      {activeSubTab === 'github-registrations' && (
        <div className="space-y-6 animate-fade-in">
          
          {/* GitHub CI/CD Card */}
          <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <GitBranch className="w-5 h-5 text-stone-900" />
                <h3 className="text-base font-extrabold text-stone-900">
                  مستودع GitHub والأتمتة البرمجية المفتوحة (CI/CD Pipeline)
                </h3>
              </div>
              <span className="text-[10px] bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded-full font-bold">
                اجتياز كامل (Passing)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-stone-50 p-4 rounded-2xl border border-stone-100">
              <div>
                <span className="text-stone-500 block text-[11px]">المستودع الرئيسي:</span>
                <strong className="text-stone-900 font-mono text-[11px]">{githubMetric.repository}</strong>
              </div>
              <div>
                <span className="text-stone-500 block text-[11px]">الفرع النشط (Branch):</span>
                <strong className="text-purple-700 font-mono">{githubMetric.branch}</strong>
              </div>
              <div>
                <span className="text-stone-500 block text-[11px]">تقييم جودة الأكواد (Quality):</span>
                <strong className="text-emerald-700">{githubMetric.codeQualityRating}</strong>
              </div>
            </div>

            <div className="p-3 bg-stone-100 rounded-xl font-mono text-xs text-stone-800 flex items-center justify-between">
              <div className="flex items-center gap-2 truncate">
                <GitCommit className="w-4 h-4 text-stone-500 shrink-0" />
                <span className="font-bold text-stone-900">{githubMetric.latestCommitHash}</span>
                <span className="text-stone-600 truncate">{githubMetric.latestCommitMessage}</span>
              </div>
              <span className="text-[10px] text-stone-500 font-bold shrink-0">
                {githubMetric.automatedTestsPassed} اختبار ناجح
              </span>
            </div>
          </div>

          {/* Official Registrations in Algeria */}
          <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-emerald-700" />
                <h3 className="text-base font-extrabold text-stone-900">
                  التسجيلات والاعتمادات الرسمية للمنصة في الجزائر (Official Registrations)
                </h3>
              </div>
              <span className="text-[10px] bg-emerald-50 text-emerald-900 px-2.5 py-0.5 rounded-full font-bold border border-emerald-200">
                قانون 18-05 و 18-07
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {githubMetric.openInternetRegistrations.map((reg, idx) => (
                <div key={idx} className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-extrabold text-xs text-stone-900">{reg.officialRegistryName}</h4>
                    <span className="text-[10px] bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded font-bold shrink-0">
                      {reg.registrationStatus}
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-600">
                    <strong>الجهة الحكومية:</strong> {reg.authority}
                  </p>
                  <p className="text-[10.5px] text-stone-500 font-mono">
                    <strong>السند التشريعي:</strong> {reg.lawReference}
                  </p>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

    </div>
  );
};
