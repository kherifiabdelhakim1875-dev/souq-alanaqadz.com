import React, { useState } from 'react';
import {
  HIDDEN_FROM_VISITORS_REGISTRY_LABEL,
  maskAlgerianPhonePublic,
  sanitizePublicMerchandiseText,
  sanitizeTelHref,
} from '../utils/algerianPrivacy';
import {
  MapPin,
  Navigation,
  ExternalLink,
  Store,
  Phone,
  Clock,
  ShieldCheck,
  CheckCircle2,
  Building2,
  Compass,
  Layers,
  Search,
  Truck,
  Maximize2,
  Copy,
  Check,
  Sparkles
} from 'lucide-react';
import { MerchantProfile } from '../types';
import { ALGERIAN_WILAYAS, ALGERIAN_MERCHANT_PROFILES } from '../data/mockData';

interface MerchantWorkshopGeoMapProps {
  currentMerchant: MerchantProfile;
  allMerchants?: Record<string, MerchantProfile>;
  onSelectMerchant?: (merchantId: string) => void;
}

interface WilayaGeoCoordinate {
  name: string;
  code: string;
  lat: number;
  lng: number;
  workshopsCount: number;
  hubs: string[];
}

const ALGERIA_MAJOR_HUBS: Record<string, WilayaGeoCoordinate> = {
  '16': { name: 'الجزائر العاصمة', code: '16', lat: 36.7538, lng: 3.0588, workshopsCount: 420, hubs: ['القبة', 'ديدوش مراد', 'بلكور', 'براقي'] },
  '19': { name: 'سطيف', code: '19', lat: 36.1911, lng: 5.4137, workshopsCount: 380, hubs: ['العلمة - سوق دبي', 'حي الباز', 'عين أرنات'] },
  '31': { name: 'وهران', code: '31', lat: 35.6987, lng: -0.6349, workshopsCount: 290, hubs: ['المدينة الجديدة', 'حي ميران', 'السانية'] },
  '25': { name: 'قسنطينة', code: '25', lat: 36.3650, lng: 6.6147, workshopsCount: 240, hubs: ['سيدي مبروك', 'القصبة القديمة', 'الخروب'] },
  '09': { name: 'البليدة', code: '09', lat: 36.4700, lng: 2.8300, workshopsCount: 195, hubs: ['بوفاريك', 'أولاد يعيش', 'الصومعة'] },
  '15': { name: 'تيزي وزو', code: '15', lat: 36.7118, lng: 4.0459, workshopsCount: 160, hubs: ['الأربعاء نيث إيراثن', 'عزازقة', 'تيزي وزو وسط'] },
  '05': { name: 'باتنة', code: '05', lat: 35.5560, lng: 6.1741, workshopsCount: 175, hubs: ['عين توتة', 'بريكة', 'حي النصر'] },
  '13': { name: 'تلمسان', code: '13', lat: 34.8783, lng: -1.3150, workshopsCount: 185, hubs: ['مغنية', 'المنصورة', 'وسط تلمسان'] },
  '23': { name: 'عنابة', code: '23', lat: 36.9000, lng: 7.7667, workshopsCount: 150, hubs: ['الحجار', 'السهل الغربي', 'عنابة الميناء'] },
  '04': { name: 'أم البواقي', code: '04', lat: 35.8753, lng: 7.1135, workshopsCount: 210, hubs: ['عين فكرون (قطب الألبسة)', 'عين مليلة', 'مسكيانة'] },
};

export const MerchantWorkshopGeoMap: React.FC<MerchantWorkshopGeoMapProps> = ({
  currentMerchant,
  allMerchants = ALGERIAN_MERCHANT_PROFILES,
  onSelectMerchant,
}) => {
  const [selectedWilayaCode, setSelectedWilayaCode] = useState<string>(() => {
    const match = currentMerchant.wilaya.match(/^(\d{2})/);
    return match ? match[1] : '16';
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  // Extract wilaya code from current merchant
  const currentWilayaCode = currentMerchant.wilaya.match(/^(\d{2})/)?.[1] || '16';
  const activeGeo = ALGERIA_MAJOR_HUBS[selectedWilayaCode] || {
    name: currentMerchant.wilaya,
    code: selectedWilayaCode,
    lat: 36.7538,
    lng: 3.0588,
    workshopsCount: 65,
    hubs: [currentMerchant.address || 'وسط المدينة']
  };

  // Google Maps external query URL
  const googleMapsSearchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${currentMerchant.storeName} ${currentMerchant.wilaya} ${currentMerchant.address || ''}`
  )}`;

  const googleMapsDirectionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    `${currentMerchant.address || currentMerchant.storeName}, ${currentMerchant.wilaya}, الجزائر`
  )}`;

  const handleCopyLocation = () => {
    const locText = `${currentMerchant.storeName} - ${currentMerchant.wilaya} - ${currentMerchant.address || 'الجزائر'} (هاتف: ${currentMerchant.phone})`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(locText);
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 3000);
  };

  return (
    <div className="bg-white rounded-3xl border border-stone-200/90 shadow-sm overflow-hidden text-right" dir="rtl">
      
      {/* Header Strip */}
      <div className="bg-gradient-to-r from-stone-900 via-stone-850 to-stone-900 text-white p-5 sm:p-6 border-b border-stone-800">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="p-2 rounded-xl bg-amber-400 text-stone-950 shadow-md">
                <MapPin className="w-5 h-5" />
              </span>
              <h3 className="text-lg sm:text-xl font-black text-white">
                خريطة ومواقع الورشات والمحلات عبر الـ 58 ولاية 🇩🇿
              </h3>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-500/40 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>عناوين موثقة بالسجل التجاري</span>
              </span>
            </div>
            <p className="text-xs text-stone-300 leading-relaxed">
              تحديد جغرافي دقيق لمقر ورشة <strong className="text-amber-400">{currentMerchant.storeName}</strong>، مع إمكانية استكشاف باقي الورشات المسجلة ومكاتب الشحن السريع في كافة الولايات.
            </p>
          </div>

          {/* Direct Google Maps External Button */}
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={googleMapsSearchUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-xs shadow-md transition-all"
              title="فتح العنوان مباشرة في تطبيق خرائط Google"
            >
              <Navigation className="w-4 h-4 text-stone-950" />
              <span>فتح في Google Maps 🗺️</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              onClick={handleCopyLocation}
              className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors"
              title="نسخ العنوان ورقم الورشة"
            >
              {copiedLink ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-6 space-y-6">
        
        {/* Main Grid: Interactive Geo-Canvas & Details */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Interactive Map Visualizer (Styled Algeria Geo-Canvas) */}
          <div className="lg:col-span-2 space-y-4">
            
            {/* Map Frame Container */}
            <div className="relative rounded-2xl overflow-hidden border-2 border-stone-200 bg-gradient-to-b from-stone-900 via-stone-850 to-stone-900 p-6 min-h-[340px] flex flex-col justify-between shadow-inner">
              
              {/* Background Algeria Map Graphic Overlay */}
              <div className="absolute inset-0 opacity-15 pointer-events-none flex items-center justify-center">
                <Compass className="w-72 h-72 text-amber-400 animate-spin" style={{ animationDuration: '120s' }} />
              </div>

              {/* Map Top Bar */}
              <div className="relative z-10 flex items-center justify-between gap-3 flex-wrap bg-stone-950/70 backdrop-blur-md p-3 rounded-xl border border-white/10 text-white text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
                  <span className="font-extrabold text-amber-400">{currentMerchant.storeName}</span>
                  <span className="text-stone-400">({currentMerchant.wilaya})</span>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-stone-300">
                  <span className="font-mono">Lat: {activeGeo.lat.toFixed(4)}, Lng: {activeGeo.lng.toFixed(4)}</span>
                  <span className="text-stone-500">·</span>
                  <span>الرمز البريدي: {selectedWilayaCode}000</span>
                </div>
              </div>

              {/* Center Pin & Radar Visual */}
              <div className="relative z-10 py-10 flex flex-col items-center justify-center text-center space-y-3">
                <div className="relative">
                  {/* Pulse rings */}
                  <span className="absolute -inset-4 rounded-full bg-amber-400/20 animate-ping"></span>
                  <span className="absolute -inset-8 rounded-full bg-amber-400/10 animate-pulse"></span>
                  
                  {/* Map Pin Box */}
                  <div className="relative w-16 h-16 rounded-2xl bg-amber-400 text-stone-950 shadow-2xl flex items-center justify-center border-2 border-white">
                    <Store className="w-8 h-8" />
                  </div>
                </div>

                <div className="bg-stone-950/80 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-white/10 text-white space-y-1 max-w-sm">
                  <h4 className="font-black text-sm sm:text-base text-amber-400">
                    {currentMerchant.storeName}
                  </h4>
                  <p className="text-xs text-stone-300">
                    {currentMerchant.address || 'المنطقة التجارية والحرفية الرسمية'}
                  </p>
                  <p className="text-[11px] text-emerald-400 font-bold flex items-center justify-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>موقع معتمد ومعاين طبقا للقانون 18-05</span>
                  </p>
                </div>
              </div>

              {/* Map Bottom Actions & Quick Wilaya Switcher */}
              <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-3 bg-stone-950/70 backdrop-blur-md p-3 rounded-xl border border-white/10 text-white text-xs">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-stone-400 text-[11px]">أقطاب الخياطة الكبرى:</span>
                  {Object.entries(ALGERIA_MAJOR_HUBS).slice(0, 5).map(([code, geo]) => (
                    <button
                      key={code}
                      onClick={() => setSelectedWilayaCode(code)}
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-colors ${
                        selectedWilayaCode === code
                          ? 'bg-amber-400 text-stone-950 font-black'
                          : 'bg-white/10 text-stone-300 hover:bg-white/20'
                      }`}
                    >
                      {geo.name}
                    </button>
                  ))}
                </div>

                <a
                  href={googleMapsDirectionsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-bold text-xs underline"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>احصل على مسار القيادة (Directions)</span>
                </a>
              </div>

            </div>

            {/* Quick Courier Desks Nearby */}
            <div className="bg-stone-50 rounded-2xl p-4 border border-stone-200 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-100 text-blue-900 font-bold">
                  <Truck className="w-4 h-4 text-blue-700" />
                </div>
                <div>
                  <div className="font-black text-stone-900">مكتب Yalidine القريب:</div>
                  <div className="text-[11px] text-stone-500">متواجد بوسط {activeGeo.name} (شحن 24h)</div>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-100 text-emerald-900 font-bold">
                  <Truck className="w-4 h-4 text-emerald-700" />
                </div>
                <div>
                  <div className="font-black text-stone-900">مكتب ZR Express:</div>
                  <div className="text-[11px] text-stone-500">مخصص لطرود وكراتين الجملة</div>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-100 text-amber-900 font-bold">
                  <Building2 className="w-4 h-4 text-amber-700" />
                </div>
                <div>
                  <div className="font-black text-stone-900">بريد الجزائر EMS:</div>
                  <div className="text-[11px] text-stone-500">تغطية لكافة بلديات وقرى الولاية</div>
                </div>
              </div>
            </div>

          </div>

          {/* Right Column: Workshop Info & 58 Wilaya Directory */}
          <div className="space-y-4">
            
            {/* Workshop Verified Card */}
            <div className="bg-stone-50 rounded-2xl p-4 sm:p-5 border border-stone-200 space-y-3">
              <h4 className="text-xs font-bold text-stone-500 flex items-center gap-1.5">
                <Store className="w-3.5 h-3.5 text-amber-500" />
                <span>بيانات الموقع الجغرافي المسجلة:</span>
              </h4>

              <div className="space-y-2 text-xs">
                <div className="flex items-start justify-between pb-2 border-b border-stone-200/80">
                  <span className="text-stone-500">اسم الورشة:</span>
                  <span className="font-black text-stone-900">{currentMerchant.storeName}</span>
                </div>

                <div className="flex items-start justify-between pb-2 border-b border-stone-200/80">
                  <span className="text-stone-500">الولاية والمقر:</span>
                  <span className="font-extrabold text-stone-900">{currentMerchant.wilaya}</span>
                </div>

                <div className="flex items-start justify-between pb-2 border-b border-stone-200/80">
                  <span className="text-stone-500">العنوان التفصيلي:</span>
                  <span className="font-bold text-stone-800 text-left max-w-[180px]">
                    {sanitizePublicMerchandiseText(currentMerchant.address) || 'الشارع التجاري'}
                  </span>
                </div>

                <div className="flex items-start justify-between pb-2 border-b border-stone-200/80">
                  <span className="text-stone-500">رقم الهاتف المباشر (محمي 18-07):</span>
                  <a href={sanitizeTelHref(currentMerchant.phone)} className="font-bold text-blue-700 hover:underline font-mono" dir="ltr">
                    {maskAlgerianPhonePublic(currentMerchant.phone)}
                  </a>
                </div>

                <div className="flex items-start justify-between pb-2 border-b border-stone-200/80">
                  <span className="text-stone-500">أوقات العمل والمعاينة:</span>
                  <span className="font-bold text-emerald-800">السبت - الخميس (08:30 إلى 18:30)</span>
                </div>

                <div className="flex items-start justify-between gap-2">
                  <span className="text-stone-500 shrink-0">السجل التجاري / الضريبي:</span>
                  <span className="font-bold text-emerald-800 text-left">{HIDDEN_FROM_VISITORS_REGISTRY_LABEL}</span>
                </div>
              </div>

              <div className="pt-2">
                <a
                  href={googleMapsSearchUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-2.5 px-3 bg-stone-900 hover:bg-stone-800 text-amber-400 text-xs font-black rounded-xl transition-colors flex items-center justify-center gap-1.5 shadow-xs"
                >
                  <MapPin className="w-3.5 h-3.5 text-amber-400" />
                  <span>عرض الموقع الدقيق على Google Maps</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            {/* 58 Wilaya Directory Selector */}
            <div className="bg-white rounded-2xl p-4 border border-stone-200 space-y-2">
              <label className="block text-xs font-bold text-stone-700">
                استعراض ورشات ومحلات ولاية أخرى (58 ولاية):
              </label>
              <select
                value={selectedWilayaCode}
                onChange={(e) => setSelectedWilayaCode(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-stone-300 bg-stone-50 text-xs font-bold text-stone-900 focus:ring-2 focus:ring-amber-400 focus:outline-none"
              >
                {ALGERIAN_WILAYAS.map((w) => {
                  const code = w.slice(0, 2);
                  return (
                    <option key={w} value={code}>
                      {w}
                    </option>
                  );
                })}
              </select>

              <div className="pt-2 text-[11px] text-stone-500 flex items-center justify-between">
                <span>الورشات المسجلة بالولاية: <strong className="text-stone-900">{activeGeo.workshopsCount} ورشة</strong></span>
                <span className="text-emerald-700 font-bold">مطابقة 100%</span>
              </div>
            </div>

          </div>

        </div>

      </div>

    </div>
  );
};
