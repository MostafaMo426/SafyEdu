'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  LifeBuoy,
  Search,
  Filter,
  Megaphone,
  Send,
  User,
  Phone,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Sparkles,
  Paperclip,
  CheckCheck,
  Building,
  GraduationCap,
  Bus,
  WalletCards,
  Stethoscope,
  X,
  Radio,
  Bell,
  ArrowRight,
  ShieldCheck,
  CornerDownLeft,
} from 'lucide-react';
import {
  SupportTicket,
  TicketCategory,
  TicketStatus,
  TicketPriority,
  TicketMessage,
  Announcement,
  AnnouncementTarget,
  Department,
} from '@/lib/types';

// ── Initial Seeded Tickets ────────────────────────────────────────────────────
const INITIAL_TICKETS: SupportTicket[] = [
  {
    id: 'tkt-101',
    ticketNumber: 'TK-4821',
    parentName: 'أحمد حسن مصطفى',
    parentPhone: '01012345678',
    studentName: 'يوسف أحمد حسن',
    studentClass: '10A-IGCSE',
    category: 'TRANSPORT',
    subject: 'تأخر الحافلة رقم ٤ عن موعد محطة شارع التسعين صباح اليوم',
    description: 'الحافلة المدرسية تأخرت اليوم قرابة ٢٥ دقيقة عن المحطة المعتادة دون إشعار مسبق، يرجى إفادتنا بسبب التأخير وموقف السائق.',
    status: 'OPEN',
    priority: 'HIGH',
    assignedDepartment: 'غرفة عمليات النقل والأسطول',
    assignedAgent: 'أ. طارق عبد الرحمن',
    createdAt: '2026-09-22T07:45:00Z',
    lastUpdatedAt: '2026-09-22T08:10:00Z',
    unreadCount: 1,
    messages: [
      {
        id: 'msg-1',
        senderName: 'أحمد حسن مصطفى',
        senderRole: 'PARENT',
        content: 'السلام عليكم، الحافلة رقم ٤ تأخرت اليوم قرابة ٢٥ دقيقة عن محطة شارع التسعين، ولم نتلقَ أي إشعار مباشر في التطبيق. هل هناك عطل فني؟',
        timestamp: '2026-09-22T07:45:00Z',
      },
      {
        id: 'msg-2',
        senderName: 'طارق عبد الرحمن (مشرف النقل)',
        senderRole: 'ADMIN',
        content: 'وعليكم السلام ورحمة الله أستاذ أحمد. تم مراجعة تتبع الـ GPS للحافلة وتبين وجود كثافات مرورية غير معتادة عند مخرج الدائري، والسائق وصل للمدرسة بسلام مع كافة الطلاب. نعتذر عن عدم وصول التنبيه التلقائي وسنقوم بجدولة إشعار مسبق غداً.',
        timestamp: '2026-09-22T08:10:00Z',
      },
      {
        id: 'msg-3',
        senderName: 'أحمد حسن مصطفى',
        senderRole: 'PARENT',
        content: 'شكراً جزيلاً لسرعة الاستجابة والمتابعة، يرجى التأكيد على السائق التزام المسار البديل في حال تكرار الزحام.',
        timestamp: '2026-09-22T08:22:00Z',
      },
    ],
  },
  {
    id: 'tkt-102',
    ticketNumber: 'TK-4822',
    parentName: 'د. منى الشناوي',
    parentPhone: '01198765432',
    studentName: 'سارة هشام المصري',
    studentClass: '11B-AMERICAN',
    category: 'ACADEMIC',
    subject: 'طلب مراجعة درجات اختبار الكيمياء النصفي (AP Chemistry)',
    description: 'ابنتي سارة ترغب في مراجعة نموذج إجابة السؤال الرابع في اختبار الكيمياء النصفي، حيث يوجد لبس في حساب الدرجة الجزئية.',
    status: 'WAITING_ON_PARENT',
    priority: 'MEDIUM',
    assignedDepartment: 'قسم العلوم والدراسات الأمريكية',
    assignedAgent: 'د. هشام المصري',
    createdAt: '2026-09-21T13:10:00Z',
    lastUpdatedAt: '2026-09-22T09:00:00Z',
    messages: [
      {
        id: 'msg-4',
        senderName: 'د. منى الشناوي',
        senderRole: 'PARENT',
        content: 'مرحباً، بعد استلام كشف الدرجات الإلكتروني لسارة، لاحظنا خصم ٤ درجات في المسألة الكيميائية، نرجو التكرم بالسماح لها بمراجعة ورقة الإجابة مع مدرس المادة.',
        timestamp: '2026-09-21T13:10:00Z',
      },
      {
        id: 'msg-5',
        senderName: 'مكتب الشؤون الأكاديمية',
        senderRole: 'ADMIN',
        content: 'أهلاً بحضرتك د. منى. تم التنسيق مع أستاذ الكيمياء وحدد موعداً غداً الأربعاء في حصة الإرشاد الأكاديمي (الساعة ١١:٣٠ صباحاً). هل يناسب هذا الموعد الطالبة؟',
        timestamp: '2026-09-22T09:00:00Z',
      },
    ],
  },
  {
    id: 'tkt-103',
    ticketNumber: 'TK-4819',
    parentName: 'المهندس كريم الشريف',
    parentPhone: '01234567890',
    studentName: 'عمر خالد رضا',
    studentClass: '10B-AMERICAN',
    category: 'FINANCE',
    subject: 'فشل شحن المحفظة الرقمية عبر خدمة فوري (Fawry)',
    description: 'تم دفع مبلغ ٥٠٠ جنيه عبر رقم الدفع المرجعي لفوري ولم يظهر الرصيد في محفظة الطالب حتى الآن.',
    status: 'OPEN',
    priority: 'HIGH',
    assignedDepartment: 'إدارة الحسابات والخزينة',
    assignedAgent: 'أ. مروان القاضي',
    createdAt: '2026-09-22T09:15:00Z',
    lastUpdatedAt: '2026-09-22T09:15:00Z',
    unreadCount: 1,
    messages: [
      {
        id: 'msg-6',
        senderName: 'المهندس كريم الشريف',
        senderRole: 'PARENT',
        content: 'سددت ٥٠٠ جنيه بمحفظة الطالب في كشك فوري برقم مرجعي FWR-4412901 ولكن الإشعار لم يصل والتطبيق يظهر رصيد ١٠ جنيهات فقط. يرجى المراجعة.',
        timestamp: '2026-09-22T09:15:00Z',
      },
    ],
  },
  {
    id: 'tkt-104',
    ticketNumber: 'TK-4810',
    parentName: 'أ. سامي فهمي إبراهيم',
    parentPhone: '01065432198',
    studentName: 'نورا سامي إبراهيم',
    studentClass: '9C-NATIONAL',
    category: 'CLINIC',
    subject: 'تحديث تقرير الحساسية الغذائية والقيود الصحية',
    description: 'يرجى تسجيل حساسية الطالبة من الفول السوداني في نظام المقصف المدرسي لمنع صرف أي أطعمة مسببة للحساسية.',
    status: 'RESOLVED',
    priority: 'LOW',
    assignedDepartment: 'العيادة المدرسية والمقصف',
    assignedAgent: 'د. ريهام العادلي',
    createdAt: '2026-09-20T10:00:00Z',
    lastUpdatedAt: '2026-09-21T15:30:00Z',
    messages: [
      {
        id: 'msg-7',
        senderName: 'أ. سامي فهمي إبراهيم',
        senderRole: 'PARENT',
        content: 'نحيطكم علماً بأن الطالبة نورا تم تشخيصها حديثاً بحساسية المكسرات، نرجو حظر شرائها لأي حلوى تحتوي مكسرات من المقصف.',
        timestamp: '2026-09-20T10:00:00Z',
      },
      {
        id: 'msg-8',
        senderName: 'العيادة المدرسية (د. ريهام)',
        senderRole: 'ADMIN',
        content: 'تم تفعيل القيد الصحي على سوار الطالبة الـ NFC في نظام المقصف مباشرة، وسيتم رفض أي صنف يحتوي مكسرات تلقائياً عند الدفع.',
        timestamp: '2026-09-21T15:30:00Z',
      },
    ],
  },
  {
    id: 'tkt-105',
    ticketNumber: 'TK-4805',
    parentName: 'د. شريف الباز',
    parentPhone: '01511223344',
    studentName: 'ريا محمود شاهين',
    studentClass: '11A-IGCSE',
    category: 'GENERAL',
    subject: 'طلب استخراج بيان قيد رسمي موجه لسفارة المملكة المتحدة',
    description: 'نحتاج لشهادة إثبات قيد للعام الدراسي الحالي ٢٠٢٦-٢٠٢٧ لتقديمها مع أوراق تجديد التأشيرة الدراسية.',
    status: 'RESOLVED',
    priority: 'LOW',
    assignedDepartment: 'شؤون الطلاب والتسجيل',
    assignedAgent: 'أ. دينا خليل',
    createdAt: '2026-09-19T11:20:00Z',
    lastUpdatedAt: '2026-09-20T14:00:00Z',
    messages: [
      {
        id: 'msg-9',
        senderName: 'د. شريف الباز',
        senderRole: 'PARENT',
        content: 'برجاء تجهيز بيان قيد باللغة الإنجليزية مختوم بختم النسر والمدرسة لتقديمه للسفارة البريطانية.',
        timestamp: '2026-09-19T11:20:00Z',
      },
      {
        id: 'msg-10',
        senderName: 'شؤون الطلاب والتسجيل',
        senderRole: 'ADMIN',
        content: 'الشهادة جاهزة للاستلام من قسم الاستقبال بمبنى الإدارة الرئيسي في أي وقت خلال ساعات العمل الرسمية.',
        timestamp: '2026-09-20T14:00:00Z',
      },
    ],
  },
];

// ── Visual Badges and Helpers ──────────────────────────────────────────────────
const categoryConfig: Record<TicketCategory, { label: string; icon: React.ComponentType<{ className?: string }>; color: string }> = {
  TRANSPORT: { label: 'حافلات ونقل', icon: Bus, color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  ACADEMIC:  { label: 'شؤون أكاديمية', icon: GraduationCap, color: 'bg-purple-50 text-purple-700 border-purple-200' },
  FINANCE:   { label: 'مالية ومقصف', icon: WalletCards, color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  CLINIC:    { label: 'عيادة وصحة', icon: Stethoscope, color: 'bg-rose-50 text-rose-700 border-rose-200' },
  GENERAL:   { label: 'عام واستعلامات', icon: Building, color: 'bg-brand-slate-100 text-brand-slate-700 border-brand-slate-300' },
};

const statusConfig: Record<TicketStatus, { label: string; badgeClass: string; dotClass: string }> = {
  OPEN: {
    label: 'مفتوحة (بانتظار الرد)',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    dotClass: 'bg-amber-500',
  },
  WAITING_ON_PARENT: {
    label: 'بانتظار رد ولي الأمر',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    dotClass: 'bg-blue-500',
  },
  RESOLVED: {
    label: 'تم الحل والإغلاق',
    badgeClass: 'bg-brand-emerald-50 text-brand-emerald-700 border-brand-emerald-200',
    dotClass: 'bg-brand-emerald-500',
  },
};

const priorityConfig: Record<TicketPriority, { label: string; className: string }> = {
  HIGH:   { label: 'عاجل جداً', className: 'bg-rose-100 text-rose-800 border-rose-200' },
  MEDIUM: { label: 'متوسط', className: 'bg-amber-100 text-amber-800 border-amber-200' },
  LOW:    { label: 'عادي', className: 'bg-brand-slate-100 text-brand-slate-700 border-brand-slate-200' },
};

// ── Canned Quick Responses ────────────────────────────────────────────────────
const CANNED_RESPONSES = [
  'تم إحالة الشكوى لمدير الحركة وسائق الحافلة وجاري المتابعة فوراً.',
  'تم التدقيق في درجات الطالب وإخطار رئيس القسم الأكاديمي لمراجعة ورقة الاختبار.',
  'تم مراجعة سجلات المقصف والشحن المالي، والرصيد محدّث بنجاح على بطاقة الطالب.',
  'تم تسجيل التوجيه الطبي على نظام العيادة وإخطار طاقم الإشراف.',
  'نرجو تزويدنا برقم الإيصال أو تفاصيل المعاملة المصرفية لنتمكن من المتابعة الدقيقة.',
];

export default function SupportInboxPage() {
  const [tickets, setTickets] = useState<SupportTicket[]>(INITIAL_TICKETS);
  const [selectedTicketId, setSelectedTicketId] = useState<string>('tkt-101');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<TicketCategory | 'ALL'>('ALL');
  const [replyText, setReplyText] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);

  // ── Announcement Modal State ────────────────────────────────────────────────
  const [isAnnouncementOpen, setIsAnnouncementOpen] = useState(false);
  const [announcementTitle, setAnnouncementTitle] = useState('');
  const [announcementBody, setAnnouncementBody] = useState('');
  const [announcementTarget, setAnnouncementTarget] = useState<AnnouncementTarget>('school_wide');
  const [announcementDept, setAnnouncementDept] = useState<Department | 'FLEET' | 'ALL'>('ALL');
  const [announcementPriority, setAnnouncementPriority] = useState<'NORMAL' | 'URGENT'>('NORMAL');
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [broadcastResult, setBroadcastResult] = useState<{ count: number; channel: string } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Active selected ticket
  const selectedTicket = tickets.find((t) => t.id === selectedTicketId) || tickets[0];

  // Auto-scroll on ticket selection or message addition
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedTicketId, selectedTicket?.messages.length]);

  // ── Send Message Handler ────────────────────────────────────────────────────
  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedTicket) return;

    const newMsg: TicketMessage = {
      id: `msg-${Date.now()}`,
      senderName: isInternalNote ? 'ملاحظة إدارية داخلية (مشرف)' : 'إدارة مدرسة صفي الدولية',
      senderRole: isInternalNote ? 'SUPPORT_AGENT' : 'ADMIN',
      content: replyText.trim(),
      timestamp: new Date().toISOString(),
      isInternalNote: isInternalNote,
    };

    setTickets((prev) =>
      prev.map((t) => {
        if (t.id === selectedTicket.id) {
          return {
            ...t,
            lastUpdatedAt: new Date().toISOString(),
            status: isInternalNote ? t.status : 'WAITING_ON_PARENT',
            messages: [...t.messages, newMsg],
          };
        }
        return t;
      })
    );

    setReplyText('');
  };

  // ── Status Change Handler ───────────────────────────────────────────────────
  const handleStatusChange = (newStatus: TicketStatus) => {
    if (!selectedTicket) return;
    setTickets((prev) =>
      prev.map((t) => (t.id === selectedTicket.id ? { ...t, status: newStatus } : t))
    );
  };

  // ── Dispatch Announcement via Redis Pub/Sub ─────────────────────────────────
  const handleBroadcastAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!announcementTitle.trim() || !announcementBody.trim()) return;

    setIsBroadcasting(true);
    setTimeout(() => {
      setIsBroadcasting(false);
      const recipientCount = announcementTarget === 'school_wide' ? 1482 : 438;
      setBroadcastResult({
        count: recipientCount,
        channel:
          announcementTarget === 'school_wide'
            ? 'redis:channel:push:all-tenants'
            : `redis:channel:push:dept-${announcementDept.toLowerCase()}`,
      });
      setTimeout(() => {
        setIsAnnouncementOpen(false);
        setBroadcastResult(null);
        setAnnouncementTitle('');
        setAnnouncementBody('');
      }, 2500);
    }, 1200);
  };

  // ── Filtering Tickets ───────────────────────────────────────────────────────
  const filteredTickets = tickets.filter((ticket) => {
    const matchesCategory = selectedCategory === 'ALL' || ticket.category === selectedCategory;
    const matchesSearch =
      ticket.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ticket.parentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ticket.ticketNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ticket.subject.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Group by status
  const openTickets = filteredTickets.filter((t) => t.status === 'OPEN');
  const waitingTickets = filteredTickets.filter((t) => t.status === 'WAITING_ON_PARENT');
  const resolvedTickets = filteredTickets.filter((t) => t.status === 'RESOLVED');

  return (
    <div className="flex flex-col h-[calc(100vh-4.1rem)] overflow-hidden bg-brand-slate-50">
      {/* ── Top Bar ──────────────────────────────────────────────────────────── */}
      <div className="bg-white border-b border-brand-slate-200 px-6 py-3.5 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-emerald-600 text-white flex items-center justify-center shadow-md shadow-brand-emerald-950/20">
            <LifeBuoy className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-brand-slate-900 tracking-tight">
                مركز اتصالات ودعم أولياء الأمور
              </h1>
              <span className="text-[10px] font-bold bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full border border-amber-200">
                بديل مجموعات واتساب (WhatsApp Replacement)
              </span>
            </div>
            <p className="text-xs text-brand-slate-500">
              قنوات تواصل مهنية موجهة وموثقة للأقسام الأكاديمية واللوجستية والمالية مع أولياء الأمور
            </p>
          </div>
        </div>

        {/* Action: New Announcement Broadcaster Button */}
        <button
          onClick={() => setIsAnnouncementOpen(true)}
          className="px-4 py-2 bg-brand-emerald-600 hover:bg-brand-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-brand-emerald-950/20 flex items-center gap-2 group"
        >
          <Megaphone className="w-4 h-4 transition-transform group-hover:scale-110" />
          <span>بث إشعار عام فوري (New Announcement)</span>
        </button>
      </div>

      {/* ── Split-Pane Main Content ──────────────────────────────────────────── */}
      <div className="flex-1 flex overflow-hidden">
        {/* ── Left Panel: Tickets List (Width: 420px) ────────────────────────── */}
        <div className="w-[420px] bg-white border-e border-brand-slate-200 flex flex-col shrink-0 overflow-hidden">
          {/* Search & Category Filter Controls */}
          <div className="p-3.5 border-b border-brand-slate-200 space-y-2.5 bg-brand-slate-50/50">
            {/* Search Box */}
            <div className="relative">
              <Search className="w-4 h-4 text-brand-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="بحث برقم التذكرة، الطالب أو الموضوع..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full ps-9 pe-3 py-1.5 text-xs rounded-xl border border-brand-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-emerald-500/20 focus:border-brand-emerald-500 bg-white"
              />
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-none text-[11px]">
              <button
                onClick={() => setSelectedCategory('ALL')}
                className={`px-2.5 py-1 rounded-lg font-bold shrink-0 transition-all ${
                  selectedCategory === 'ALL'
                    ? 'bg-brand-slate-900 text-white shadow-sm'
                    : 'bg-brand-slate-100 text-brand-slate-600 hover:bg-brand-slate-200'
                }`}
              >
                الكل ({tickets.length})
              </button>
              {(['TRANSPORT', 'ACADEMIC', 'FINANCE', 'CLINIC'] as TicketCategory[]).map((cat) => {
                const config = categoryConfig[cat];
                const count = tickets.filter((t) => t.category === cat).length;
                return (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-2.5 py-1 rounded-lg font-bold shrink-0 transition-all ${
                      selectedCategory === cat
                        ? 'bg-brand-emerald-600 text-white shadow-sm'
                        : 'bg-brand-slate-100 text-brand-slate-600 hover:bg-brand-slate-200'
                    }`}
                  >
                    {config.label} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Grouped Tickets Scroll Container */}
          <div className="flex-1 overflow-y-auto divide-y divide-brand-slate-100">
            {/* Section 1: OPEN Tickets */}
            <div className="p-2">
              <div className="px-2 py-1.5 flex items-center justify-between text-xs font-bold text-amber-800">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                  <span>تذاكر جديدة ومفتوحة (OPEN)</span>
                </div>
                <span className="text-[10px] font-numeric px-2 py-0.2 rounded-full bg-amber-100 text-amber-800">
                  {openTickets.length}
                </span>
              </div>

              <div className="space-y-1.5 mt-1">
                {openTickets.map((ticket) => renderTicketCard(ticket))}
                {openTickets.length === 0 && (
                  <p className="text-[11px] text-brand-slate-400 text-center py-2">لا توجد تذاكر مفتوحة حالياً</p>
                )}
              </div>
            </div>

            {/* Section 2: WAITING ON PARENT Tickets */}
            <div className="p-2">
              <div className="px-2 py-1.5 flex items-center justify-between text-xs font-bold text-blue-800">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-blue-500" />
                  <span>بانتظار رد ولي الأمر (WAITING)</span>
                </div>
                <span className="text-[10px] font-numeric px-2 py-0.2 rounded-full bg-blue-100 text-blue-800">
                  {waitingTickets.length}
                </span>
              </div>

              <div className="space-y-1.5 mt-1">
                {waitingTickets.map((ticket) => renderTicketCard(ticket))}
                {waitingTickets.length === 0 && (
                  <p className="text-[11px] text-brand-slate-400 text-center py-2">لا توجد تذاكر بانتظار ولي الأمر</p>
                )}
              </div>
            </div>

            {/* Section 3: RESOLVED Tickets */}
            <div className="p-2">
              <div className="px-2 py-1.5 flex items-center justify-between text-xs font-bold text-brand-slate-500">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-brand-emerald-600" />
                  <span>التذاكر المحلولة والمغلقة (RESOLVED)</span>
                </div>
                <span className="text-[10px] font-numeric px-2 py-0.2 rounded-full bg-brand-slate-100 text-brand-slate-600">
                  {resolvedTickets.length}
                </span>
              </div>

              <div className="space-y-1.5 mt-1">
                {resolvedTickets.map((ticket) => renderTicketCard(ticket))}
                {resolvedTickets.length === 0 && (
                  <p className="text-[11px] text-brand-slate-400 text-center py-2">لا توجد تذاكر مغلقة</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ── Right Panel: Threaded Conversation & Composer ──────────────────── */}
        <div className="flex-1 flex flex-col min-w-0 bg-brand-slate-50 overflow-hidden">
          {selectedTicket ? (
            <>
              {/* Ticket Header & Status Switcher */}
              <div className="bg-white border-b border-brand-slate-200 p-4 shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
                {/* Left Ticket Info */}
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-xl bg-brand-slate-100 border border-brand-slate-200 text-brand-slate-700 flex items-center justify-center font-bold text-base shrink-0">
                    {selectedTicket.studentName.charAt(0)}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-bold text-brand-slate-900">
                        {selectedTicket.studentName}
                      </h2>
                      <span className="text-[10px] font-bold font-numeric px-2 py-0.5 rounded bg-brand-slate-100 text-brand-slate-700 border border-brand-slate-200">
                        {selectedTicket.studentClass}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                          categoryConfig[selectedTicket.category].color
                        }`}
                      >
                        {categoryConfig[selectedTicket.category].label}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                          priorityConfig[selectedTicket.priority].className
                        }`}
                      >
                        {priorityConfig[selectedTicket.priority].label}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-brand-slate-500 mt-1">
                      <span>ولي الأمر: {selectedTicket.parentName}</span>
                      <span>•</span>
                      <span className="font-numeric dir-ltr flex items-center gap-1">
                        <Phone className="w-3 h-3 text-brand-slate-400" />
                        {selectedTicket.parentPhone}
                      </span>
                      <span>•</span>
                      <span className="font-numeric">رقم التذكرة: {selectedTicket.ticketNumber}</span>
                    </div>
                  </div>
                </div>

                {/* Right Status Controller */}
                <div className="flex items-center gap-3 self-end md:self-auto">
                  <div className="text-end">
                    <span className="text-[10px] text-brand-slate-400 block">حالة التذكرة الحالية</span>
                    <select
                      value={selectedTicket.status}
                      onChange={(e) => handleStatusChange(e.target.value as TicketStatus)}
                      className="text-xs font-bold px-3 py-1.5 rounded-xl border border-brand-slate-300 bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-emerald-500/20"
                    >
                      <option value="OPEN">مفتوحة (OPEN)</option>
                      <option value="WAITING_ON_PARENT">بانتظار رد ولي الأمر (WAITING)</option>
                      <option value="RESOLVED">تم الحل والإغلاق (RESOLVED)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Threaded Message History */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                {/* Original Inquiry Card */}
                <div className="bg-brand-slate-100/90 border border-brand-slate-200 rounded-2xl p-4 text-xs space-y-1.5 shadow-inner">
                  <div className="flex items-center justify-between text-brand-slate-600 font-bold">
                    <span className="flex items-center gap-1.5 text-brand-slate-800">
                      <User className="w-3.5 h-3.5 text-brand-emerald-600" />
                      موضوع التذكرة الأساسي من ولي الأمر:
                    </span>
                    <span className="font-numeric text-[11px] text-brand-slate-400">
                      {new Date(selectedTicket.createdAt).toLocaleTimeString('ar-EG', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <h3 className="font-bold text-brand-slate-900 text-sm">{selectedTicket.subject}</h3>
                  <p className="text-brand-slate-700 leading-relaxed">{selectedTicket.description}</p>
                </div>

                {/* Messages Bubbles */}
                {selectedTicket.messages.map((msg) => {
                  const isParent = msg.senderRole === 'PARENT';
                  const isNote = msg.isInternalNote;

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        isNote
                          ? 'items-center my-2'
                          : isParent
                          ? 'items-start'
                          : 'items-end'
                      }`}
                    >
                      {/* Internal Note Variant */}
                      {isNote ? (
                        <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-3 text-xs max-w-xl shadow-sm text-center">
                          <span className="font-bold block text-[11px] text-amber-700 mb-0.5">
                            🔒 {msg.senderName} • ملاحظة داخلية خاصة بالمشرفين
                          </span>
                          <p>{msg.content}</p>
                          <span className="text-[10px] text-amber-600 font-numeric mt-1 block">
                            {new Date(msg.timestamp).toLocaleTimeString('ar-EG', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      ) : (
                        /* Standard Chat Bubble */
                        <div
                          className={`max-w-xl rounded-2xl p-4 shadow-sm space-y-1.5 ${
                            isParent
                              ? 'bg-white border border-brand-slate-200 text-brand-slate-800 rounded-ts-none'
                              : 'bg-brand-slate-900 text-white rounded-te-none'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-4 text-[11px]">
                            <span
                              className={`font-bold ${
                                isParent ? 'text-brand-emerald-700' : 'text-brand-emerald-400'
                              }`}
                            >
                              {msg.senderName}
                            </span>
                            <span
                              className={`font-numeric text-[10px] ${
                                isParent ? 'text-brand-slate-400' : 'text-brand-slate-400'
                              }`}
                            >
                              {new Date(msg.timestamp).toLocaleTimeString('ar-EG', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>

                          <p className="text-xs leading-relaxed whitespace-pre-wrap">{msg.content}</p>

                          {!isParent && (
                            <div className="flex justify-end pt-1">
                              <CheckCheck className="w-3.5 h-3.5 text-brand-emerald-400" />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Reply Composer Bar */}
              <div className="bg-white border-t border-brand-slate-200 p-4 space-y-3 shrink-0">
                {/* Composer Mode & Canned Responses Dropdown */}
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsInternalNote(false)}
                      className={`px-3 py-1 rounded-lg font-bold transition-all ${
                        !isInternalNote
                          ? 'bg-brand-emerald-50 text-brand-emerald-700 border border-brand-emerald-200'
                          : 'text-brand-slate-500 hover:text-brand-slate-800'
                      }`}
                    >
                      رد رسمي لولي الأمر
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsInternalNote(true)}
                      className={`px-3 py-1 rounded-lg font-bold transition-all ${
                        isInternalNote
                          ? 'bg-amber-100 text-amber-800 border border-amber-300'
                          : 'text-brand-slate-500 hover:text-brand-slate-800'
                      }`}
                    >
                      🔒 ملاحظة داخلية للإدارة فقط
                    </button>
                  </div>

                  {/* Canned Quick Responses */}
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-brand-emerald-600" />
                    <select
                      onChange={(e) => {
                        if (e.target.value) setReplyText((prev) => (prev ? prev + ' ' + e.target.value : e.target.value));
                      }}
                      defaultValue=""
                      className="text-xs text-brand-slate-600 bg-brand-slate-50 border border-brand-slate-200 rounded-lg px-2 py-1 focus:outline-none"
                    >
                      <option value="" disabled>
                        إدراج رد معتمد مسبقاً (Canned Response)...
                      </option>
                      {CANNED_RESPONSES.map((resp, i) => (
                        <option key={i} value={resp}>
                          {resp.slice(0, 48)}...
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Textarea Form */}
                <form onSubmit={handleSendMessage} className="relative">
                  <textarea
                    rows={3}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={
                      isInternalNote
                        ? 'اكتب ملاحظة داخلية لفريق العمل لا تظهر لولي الأمر...'
                        : 'اكتب الرد الرسمي لولي الأمر هنا... (اضغط Enter للإرسال)'
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage(e);
                      }
                    }}
                    className={`w-full p-3 pe-12 text-xs rounded-xl border focus:outline-none resize-none transition-all ${
                      isInternalNote
                        ? 'bg-amber-50/40 border-amber-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20'
                        : 'bg-brand-slate-50 border-brand-slate-200 focus:border-brand-emerald-500 focus:ring-2 focus:ring-brand-emerald-500/20'
                    }`}
                  />

                  <div className="absolute end-3 bottom-3 flex items-center gap-2">
                    <button
                      type="submit"
                      disabled={!replyText.trim()}
                      className={`p-2 rounded-xl text-white shadow-sm transition-all disabled:opacity-40 ${
                        isInternalNote
                          ? 'bg-amber-600 hover:bg-amber-500'
                          : 'bg-brand-emerald-600 hover:bg-brand-emerald-500'
                      }`}
                    >
                      <Send className="w-4 h-4 rtl:-scale-x-100" />
                    </button>
                  </div>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-brand-slate-400">
              <LifeBuoy className="w-12 h-12 text-brand-slate-300 mb-2" />
              <p className="text-sm font-bold text-brand-slate-600">اختر تذكرة من القائمة لعرض المحادثة</p>
            </div>
          )}
        </div>
      </div>

      {/* ── Announcement Broadcaster Modal ───────────────────────────────────── */}
      {isAnnouncementOpen && (
        <div className="fixed inset-0 bg-brand-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden border border-brand-slate-200 animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="p-5 border-b border-brand-slate-200 flex items-center justify-between bg-gradient-to-r from-brand-slate-900 to-brand-slate-800 text-white">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-emerald-600 flex items-center justify-center text-white shadow-md">
                  <Megaphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold">بث إشعار عام فوري (Redis Broadcaster)</h3>
                  <p className="text-[11px] text-brand-slate-300">
                    إرسال إشعارات جماعية لحظية لكافة أولياء الأمور عبر خادم Redis Pub/Sub
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsAnnouncementOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleBroadcastAnnouncement} className="p-6 space-y-4">
              {/* Broadcast Target Radios */}
              <div>
                <label className="block text-xs font-bold text-brand-slate-800 mb-2">
                  نطاق الاستهداف والمستلمين
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label
                    className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-all ${
                      announcementTarget === 'school_wide'
                        ? 'border-brand-emerald-500 bg-brand-emerald-50/30 ring-2 ring-brand-emerald-500/20'
                        : 'border-brand-slate-200 hover:border-brand-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="announcementTarget"
                      checked={announcementTarget === 'school_wide'}
                      onChange={() => setAnnouncementTarget('school_wide')}
                      className="mt-0.5 text-brand-emerald-600 focus:ring-brand-emerald-500"
                    />
                    <div>
                      <span className="text-xs font-bold text-brand-slate-900 block">
                        إشعار مدرسي شامل (school_wide)
                      </span>
                      <span className="text-[11px] text-brand-slate-500">
                        كافة أولياء الأمور والطلاب المقيدين (١,٤٨٢ مستلم)
                      </span>
                    </div>
                  </label>

                  <label
                    className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-all ${
                      announcementTarget === 'department_specific'
                        ? 'border-brand-emerald-500 bg-brand-emerald-50/30 ring-2 ring-brand-emerald-500/20'
                        : 'border-brand-slate-200 hover:border-brand-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="announcementTarget"
                      checked={announcementTarget === 'department_specific'}
                      onChange={() => setAnnouncementTarget('department_specific')}
                      className="mt-0.5 text-brand-emerald-600 focus:ring-brand-emerald-500"
                    />
                    <div>
                      <span className="text-xs font-bold text-brand-slate-900 block">
                        موجه لقسم معين (department_specific)
                      </span>
                      <span className="text-[11px] text-brand-slate-500">
                        تحديد مسار أكاديمي أو خطوط الحافلات فقط
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Department Selector (Conditional) */}
              {announcementTarget === 'department_specific' && (
                <div>
                  <label className="block text-xs font-bold text-brand-slate-700 mb-1">
                    اختر القسم المستهدف
                  </label>
                  <select
                    value={announcementDept}
                    onChange={(e) => setAnnouncementDept(e.target.value as Department | 'FLEET' | 'ALL')}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-brand-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-emerald-500/20 focus:border-brand-emerald-500 bg-white"
                  >
                    <option value="IGCSE">قسم الشهادة البريطانية (IGCSE)</option>
                    <option value="AMERICAN">قسم الدبلومة الأمريكية (American Diploma)</option>
                    <option value="NATIONAL">القسم الوطني للغات (National MoE)</option>
                    <option value="FLEET">أولياء أمور ركاب أسطول الحافلات المدرسية فقط</option>
                  </select>
                </div>
              )}

              {/* Priority */}
              <div className="flex items-center gap-4">
                <span className="text-xs font-bold text-brand-slate-700">درجة الأهمية:</span>
                <div className="flex items-center gap-3 text-xs">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="priority"
                      checked={announcementPriority === 'NORMAL'}
                      onChange={() => setAnnouncementPriority('NORMAL')}
                      className="text-brand-emerald-600"
                    />
                    <span>إشعار عادي</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer text-rose-700 font-bold">
                    <input
                      type="radio"
                      name="priority"
                      checked={announcementPriority === 'URGENT'}
                      onChange={() => setAnnouncementPriority('URGENT')}
                      className="text-rose-600"
                    />
                    <span>عاجل وفوري (طوارئ / طقس / تعليق دراسة)</span>
                  </label>
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="block text-xs font-bold text-brand-slate-700 mb-1">
                  عنوان الإشعار
                </label>
                <input
                  type="text"
                  required
                  value={announcementTitle}
                  onChange={(e) => setAnnouncementTitle(e.target.value)}
                  placeholder="مثال: تنبيه هام بشأن مواعيد انطلاق الحافلات غداً الأربعاء"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-brand-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-emerald-500/20 focus:border-brand-emerald-500 bg-white"
                />
              </div>

              {/* Message Body */}
              <div>
                <label className="block text-xs font-bold text-brand-slate-700 mb-1">
                  نص الرسالة والإشعار
                </label>
                <textarea
                  required
                  rows={4}
                  value={announcementBody}
                  onChange={(e) => setAnnouncementBody(e.target.value)}
                  placeholder="اكتب تفاصيل الإشعار الموجه لأولياء الأمور..."
                  className="w-full p-3 text-xs rounded-xl border border-brand-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-emerald-500/20 focus:border-brand-emerald-500 bg-white resize-none"
                />
              </div>

              {/* Broadcast Result Banner */}
              {broadcastResult && (
                <div className="p-3 bg-brand-emerald-50 border border-brand-emerald-200 rounded-xl text-xs text-brand-emerald-900 flex items-center gap-2 animate-fade-in">
                  <CheckCircle2 className="w-5 h-5 text-brand-emerald-600 shrink-0" />
                  <div>
                    <p className="font-bold">
                      تم نشر الإشعار بنجاح عبر قناة {broadcastResult.channel}
                    </p>
                    <p className="text-[11px] text-brand-emerald-700 font-numeric">
                      تم تسليم الرسالة إلى {broadcastResult.count} هاتف ذكي في ٠.١٨ ثانية.
                    </p>
                  </div>
                </div>
              )}

              {/* Modal Actions */}
              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAnnouncementOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-brand-slate-600 hover:bg-brand-slate-100 rounded-xl transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isBroadcasting}
                  className="px-5 py-2.5 bg-brand-emerald-600 hover:bg-brand-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-brand-emerald-950/20 flex items-center gap-2 disabled:opacity-50"
                >
                  {isBroadcasting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>جاري البث عبر خادم Redis...</span>
                    </>
                  ) : (
                    <>
                      <Bell className="w-4 h-4" />
                      <span>تأكيد البث الفوري للمستلمين</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );

  // ── Helper: Render Single Ticket Card ───────────────────────────────────────
  function renderTicketCard(ticket: SupportTicket) {
    const isSelected = selectedTicket?.id === ticket.id;
    const cat = categoryConfig[ticket.category];
    const prio = priorityConfig[ticket.priority];
    const stat = statusConfig[ticket.status];

    return (
      <button
        key={ticket.id}
        onClick={() => setSelectedTicketId(ticket.id)}
        className={`w-full text-start p-3 rounded-xl border transition-all duration-150 ${
          isSelected
            ? 'bg-brand-emerald-50/40 border-brand-emerald-500 shadow-sm ring-1 ring-brand-emerald-500/20'
            : 'bg-white border-brand-slate-200 hover:border-brand-slate-300 hover:bg-brand-slate-50/50'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 truncate">
            <span className={`w-2 h-2 rounded-full ${stat.dotClass} shrink-0`} />
            <span className="font-bold text-xs text-brand-slate-900 truncate">
              {ticket.studentName}
            </span>
            <span className="text-[10px] font-numeric text-brand-slate-400">
              ({ticket.studentClass})
            </span>
          </div>

          <span className="text-[10px] text-brand-slate-400 font-numeric shrink-0">
            {new Date(ticket.lastUpdatedAt).toLocaleTimeString('ar-EG', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
        </div>

        <p className="text-xs text-brand-slate-600 line-clamp-1 mt-1 font-medium">
          {ticket.subject}
        </p>

        <div className="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-brand-slate-100/80 text-[10px]">
          <span className={`font-bold px-1.5 py-0.2 rounded border ${cat.color}`}>
            {cat.label}
          </span>

          <div className="flex items-center gap-1">
            <span className={`px-1.5 py-0.2 rounded font-bold border ${prio.className}`}>
              {prio.label}
            </span>
            {ticket.unreadCount ? (
              <span className="w-4 h-4 rounded-full bg-brand-emerald-600 text-white font-numeric text-[9px] font-bold flex items-center justify-center">
                {ticket.unreadCount}
              </span>
            ) : null}
          </div>
        </div>
      </button>
    );
  }
}
