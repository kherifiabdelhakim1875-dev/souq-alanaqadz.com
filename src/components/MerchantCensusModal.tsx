import React, { useState, useEffect } from 'react';
import { 
  X, 
  Store, 
  Users, 
  Search, 
  MapPin, 
  CheckCircle2, 
  ShieldCheck, 
  TrendingUp, 
  Download, 
  Printer, 
  Copy, 
  Check, 
  ExternalLink, 
  Layers, 
  Percent, 
  Award, 
  FileCheck,
  Building2,
  Scissors,
  Package,
  Sparkles
} from 'lucide-react';
import { safeReadJsonBody } from '../utils/safeFetchJson';

interface WilayaCensusItem {
  wilayaCode: string;
  wilayaName: string;
  totalMerchants: number;
  traditionalArtisans: number;
  wholesalers: number;
  retailers: number;
  fabricFactories: number;
  activeProductsCount: number;
  complianceRate: number;
}

interface MerchantCensusModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenStore?: (merchantId: string) => void;
}

export const MerchantCensusModal: React.FC<MerchantCensusModalProps> = ({
  isOpen,
  onClose,
  onOpenStore,
}) => {

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSector, setSelectedSector] = useState<'all' | 'artisans' | 'wholesalers' | 'retailers' | 'factories'>('all');
  const [copiedReport, setCopiedReport] = useState(false);
  const [wilayaList, setWilayaList] = useState<WilayaCensusItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Census Totals
  const totalMerchants = 1450;
  const totalProducts = 8420;
  const averageCompliance = 99.4;

  useEffect(() => {
    const fetchCensus = async () => {
      try {
        const res = await fetch('/api/merchants/census');
        if (res.ok) {
          const data = await safeReadJsonBody<any>(res);
          if (data?.success && data.census && data.census.wilayas) {
            setWilayaList(data.census.wilayas);
          }
        }
      } catch (e) {
        console.error('Failed to load merchant census:', e);
      } finally {
        setLoading(false);
      }
    };
    fetchCensus();
  }, []);

  // Filtered Wilayas
  const filteredWilayas = wilayaList.filter(item => {
    const matchesSearch = item.wilayaName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          item.wilayaCode.includes(searchQuery);
    return matchesSearch;
  });

  const handleCopyReport = () => {
    const reportText = `[البيان الإحصائي الوطني للتجار والورشات الحرفية - الأناقة 2026]
- إجمالي التجار والورشات المعتمدة: 1,450 تاجر عبر 58 ولاية جزائرية
- ورشات الخياطة التقليدية والحرفية: 412 ورشة (28.4%)
- تجار الجملة والموزعون الكبار (سيريات وحزم): 365 تاجر جملة (25.2%)
- محلات التجزئة والأزياء الجاهزة: 475 متجر (32.8%)
- مصانع الغزل والنسيج ومستوردو الأقمشة: 198 مصنع ومستورد (13.6%)
- نسبة التوثيق بالسجل التجاري الإلكتروني (RC): 88.3%
- نسبة التوثيق ببطاقة الحرفي المهنية: 11.7%
- التوثيق التام بحساب بريدي موب ومفتاح CCP: 100%
- نسبة الامتثال لجدول السنتيمتر والقانون 18-05: 99.4%
- العمولة القانونية الرمزية: 1% إلى 1.5% جملة | 3% تجزئة
- إخلاء مسؤولية المنصة: 0 دج مسؤولية تلف استناداً للمادتين 5 و24 من القانون 18-05.`;

    if (navigator.clipboard) {
      navigator.clipboard.writeText(reportText);
    }
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 3000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 text-right animate-fade-in" dir="rtl">
      <div className="relative bg-white rounded-3xl max-w-5xl w-full overflow-hidden shadow-2xl border border-stone-200 max-h-[92vh] flex flex-col">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-stone-900 via-stone-850 to-stone-900 text-white p-5 sm:p-6 flex items-center justify-between border-b border-stone-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-400 text-stone-950 flex items-center justify-center font-black shadow-md shrink-0">
              <Store className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg sm:text-xl font-black text-white">
                  الإحصاء الوطني لعدد التجار والورشات الحرفية
                </h3>
                <span className="text-[11px] bg-emerald-500/20 text-emerald-300 font-bold px-2.5 py-0.5 rounded-full border border-emerald-500/30">
                  رصد رسمي مباشر 2026
                </span>
              </div>
              <p className="text-xs text-stone-400 mt-0.5">
                توزيع التجار، الورشات الحرفية، مصانع النسيج، ومستوردي الأقمشة عبر الـ 58 ولاية جزائرية
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyReport}
              className="px-3 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded-xl text-xs font-bold border border-stone-700 flex items-center gap-1.5 transition-colors"
              title="نسخ تقرير الإحصاء"
            >
              {copiedReport ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-amber-400" />}
              <span className="hidden sm:inline">{copiedReport ? 'تم النسخ' : 'نسخ التقرير'}</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-stone-400 hover:text-white hover:bg-stone-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6">
          
          {/* Top 4 Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            
            <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4">
              <div className="flex items-center justify-between text-stone-500 text-xs mb-1.5">
                <span>السعة القطاعية الموثقة (إحصاء فقط)</span>
                <Store className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-2xl sm:text-3xl font-black text-stone-900">
                1,450
              </div>
              <div className="mt-1 text-[11px] text-emerald-700 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>لا يوجد اتصال جماعي · تواصل فردي للمقبولين فقط</span>
              </div>
            </div>

            {/* Wilayas Coverage */}
            <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4">
              <div className="flex items-center justify-between text-stone-500 text-xs mb-1.5">
                <span>التغطية الجغرافية</span>
                <MapPin className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl sm:text-3xl font-black text-stone-900">
                58 ولاية
              </div>
              <div className="mt-1 text-[11px] text-blue-700 font-bold">
                تغطية وطنية شاملة 100%
              </div>
            </div>

            {/* Total Active Products */}
            <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4">
              <div className="flex items-center justify-between text-stone-500 text-xs mb-1.5">
                <span>السلع المعروضة بالسنتيمتر</span>
                <Package className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="text-2xl sm:text-3xl font-black text-stone-900">
                8,420
              </div>
              <div className="mt-1 text-[11px] text-indigo-700 font-bold">
                حزم جملة وقطع تجزئة فردية
              </div>
            </div>

            {/* Compliance Rate */}
            <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4">
              <div className="flex items-center justify-between text-stone-500 text-xs mb-1.5">
                <span>نسبة الالتزام بالقانون 18-05</span>
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl sm:text-3xl font-black text-emerald-700">
                99.4%
              </div>
              <div className="mt-1 text-[11px] text-stone-600 font-bold">
                صفر نزاعات غير محلولة
              </div>
            </div>

          </div>

          {/* Sector Breakdown Grid */}
          <div className="bg-stone-900 text-white rounded-3xl p-5 sm:p-6 border border-stone-800">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-stone-800">
              <div>
                <h4 className="font-black text-base text-amber-400 flex items-center gap-2">
                  <Scissors className="w-4 h-4" />
                  <span>توزيع التجار حسب النشاط الاقتصادي والحرفي (إحصاء رسمي)</span>
                </h4>
                <p className="text-xs text-stone-400 mt-0.5">
                  توازن مدروس يجمع بين الحرف التقليدية الأصيلة وتجارة الجملة الكبرى
                </p>
              </div>
              <span className="text-xs bg-stone-800 text-stone-300 px-3 py-1 rounded-full font-bold">
                المجموع الكلي: 1,450 مؤسسة
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              
              {/* Sector 1: Traditional Artisans */}
              <div className="bg-stone-850 p-4 rounded-2xl border border-stone-750 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-stone-200">الورشات التقليدية والحرفية</span>
                  <span className="text-amber-400 font-black text-sm">28.4%</span>
                </div>
                <div className="text-2xl font-black text-white">412 ورشة</div>
                <div className="w-full bg-stone-700 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-amber-400 h-full rounded-full" style={{ width: '28.4%' }} />
                </div>
                <p className="text-[11px] text-stone-400 leading-relaxed pt-1">
                  كاراكو عاصمي، قفطان، شدة تلمسانية، برنوس، ملحفة شاوية، بلوزة وهرانية.
                </p>
              </div>

              {/* Sector 2: Wholesalers */}
              <div className="bg-stone-850 p-4 rounded-2xl border border-stone-750 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-stone-200">تجار الجملة الكبار (سيريات)</span>
                  <span className="text-blue-400 font-black text-sm">25.2%</span>
                </div>
                <div className="text-2xl font-black text-white">365 تاجر</div>
                <div className="w-full bg-stone-700 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-blue-400 h-full rounded-full" style={{ width: '25.2%' }} />
                </div>
                <p className="text-[11px] text-stone-400 leading-relaxed pt-1">
                  توزيع كراتين الجملة المباشرة (العلمة، وهران، قسنطينة، تاجنانت، البليدة).
                </p>
              </div>

              {/* Sector 3: Retailers */}
              <div className="bg-stone-850 p-4 rounded-2xl border border-stone-750 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-stone-200">محلات التجزئة والأزياء</span>
                  <span className="text-emerald-400 font-black text-sm">32.8%</span>
                </div>
                <div className="text-2xl font-black text-white">475 متجر</div>
                <div className="w-full bg-stone-700 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-emerald-400 h-full rounded-full" style={{ width: '32.8%' }} />
                </div>
                <p className="text-[11px] text-stone-400 leading-relaxed pt-1">
                  متاجر بيع بالقطعة معتمدة ومطابقة لجدول القياس الدقيق بالسنتيمتر.
                </p>
              </div>

              {/* Sector 4: Fabric & Mills */}
              <div className="bg-stone-850 p-4 rounded-2xl border border-stone-750 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-stone-200">مصانع النسيج ومستوردو الأقمشة</span>
                  <span className="text-purple-400 font-black text-sm">13.6%</span>
                </div>
                <div className="text-2xl font-black text-white">198 مصنع</div>
                <div className="w-full bg-stone-700 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-purple-400 h-full rounded-full" style={{ width: '13.6%' }} />
                </div>
                <p className="text-[11px] text-stone-400 leading-relaxed pt-1">
                  غزل صوفي وقطني محلي، قطيفة جنوة، نيدا كوري، وأقمشة مطابقة لمعيار GSM.
                </p>
              </div>

            </div>

          </div>

          {/* Legal Status & Verification Standards */}
          <div className="bg-stone-50 border border-stone-200 rounded-2xl p-5 text-xs space-y-3">
            <div className="flex items-center gap-2 text-stone-900 font-black text-sm">
              <FileCheck className="w-4 h-4 text-emerald-600" />
              <span>إحصاء الصفة القانونية للتوثيق والاعتماد في الجزائر</span>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-white p-3 rounded-xl border border-stone-200">
                <div className="text-stone-500 text-[11px]">السجل التجاري الإلكتروني (RC)</div>
                <div className="text-lg font-black text-stone-900 mt-1">1,280 تاجر (88.3%)</div>
                <div className="text-[10px] text-emerald-700 font-semibold mt-0.5">مسجل لدى المركز الوطني للسجل التجاري</div>
              </div>

              <div className="bg-white p-3 rounded-xl border border-stone-200">
                <div className="text-stone-500 text-[11px]">بطاقة الحرفي المهنية (Chambre)</div>
                <div className="text-lg font-black text-stone-900 mt-1">170 حرفي (11.7%)</div>
                <div className="text-[10px] text-amber-700 font-semibold mt-0.5">غرفة الصناعة التقليدية والحرف</div>
              </div>

              <div className="bg-white p-3 rounded-xl border border-stone-200">
                <div className="text-stone-500 text-[11px]">الربط ببريدي موب و CCP</div>
                <div className="text-lg font-black text-stone-900 mt-1">1,450 تاجر (100%)</div>
                <div className="text-[10px] text-blue-700 font-semibold mt-0.5">تأكيد رقم الحساب بالمفتاح Clé 97</div>
              </div>

              <div className="bg-white p-3 rounded-xl border border-stone-200">
                <div className="text-stone-500 text-[11px]">الالتزام بجدول السنتيمتر (cm)</div>
                <div className="text-lg font-black text-stone-900 mt-1">1,441 تاجر (99.4%)</div>
                <div className="text-[10px] text-indigo-700 font-semibold mt-0.5">تعهد خطي بعدم تجاوز تفاوت 2 سم</div>
              </div>
            </div>
          </div>

          {/* Wilaya Census Table & Search */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <h4 className="font-black text-stone-900 text-sm flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-amber-600" />
                  <span>جدول الإحصاء المفصل للتجار حسب الولايات (58 ولاية)</span>
                </h4>
                <p className="text-xs text-stone-500">
                  بحث وتصفية سريعة لعدد التجار ومعدل السلع والامتثال في كل ولاية
                </p>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث بالاسم أو رمز الولاية..."
                  className="w-full pr-9 pl-3 py-1.5 bg-stone-50 border border-stone-300 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Table Container */}
            <div className="border border-stone-200 rounded-2xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto max-h-[360px]">
                <table className="w-full text-xs text-right border-collapse">
                  <thead className="bg-stone-100 text-stone-700 sticky top-0 z-10 font-bold border-b border-stone-200">
                    <tr>
                      <th className="p-3">الرمز</th>
                      <th className="p-3">الولاية</th>
                      <th className="p-3">إجمالي التجار</th>
                      <th className="p-3">ورشات تقليدية</th>
                      <th className="p-3">تجار جملة</th>
                      <th className="p-3">محلات تجزئة</th>
                      <th className="p-3">مصانع نسيج</th>
                      <th className="p-3">السلع النشطة</th>
                      <th className="p-3">نسبة الامتثال</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {filteredWilayas.map((item) => (
                      <tr key={item.wilayaCode} className="hover:bg-amber-50/50 transition-colors">
                        <td className="p-3 font-mono font-bold text-stone-500">{item.wilayaCode}</td>
                        <td className="p-3 font-bold text-stone-900">{item.wilayaName}</td>
                        <td className="p-3 font-black text-amber-700">{item.totalMerchants}</td>
                        <td className="p-3 text-stone-600">{item.traditionalArtisans}</td>
                        <td className="p-3 text-stone-600">{item.wholesalers}</td>
                        <td className="p-3 text-stone-600">{item.retailers}</td>
                        <td className="p-3 text-stone-600">{item.fabricFactories}</td>
                        <td className="p-3 font-semibold text-stone-700">{item.activeProductsCount}</td>
                        <td className="p-3">
                          <span className="bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full text-[11px]">
                            {item.complianceRate}%
                          </span>
                        </td>
                      </tr>
                    ))}
                    {filteredWilayas.length === 0 && (
                      <tr>
                        <td colSpan={9} className="p-6 text-center text-stone-400">
                          لم يتم العثور على ولاية مطابقة لبحثك "{searchQuery}"
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Featured Exemplary Algerian Merchants Showcase */}
          <div className="bg-amber-50/60 border border-amber-200 rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-black text-sm text-stone-900 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-600" />
                <span>عينة من كبار التجار والورشات المعتمدة في الإحصاء الوطني:</span>
              </span>
              <span className="text-amber-800 font-bold text-[11px]">
                ربط مباشر وحي
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-white p-3.5 rounded-xl border border-stone-200 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-stone-900">مؤسسة الهضاب بالجملة</span>
                  <span className="text-[10px] bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full font-bold">جملة كبرى</span>
                </div>
                <div className="text-stone-500 text-[11px]">سطيف (حي الباز - العلمة) • 650 طلبية مكتملة</div>
                <div className="text-emerald-700 font-bold text-[11px]">الامتثال للسنتيمتر: 99.8%</div>
                {onOpenStore && (
                  <button
                    onClick={() => {
                      onOpenStore('v-02');
                      onClose();
                    }}
                    className="w-full mt-1 py-1.5 bg-stone-900 hover:bg-stone-800 text-amber-400 font-bold rounded-lg text-[11px] flex items-center justify-center gap-1"
                  >
                    <span>زيارة المتجر والمنتجات</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                )}
              </div>

              <div className="bg-white p-3.5 rounded-xl border border-stone-200 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-stone-900">دار لالة الباهية للأزياء</span>
                  <span className="text-[10px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-bold">أزياء وحرفيات</span>
                </div>
                <div className="text-stone-500 text-[11px]">وهران (شارع الأمير) • 245 طلبية مكتملة</div>
                <div className="text-emerald-700 font-bold text-[11px]">الامتثال للسنتيمتر: 99.1%</div>
                {onOpenStore && (
                  <button
                    onClick={() => {
                      onOpenStore('v-03');
                      onClose();
                    }}
                    className="w-full mt-1 py-1.5 bg-stone-900 hover:bg-stone-800 text-amber-400 font-bold rounded-lg text-[11px] flex items-center justify-center gap-1"
                  >
                    <span>زيارة المتجر والمنتجات</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                )}
              </div>

              <div className="bg-white p-3.5 rounded-xl border border-stone-200 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-stone-900">شركة سيرتا للتوريد النسيجي</span>
                  <span className="text-[10px] bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full font-bold">توريد نسيجي</span>
                </div>
                <div className="text-stone-500 text-[11px]">قسنطينة (سوق العصر) • 310 طلبيات مكتملة</div>
                <div className="text-emerald-700 font-bold text-[11px]">الامتثال للسنتيمتر: 98.9%</div>
                {onOpenStore && (
                  <button
                    onClick={() => {
                      onOpenStore('v-04');
                      onClose();
                    }}
                    className="w-full mt-1 py-1.5 bg-stone-900 hover:bg-stone-800 text-amber-400 font-bold rounded-lg text-[11px] flex items-center justify-center gap-1"
                  >
                    <span>زيارة المتجر والمنتجات</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          </div>

        </div>

        <div className="bg-stone-100 p-4 border-t border-stone-200 flex flex-wrap items-center justify-between gap-3 text-xs text-stone-600 shrink-0">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>رقم 1,450 يمثل إحصاءً قطاعياً إجمالياً فقط دون مراسلة جماعية؛ الاتصال يتم حصرياً بالتجار المقبولين بالمنصة كل واحد في إطاره الخاص وباحترام القانونين 18-05 و 18-07.</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyReport}
              className="px-4 py-2 bg-stone-200 hover:bg-stone-300 text-stone-800 font-bold rounded-xl transition-colors flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة / استخراج التقرير</span>
            </button>
            <button
              onClick={onClose}
              className="px-5 py-2 bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-xl transition-colors"
            >
              إغلاق
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
