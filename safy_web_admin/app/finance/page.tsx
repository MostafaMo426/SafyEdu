'use client';

import React, { useState } from 'react';
import {
  WalletCards,
  CreditCard,
  ShoppingBasket,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  TrendingUp,
  Banknote,
  X,
  Plus,
  Search,
  Filter,
  RefreshCw,
  ArrowDownToLine,
  Smartphone,
  BadgeDollarSign,
} from 'lucide-react';
import { WalletTopUp, CanteenTransaction, TransactionType, TransactionStatus, CanteenTxStatus } from '@/lib/types';

// ── Seeded Data ───────────────────────────────────────────────────────────────
const TOP_UPS: WalletTopUp[] = [
  { id: 'tu-001', studentId: 'stu-0094', studentName: 'يوسف أحمد حسن', parentName: 'أحمد حسن مصطفى', amount: 500, provider: 'PAYMOB', status: 'SUCCESS', referenceNumber: 'PMB-9283741', timestamp: '2026-09-22T10:14:00Z' },
  { id: 'tu-002', studentId: 'stu-0211', studentName: 'نورا سامي إبراهيم', parentName: 'سامي إبراهيم فهمي', amount: 300, provider: 'FAWRY', status: 'SUCCESS', referenceNumber: 'FWR-4412901', timestamp: '2026-09-22T09:52:00Z' },
  { id: 'tu-003', studentId: 'stu-0037', studentName: 'عمر خالد رضا', parentName: 'خالد رضا علي', amount: 750, provider: 'VODAFONE_CASH', status: 'PENDING', referenceNumber: 'VF-7710049', timestamp: '2026-09-22T09:41:00Z' },
  { id: 'tu-004', studentId: 'stu-0158', studentName: 'لمى وليد نجيب', parentName: 'وليد نجيب يوسف', amount: 200, provider: 'INSTAPAY', status: 'FAILED', referenceNumber: 'IP-0093821', timestamp: '2026-09-22T08:30:00Z' },
  { id: 'tu-005', studentId: 'stu-0302', studentName: 'كريم طارق السيد', parentName: 'طارق السيد أبو العلا', amount: 1000, provider: 'PAYMOB', status: 'SUCCESS', referenceNumber: 'PMB-8817600', timestamp: '2026-09-22T08:05:00Z' },
  { id: 'tu-006', studentId: 'stu-0421', studentName: 'ريا محمود شاهين', parentName: 'محمود شاهين حداد', amount: 150, provider: 'CASH', status: 'SUCCESS', referenceNumber: 'CSH-0001412', timestamp: '2026-09-21T16:20:00Z' },
  { id: 'tu-007', studentId: 'stu-0510', studentName: 'آدم فريد الغزالي', parentName: 'فريد الغزالي ناصر', amount: 600, provider: 'FAWRY', status: 'SUCCESS', referenceNumber: 'FWR-5523100', timestamp: '2026-09-21T14:15:00Z' },
  { id: 'tu-008', studentId: 'stu-0087', studentName: 'سارة هشام المصري', parentName: 'هشام المصري أمين', amount: 400, provider: 'PAYMOB', status: 'PENDING', referenceNumber: 'PMB-9920011', timestamp: '2026-09-21T13:00:00Z' },
];

const CANTEEN_TXS: CanteenTransaction[] = [
  { id: 'ctx-001', studentId: 'stu-0094', studentName: 'يوسف أحمد حسن', studentClass: '10A-IGCSE', items: 'ساندوتش جبن × ١، عصير × ١', totalAmount: 35, status: 'APPROVED', timestamp: '2026-09-22T10:45:00Z', cashierName: 'أمينة البدري' },
  { id: 'ctx-002', studentId: 'stu-0142', studentName: 'رنا علي فؤاد', studentClass: '11B-AMERICAN', items: 'كعكة بندق × ١', totalAmount: 20, status: 'REJECTED_ALLERGY', rejectionReason: 'حساسية من المكسرات مسجلة (Nut Allergy)', timestamp: '2026-09-22T10:44:00Z', cashierName: 'أمينة البدري' },
  { id: 'ctx-003', studentId: 'stu-0211', studentName: 'نورا سامي إبراهيم', studentClass: '9C-NATIONAL', items: 'وجبة كاملة × ١', totalAmount: 55, status: 'APPROVED', timestamp: '2026-09-22T10:42:00Z', cashierName: 'محمد القرشي' },
  { id: 'ctx-004', studentId: 'stu-0315', studentName: 'زياد عمرو قاسم', studentClass: '8A-NATIONAL', items: 'شيبس × ٢، مياه × ١', totalAmount: 25, status: 'REJECTED_LIMIT', rejectionReason: 'تجاوز الحد اليومي المسموح به (100 جنيه)', timestamp: '2026-09-22T10:38:00Z', cashierName: 'محمد القرشي' },
  { id: 'ctx-005', studentId: 'stu-0088', studentName: 'فاطمة وائل درويش', studentClass: '12A-IGCSE', items: 'ساندوتش تونة × ١، عصير × ١', totalAmount: 40, status: 'APPROVED', timestamp: '2026-09-22T10:30:00Z', cashierName: 'أمينة البدري' },
  { id: 'ctx-006', studentId: 'stu-0037', studentName: 'عمر خالد رضا', studentClass: '10B-AMERICAN', items: 'بيتزا × ١', totalAmount: 60, status: 'REJECTED_BALANCE', rejectionReason: 'الرصيد غير كافٍ (المتاح: ١٠ جنيه)', timestamp: '2026-09-22T10:25:00Z', cashierName: 'أمينة البدري' },
  { id: 'ctx-007', studentId: 'stu-0500', studentName: 'منى أشرف دياب', studentClass: '7A-NATIONAL', items: 'عيش بالجبن × ١', totalAmount: 15, status: 'APPROVED', timestamp: '2026-09-22T10:18:00Z', cashierName: 'محمد القرشي' },
  { id: 'ctx-008', studentId: 'stu-0421', studentName: 'ريا محمود شاهين', studentClass: '11A-IGCSE', items: 'لبن × ١، كيك × ١', totalAmount: 30, status: 'APPROVED', timestamp: '2026-09-22T10:10:00Z', cashierName: 'أمينة البدري' },
];

// ── Visual Config ─────────────────────────────────────────────────────────────
const txStatusCfg: Record<TransactionStatus, { label: string; className: string }> = {
  SUCCESS: { label: 'ناجح', className: 'bg-brand-emerald-50 text-brand-emerald-700 border-brand-emerald-200' },
  PENDING: { label: 'جاري المعالجة', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  FAILED:  { label: 'فشل', className: 'bg-rose-50 text-rose-700 border-rose-200' },
  REVERSED:{ label: 'مُعاد', className: 'bg-brand-slate-100 text-brand-slate-600 border-brand-slate-300' },
};

const providerCfg: Record<TransactionType, { label: string; color: string }> = {
  PAYMOB:       { label: 'Paymob', color: 'text-blue-700 bg-blue-50 border-blue-200' },
  FAWRY:        { label: 'Fawry', color: 'text-yellow-700 bg-yellow-50 border-yellow-200' },
  CASH:         { label: 'كاش', color: 'text-brand-slate-600 bg-brand-slate-100 border-brand-slate-200' },
  VODAFONE_CASH:{ label: 'Vodafone Cash', color: 'text-rose-700 bg-rose-50 border-rose-200' },
  INSTAPAY:     { label: 'InstaPay', color: 'text-purple-700 bg-purple-50 border-purple-200' },
};

const canteenStatusCfg: Record<CanteenTxStatus, { label: string; icon: React.ComponentType<{className?:string}>; rowClass: string; badgeClass: string }> = {
  APPROVED:          { label: 'موافق عليه', icon: CheckCircle2, rowClass: 'hover:bg-brand-emerald-50/40', badgeClass: 'bg-brand-emerald-50 text-brand-emerald-700 border-brand-emerald-200' },
  REJECTED_ALLERGY:  { label: 'مرفوض (حساسية)', icon: AlertTriangle, rowClass: 'hover:bg-amber-50/40 bg-amber-50/20', badgeClass: 'bg-amber-50 text-amber-700 border-amber-200' },
  REJECTED_LIMIT:    { label: 'مرفوض (حد يومي)', icon: XCircle, rowClass: 'hover:bg-rose-50/40 bg-rose-50/20', badgeClass: 'bg-rose-50 text-rose-700 border-rose-200' },
  REJECTED_BALANCE:  { label: 'مرفوض (رصيد)', icon: XCircle, rowClass: 'hover:bg-rose-50/40 bg-rose-50/20', badgeClass: 'bg-rose-50 text-rose-700 border-rose-200' },
};

// ── Top-Up Modal ─────────────────────────────────────────────────────────────
function TopUpModal({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState<'form' | 'confirm' | 'success'>('form');
  const [amount, setAmount] = useState('200');
  const [studentId, setStudentId] = useState('');
  const [studentName, setStudentName] = useState('');

  const handleSearch = () => {
    if (studentId.trim()) {
      setStudentName('يوسف أحمد حسن');
    }
  };

  const quickAmounts = [100, 200, 500, 750, 1000];

  return (
    <div className="fixed inset-0 bg-brand-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        {/* Modal Header */}
        <div className="p-5 border-b border-brand-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-brand-emerald-600 text-white flex items-center justify-center">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-brand-slate-900">شحن محفظة الطالب يدوياً</h3>
              <p className="text-[11px] text-brand-slate-500">إيداع مباشر عبر مسؤول الحسابات</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-brand-slate-100 transition-colors">
            <X className="w-5 h-5 text-brand-slate-500" />
          </button>
        </div>

        {step === 'form' && (
          <div className="p-5 space-y-4">
            {/* Student Search */}
            <div>
              <label className="block text-xs font-bold text-brand-slate-700 mb-1.5">رقم قيد الطالب</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="مثال: stu-0094"
                  className="flex-1 h-10 px-3 border border-brand-slate-200 rounded-lg text-sm text-brand-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-emerald-500/30 focus:border-brand-emerald-500"
                />
                <button
                  onClick={handleSearch}
                  className="h-10 px-4 bg-brand-slate-900 text-white rounded-lg text-xs font-bold hover:bg-brand-slate-800 transition-colors"
                >
                  <Search className="w-4 h-4" />
                </button>
              </div>
              {studentName && (
                <div className="mt-2 p-2.5 rounded-lg bg-brand-emerald-50 border border-brand-emerald-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-brand-emerald-600 shrink-0" />
                  <span className="text-xs font-bold text-brand-emerald-800">{studentName}</span>
                </div>
              )}
            </div>

            {/* Quick Amount Buttons */}
            <div>
              <label className="block text-xs font-bold text-brand-slate-700 mb-1.5">مبلغ الشحن (جنيه مصري)</label>
              <div className="flex gap-2 mb-2 flex-wrap">
                {quickAmounts.map((a) => (
                  <button
                    key={a}
                    onClick={() => setAmount(String(a))}
                    className={`h-8 px-3 rounded-lg text-xs font-bold border transition-all ${
                      amount === String(a)
                        ? 'bg-brand-slate-900 text-white border-brand-slate-900'
                        : 'bg-white text-brand-slate-700 border-brand-slate-200 hover:border-brand-slate-400'
                    }`}
                  >
                    {a.toLocaleString('ar-EG')} ج
                  </button>
                ))}
              </div>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full h-10 px-3 border border-brand-slate-200 rounded-lg text-sm text-brand-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-emerald-500/30 focus:border-brand-emerald-500 font-numeric"
              />
            </div>

            {/* Provider */}
            <div>
              <label className="block text-xs font-bold text-brand-slate-700 mb-1.5">طريقة الدفع</label>
              <select className="w-full h-10 px-3 border border-brand-slate-200 rounded-lg text-sm text-brand-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-emerald-500/30 bg-white">
                <option value="CASH">كاش (يد بيد)</option>
                <option value="PAYMOB">Paymob Online</option>
                <option value="FAWRY">Fawry</option>
                <option value="INSTAPAY">InstaPay</option>
                <option value="VODAFONE_CASH">Vodafone Cash</option>
              </select>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-xs font-bold text-brand-slate-700 mb-1.5">ملاحظات (اختياري)</label>
              <textarea
                rows={2}
                placeholder="ملاحظة داخلية على العملية..."
                className="w-full px-3 py-2 border border-brand-slate-200 rounded-lg text-sm text-brand-slate-900 resize-none focus:outline-none focus:ring-2 focus:ring-brand-emerald-500/30"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={onClose}
                className="flex-1 h-10 rounded-xl border border-brand-slate-200 text-sm font-bold text-brand-slate-700 hover:bg-brand-slate-50 transition-colors"
              >
                إلغاء
              </button>
              <button
                onClick={() => setStep('confirm')}
                disabled={!studentName || !amount}
                className="flex-1 h-10 rounded-xl bg-brand-emerald-600 text-white text-sm font-bold hover:bg-brand-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                مراجعة العملية
              </button>
            </div>
          </div>
        )}

        {step === 'confirm' && (
          <div className="p-5 space-y-4">
            <div className="p-4 bg-brand-slate-50 rounded-xl border border-brand-slate-200 space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-brand-slate-500">الطالب</span>
                <span className="font-bold text-brand-slate-900">{studentName}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-brand-slate-500">المبلغ</span>
                <span className="font-extrabold text-brand-emerald-700 font-numeric text-lg">
                  {Number(amount).toLocaleString('ar-EG')} ج.م
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-brand-slate-500">طريقة الدفع</span>
                <span className="font-bold text-brand-slate-900">كاش</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-brand-slate-500">المسؤول</span>
                <span className="font-bold text-brand-slate-900">أ. طارق عبد الرحمن</span>
              </div>
            </div>
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-xs text-amber-800 font-medium">
                سيتم تسجيل هذه العملية في دفتر اليومية المزدوج تحت حسابك. تأكد من صحة المبلغ.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setStep('form')}
                className="flex-1 h-10 rounded-xl border border-brand-slate-200 text-sm font-bold text-brand-slate-700 hover:bg-brand-slate-50 transition-colors"
              >
                تعديل
              </button>
              <button
                onClick={() => setStep('success')}
                className="flex-1 h-10 rounded-xl bg-brand-emerald-600 text-white text-sm font-bold hover:bg-brand-emerald-700 transition-colors"
              >
                تأكيد الشحن
              </button>
            </div>
          </div>
        )}

        {step === 'success' && (
          <div className="p-8 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-brand-emerald-50 border border-brand-emerald-200 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9 text-brand-emerald-600" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-brand-slate-900">تمّت عملية الشحن بنجاح!</h3>
              <p className="text-sm text-brand-slate-500 mt-1">
                تم إيداع{' '}
                <span className="font-extrabold text-brand-emerald-700 font-numeric">{Number(amount).toLocaleString('ar-EG')} ج.م</span>{' '}
                في محفظة <span className="font-bold">{studentName}</span>
              </p>
              <p className="text-[11px] text-brand-slate-400 mt-1 font-mono">REF: CSH-{Date.now().toString().slice(-7)}</p>
            </div>
            <button
              onClick={onClose}
              className="w-full h-10 rounded-xl bg-brand-slate-900 text-white text-sm font-bold hover:bg-brand-slate-800 transition-colors"
            >
              إغلاق
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function FinancePage() {
  const [activeTab, setActiveTab] = useState<'topups' | 'canteen'>('topups');
  const [showTopUpModal, setShowTopUpModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const totalTopUpSuccess = TOP_UPS.filter((t) => t.status === 'SUCCESS').reduce((s, t) => s + t.amount, 0);
  const totalCanteenApproved = CANTEEN_TXS.filter((t) => t.status === 'APPROVED').reduce((s, t) => s + t.totalAmount, 0);
  const canteenRejections = CANTEEN_TXS.filter((t) => t.status !== 'APPROVED').length;

  const filteredTopUps = TOP_UPS.filter(
    (t) =>
      !searchQuery ||
      t.studentName.includes(searchQuery) ||
      t.parentName.includes(searchQuery) ||
      t.referenceNumber.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredCanteen = CANTEEN_TXS.filter(
    (t) =>
      !searchQuery ||
      t.studentName.includes(searchQuery) ||
      t.studentClass.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      {showTopUpModal && <TopUpModal onClose={() => setShowTopUpModal(false)} />}

      {/* Page Header */}
      <div className="border-b border-brand-slate-200 pb-5 flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-emerald-600 text-white flex items-center justify-center shadow">
            <WalletCards className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-brand-slate-900">الإدارة المالية والمقصف المدرسي</h1>
            <p className="text-xs text-brand-slate-500 mt-0.5">
              مراقبة عمليات الشحن عبر Paymob / Fawry وتدفق مبيعات المقصف اليومية بنظام NFC
            </p>
          </div>
        </div>
        <button
          onClick={() => setShowTopUpModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-emerald-600 text-white text-sm font-bold hover:bg-brand-emerald-700 transition-colors shadow-sm shrink-0"
        >
          <Plus className="w-4 h-4" />
          شحن يدوي للمحفظة
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-brand-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold text-brand-slate-500">إجمالي الشحن اليوم</span>
            <TrendingUp className="w-5 h-5 text-brand-emerald-600 bg-brand-emerald-50 p-1 rounded-lg box-content border border-brand-emerald-100" />
          </div>
          <div className="text-2xl font-extrabold text-brand-slate-900 font-numeric">
            {totalTopUpSuccess.toLocaleString('ar-EG')}
            <span className="text-sm text-brand-slate-500 font-normal ms-1">ج.م</span>
          </div>
          <p className="text-[11px] text-brand-slate-400 mt-1 font-numeric">
            {TOP_UPS.filter(t => t.status === 'SUCCESS').length} عملية ناجحة
          </p>
        </div>

        <div className="bg-white border border-brand-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold text-brand-slate-500">مبيعات المقصف</span>
            <ShoppingBasket className="w-5 h-5 text-blue-600 bg-blue-50 p-1 rounded-lg box-content border border-blue-100" />
          </div>
          <div className="text-2xl font-extrabold text-brand-slate-900 font-numeric">
            {totalCanteenApproved.toLocaleString('ar-EG')}
            <span className="text-sm text-brand-slate-500 font-normal ms-1">ج.م</span>
          </div>
          <p className="text-[11px] text-brand-slate-400 mt-1 font-numeric">
            {CANTEEN_TXS.filter(t => t.status === 'APPROVED').length} طالب خدمهم المقصف اليوم
          </p>
        </div>

        <div className="bg-white border border-brand-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold text-brand-slate-500">معاملات قيد الانتظار</span>
            <Banknote className="w-5 h-5 text-amber-600 bg-amber-50 p-1 rounded-lg box-content border border-amber-100" />
          </div>
          <div className="text-2xl font-extrabold text-amber-700 font-numeric">
            {TOP_UPS.filter(t => t.status === 'PENDING').reduce((s,t) => s + t.amount, 0).toLocaleString('ar-EG')}
            <span className="text-sm text-amber-600 font-normal ms-1">ج.م</span>
          </div>
          <p className="text-[11px] text-brand-slate-400 mt-1">
            {TOP_UPS.filter(t => t.status === 'PENDING').length} عمليات لم تُؤكَّد بعد
          </p>
        </div>

        <div className="bg-white border border-brand-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold text-brand-slate-500">رفض المقصف (NFC)</span>
            <XCircle className="w-5 h-5 text-rose-600 bg-rose-50 p-1 rounded-lg box-content border border-rose-100" />
          </div>
          <div className="text-2xl font-extrabold text-rose-700 font-numeric">{canteenRejections}</div>
          <p className="text-[11px] text-brand-slate-400 mt-1">
            رصيد ناقص · حد يومي · حساسية غذائية
          </p>
        </div>
      </div>

      {/* Tab Navigation + Search */}
      <div className="bg-white border border-brand-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-brand-slate-200 flex items-center justify-between gap-4 flex-wrap">
          {/* Tabs */}
          <div className="flex gap-1 bg-brand-slate-100 p-1 rounded-xl">
            <button
              onClick={() => { setActiveTab('topups'); setSearchQuery(''); }}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'topups'
                  ? 'bg-white text-brand-slate-900 shadow-sm'
                  : 'text-brand-slate-500 hover:text-brand-slate-700'
              }`}
            >
              <CreditCard className="w-4 h-4" />
              شحن المحافظ (Paymob / Fawry)
            </button>
            <button
              onClick={() => { setActiveTab('canteen'); setSearchQuery(''); }}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'canteen'
                  ? 'bg-white text-brand-slate-900 shadow-sm'
                  : 'text-brand-slate-500 hover:text-brand-slate-700'
              }`}
            >
              <ShoppingBasket className="w-4 h-4" />
              تسوية المقصف (NFC)
              {canteenRejections > 0 && (
                <span className="w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] flex items-center justify-center font-numeric">
                  {canteenRejections}
                </span>
              )}
            </button>
          </div>

          {/* Search + Actions */}
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-brand-slate-400 absolute start-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث..."
                className="h-8 ps-8 pe-3 w-48 border border-brand-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-brand-emerald-500/20 focus:border-brand-emerald-500 bg-brand-slate-50"
              />
            </div>
            <button className="h-8 px-3 rounded-lg border border-brand-slate-200 text-xs font-medium text-brand-slate-600 hover:bg-brand-slate-50 flex items-center gap-1.5 transition-colors">
              <Filter className="w-3.5 h-3.5" />
              فلتر
            </button>
            <button className="h-8 px-3 rounded-lg border border-brand-slate-200 text-xs font-medium text-brand-slate-600 hover:bg-brand-slate-50 flex items-center gap-1.5 transition-colors">
              <ArrowDownToLine className="w-3.5 h-3.5" />
              تصدير CSV
            </button>
            <button className="h-8 w-8 rounded-lg border border-brand-slate-200 text-brand-slate-600 hover:bg-brand-slate-50 flex items-center justify-center transition-colors" title="تحديث">
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* ── Tab 1: Top-Ups ── */}
        {activeTab === 'topups' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead className="bg-brand-slate-100/80 border-b border-brand-slate-200 text-brand-slate-600 font-bold">
                <tr>
                  <th className="py-3 px-4 text-start">الطالب / ولي الأمر</th>
                  <th className="py-3 px-4 text-start">بوابة الدفع</th>
                  <th className="py-3 px-4 text-start">المبلغ (ج.م)</th>
                  <th className="py-3 px-4 text-start">الحالة</th>
                  <th className="py-3 px-4 text-start">الرقم المرجعي</th>
                  <th className="py-3 px-4 text-start">التوقيت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-slate-100">
                {filteredTopUps.map((tx) => {
                  const sCfg = txStatusCfg[tx.status];
                  const pCfg = providerCfg[tx.provider];
                  return (
                    <tr key={tx.id} className="hover:bg-brand-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <p className="font-bold text-brand-slate-900">{tx.studentName}</p>
                        <p className="text-[11px] text-brand-slate-400 mt-0.5">ولي أمر: {tx.parentName}</p>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full border ${pCfg.color}`}>
                          <Smartphone className="w-3 h-3" />
                          {pCfg.label}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-extrabold text-brand-slate-900 font-numeric text-sm">
                          {tx.amount.toLocaleString('ar-EG')}
                        </span>
                        <span className="text-brand-slate-500 text-[11px] ms-1">ج.م</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full border ${sCfg.className}`}>
                          {sCfg.label}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-mono text-[11px] bg-brand-slate-100 text-brand-slate-600 px-2 py-0.5 rounded border border-brand-slate-200">
                          {tx.referenceNumber}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-numeric text-brand-slate-500 whitespace-nowrap">
                        {new Date(tx.timestamp).toLocaleString('ar-EG', { hour: '2-digit', minute: '2-digit', hour12: true, day: 'numeric', month: 'short' })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Tab 2: Canteen ── */}
        {activeTab === 'canteen' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead className="bg-brand-slate-100/80 border-b border-brand-slate-200 text-brand-slate-600 font-bold">
                <tr>
                  <th className="py-3 px-4 text-start">الطالب</th>
                  <th className="py-3 px-4 text-start">الفصل</th>
                  <th className="py-3 px-4 text-start">المواد المشتراة</th>
                  <th className="py-3 px-4 text-start">المبلغ (ج.م)</th>
                  <th className="py-3 px-4 text-start">الحالة</th>
                  <th className="py-3 px-4 text-start">سبب الرفض</th>
                  <th className="py-3 px-4 text-start">الكاشير</th>
                  <th className="py-3 px-4 text-start">الوقت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-slate-100">
                {filteredCanteen.map((tx) => {
                  const cfg = canteenStatusCfg[tx.status];
                  const StatusIcon = cfg.icon;
                  return (
                    <tr key={tx.id} className={`transition-colors ${cfg.rowClass}`}>
                      <td className="py-3 px-4 font-bold text-brand-slate-900 whitespace-nowrap">{tx.studentName}</td>
                      <td className="py-3 px-4">
                        <span className="font-mono text-[11px] bg-brand-slate-100 text-brand-slate-600 px-1.5 py-0.5 rounded border border-brand-slate-200">
                          {tx.studentClass}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-brand-slate-700 max-w-[180px] truncate" title={tx.items}>
                        {tx.items}
                      </td>
                      <td className="py-3 px-4 font-extrabold text-brand-slate-900 font-numeric">
                        {tx.totalAmount.toLocaleString('ar-EG')}
                        <span className="font-normal text-brand-slate-500 ms-1 text-[11px]">ج.م</span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full border ${cfg.badgeClass}`}>
                          <StatusIcon className="w-3 h-3" />
                          {cfg.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 max-w-[200px]">
                        {tx.rejectionReason ? (
                          <span className="text-rose-700 text-[11px] font-medium">{tx.rejectionReason}</span>
                        ) : (
                          <span className="text-brand-slate-300">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-brand-slate-600 whitespace-nowrap">{tx.cashierName}</td>
                      <td className="py-3 px-4 font-numeric text-brand-slate-500 whitespace-nowrap">
                        {new Date(tx.timestamp).toLocaleString('ar-EG', { hour: '2-digit', minute: '2-digit', hour12: true })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Table Footer */}
        <div className="p-3 border-t border-brand-slate-200 bg-brand-slate-50/40 flex items-center justify-between text-xs text-brand-slate-500">
          <span className="font-numeric">
            {activeTab === 'topups'
              ? `${filteredTopUps.length} عملية شحن · إجمالي ${totalTopUpSuccess.toLocaleString('ar-EG')} ج.م ناجحة`
              : `${filteredCanteen.length} عملية مقصف · ${CANTEEN_TXS.filter(t=>t.status==='APPROVED').length} موافق · ${canteenRejections} مرفوض`}
          </span>
          <div className="flex items-center gap-1.5">
            <BadgeDollarSign className="w-3.5 h-3.5 text-brand-emerald-600" />
            <span className="text-[11px] font-bold text-brand-emerald-600">نظام المحاسبة المزدوجة — SafyEdu Finance Core</span>
          </div>
        </div>
      </div>
    </div>
  );
}
