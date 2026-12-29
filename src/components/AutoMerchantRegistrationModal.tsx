import React, { useState } from 'react';
import { 
  X, 
  Store, 
  Zap, 
  CheckCircle2, 
  Phone, 
  MessageCircle, 
  Building2, 
  FileCheck, 
  MapPin, 
  ShieldAlert, 
  Award, 
  ArrowLeft, 
  Sparkles,
  Check,
  Info,
  Scale,
  Landmark
} from 'lucide-react';
import { ALGERIAN_WILAYAS, ALGERIAN_MERCHANT_PROFILES } from '../data/mockData';
import { MerchantProfile } from '../types';
import { getMerchantClothingAuthorization } from '../utils/clothingLegalAuthorization';
import { setInMemoryMerchantSessionToken } from '../utils/ownerSecurity';
import { safeReadJsonBody } from '../utils/safeFetchJson';
import { maskAlgerianPhonePublic, maskPersonalOwnerName } from '../utils/algerianPrivacy';


interface AutoMerchantRegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccessRegister: (newMerchant: MerchantProfile) => void;
  onOpenPublishModal?: () => void;
  onOpenTermsModal?: () => void;
  onOpenStatutoryComplianceGate?: (merchant: MerchantProfile) => void;
}

const GARMENT_SPECIALTIES = [
  'أقمصة رجالية كلاسيك وعصرية',
  'بدلات وسترات رجالية راقية',
  'فساتين نسائية صيفية ومناسبات',
  'قنادر الدار والقطيفة الجزائرية',
  'عبايات وجلابات نسائية محتشمة',
  'ملابس وأطقم أطفال ولادي وبناتي',
  'سراويل جينز ورياضية',
  'ألبسة تقليدية (كاراكو، قفطان، برنوس)',
  'سيريات وكراتين بالجملة لمحلات التجزئة',
  'أقمشة نسيجية خام ومواد خياطة'
];

export const AutoMerchantRegistrationModal: React.FC<AutoMerchantRegistrationModalProps> = ({
  isOpen,
  onClose,
  onSuccessRegister,
  onOpenPublishModal,
  onOpenTermsModal,
  onOpenStatutoryComplianceGate,
}) => {

  // Form State
  const [storeName, setStoreName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [wilaya, setWilaya] = useState('19 - سطيف');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [facebook, setFacebook] = useState('');
  const [instagram, setInstagram] = useState('');
  const [tiktok, setTikTok] = useState('');
  const [telegram, setTelegram] = useState('');
  const [legalType, setLegalType] = useState<'commercial_register' | 'artisan_card' | 'auto_entrepreneur'>('commercial_register');
  const [regNumber, setRegNumber] = useState('');
  const [taxNif, setTaxNif] = useState('');
  const [bio, setBio] = useState('');
  const [selectedSpecialties, setSelectedSpecialties] = useState<string[]>([
    'أقمصة رجالية كلاسيك وعصرية',
    'سيريات وكراتين بالجملة لمحلات التجزئة'
  ]);
  const [termsAgreed, setTermsAgreed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [registeredMerchant, setRegisteredMerchant] = useState<MerchantProfile | null>(null);

  const toggleSpecialty = (item: string) => {
    setSelectedSpecialties(prev => 
      prev.includes(item) ? prev.filter(s => s !== item) : [...prev, item]
    );
  };

  const handleAutoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeName.trim() || !ownerName.trim() || !phone.trim() || !termsAgreed) {
      return;
    }

    setIsSubmitting(true);

    // Instant 100% automated registration without any manual admin approval
    setTimeout(() => {
      const timestamp = Date.now();
      const uniqueVendorId = `v-auto-${timestamp.toString().slice(-6)}`;
      
      // Format clean phone for WhatsApp
      let cleanWa = (whatsappPhone || phone).replace(/\D/g, '');
      if (cleanWa.startsWith('0')) {
        cleanWa = '213' + cleanWa.substring(1);
      } else if (!cleanWa.startsWith('213') && cleanWa.length >= 9) {
        cleanWa = '213' + cleanWa;
      }

      const newMerchant: MerchantProfile = {
        id: uniqueVendorId,
        storeName: storeName.trim(),
        ownerName: ownerName.trim(),
        phone: phone.trim(),
        whatsappPhone: cleanWa || `213${phone.replace(/\D/g, '').slice(-9)}`,
        wilaya,
        address: address.trim() || `المنطقة الصناعية / السوق التجاري - ${wilaya}`,
        legalType,
        legalRegistrationNumber: regNumber.trim() || `DZ-AUTO-REG-${timestamp.toString().slice(-6)}`,
        taxNif: taxNif.trim() || `NIF-AUTO-${timestamp.toString().slice(-8)}`,
        bio: bio.trim() || `متجر وورشة معتمدة داخل منصة الأناقة. نلتزم بمقاسات السنتيمتر وحق المعاينة عند الاستلام.`,
        establishedYear: new Date().getFullYear(),
        reputationScore: 100, // Starts at 100%
        averageRating: 5.0,
        totalReviewsCount: 1,
        completedOrdersCount: 0,
        cmComplianceRate: 100,
        verifiedAlgerianLaw: true,
        specialties: selectedSpecialties.length > 0 ? selectedSpecialties : ['ألبسة جاهزة جملة وتجزئة'],
        socialLinks: {
          facebook: facebook.trim() || undefined,
          instagram: instagram.trim() || undefined,
          tiktok: tiktok.trim() || undefined,
          telegram: telegram.trim() || undefined,
          viber: cleanWa || undefined
        },
        clothingAuthorization: getMerchantClothingAuthorization(legalType, regNumber)
      };


      // Register dynamically into the application data and persistence
      ALGERIAN_MERCHANT_PROFILES[uniqueVendorId] = newMerchant;
      try {
        const storedMerchants = localStorage.getItem('dz_registered_merchants');
        const list = storedMerchants ? JSON.parse(storedMerchants) : [];
        list.push({
          ...newMerchant,
          ownerName: maskPersonalOwnerName(newMerchant.ownerName),
          phone: maskAlgerianPhonePublic(newMerchant.phone),
          whatsappPhone: maskAlgerianPhonePublic(newMerchant.whatsappPhone),
          legalRegistrationNumber: `RC-DZ-••••-${newMerchant.legalRegistrationNumber.slice(-3)}`,
          taxNif: newMerchant.taxNif ? `${newMerchant.taxNif.slice(0, 4)}••••••••${newMerchant.taxNif.slice(-3)}` : undefined,
        });
        localStorage.setItem('dz_registered_merchants', JSON.stringify(list));
      } catch (err) {
        console.error('Storage error:', err);
      }

      fetch('/api/merchants/register-store', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: newMerchant.id,
          storeName: newMerchant.storeName,
          ownerName: newMerchant.ownerName,
          phone: newMerchant.phone,
          wilaya: newMerchant.wilaya,
          legalType: newMerchant.legalType,
          legalRegistrationNumber: newMerchant.legalRegistrationNumber,
          specialties: newMerchant.specialties,
        }),
      })
        .then((r) => safeReadJsonBody<{ merchantSessionToken?: string }>(r))
        .then((d) => {
          if (d?.merchantSessionToken) {
            setInMemoryMerchantSessionToken(d.merchantSessionToken);
          }
        })
        .catch(() => {});

      setIsSubmitting(false);
      setRegisteredMerchant(newMerchant);
      onSuccessRegister(newMerchant);
    }, 700);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fade-in">
      <div className="relative bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-stone-200 max-h-[92vh] flex flex-col text-right">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-stone-900 via-stone-850 to-stone-900 text-white p-5 sm:p-6 flex items-center justify-between border-b border-stone-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-stone-950 flex items-center justify-center font-black shrink-0">
              <Zap className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-extrabold tracking-tight">
                  بوابة التسجيل الفوري للورشات والتجار
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-black bg-emerald-500 text-stone-950 flex items-center gap-1">
                  <span>قبول أوتوماتيكي 100% ⚡</span>
                </span>
              </div>
              <p className="text-xs text-stone-300 mt-0.5">
                بدون أي انتظار أو مراجعة يدوية · تفعيل المتجر ونشر السلع خلال 30 ثانية
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-white hover:bg-stone-800 rounded-full transition-colors"
            aria-label="إغلاق النافذة"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Successful Automated Approval Screen */}
        {registeredMerchant ? (
          <div className="p-6 sm:p-8 space-y-6 overflow-y-auto flex-1 animate-fade-in">
            <div className="text-center space-y-3">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto border-4 border-emerald-50 shadow-sm">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h3 className="text-xl font-black text-stone-900">
                مبارك! تم قبول وتفعيل متجرك أوتوماتيكياً فوراً ⚡
              </h3>
              <p className="text-xs text-stone-600 max-w-md mx-auto leading-relaxed">
                تم إنشاء صفحة متجرك الشخصي وتوثيقها رسمياً داخل المنصة. رقم المعرف الخاص بك: <span className="font-mono font-bold text-stone-900 bg-stone-100 px-2 py-0.5 rounded">{registeredMerchant.id}</span>
              </p>
            </div>

            {/* Merchant Identity Card */}
            <div className="bg-stone-50 rounded-xl p-5 border border-stone-200 space-y-3 text-xs">
              <div className="flex items-center justify-between pb-3 border-b border-stone-200">
                <div>
                  <span className="text-stone-500 text-[11px] block">اسم المتجر / الورشة:</span>
                  <span className="font-black text-stone-900 text-base">{registeredMerchant.storeName}</span>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-extrabold text-[10px]">
                  تاجر معتمد فورياً 🇩🇿
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-[11px]">
                <div>
                  <span className="text-stone-500">المسير (محمي 18-07):</span>
                  <span className="font-bold text-stone-800 block">{maskPersonalOwnerName(registeredMerchant.ownerName)}</span>
                </div>
                <div>
                  <span className="text-stone-500">الولاية:</span>
                  <span className="font-bold text-stone-800 block">{registeredMerchant.wilaya}</span>
                </div>
                <div>
                  <span className="text-stone-500">رقم الهاتف المباشر:</span>
                  <span className="font-bold text-stone-900 font-mono block" dir="ltr">{maskAlgerianPhonePublic(registeredMerchant.phone)}</span>
                </div>
                <div>
                  <span className="text-stone-500">واتساب الزبائن:</span>
                  <span className="font-bold text-emerald-700 font-mono block" dir="ltr">{maskAlgerianPhonePublic(registeredMerchant.whatsappPhone)}</span>
                </div>
              </div>

              {/* Commission Incentive */}
              <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 text-amber-900 flex items-center justify-between text-xs font-bold">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  <span>عرض الترحيب بالورشة:</span>
                </div>
                <span className="text-stone-950 font-black bg-amber-400 px-2 py-0.5 rounded text-[11px]">
                  0% عمولة لأول 30 يوماً
                </span>
              </div>
            </div>

            {/* Next Steps CTA */}
            <div className="space-y-3 pt-2">
              {onOpenStatutoryComplianceGate && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenStatutoryComplianceGate(registeredMerchant);
                  }}
                  className="w-full py-3.5 px-4 rounded-xl text-xs font-black bg-gradient-to-r from-emerald-700 to-teal-800 hover:from-emerald-800 hover:to-teal-900 text-white transition-all shadow-md flex items-center justify-center gap-2 border border-emerald-500/60"
                >
                  <Scale className="w-4 h-4 text-amber-300" />
                  <span>تأكيد الربط البريدي والامتثال الإلزامي (StatutoryComplianceGate) 📜⚡</span>
                </button>
              )}

              {onOpenPublishModal && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPublishModal();
                  }}
                  className="w-full py-3 px-4 rounded-xl text-xs font-black bg-amber-400 hover:bg-amber-300 text-stone-950 transition-all shadow-sm flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>➕ نشر أول سلعة في متجرك الآن</span>
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className="w-full py-3 px-4 rounded-xl text-xs font-bold bg-stone-900 hover:bg-stone-800 text-white transition-all shadow-sm flex items-center justify-center gap-2"
              >
                <Store className="w-4 h-4 text-amber-400" />
                <span>الذهاب لصفحة متجري والكتالوج</span>
              </button>
            </div>
          </div>
        ) : (
          /* Auto-Registration Form */
          <form onSubmit={handleAutoSubmit} className="p-6 overflow-y-auto space-y-5 flex-1 text-xs">
            
            {/* Automatic Activation Callout */}
            <div className="p-3.5 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-950 flex items-start gap-2.5">
              <Zap className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-extrabold block text-xs">تفعيل فوري بنسبة 100% دون انتظار:</span>
                <p className="text-[11px] text-emerald-800 mt-0.5 leading-relaxed">
                  بمجرد تعبئة بيانات متجرك والموافقة على الميثاق، يتم قبولك ونشر صفحتك مباشرة بدون أي مراجعة يدوية من الإدارة.
                </p>
              </div>
            </div>

            {/* Section 1: Store & Owner Identity */}
            <div className="space-y-3">
              <div className="font-bold text-stone-900 text-xs flex items-center gap-1.5 border-b border-stone-200 pb-1.5">
                <Store className="w-4 h-4 text-amber-600" />
                <span>1. بيانات المتجر والورشة</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-700 font-bold mb-1">
                    اسم المتجر أو ورشة الخياطة: <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: ورشة الأصالة للملابس الجاهزة"
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-stone-900 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-stone-700 font-bold mb-1">
                    اسم صاحب المتجر أو المسير: <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: عبد القادر م."
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-stone-900 focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-700 font-bold mb-1">
                    الولاية (من بين الـ 58 ولاية): <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={wilaya}
                    onChange={(e) => setWilaya(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-stone-900 focus:bg-white"
                  >
                    {ALGERIAN_WILAYAS.map(w => (
                      <option key={w} value={w}>{w}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-stone-700 font-bold mb-1">
                    العنوان أو المنطقة التجارية:
                  </label>
                  <input
                    type="text"
                    placeholder="مثال: سوق العلمة، حي الباز، باب الواد"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-stone-900 focus:bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Direct Contact (Calls & WhatsApp) */}
            <div className="space-y-3">
              <div className="font-bold text-stone-900 text-xs flex items-center gap-1.5 border-b border-stone-200 pb-1.5">
                <Phone className="w-4 h-4 text-emerald-600" />
                <span>2. أرقام الاتصال المباشر (تظهر للزبائن في صفحتك)</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-700 font-bold mb-1">
                    رقم الهاتف للاتصال المباشر: <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="0550 12 34 56"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    dir="ltr"
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-xs font-mono font-semibold focus:outline-none focus:ring-1 focus:ring-stone-900 focus:bg-white text-right"
                  />
                </div>

                <div>
                  <label className="block text-stone-700 font-bold mb-1">
                    رقم الواتساب للتواصل والطلبيات:
                  </label>
                  <input
                    type="tel"
                    placeholder="0660 98 76 54 أو 213660..."
                    value={whatsappPhone}
                    onChange={(e) => setWhatsappPhone(e.target.value)}
                    dir="ltr"
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-xs font-mono font-semibold focus:outline-none focus:ring-1 focus:ring-stone-900 focus:bg-white text-right"
                  />
                </div>
              </div>

              {/* Optional Social Media Links */}
              <div className="pt-2 border-t border-stone-100 space-y-2">
                <span className="block text-[11px] font-bold text-stone-700">
                  🌐 روابط مواقع التواصل الاجتماعي للمتجر (اختياري - يسهل تواصل المشترين):
                </span>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <input
                      type="url"
                      placeholder="رابط فيسبوك (Facebook)"
                      value={facebook}
                      onChange={(e) => setFacebook(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-lg text-[11px] focus:bg-white"
                    />
                  </div>
                  <div>
                    <input
                      type="url"
                      placeholder="حساب إنستغرام (Instagram)"
                      value={instagram}
                      onChange={(e) => setInstagram(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-lg text-[11px] focus:bg-white"
                    />
                  </div>
                  <div>
                    <input
                      type="url"
                      placeholder="حساب تيك توك (TikTok)"
                      value={tiktok}
                      onChange={(e) => setTikTok(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-lg text-[11px] focus:bg-white"
                    />
                  </div>
                  <div>
                    <input
                      type="url"
                      placeholder="قناة تيليغرام (Telegram)"
                      value={telegram}
                      onChange={(e) => setTelegram(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-lg text-[11px] focus:bg-white"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Section 3: Legal Category & Compliance */}
            <div className="space-y-3">
              <div className="font-bold text-stone-900 text-xs flex items-center gap-1.5 border-b border-stone-200 pb-1.5">
                <FileCheck className="w-4 h-4 text-blue-600" />
                <span>3. الصبغة القانونية (معتمدة جزائرياً)</span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setLegalType('commercial_register')}
                  className={`p-2.5 rounded-lg border text-center transition-all ${
                    legalType === 'commercial_register'
                      ? 'border-stone-900 bg-stone-900 text-white font-extrabold'
                      : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  <div className="text-[11px]">سجل تجاري (RC)</div>
                </button>

                <button
                  type="button"
                  onClick={() => setLegalType('artisan_card')}
                  className={`p-2.5 rounded-lg border text-center transition-all ${
                    legalType === 'artisan_card'
                      ? 'border-stone-900 bg-stone-900 text-white font-extrabold'
                      : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  <div className="text-[11px]">بطاقة حرفي خياطة</div>
                </button>

                <button
                  type="button"
                  onClick={() => setLegalType('auto_entrepreneur')}
                  className={`p-2.5 rounded-lg border text-center transition-all ${
                    legalType === 'auto_entrepreneur'
                      ? 'border-stone-900 bg-stone-900 text-white font-extrabold'
                      : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  <div className="text-[11px]">مقاول ذاتي / ورشة</div>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-700 font-bold mb-1">
                    رقم السجل أو بطاقة الحرفي:
                  </label>
                  <input
                    type="text"
                    placeholder="مثال: 19/00-1234567A"
                    value={regNumber}
                    onChange={(e) => setRegNumber(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-stone-900 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-stone-700 font-bold mb-1">
                    رقم التعريف الجبائي NIF (اختياري):
                  </label>
                  <input
                    type="text"
                    placeholder="مثال: 002016..."
                    value={taxNif}
                    onChange={(e) => setTaxNif(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-stone-900 focus:bg-white"
                  />
                </div>
              </div>

              <div className="p-3 bg-amber-50/80 rounded-xl border border-amber-200 text-stone-700 text-[11px] flex items-start gap-2">
                <Landmark className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-amber-950 font-bold block">مبادرة الانتقال السلس للإطار الرسمي وتأطير النشاط 🇩🇿:</strong>
                  <span>ترافق المنصة التجار للانتقال من النشاط الموازي إلى بطاقة المقاول الذاتي (ANAE) أو السجل التجاري (CNRC) بنظام تقني يضمن الشفافية والربط بحساب CCP دون بيروقراطية ورقية قديمة.</span>
                </div>
              </div>
            </div>

            {/* Section 4: Specialties */}
            <div className="space-y-2">
              <label className="block text-stone-900 font-bold text-xs">
                تخصصات الملابس والسلع المعروضة:
              </label>
              <div className="flex flex-wrap gap-1.5">
                {GARMENT_SPECIALTIES.map(item => {
                  const isSelected = selectedSpecialties.includes(item);

                  return (
                    <button
                      type="button"
                      key={item}
                      onClick={() => toggleSpecialty(item)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                        isSelected
                          ? 'bg-amber-400 text-stone-950 font-bold shadow-xs'
                          : 'bg-stone-100 hover:bg-stone-200 text-stone-600'
                      }`}
                    >
                      {item} {isSelected && '✓'}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mandatory Non-Liability & Rules Agreement */}
            <div className="p-4 bg-rose-50 rounded-xl border border-rose-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-xs text-rose-900 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-rose-700" />
                  <span>الميثاق الإلزامي وإخلاء المسؤولية غير القابل للتفاوض</span>
                </span>
                {onOpenTermsModal && (
                  <button
                    type="button"
                    onClick={onOpenTermsModal}
                    className="text-[11px] font-bold text-rose-700 hover:underline"
                  >
                    قراءة الميثاق كاملاً ⚖️
                  </button>
                )}
              </div>

              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  required
                  checked={termsAgreed}
                  onChange={(e) => setTermsAgreed(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-rose-300 text-rose-600 focus:ring-rose-500 shrink-0"
                />
                <span className="text-[11px] text-rose-950 font-semibold leading-relaxed">
                  أوافق وأقر بصفتي تاجراً/صاحب ورشة بأن نشاطي مقتصر <strong>حصرياً على بيع وتفصيل وتوزيع الملابس والأنسجة الجاهزة</strong> بموجب القانون الجزائري 18-05 ومدونة النشاطات CNRC (كود 501.102 / 301.102)، مع حظر عرض أي سلع أخرى، والالتزام بمعايرة السنتيمتر (cm) وحق المعاينة الحضورية (المادة 24)، وإبراء ذمة المنصة تماماً (0 د.ج مسؤولية كوسيط تكنولوجي).
                </span>
              </label>
            </div>


            {/* Submit Action */}
            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-stone-200 text-stone-700 font-bold text-xs hover:bg-stone-100"
              >
                إلغاء
              </button>

              <button
                type="submit"
                disabled={!termsAgreed || isSubmitting}
                className={`px-6 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 shadow-sm ${
                  termsAgreed && !isSubmitting
                    ? 'bg-amber-400 hover:bg-amber-300 text-stone-950 cursor-pointer'
                    : 'bg-stone-300 text-stone-500 cursor-not-allowed'
                }`}
              >
                {isSubmitting ? (
                  <span>جاري التفعيل الآلي الفوري...</span>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    <span>تفعيل المتجر والقبول الفوري ⚡</span>
                  </>
                )}
              </button>
            </div>

          </form>
        )}

      </div>
    </div>
  );
};
