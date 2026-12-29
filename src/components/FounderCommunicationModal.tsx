import React, { useState, useEffect } from 'react';
import { 
  X, 
  Send, 
  Radio, 
  Megaphone, 
  User, 
  Mail, 
  Phone, 
  ShieldCheck, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Sparkles, 
  MessageSquare, 
  Users, 
  Store, 
  ShoppingBag, 
  Key, 
  Layers, 
  ExternalLink,
  Copy,
  Check,
  BellRing,
  HelpCircle,
  FileText
} from 'lucide-react';
import {
  verifyOwnerPersonalCodeDetailed,
  getOwnerCodeSetupStatus,
  claimFirstRunOwnerPersonalCode,
  getInMemoryOwnerSessionToken,
  getPrivilegedAuthHeaders,
} from '../utils/ownerSecurity';
import { safeReadJsonBody } from '../utils/safeFetchJson';
import { maskAlgerianPhonePublic } from '../utils/algerianPrivacy';

export interface FounderBroadcast {
  id: string;
  title: string;
  content: string;
  targetAudience: 'all' | 'merchants' | 'buyers' | 'partners';
  priority: 'normal' | 'important' | 'urgent';
  createdAt: string;
  senderName: string;
  senderRole: string;
  senderEmail: string;
  readCount: number;
  tags: string[];
}

export interface DirectFounderMessage {
  id: string;
  senderName: string;
  senderContact: string;
  senderRole: 'merchant' | 'buyer' | 'visitor' | 'partner';
  subject: string;
  category: 'wholesale_inquiry' | 'technical_support' | 'baridimob_linking' | 'complaint_arbitration' | 'algorithmic_suggestion' | 'direct_partnership';
  message: string;
  urgency: 'normal' | 'important' | 'urgent';
  createdAt: string;
  status: 'received' | 'in_review' | 'replied';
  reply?: string;
  replyAt?: string;
}

interface FounderCommunicationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBroadcastAdded?: (broadcast: FounderBroadcast) => void;
  initialTab?: 'direct' | 'broadcasts' | 'studio' | 'my-tickets';
}

const INITIAL_BROADCASTS: FounderBroadcast[] = [
  {
    id: 'f-bc-01',
    title: '📢 تعميم هام: ربط الحسابات ببريدي موب وسحب الأرباح الفوري بدون عمولة للمنصة',
    content: 'تحية طيبة لكل التجار والورشات الحرفية والمشترين عبر الـ 58 ولاية. نعلمكم بأنه تم تفعيل نظام الربط الآلي عبر مفتاح CCP وبريدي موب لضمان أمان وحفظ أموال الجميع فورياً ودون أي عمولة مخفية على التجار الجدد (0%). المنصة بخدمتكم وتخضع لقانون التجارة الإلكترونية الجزائري 18-05.',
    targetAudience: 'all',
    priority: 'urgent',
    createdAt: 'منذ ساعتين',
    senderName: 'إدارة المنصة المعتمدة',
    senderRole: 'مكتب المؤسس والمهندس البرمجي',
    senderEmail: 'direction@souq-alanaqadz.com',
    readCount: 14820,
    tags: ['بريدي موب', 'قانون 18-05', 'سحب فوري']
  },
  {
    id: 'f-bc-02',
    title: '🏪 إلى كافة تجار وورشات الملابس: خوارزمية الربط المباشر مع محلات الجملة والتجزئة',
    content: 'نؤكد لجميع الشركاء والحرفيين أن خوارزمية المنصة الرياضية تعمل على خفض التكاليف بنسبة 25% إلى 40% عبر إقصاء الوسطاء غير القانونيين. لكل تاجر يرغب في نشر سلع إضافية بالجملة أو تفعيل العرض الدائري، يمكنه استخدام أداة التسجيل السريع 1-Click أو مراسلتي مباشرة عبر هذا الزر.',
    targetAudience: 'merchants',
    priority: 'important',
    createdAt: 'أمس الساعة 16:30',
    senderName: 'إدارة المنصة المعتمدة',
    senderRole: 'مكتب المؤسس والمهندس البرمجي',
    senderEmail: 'direction@souq-alanaqadz.com',
    readCount: 6240,
    tags: ['تجار الجملة', 'ورشات الخياطة', 'خوارزميات الربط']
  },
  {
    id: 'f-bc-03',
    title: '🛡️ حماية الملكية الفكرية وسرية الخوارزميات والمعطيات (الأمر الرئاسي 03-05)',
    content: 'نعلن للرأي العام ولكل المتعاملين أن كل الأكواد، الخوارزميات الرياضية لتحديد أسعار التوازن، وبيانات المالك والشركاء محمية دستورياً وقانونياً بموجب الأمر 03-05 و 03-07. تم تعزيز جدار الحماية ضد أي استنساخ غير مصرح به لضمان ثقة المشتري والتاجر معاً.',
    targetAudience: 'all',
    priority: 'normal',
    createdAt: 'منذ يومين',
    senderName: 'إدارة المنصة المعتمدة',
    senderRole: 'مكتب المؤسس والمهندس البرمجي',
    senderEmail: 'direction@souq-alanaqadz.com',
    readCount: 18950,
    tags: ['الملكية الفكرية', 'الأمر 03-05', 'حماية الخصوصية']
  },
  {
    id: 'f-bc-04',
    title: '🛍️ رسالة إلى المشترين والعائلات: ضمان جودة الأقمشة ومعاينة المقاسات بالسنتيمتر',
    content: 'أيها المشترون الأعزاء، حرصاً على راحتكم، قمنا بفرض أطر المعايرة القياسية (كثافة القماش بالـ GSM والمقاس الدقيق بالـ cm) مع نظام التجميد الضماني للأموال في حساب الحجز البريدي. لن يتم تحويل المبلغ للتاجر إلا بعد استلامك الطرد ومطابقته التامة للشروط القانونية.',
    targetAudience: 'buyers',
    priority: 'important',
    createdAt: 'منذ 3 أيام',
    senderName: 'إدارة المنصة المعتمدة',
    senderRole: 'مكتب المؤسس والمهندس البرمجي',
    senderEmail: 'direction@souq-alanaqadz.com',
    readCount: 22100,
    tags: ['حماية المستهلك', 'ضمان المعاينة', 'توصيل 58 ولاية']
  }
];

export const FounderCommunicationModal: React.FC<FounderCommunicationModalProps> = ({
  isOpen,
  onClose,
  onBroadcastAdded,
  initialTab = 'direct'
}) => {
  const [activeTab, setActiveTab] = useState<'direct' | 'broadcasts' | 'studio' | 'my-tickets'>(initialTab);
  
  // Storage for broadcasts
  const [broadcasts, setBroadcasts] = useState<FounderBroadcast[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('dz_founder_broadcasts');
        return saved ? JSON.parse(saved) : INITIAL_BROADCASTS;
      } catch (e) {
        return INITIAL_BROADCASTS;
      }
    }
    return INITIAL_BROADCASTS;
  });

  // Storage for direct messages sent by this user
  const [myMessages, setMyMessages] = useState<DirectFounderMessage[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('dz_user_founder_messages');
        return saved ? JSON.parse(saved) : [];
      } catch (e) {
        return [];
      }
    }
    return [];
  });

  // Form states for Direct Message to Founder
  const [senderName, setSenderName] = useState('');
  const [senderContact, setSenderContact] = useState('');
  const [senderRole, setSenderRole] = useState<'merchant' | 'buyer' | 'visitor' | 'partner'>('merchant');
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<DirectFounderMessage['category']>('wholesale_inquiry');
  const [messageText, setMessageText] = useState('');
  const [urgency, setUrgency] = useState<'normal' | 'important' | 'urgent'>('important');
  const [isSubmittingMessage, setIsSubmittingMessage] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState<string | null>(null);
  const [directMessageError, setDirectMessageError] = useState<string>('');

  // Accepted Merchants ONLY 1-to-1 Private Frame State (blocks bulk 1450)
  const [acceptedDirectory, setAcceptedDirectory] = useState<Array<{ vendorId: string; storeName: string; wilaya: string; specialty: string; privateFrameId: string; phone: string }>>([]);
  const [selectedPrivateVendorId, setSelectedPrivateVendorId] = useState<string>('v-01');
  const [privateMerchantMessage, setPrivateMerchantMessage] = useState<string>('');
  const [privateMerchantSending, setPrivateMerchantSending] = useState<boolean>(false);
  const [privateMerchantFeedback, setPrivateMerchantFeedback] = useState<string>('');
  const [privateMerchantError, setPrivateMerchantError] = useState<string>('');

  // Form states for Founder Broadcast Studio (Sending to ALL)
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastContent, setBroadcastContent] = useState('');
  const [broadcastTarget, setBroadcastTarget] = useState<'all' | 'merchants' | 'buyers' | 'partners'>('all');
  const [broadcastPriority, setBroadcastPriority] = useState<'normal' | 'important' | 'urgent'>('urgent');
  const [broadcastTags, setBroadcastTags] = useState('تعميم رسمي, صاحب المنصة, 58 ولاية');
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [broadcastSuccess, setBroadcastSuccess] = useState(false);
  
  // Pin code or quick toggle to verify Founder mode
  const [founderPin, setFounderPin] = useState('');
  const [isFounderAuthenticated, setIsFounderAuthenticated] = useState<boolean>(() => Boolean(getInMemoryOwnerSessionToken()));
  const [pinError, setPinError] = useState<string>('');
  const [isFirstRunSetupRequired, setIsFirstRunSetupRequired] = useState(false);

  // Partner identity decryption state (strictly verified in JS memory via server session token)
  const [isPartnerUnlocked, setIsPartnerUnlocked] = useState<boolean>(() => Boolean(getInMemoryOwnerSessionToken()));
  const [showPartnerPinModal, setShowPartnerPinModal] = useState(false);
  const [partnerPinInput, setPartnerPinInput] = useState('');
  const [partnerPinError, setPartnerPinError] = useState<string>('');
  const [broadcastError, setBroadcastError] = useState<string>('');

  useEffect(() => {
    try {
      localStorage.removeItem('dz_partner_unlocked_v2');
    } catch {
      // ignore
    }
    const syncAuth = () => {
      const hasToken = Boolean(getInMemoryOwnerSessionToken());
      setIsPartnerUnlocked(hasToken);
      setIsFounderAuthenticated(hasToken);
    };
    window.addEventListener('dz_owner_security_state_changed', syncAuth);
    return () => window.removeEventListener('dz_owner_security_state_changed', syncAuth);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
    const hasToken = Boolean(getInMemoryOwnerSessionToken());
    setIsPartnerUnlocked(hasToken);
    setIsFounderAuthenticated(hasToken);
    if (!hasToken) {
      void getOwnerCodeSetupStatus().then((st) => {
        setIsFirstRunSetupRequired(st.setupRequired);
      });
    }
    void fetch('/api/merchants/accepted-directory')
      .then((r) => safeReadJsonBody<any>(r))
      .then((data) => {
        if (data?.success && Array.isArray(data.stores) && data.stores.length > 0) {
          setAcceptedDirectory(data.stores);
          setSelectedPrivateVendorId((prev) =>
            data.stores.some((s: any) => s.vendorId === prev) ? prev : data.stores[0].vendorId
          );
        }
      })
      .catch(() => {});
  }, [isOpen, initialTab]);

  const handleUnlockPartner = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = isFirstRunSetupRequired
      ? await claimFirstRunOwnerPersonalCode(partnerPinInput)
      : await verifyOwnerPersonalCodeDetailed(partnerPinInput);
    if (res.verified) {
      setIsFirstRunSetupRequired(false);
      setIsPartnerUnlocked(true);
      setIsFounderAuthenticated(true);
      setShowPartnerPinModal(false);
      setPartnerPinError('');
      setPartnerPinInput('');
      window.dispatchEvent(new Event('dz_owner_security_state_changed'));
    } else {
      if (res.setupRequired) setIsFirstRunSetupRequired(true);
      setPartnerPinError(res.error || 'الكود الشخصي السري غير مطابق. يرجى إدخال الكود الخاص بالمالك كتابياً.');
    }
  };

  // Copy helper
  const [copiedEmail, setCopiedEmail] = useState(false);

  if (!isOpen) return null;

  const handleCopyEmail = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText('direction@souq-alanaqadz.com');
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2500);
    }
  };

  // Submit Direct Message to Founder (Persisted + Law 18-05/18-07 Verified)
  const handleSubmitDirectMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderName.trim() || !senderContact.trim() || !messageText.trim()) return;

    setIsSubmittingMessage(true);
    setDirectMessageError('');

    try {
      const res = await fetch('/api/founder/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderName: senderName.trim(),
          senderContact: senderContact.trim(),
          senderRole,
          subject: subject || 'استفسار وتواصل مباشر مع إدارة المنصة',
          category,
          message: messageText.trim(),
          urgency,
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (!res.ok || !data?.success) {
        setDirectMessageError(data?.message || data?.error || 'تعذر إرسال الرسالة لعدم توافقها مع الضوابط القانونية.');
        return;
      }

      const ticketId = data.ticketId || `MSG-DZ-${Math.floor(100000 + Math.random() * 900000)}`;
      const maskedContactDisplay = data.maskedContact || maskAlgerianPhonePublic(senderContact);
      const newMsg: DirectFounderMessage = {
        id: ticketId,
        senderName: data.maskedSender || senderName.trim(),
        senderContact: maskedContactDisplay,
        senderRole,
        subject: subject || 'استفسار وتواصل مباشر مع صاحب المنصة',
        category,
        message: messageText.trim(),
        urgency,
        createdAt: 'الآن · بتوقيت الجزائر',
        status: 'received',
        reply: data.message || 'تم استلام رسالتك آلياً وتمريرها مباشرة لمكتب إدارة المنصة والمؤسس مع حجب معطيات الاتصال وفق القانون 18-07.'
      };

      const updated = [newMsg, ...myMessages];
      setMyMessages(updated);
      try {
        localStorage.setItem('dz_user_founder_messages', JSON.stringify(updated));
      } catch (err) {
        console.error(err);
      }

      setSubmittedSuccess(ticketId);
      setMessageText('');
      setSubject('');
    } catch {
      setDirectMessageError('تعذر الاتصال بخادم المنصة لإرسال الرسالة.');
    } finally {
      setIsSubmittingMessage(false);
    }
  };

  // Submit isolated 1-to-1 private contact to ONE accepted platform merchant ONLY
  const handleSendAcceptedMerchantPrivateMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPrivateVendorId || !privateMerchantMessage.trim()) return;
    setPrivateMerchantSending(true);
    setPrivateMerchantFeedback('');
    setPrivateMerchantError('');

    try {
      const res = await fetch('/api/merchants/private-contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vendorId: selectedPrivateVendorId,
          senderName: senderName.trim() || 'مستخدم موثق بالمنصة',
          senderPhone: senderContact.trim(),
          channel: 'direct_chat',
          message: privateMerchantMessage.trim(),
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (!res.ok || !data?.success) {
        setPrivateMerchantError(data?.error || 'تعذر تمرير الرسالة داخل الإطار الخاص للتاجر.');
        return;
      }
      setPrivateMerchantFeedback(data.message || `تم إرسال الرسالة داخل الإطار الخاص (${data.privateFrameId}).`);
      setPrivateMerchantMessage('');
    } catch {
      setPrivateMerchantError('تعذر الاتصال بخادم المنصة.');
    } finally {
      setPrivateMerchantSending(false);
    }
  };

  // Founder Broadcast Studio: Send to ALL via authenticated server API
  const handleSendBroadcastToAll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastTitle.trim() || !broadcastContent.trim()) return;

    setIsBroadcasting(true);
    setBroadcastError('');

    try {
      const res = await fetch('/api/founder/broadcasts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getPrivilegedAuthHeaders(),
        },
        body: JSON.stringify({
          title: broadcastTitle.trim(),
          content: broadcastContent.trim(),
          targetAudience: broadcastTarget,
          priority: broadcastPriority,
          tags: broadcastTags.split(',').map((t) => t.trim()).filter(Boolean),
        }),
      });
      const data = await safeReadJsonBody<{ success?: boolean; broadcast?: FounderBroadcast; message?: string; error?: string }>(res);
      if (!res.ok || !data?.success || !data.broadcast) {
        if (res.status === 401 || res.status === 403) {
          setIsFounderAuthenticated(false);
        }
        setBroadcastError(data?.error || data?.message || 'يتطلب البث الرسمي المصادقة الصالحة بالكود الشخصي للمالك.');
        return;
      }

      const newBc: FounderBroadcast = data.broadcast;
      const updated = [newBc, ...broadcasts];
      setBroadcasts(updated);
      try {
        localStorage.setItem('dz_founder_broadcasts', JSON.stringify(updated));
      } catch (err) {
        console.error(err);
      }

      if (onBroadcastAdded) {
        onBroadcastAdded(newBc);
      }

      setBroadcastSuccess(true);
      setBroadcastTitle('');
      setBroadcastContent('');
      setTimeout(() => {
        setBroadcastSuccess(false);
        setActiveTab('broadcasts');
      }, 1500);
    } catch {
      setBroadcastError('تعذر الاتصال بخادم البث الرسمي حالياً.');
    } finally {
      setIsBroadcasting(false);
    }
  };

  const handleVerifyFounderPin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = isFirstRunSetupRequired
      ? await claimFirstRunOwnerPersonalCode(founderPin)
      : await verifyOwnerPersonalCodeDetailed(founderPin);
    if (res.verified) {
      setIsFirstRunSetupRequired(false);
      setIsFounderAuthenticated(true);
      setIsPartnerUnlocked(true);
      setPinError('');
      setFounderPin('');
      window.dispatchEvent(new Event('dz_owner_security_state_changed'));
    } else {
      if (res.setupRequired) setIsFirstRunSetupRequired(true);
      setPinError(res.error || 'الكود الشخصي السري غير مطابق. الوصول محصور بالمالك فقط.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 text-right" dir="rtl">
      <div 
        className="relative bg-white rounded-3xl shadow-2xl border border-stone-200 w-full max-w-4xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header Strip with Official Identity */}
        <div className="bg-gradient-to-l from-stone-900 via-stone-850 to-emerald-950 text-white p-5 sm:p-6 shrink-0 border-b border-stone-800">
          <div className="flex items-center justify-between gap-4">
            
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-400 text-stone-950 flex items-center justify-center shadow-lg font-black text-xl shrink-0">
                <Megaphone className="w-6 h-6 text-stone-900" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
                    مركز البلاغات والتواصل مع إدارة المنصة (وسيط برمجي 🇩🇿)
                  </h2>
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full font-bold">
                    وسيط تقني رقمي مرخص 🇩🇿
                  </span>
                </div>
                <div className="text-xs text-stone-300 mt-1 flex items-center gap-2 flex-wrap">
                  <span>الجهة المعتمدة: <strong className="text-amber-300">🔒 إدارة المنصة المعتمدة (الهوية محجوبة عن العموم بموجب القانون 18-07)</strong></span>
                  <span className="text-stone-500">|</span>
                  <span className="font-mono text-emerald-300 text-[11px]">direction@souq-alanaqadz.com</span>
                  <button
                    type="button"
                    onClick={() => setShowPartnerPinModal(!showPartnerPinModal)}
                    className="text-[10px] bg-stone-800 hover:bg-stone-700 text-amber-400 px-2 py-0.5 rounded font-bold border border-stone-700 transition-colors"
                  >
                    {isPartnerUnlocked ? 'بوابة التحقق المؤسساتي مفعلة ✓' : 'بوابة الشركاء الرسميين 🔑'}
                  </button>
                </div>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-stone-300 hover:text-white transition-colors"
              aria-label="إغلاق النافذة"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Partner PIN unlock box */}
          {showPartnerPinModal && (
            <div className="mt-3 p-3 bg-stone-950/95 border border-amber-400/60 rounded-2xl text-xs space-y-2 text-right">
              <div className="flex items-center justify-between">
                <span className="text-amber-300 font-black text-xs">
                  بوابة الشركاء الرسميين والمؤسسات (بريد الجزائر، مصلحة الضرائب، الشركاء المعتمدون):
                </span>
                <button
                  type="button"
                  onClick={() => setShowPartnerPinModal(false)}
                  className="text-stone-400 hover:text-white text-xs px-1"
                >
                  ✕
                </button>
              </div>
              <p className="text-[11px] text-stone-300">
                الهوية الشخصية للمؤسس محجوبة عن عموم الزوار والمشترين لحماية الخصوصية. للشركاء الرسميين يرجى إدخال كود الشراكة:
              </p>
              <form onSubmit={handleUnlockPartner} className="flex gap-2">
                <input
                  type="password"
                  autoComplete="off"
                  placeholder="أدخل الكود الشخصي السري للمالك كتابياً..."
                  value={partnerPinInput}
                  onChange={(e) => {
                    setPartnerPinInput(e.target.value);
                    if (partnerPinError) setPartnerPinError('');
                  }}
                  className="px-3 py-2 rounded-xl bg-stone-900 text-white border border-stone-700 text-xs flex-1 font-mono focus:outline-none focus:ring-1 focus:ring-amber-400"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-stone-950 font-black rounded-xl text-xs shrink-0 transition-colors"
                >
                  فك الحجب 🔓
                </button>
              </form>
              {partnerPinError && (
                <p className="text-rose-400 text-[10px] font-bold">
                  {partnerPinError}
                </p>
              )}
            </div>
          )}

          {/* Quick contact direct toolbar */}
          <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-stone-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="text-[11px]">ترحب المنصة بالتجار المرخصين وطنياً (1,450+ متجر وورشة) — كل متجر يتواصل داخل إطاره الخاص 1-إلى-1 صوناً للخصوصية (18-07)</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyEmail}
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold flex items-center gap-1.5 transition-all"
                title="نسخ البريد الإلكتروني المباشر"
              >
                {copiedEmail ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedEmail ? 'تم نسخ الإيميل' : 'نسخ الإيميل الرسمي'}</span>
              </button>

              <a
                href="mailto:direction@souq-alanaqadz.com?subject=طلب%20تواصل%20مباشر%20مع%20صاحب%20المنصة%20الجزائرية"
                className="px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 text-[11px] font-black flex items-center gap-1 transition-all shadow-sm"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>إرسال إيميل فوري</span>
              </a>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-1.5 mt-4 overflow-x-auto pb-1 scrollbar-none">
            <button
              onClick={() => setActiveTab('direct')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 whitespace-nowrap ${
                activeTab === 'direct'
                  ? 'bg-white text-stone-900 shadow-md'
                  : 'bg-white/10 text-stone-300 hover:bg-white/15'
              }`}
            >
              <Send className="w-3.5 h-3.5 text-amber-500" />
              <span>مراسلة إدارة المنصة المعتمدة</span>
            </button>

            <button
              onClick={() => setActiveTab('broadcasts')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 whitespace-nowrap ${
                activeTab === 'broadcasts'
                  ? 'bg-white text-stone-900 shadow-md'
                  : 'bg-white/10 text-stone-300 hover:bg-white/15'
              }`}
            >
              <Megaphone className="w-3.5 h-3.5 text-emerald-500" />
              <span>البلاغات والتعاميم الرسمية</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-600 text-white font-black">
                {broadcasts.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('my-tickets')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 whitespace-nowrap ${
                activeTab === 'my-tickets'
                  ? 'bg-white text-stone-900 shadow-md'
                  : 'bg-white/10 text-stone-300 hover:bg-white/15'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5 text-blue-500" />
              <span>صندوق رسائلي والردود</span>
              {myMessages.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-blue-600 text-white font-black">
                  {myMessages.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('studio')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 whitespace-nowrap ${
                activeTab === 'studio'
                  ? 'bg-amber-400 text-stone-950 shadow-md'
                  : 'bg-amber-400/20 text-amber-300 hover:bg-amber-400/30'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              <span>لوحة البث الإداري المعتمد 📢</span>
            </button>
          </div>

        </div>

        {/* Modal Body / Tab Panes */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-stone-50">

          {/* TAB 1: Direct Message to Founder */}
          {activeTab === 'direct' && (
            <div className="space-y-6">
              
              {/* Notification Banner */}
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-amber-200 text-amber-900 flex items-center justify-center shrink-0 mt-0.5">
                  <Sparkles className="w-4 h-4 text-amber-800" />
                </div>
                <div className="text-xs">
                  <h3 className="font-extrabold text-amber-950">قناة الاتصال المباشر مع إدارة المنصة ومكتب المؤسس التقني</h3>
                  <p className="text-amber-800 mt-1 leading-relaxed">
                    هذه الرسالة تذهب مباشرة إلى حساب إدارة المنصة ومطور النظام. سواء كنت تاجراً ترغب في إدراج سلعك، حرفياً، مشترياً لديك استفسار عن طلبيتك أو صاحب اقتراح لتطوير الخوارزمية، صوتك مسموع ومحمي.
                  </p>
                </div>
              </div>

              {submittedSuccess && (
                <div className="bg-emerald-50 border border-emerald-300 rounded-2xl p-5 flex items-start justify-between gap-4 animate-in fade-in">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-black text-emerald-950 text-sm">تم إرسال رسالتك بنجاح إلى صاحب ومؤسس المنصة!</h4>
                      <p className="text-xs text-emerald-800 mt-1">
                        رقم التذكرة المرجعي: <span className="font-mono font-bold">{submittedSuccess}</span>. تم تسجيل الرسالة وتنبيه الإدارة مباشرة، ويمكنك متابعة الرد في تبويب "صندوق رسائلي والردود".
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setSubmittedSuccess(null)}
                    className="text-emerald-700 hover:text-emerald-900 text-xs font-bold underline"
                  >
                    إرسال أخرى
                  </button>
                </div>
              )}

              {directMessageError && (
                <div className="bg-rose-50 border border-rose-300 rounded-2xl p-3 text-xs font-bold text-rose-800">
                  {directMessageError}
                </div>
              )}

              {/* Message Submission Form */}
              <form onSubmit={handleSubmitDirectMessage} className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm space-y-4">
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-black text-stone-800 mb-1.5">
                      الاسم الكامل / اسم المحل أو الورشة <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder="مثال: يونس بلحاج / ورشة وهران للملابس"
                      className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-stone-50/50"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black text-stone-800 mb-1.5">
                      رقم الهاتف / الواتساب أو الإيميل <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={senderContact}
                      onChange={(e) => setSenderContact(e.target.value)}
                      placeholder="06XXXXXXXX / 07XXXXXXXX"
                      className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-stone-50/50"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black text-stone-800 mb-1.5">
                      صفتك في المنصة <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={senderRole}
                      onChange={(e) => setSenderRole(e.target.value as any)}
                      className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-stone-50/50"
                    >
                      <option value="merchant">تاجر / صاحب ورشة ملابس (جملة/تجزئة)</option>
                      <option value="buyer">مشتري / مستهلك جزائري</option>
                      <option value="partner">شريك تقني / وسيط توصيل وشحن</option>
                      <option value="visitor">زائر / مقترح تطوير عام</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-black text-stone-800 mb-1.5">
                      تصنيف الرسالة <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as any)}
                      className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-stone-50/50"
                    >
                      <option value="wholesale_inquiry">استفسار وربط تجارة الجملة والسلع</option>
                      <option value="baridimob_linking">ربط بريدي موب والتحقق من الحساب الجاري CCP</option>
                      <option value="complaint_arbitration">تحكيم ونزاع حول طلبية أو شحنة</option>
                      <option value="algorithmic_suggestion">اقتراح تحسين خوارزمي وتطوير الأكواد</option>
                      <option value="direct_partnership">شراكة استراتيجية مع صاحب المنصة</option>
                      <option value="technical_support">دعم فني واستخدام المنصة</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-black text-stone-800 mb-1.5">
                      مستوى الأهمية والاستعجال
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => setUrgency('normal')}
                        className={`py-2 px-2 rounded-xl text-xs font-bold border transition-all text-center ${
                          urgency === 'normal'
                            ? 'bg-stone-900 text-white border-stone-900 shadow-xs'
                            : 'bg-stone-100 text-stone-700 border-stone-200'
                        }`}
                      >
                        عادي
                      </button>
                      <button
                        type="button"
                        onClick={() => setUrgency('important')}
                        className={`py-2 px-2 rounded-xl text-xs font-bold border transition-all text-center ${
                          urgency === 'important'
                            ? 'bg-amber-500 text-stone-950 border-amber-600 shadow-xs'
                            : 'bg-amber-50 text-amber-900 border-amber-200'
                        }`}
                      >
                        هام ⭐
                      </button>
                      <button
                        type="button"
                        onClick={() => setUrgency('urgent')}
                        className={`py-2 px-2 rounded-xl text-xs font-bold border transition-all text-center ${
                          urgency === 'urgent'
                            ? 'bg-rose-600 text-white border-rose-700 shadow-xs'
                            : 'bg-rose-50 text-rose-900 border-rose-200'
                        }`}
                      >
                        عاجل جداً ⚡
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-black text-stone-800 mb-1.5">
                    موضوع الرسالة الرئيسي
                  </label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="مثال: طلب ربط دفعة ملابس جديدة أو استفسار عن تحويل بريدي موب"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-stone-50/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-stone-800 mb-1.5">
                    تفاصيل الرسالة إلى إدارة المنصة ومكتب المؤسس <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder="اكتب رسالتك بكل وضوح وتفصيل... اذكر رقم الطلبية أو رقم حساب CCP إذا كان الأمر متعلقاً بعملية مالية أو شحنة."
                    className="w-full text-xs p-3.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-stone-50/50 resize-y"
                  />
                </div>

                {/* Submit Row */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                  <div className="flex items-center gap-2 text-[11px] text-stone-500">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>مضمونة التشفير التام وحماية المعطيات الشخصية (أمر 03-05).</span>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <a
                      href={`mailto:direction@souq-alanaqadz.com?subject=${encodeURIComponent(subject || 'رسالة من مستخدم المنصة')}&body=${encodeURIComponent(messageText + '\n\nمن: ' + senderName + ' (' + senderContact + ')')}`}
                      className="px-3.5 py-2.5 rounded-xl text-xs font-bold bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-300 flex items-center justify-center gap-1.5 transition-all w-full sm:w-auto"
                    >
                      <Mail className="w-3.5 h-3.5 text-stone-600" />
                      <span>فتح تطبيق الإيميل</span>
                    </a>

                    <button
                      type="submit"
                      disabled={isSubmittingMessage}
                      className="px-5 py-2.5 rounded-xl text-xs font-black bg-stone-900 hover:bg-stone-800 text-white flex items-center justify-center gap-2 transition-all shadow-md w-full sm:w-auto disabled:opacity-50"
                    >
                      <Send className="w-4 h-4 text-amber-400" />
                      <span>{isSubmittingMessage ? 'جارِ الإرسال...' : 'إرسال الرسالة الآن'}</span>
                    </button>
                  </div>
                </div>

              </form>

              {/* Isolated 1-to-1 Private Frame Contact for Accepted Platform Merchants ONLY */}
              <div className="bg-emerald-50/70 rounded-2xl p-5 border border-emerald-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-black text-emerald-950">
                    <Store className="w-4 h-4 text-emerald-700" />
                    <span>تواصل خاص 1-إلى-1 مع متجر مقبول في المنصة (كل تاجر في إطاره الخاص)</span>
                  </div>
                  <span className="text-[10px] font-mono font-bold bg-white text-emerald-800 px-2 py-0.5 rounded-lg border border-emerald-200">
                    PRV-FRAME-{selectedPrivateVendorId} · ترحيب بالتجار المرخصين وطنياً
                  </span>
                </div>
                <p className="text-[11px] text-emerald-900 leading-relaxed">
                  المنصة ترحب بجميع التجار المرخصين وطنياً (1,450+) وتُخصّص لكل متجر إطاره الخاص 1-إلى-1 للتواصل المباشر صوناً لخصوصيته (قانون 18-07) ومنعاً للرسائل الجماعية العشوائية.
                </p>

                {privateMerchantFeedback && (
                  <div className="p-2.5 rounded-xl bg-white border border-emerald-300 text-xs font-bold text-emerald-900">
                    ✓ {privateMerchantFeedback}
                  </div>
                )}
                {privateMerchantError && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-300 text-xs font-bold text-rose-800">
                    {privateMerchantError}
                  </div>
                )}

                <form onSubmit={handleSendAcceptedMerchantPrivateMessage} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 text-xs">
                  <select
                    value={selectedPrivateVendorId}
                    onChange={(e) => setSelectedPrivateVendorId(e.target.value)}
                    className="sm:col-span-5 px-3 py-2 rounded-xl border border-emerald-300 bg-white text-stone-900 font-bold"
                  >
                    {acceptedDirectory.map((store) => (
                      <option key={store.vendorId} value={store.vendorId}>
                        {store.storeName} ({store.wilaya}) — مقبول ✓
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    value={privateMerchantMessage}
                    onChange={(e) => setPrivateMerchantMessage(e.target.value)}
                    placeholder="اكتب رسالتك الخاصة لهذا التاجر المقبول فقط..."
                    className="sm:col-span-5 px-3 py-2 rounded-xl border border-emerald-300 bg-white text-stone-900"
                  />
                  <button
                    type="submit"
                    disabled={privateMerchantSending}
                    className="sm:col-span-2 px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-black transition-colors disabled:opacity-50"
                  >
                    {privateMerchantSending ? '...' : 'إرسال خاص'}
                  </button>
                </form>
              </div>

              {/* Direct Founder Credentials Box */}
              <div className="bg-white rounded-2xl p-4 border border-stone-200 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="flex items-center gap-2.5 p-2 rounded-xl bg-stone-50 border border-stone-100">
                  <User className="w-4 h-4 text-stone-700 shrink-0" />
                  <div>
                    <span className="block text-[10px] text-stone-500 font-bold">صفة الجهة المشغلة</span>
                    <strong className="text-stone-900">🔒 إدارة المنصة (وسيط برمجي معتمد)</strong>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 p-2 rounded-xl bg-stone-50 border border-stone-100">
                  <Mail className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div className="truncate">
                    <span className="block text-[10px] text-stone-500 font-bold">البريد الإلكتروني المباشر</span>
                    <strong className="text-emerald-700 font-mono text-[11px] truncate block">direction@souq-alanaqadz.com</strong>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 p-2 rounded-xl bg-stone-50 border border-stone-100">
                  <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                  <div>
                    <span className="block text-[10px] text-stone-500 font-bold">زمن الاستجابة المعتاد</span>
                    <strong className="text-stone-900">أقل من ساعتين (2h)</strong>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: Founder Broadcasts to ALL ("لتواصله مع الكل برسائل") */}
          {activeTab === 'broadcasts' && (
            <div className="space-y-4">
              
              <div className="bg-emerald-950 text-white rounded-2xl p-4 flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                    <Megaphone className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <h3 className="font-black text-sm text-white">البلاغات الرسمية وتعاميم إدارة المنصة لكافة المستخدمين</h3>
                    <p className="text-xs text-emerald-200 mt-0.5">
                      قناة البث العام الرسمية للوسيط البرمجي الموجهة لكل التجار، الورشات الحرفية، والمشترين في الـ 58 ولاية.
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setActiveTab('studio')}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-xs flex items-center gap-1.5 transition-all shadow-sm"
                >
                  <Radio className="w-3.5 h-3.5 text-stone-900" />
                  <span>كتابة رسالة جديدة للكل 📢</span>
                </button>
              </div>

              {/* Broadcasts List */}
              <div className="space-y-3">
                {broadcasts.map((bc) => {
                  const audienceLabel = 
                    bc.targetAudience === 'all' 
                      ? 'الكل (تجار + مشترون + حرفيون) 👥' 
                      : bc.targetAudience === 'merchants' 
                      ? 'تجار وورشات الملابس فقط 🏪' 
                      : bc.targetAudience === 'buyers' 
                      ? 'المشترون والعائلات فقط 🛍️' 
                      : 'الشركاء والناقلون 🤝';

                  const priorityBadge = 
                    bc.priority === 'urgent' 
                      ? 'bg-rose-100 text-rose-800 border-rose-300' 
                      : bc.priority === 'important' 
                      ? 'bg-amber-100 text-amber-900 border-amber-300' 
                      : 'bg-stone-100 text-stone-800 border-stone-200';

                  return (
                    <div 
                      key={bc.id}
                      className="bg-white rounded-2xl p-5 border border-stone-200 hover:border-emerald-300 transition-all shadow-xs space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-black border ${priorityBadge}`}>
                              {bc.priority === 'urgent' ? 'عاجل ورسمي ⚡' : bc.priority === 'important' ? 'تنبيه هام ⭐' : 'إشعار عام 📌'}
                            </span>
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-blue-800 border border-blue-200">
                              {audienceLabel}
                            </span>
                            <span className="text-[11px] text-stone-400 font-mono">
                              {bc.createdAt}
                            </span>
                          </div>
                          <h4 className="text-sm sm:text-base font-black text-stone-950 mt-1">
                            {bc.title}
                          </h4>
                        </div>

                        <div className="flex items-center gap-1.5 text-xs text-stone-500 font-bold bg-stone-50 px-2.5 py-1 rounded-xl border border-stone-100">
                          <Users className="w-3.5 h-3.5 text-emerald-600" />
                          <span>شوهد {bc.readCount.toLocaleString()} مرة</span>
                        </div>
                      </div>

                      <p className="text-xs sm:text-sm text-stone-700 leading-relaxed font-sans bg-stone-50/60 p-3.5 rounded-xl border border-stone-100">
                        {bc.content}
                      </p>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-stone-100 flex-wrap text-xs">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-stone-900 text-amber-400 font-black text-[10px] flex items-center justify-center">
                            DZ
                          </div>
                          <div>
                            <span className="font-extrabold text-stone-900 text-xs">{bc.senderName}</span>
                            <span className="text-[10px] text-stone-500 mr-1.5">({bc.senderRole})</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap">
                          {bc.tags.map((tag, idx) => (
                            <span key={idx} className="text-[10px] bg-stone-100 text-stone-600 px-2 py-0.5 rounded-md font-medium">
                              #{tag}
                            </span>
                          ))}
                        </div>
                      </div>

                    </div>
                  );
                })}
              </div>

            </div>
          )}

          {/* TAB 3: Founder Broadcast Studio ("لوحة بث صاحب المنصة للإرسال للكل") */}
          {activeTab === 'studio' && (
            <div className="space-y-5">
              
              {!isFounderAuthenticated ? (
                /* Authenticate / Unlock Founder Mode */
                <div className="bg-white rounded-2xl p-6 sm:p-8 border border-stone-200 shadow-sm text-center max-w-lg mx-auto space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
                    <Key className="w-7 h-7 text-amber-700" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-stone-900">تفعيل لوحة إرسال إدارة المنصة (الوسيط البرمجي المرخص)</h3>
                    <p className="text-xs text-stone-500 mt-1">
                      تتيح هذه اللوحة لإدارة المنصة صياغة وبث رسائل وتعاميم جماعية تظهر فورياً لكل التجار والمشترين عبر المنصة بموجب القانون 18-05.
                    </p>
                  </div>

                  <form onSubmit={handleVerifyFounderPin} className="space-y-3 pt-2">
                    <div className="text-start">
                      <label className="block text-xs font-bold text-stone-700 mb-1">
                        الكود الشخصي السري للمالك (إدخال كتابي مشفر)
                      </label>
                      <input
                        type="password"
                        autoComplete="off"
                        value={founderPin}
                        onChange={(e) => {
                          setFounderPin(e.target.value);
                          if (pinError) setPinError('');
                        }}
                        placeholder="أدخل الكود الشخصي السري للمالك..."
                        className="w-full text-center text-sm font-mono tracking-widest px-4 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-amber-500 bg-stone-50"
                      />
                      {pinError && (
                        <p className="text-rose-600 text-xs font-bold mt-1">
                          {pinError}
                        </p>
                      )}
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-black text-xs transition-all shadow-md"
                    >
                      تأكيد والدخول للوحة البث
                    </button>
                  </form>

                  <div className="pt-2 text-[11px] text-stone-400">
                    مخصص حصرياً لإدارة المنصة المعتمدة لبث التعاميم والتحديثات الرسمية وفق القانون 18-07.
                  </div>
                </div>
              ) : (
                /* Broadcast Composer Form */
                <div className="space-y-4">
                  
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="w-3 h-3 rounded-full bg-emerald-500 animate-ping"></span>
                      <div>
                        <h4 className="font-black text-xs text-amber-950">نمط البث الإداري مفعل: إدارة المنصة المعتمدة</h4>
                        <p className="text-[11px] text-amber-800">
                          كل رسالة ترسلها الآن ستظهر في شريط الإشعارات وفي تبويب "البلاغات والتعاميم الرسمية" لجميع زوار وتجار الجزائر فورياً.
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => setIsFounderAuthenticated(false)}
                      className="text-stone-500 hover:text-stone-800 text-xs underline font-bold"
                    >
                      قفل اللوحة
                    </button>
                  </div>

                  {broadcastSuccess && (
                    <div className="bg-emerald-50 border border-emerald-300 rounded-2xl p-4 flex items-center gap-3 animate-in fade-in">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      <span className="text-xs font-black text-emerald-950">
                        تم بث الرسالة بنجاح لكل المستخدمين والتجار المسجلين في الـ 58 ولاية!
                      </span>
                    </div>
                  )}

                  {broadcastError && (
                    <div className="bg-rose-50 border border-rose-300 rounded-2xl p-3 text-xs font-bold text-rose-800">
                      {broadcastError}
                    </div>
                  )}

                  <form onSubmit={handleSendBroadcastToAll} className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm space-y-4">
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-black text-stone-800 mb-1.5">
                          الجمهور المستهدف للرسالة <span className="text-rose-500">*</span>
                        </label>
                        <select
                          value={broadcastTarget}
                          onChange={(e) => setBroadcastTarget(e.target.value as any)}
                          className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-stone-50"
                        >
                          <option value="all">الكل (المتاجر المقبولة بالمنصة + المشترون والزوار) 👥</option>
                          <option value="merchants">المتاجر والورشات المقبولة بالمنصة فقط 🏪</option>
                          <option value="buyers">المشترون والمتسوقون فقط 🛍️</option>
                          <option value="partners">شركاء التوصيل واللوجستيك 🤝</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-black text-stone-800 mb-1.5">
                          درجة الأهمية
                        </label>
                        <select
                          value={broadcastPriority}
                          onChange={(e) => setBroadcastPriority(e.target.value as any)}
                          className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-stone-50"
                        >
                          <option value="urgent">⚡ عاجل جداً وتنبيه رسمي</option>
                          <option value="important">⭐ هام وموصى بقراءته</option>
                          <option value="normal">📌 إشعار عام وتحديث دوري</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-black text-stone-800 mb-1.5">
                        عنوان التعميم / الرسالة الجماعية <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={broadcastTitle}
                        onChange={(e) => setBroadcastTitle(e.target.value)}
                        placeholder="مثال: إعلان رسمي بشأن تخفيض عمولة الجملة وتحديث خوارزمية التوصيل"
                        className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-stone-50"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-black text-stone-800 mb-1.5">
                        نص الرسالة والتعميم الموجه للكل <span className="text-rose-500">*</span>
                      </label>
                      <textarea
                        required
                        rows={5}
                        value={broadcastContent}
                        onChange={(e) => setBroadcastContent(e.target.value)}
                        placeholder="اكتب التوجيهات، القوانين، الإعلانات أو العروض التي تريد إيصالها لجميع زوار المنصة وتجارها..."
                        className="w-full text-xs p-3.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-stone-50 resize-y"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-black text-stone-800 mb-1.5">
                        الكلمات المفتاحية والوسوم (مفصولة بفاصلة)
                      </label>
                      <input
                        type="text"
                        value={broadcastTags}
                        onChange={(e) => setBroadcastTags(e.target.value)}
                        placeholder="بريدي موب, قانون 18-05, تخفيضات, تنبيه عاجل"
                        className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-stone-50"
                      />
                    </div>

                    <div className="pt-2 flex items-center justify-between">
                      <div className="text-[11px] text-stone-500">
                        المرسل المعتمد: <strong>إدارة المنصة المعتمدة</strong> (الوسيط البرمجي المرخص 🇩🇿)
                      </div>

                      <button
                        type="submit"
                        disabled={isBroadcasting}
                        className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center gap-2 transition-all shadow-md disabled:opacity-50"
                      >
                        <Megaphone className="w-4 h-4" />
                        <span>{isBroadcasting ? 'جارِ البث للجميع...' : 'بث الرسالة للكل الآن 📢'}</span>
                      </button>
                    </div>

                  </form>

                </div>
              )}

            </div>
          )}

          {/* TAB 4: My Sent Tickets and Replies */}
          {activeTab === 'my-tickets' && (
            <div className="space-y-4">
              
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-stone-900">سجل رسائلك إلى إدارة المنصة والمؤسس</h3>
                  <p className="text-xs text-stone-500">
                    يمكنك متابعة حالة تذاكرك وردود إدارة المنصة المعتمدة على استفساراتك.
                  </p>
                </div>

                <button
                  onClick={() => setActiveTab('direct')}
                  className="px-3 py-1.5 rounded-xl bg-stone-900 text-white text-xs font-bold hover:bg-stone-800 flex items-center gap-1.5"
                >
                  <Send className="w-3 h-3 text-amber-400" />
                  <span>رسالة جديدة</span>
                </button>
              </div>

              {myMessages.length === 0 ? (
                <div className="bg-white rounded-2xl p-8 border border-stone-200 text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-stone-100 text-stone-400 flex items-center justify-center mx-auto">
                    <MessageSquare className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-black text-stone-700">لا توجد رسائل سابقة مرسلة من هذا المتصفح</h4>
                  <p className="text-xs text-stone-500 max-w-sm mx-auto">
                    اضغط على "أرسل رسالة لصاحب المنصة" لطرح أي سؤال حول التجارة، الأسعار، بريدي موب أو ربط السلع.
                  </p>
                  <button
                    onClick={() => setActiveTab('direct')}
                    className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-black text-xs hover:bg-emerald-700 transition-all inline-flex items-center gap-1.5"
                  >
                    <span>كتابة رسالة أولى الآن</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {myMessages.map((msg) => (
                    <div key={msg.id} className="bg-white rounded-2xl p-4 border border-stone-200 shadow-xs space-y-3">
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-black text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                              #{msg.id}
                            </span>
                            <span className="text-xs font-black text-stone-900">
                              {msg.subject}
                            </span>
                          </div>
                          <span className="text-[11px] text-stone-400 mt-1 block">
                            تاريخ الإرسال: {msg.createdAt} · بواسطة {msg.senderName} ({maskAlgerianPhonePublic(msg.senderContact)})
                          </span>
                        </div>

                        <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-900 border border-emerald-200 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>مسجلة ومستلمة ✅</span>
                        </span>
                      </div>

                      <div className="bg-stone-50 p-3 rounded-xl border border-stone-100 text-xs text-stone-700 leading-relaxed">
                        <strong className="block text-stone-900 mb-1">نص رسالتك:</strong>
                        {msg.message}
                      </div>

                      {msg.reply && (
                        <div className="bg-emerald-50/70 p-3.5 rounded-xl border border-emerald-200 text-xs space-y-1">
                          <div className="flex items-center gap-1.5 text-emerald-950 font-black">
                            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                            <span>رد وتأكيد من إدارة المنصة ومكتب المؤسس:</span>
                          </div>
                          <p className="text-emerald-900 leading-relaxed">
                            {msg.reply}
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-white border-t border-stone-200 flex flex-wrap items-center justify-between gap-3 text-xs text-stone-600 shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>المنصة تخضع لأحكام القانون الجزائري 18-05 لحماية المستهلك والتجارة الإلكترونية.</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold transition-colors"
            >
              إغلاق النافذة
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
