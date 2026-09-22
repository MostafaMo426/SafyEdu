'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Film,
  FileText,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Lock,
  Play,
  Eye,
  ShieldCheck,
  Sparkles,
  Search,
  Filter,
  Layers,
  ChevronLeft,
  X,
  Radio,
  FileCheck,
  Clock,
  HardDrive,
  RefreshCw,
  Sliders,
  HelpCircle,
} from 'lucide-react';
import { ContentItem, ContentType, ContentStatus, Department } from '@/lib/types';

// ── Initial Seeded Content Data ───────────────────────────────────────────────
const INITIAL_CONTENT: ContentItem[] = [
  {
    id: 'cnt-001',
    title: 'مقدمة في الميكانيكا الكلاسيكية — قوانين نيوتن للحركة',
    titleEn: 'Classical Mechanics & Newton Laws',
    type: 'VIDEO',
    subject: 'الفيزياء',
    grade: 'الصف الحادي عشر',
    department: 'IGCSE',
    teacherName: 'د. هشام المصري',
    status: 'READY',
    fileSize: '482 ميجابايت',
    duration: '45:20 دقيقة',
    hlsSegments: 272,
    encryption: 'AES-128 HLS Token-Guarded',
    viewsCount: 312,
    uploadedAt: '2026-09-22T08:30:00Z',
  },
  {
    id: 'cnt-002',
    title: 'الكيمياء العضوية المتقدمة — تفاعلات الألكينات والألكانات',
    titleEn: 'Organic Chemistry Reactions',
    type: 'VIDEO',
    subject: 'الكيمياء',
    grade: 'الصف الثاني عشر',
    department: 'AMERICAN',
    teacherName: 'أ. سامي فهمي',
    status: 'PROCESSING',
    fileSize: '710 ميجابايت',
    duration: '58:10 دقيقة',
    hlsSegments: 348,
    encryption: 'FFmpeg AES-128 (جاري التشفير)',
    viewsCount: 0,
    uploadedAt: '2026-09-22T10:15:00Z',
  },
  {
    id: 'cnt-003',
    title: 'كتاب الجبر والهندسة التحليلية الشامل (الفصل الأول)',
    titleEn: 'Comprehensive Algebra & Geometry Handbook',
    type: 'PDF',
    subject: 'الرياضيات',
    grade: 'الصف العاشر',
    department: 'NATIONAL',
    teacherName: 'أ. محمود فوزي',
    status: 'READY',
    fileSize: '34.8 ميجابايت',
    encryption: 'علامة مائية جنائية ديناميكية (Forensic Watermark)',
    downloadsCount: 524,
    uploadedAt: '2026-09-21T14:20:00Z',
  },
  {
    id: 'cnt-004',
    title: 'شرح معايير الأدب العربي والبلاغة — المعلقات السبع',
    titleEn: 'Arabic Literature & Rhetoric Anthology',
    type: 'PDF',
    subject: 'اللغة العربية',
    grade: 'الصف الحادي عشر',
    department: 'NATIONAL',
    teacherName: 'د. خالد عبد الحميد',
    status: 'READY',
    fileSize: '18.2 ميجابايت',
    encryption: 'علامة مائية جنائية ديناميكية (Forensic Watermark)',
    downloadsCount: 189,
    uploadedAt: '2026-09-20T11:00:00Z',
  },
  {
    id: 'cnt-005',
    title: 'حساب التفاضل والتكامل AP Calculus BC — التكامل المحدود',
    titleEn: 'AP Calculus BC - Definite Integrals',
    type: 'VIDEO',
    subject: 'الرياضيات',
    grade: 'الصف الثاني عشر',
    department: 'AMERICAN',
    teacherName: 'د. أمجد سراج',
    status: 'READY',
    fileSize: '890 ميجابايت',
    duration: '1:12:45 ساعة',
    hlsSegments: 436,
    encryption: 'AES-128 HLS Token-Guarded',
    viewsCount: 641,
    uploadedAt: '2026-09-19T09:45:00Z',
  },
  {
    id: 'cnt-006',
    title: 'علم الأحياء الخلوي والجينات — تجارب بيولوجية مسجلة',
    titleEn: 'Cell Biology & Genetics Lab Demonstration',
    type: 'VIDEO',
    subject: 'الأحياء',
    grade: 'الصف العاشر',
    department: 'IGCSE',
    teacherName: 'أ. نادية المنياوي',
    status: 'FAILED',
    fileSize: '1.2 جيجابايت',
    duration: '00:00 دقيقة',
    encryption: 'فشل في تشفير المفاتيح — خطأ FFmpeg',
    viewsCount: 0,
    uploadedAt: '2026-09-18T16:10:00Z',
  },
];

// ── Department Badges ─────────────────────────────────────────────────────────
const deptBadges: Record<Department, { label: string; className: string }> = {
  IGCSE: { label: 'بريطاني (IGCSE)', className: 'bg-purple-50 text-purple-700 border-purple-200' },
  AMERICAN: { label: 'أمريكي (American)', className: 'bg-blue-50 text-blue-700 border-blue-200' },
  NATIONAL: { label: 'وطني (Ministry of Edu)', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
};

export default function ContentStudioPage() {
  const [activeTab, setActiveTab] = useState<'video' | 'pdf'>('video');
  const [contentList, setContentList] = useState<ContentItem[]>(INITIAL_CONTENT);
  const [filterType, setFilterType] = useState<'ALL' | 'VIDEO' | 'PDF'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPreview, setSelectedPreview] = useState<ContentItem | null>(null);

  // ── Video Upload & Transcoding Simulation State ─────────────────────────────
  const [videoTitle, setVideoTitle] = useState('');
  const [videoSubject, setVideoSubject] = useState('الفيزياء');
  const [videoDept, setVideoDept] = useState<Department>('IGCSE');
  const [videoGrade, setVideoGrade] = useState('الصف الحادي عشر');
  const [videoTeacher, setVideoTeacher] = useState('د. طارق عبد الرحمن');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [isTranscoding, setIsTranscoding] = useState(false);
  const [transcodeProgress, setTranscodeProgress] = useState(0);
  const [transcodeStage, setTranscodeStage] = useState<'IDLE' | 'UPLOADING' | 'HLS' | 'AES_ENCRYPT' | 'READY'>('IDLE');
  const [transcodeTelemetry, setTranscodeTelemetry] = useState({
    fps: 0,
    bitrate: '0 kbps',
    segments: 0,
    timeRemaining: '--:--',
  });

  // ── PDF Upload State ────────────────────────────────────────────────────────
  const [pdfTitle, setPdfTitle] = useState('');
  const [pdfSubject, setPdfSubject] = useState('الرياضيات');
  const [pdfDept, setPdfDept] = useState<Department>('NATIONAL');
  const [pdfGrade, setPdfGrade] = useState('الصف العاشر');
  const [pdfAuthor, setPdfAuthor] = useState('أ. محمود فوزي');
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [isPdfUploading, setIsPdfUploading] = useState(false);
  const [pdfWatermarkSuccess, setPdfWatermarkSuccess] = useState(false);

  const fileInputVideoRef = useRef<HTMLInputElement>(null);
  const fileInputPdfRef = useRef<HTMLInputElement>(null);

  // ── Transcoding Simulation Engine ──────────────────────────────────────────
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isTranscoding) {
      interval = setInterval(() => {
        setTranscodeProgress((prev) => {
          if (prev >= 100) {
            setIsTranscoding(false);
            setTranscodeStage('READY');
            // Add newly transcoded item to table
            const newItem: ContentItem = {
              id: `cnt-${Date.now().toString().slice(-4)}`,
              title: videoTitle.trim() || 'محاضرة فيزياء تجريبية مسجلة',
              type: 'VIDEO',
              subject: videoSubject,
              grade: videoGrade,
              department: videoDept,
              teacherName: videoTeacher,
              status: 'READY',
              fileSize: '512 ميجابايت',
              duration: '38:15 دقيقة',
              hlsSegments: 229,
              encryption: 'AES-128 HLS Token-Guarded',
              viewsCount: 1,
              uploadedAt: new Date().toISOString(),
            };
            setContentList((current) => [newItem, ...current]);
            return 100;
          }

          const next = prev + 2;
          // Determine stage and mock telemetry
          if (next < 25) {
            setTranscodeStage('UPLOADING');
            setTranscodeTelemetry({
              fps: 0,
              bitrate: '14.2 Mbps (رفع السحابة)',
              segments: 0,
              timeRemaining: '00:45 ثانية',
            });
          } else if (next < 65) {
            setTranscodeStage('HLS');
            setTranscodeTelemetry({
              fps: 59.94,
              bitrate: '4500 kbps (1080p, 720p, 480p)',
              segments: Math.floor((next / 100) * 220),
              timeRemaining: '00:20 ثانية',
            });
          } else {
            setTranscodeStage('AES_ENCRYPT');
            setTranscodeTelemetry({
              fps: 60.0,
              bitrate: 'AES-128 Cipher Block Chaining',
              segments: Math.floor((next / 100) * 229),
              timeRemaining: '00:06 ثواني',
            });
          }
          return next;
        });
      }, 150);
    }
    return () => clearInterval(interval);
  }, [isTranscoding, videoTitle, videoSubject, videoGrade, videoDept, videoTeacher]);

  const handleStartSimulatedTranscode = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsTranscoding(true);
    setTranscodeProgress(0);
    setTranscodeStage('UPLOADING');
  };

  const handlePdfUpload = (e: React.FormEvent) => {
    e.preventDefault();
    setIsPdfUploading(true);
    setTimeout(() => {
      setIsPdfUploading(false);
      setPdfWatermarkSuccess(true);
      const newPdf: ContentItem = {
        id: `cnt-${Date.now().toString().slice(-4)}`,
        title: pdfTitle.trim() || 'مذكرة المراجعة النهائية والاختبارات',
        type: 'PDF',
        subject: pdfSubject,
        grade: pdfGrade,
        department: pdfDept,
        teacherName: pdfAuthor,
        status: 'READY',
        fileSize: '24.5 ميجابايت',
        encryption: 'علامة مائية جنائية ديناميكية (Forensic Watermark)',
        downloadsCount: 0,
        uploadedAt: new Date().toISOString(),
      };
      setContentList((current) => [newPdf, ...current]);
      setTimeout(() => setPdfWatermarkSuccess(false), 4000);
      setPdfTitle('');
      setPdfFile(null);
    }, 1200);
  };

  // ── Filter and Search Logic ─────────────────────────────────────────────────
  const filteredContent = contentList.filter((item) => {
    const matchesType = filterType === 'ALL' || item.type === filterType;
    const matchesSearch =
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.teacherName.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesType && matchesSearch;
  });

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      {/* ── Page Header ────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-brand-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-emerald-600 text-white flex items-center justify-center shadow-lg shadow-brand-emerald-950/20">
              <Film className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-brand-slate-900 tracking-tight">
                  استوديو المحتوى والوسائط التعليمية
                </h1>
                <span className="text-[11px] font-bold bg-brand-emerald-50 text-brand-emerald-700 px-2 py-0.5 rounded-full border border-brand-emerald-200">
                  HLS / DRM v5.2
                </span>
              </div>
              <p className="text-xs text-brand-slate-500 mt-0.5">
                إدارة البث التكيفي المشفر (AES-128) والمكتبة الرقمية المحمية بالعلامة المائية الجنائية ضد القرصنة وتصوير الشاشات
              </p>
            </div>
          </div>
        </div>

        {/* Header KPI Chips */}
        <div className="flex items-center gap-2">
          <div className="bg-white border border-brand-slate-200 px-3 py-1.5 rounded-xl shadow-sm text-end">
            <p className="text-[10px] text-brand-slate-500">المحاضرات المشفرة</p>
            <p className="text-sm font-bold text-brand-slate-900 font-numeric">
              {contentList.filter((c) => c.type === 'VIDEO').length} فيديو
            </p>
          </div>
          <div className="bg-white border border-brand-slate-200 px-3 py-1.5 rounded-xl shadow-sm text-end">
            <p className="text-[10px] text-brand-slate-500">كتب المكتبة الرقمية</p>
            <p className="text-sm font-bold text-brand-slate-900 font-numeric">
              {contentList.filter((c) => c.type === 'PDF').length} كتاب PDF
            </p>
          </div>
          <div className="bg-white border border-brand-slate-200 px-3 py-1.5 rounded-xl shadow-sm text-end">
            <p className="text-[10px] text-brand-slate-500">عمليات التحويل النشطة</p>
            <p className="text-sm font-bold text-amber-600 font-numeric flex items-center justify-end gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              {contentList.filter((c) => c.status === 'PROCESSING').length + (isTranscoding ? 1 : 0)} جارية
            </p>
          </div>
        </div>
      </div>

      {/* ── Studio Upload Zone (Tabs) ────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-brand-slate-200 shadow-sm overflow-hidden">
        {/* Tab Switcher */}
        <div className="p-4 border-b border-brand-slate-200 bg-brand-slate-50/50 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 p-1 bg-brand-slate-200/60 rounded-xl">
            <button
              onClick={() => setActiveTab('video')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'video'
                  ? 'bg-white text-brand-slate-900 shadow-sm'
                  : 'text-brand-slate-600 hover:text-brand-slate-900'
              }`}
            >
              <Film className="w-4 h-4 text-brand-emerald-600" />
              <span>رفع محاضرات الفيديو (DRM Video Uploads)</span>
              <span className="text-[10px] font-numeric px-1.5 py-0.2 rounded bg-brand-emerald-50 text-brand-emerald-700 border border-brand-emerald-200">
                HLS / AES-128
              </span>
            </button>
            <button
              onClick={() => setActiveTab('pdf')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'pdf'
                  ? 'bg-white text-brand-slate-900 shadow-sm'
                  : 'text-brand-slate-600 hover:text-brand-slate-900'
              }`}
            >
              <FileText className="w-4 h-4 text-blue-600" />
              <span>المكتبة الرقمية والكتب (Watermarked Digital Library)</span>
              <span className="text-[10px] font-numeric px-1.5 py-0.2 rounded bg-blue-50 text-blue-700 border border-blue-200">
                PDF Forensic
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs text-brand-slate-500">
            <ShieldCheck className="w-4 h-4 text-brand-emerald-600" />
            <span>خوادم التشفير المحلية: معزولة ومتوافقة مع حماية الملكية الفكرية</span>
          </div>
        </div>

        {/* Tab 1: Video DRM Upload Content */}
        {activeTab === 'video' && (
          <div className="p-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Form Metadata */}
              <div className="lg:col-span-5 space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-brand-slate-900 flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-brand-slate-500" />
                    بيانات المحاضرة الأكاديمية
                  </h3>
                  <p className="text-xs text-brand-slate-500 mt-0.5">
                    حدد المادة والمسار التعليمي لربط المحاضرة بجدول الطلاب المصرح لهم بالوصول
                  </p>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-brand-slate-700 mb-1">
                      عنوان المحاضرة أو الدرس
                    </label>
                    <input
                      type="text"
                      value={videoTitle}
                      onChange={(e) => setVideoTitle(e.target.value)}
                      placeholder="مثال: قوانين الحركة والسرعة النسبية — فيزياء"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-brand-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-emerald-500/20 focus:border-brand-emerald-500 bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-brand-slate-700 mb-1">
                        المسار الأكاديمي
                      </label>
                      <select
                        value={videoDept}
                        onChange={(e) => setVideoDept(e.target.value as Department)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-brand-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-emerald-500/20 focus:border-brand-emerald-500 bg-white"
                      >
                        <option value="IGCSE">بريطاني (IGCSE)</option>
                        <option value="AMERICAN">أمريكي (American)</option>
                        <option value="NATIONAL">وطني (National)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-brand-slate-700 mb-1">
                        المادة الدراسية
                      </label>
                      <select
                        value={videoSubject}
                        onChange={(e) => setVideoSubject(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-brand-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-emerald-500/20 focus:border-brand-emerald-500 bg-white"
                      >
                        <option value="الفيزياء">الفيزياء (Physics)</option>
                        <option value="الكيمياء">الكيمياء (Chemistry)</option>
                        <option value="الرياضيات">الرياضيات (Mathematics)</option>
                        <option value="الأحياء">الأحياء (Biology)</option>
                        <option value="اللغة الإنجليزية">اللغة الإنجليزية</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-brand-slate-700 mb-1">
                        المرحلة والصف الدراسي
                      </label>
                      <input
                        type="text"
                        value={videoGrade}
                        onChange={(e) => setVideoGrade(e.target.value)}
                        placeholder="مثال: الصف الحادي عشر (Year 11)"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-brand-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-emerald-500/20 focus:border-brand-emerald-500 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-brand-slate-700 mb-1">
                        اسم المعلم / المحاضر
                      </label>
                      <input
                        type="text"
                        value={videoTeacher}
                        onChange={(e) => setVideoTeacher(e.target.value)}
                        placeholder="مثال: د. طارق عبد الرحمن"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-brand-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-emerald-500/20 focus:border-brand-emerald-500 bg-white"
                      />
                    </div>
                  </div>

                  {/* Security Pipeline Spec Banner */}
                  <div className="p-3 bg-brand-slate-50 border border-brand-slate-200 rounded-xl space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-bold text-brand-slate-800">
                      <Lock className="w-3.5 h-3.5 text-brand-emerald-600" />
                      <span>مواصفات خط أنابيب التشفير الآمن (DRM):</span>
                    </div>
                    <ul className="text-[11px] text-brand-slate-500 space-y-1 list-disc list-inside ps-1">
                      <li>تجزئة تلقائية إلى مقاطع .ts بطول 6 ثوانٍ لكل مقطع</li>
                      <li>تشفير بمفتاح AES-128 عشوائي مولّد في الذاكرة (In-Memory Key)</li>
                      <li>حماية رابط المفتاح عبر مسار `/api/v1/content/hls-key/:id` المشروط بـ JWT</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Drag & Drop Zone and Transcode Progress */}
              <div className="lg:col-span-7 flex flex-col justify-between">
                {/* Drag Drop Container */}
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                      setVideoFile(e.dataTransfer.files[0]);
                      if (!videoTitle) setVideoTitle(e.dataTransfer.files[0].name.replace(/\.[^/.]+$/, ''));
                    }
                  }}
                  className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all ${
                    videoFile
                      ? 'border-brand-emerald-500 bg-brand-emerald-50/20'
                      : 'border-brand-slate-300 hover:border-brand-emerald-500 bg-brand-slate-50/50'
                  }`}
                >
                  <input
                    ref={fileInputVideoRef}
                    type="file"
                    accept="video/mp4,video/x-m4v,video/*"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setVideoFile(e.target.files[0]);
                        if (!videoTitle) setVideoTitle(e.target.files[0].name.replace(/\.[^/.]+$/, ''));
                      }
                    }}
                  />

                  <div className="w-14 h-14 rounded-2xl bg-brand-slate-100 border border-brand-slate-200 text-brand-slate-600 flex items-center justify-center mx-auto mb-3">
                    <UploadCloud className="w-7 h-7 text-brand-emerald-600" />
                  </div>

                  <h4 className="text-sm font-bold text-brand-slate-900">
                    {videoFile ? videoFile.name : 'اسحب وأفلت ملف المحاضرة بتنسيق MP4 هنا'}
                  </h4>
                  <p className="text-xs text-brand-slate-500 mt-1">
                    يدعم ملفات H.264 / AVC بدقة تصل إلى 4K وحتى 4 جيجابايت لكل محاضرة
                  </p>

                  <div className="mt-4 flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => fileInputVideoRef.current?.click()}
                      className="px-4 py-2 bg-brand-slate-900 hover:bg-brand-slate-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
                    >
                      تصفح الملفات من جهازك
                    </button>
                    <button
                      type="button"
                      disabled={isTranscoding}
                      onClick={() => {
                        if (!videoTitle) setVideoTitle('محاضرة الكيمياء الحركية والديناميكا');
                        handleStartSimulatedTranscode();
                      }}
                      className="px-4 py-2 bg-brand-emerald-600 hover:bg-brand-emerald-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm shadow-brand-emerald-950/20"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>بدء محاكاة الرفع والتحويل المباشر</span>
                    </button>
                  </div>
                </div>

                {/* Simulated Pipeline Monitor */}
                <div className="mt-4 p-4 rounded-2xl bg-brand-slate-900 text-white border border-brand-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-2.5 h-2.5 rounded-full ${
                          isTranscoding
                            ? 'bg-amber-400 animate-ping'
                            : transcodeStage === 'READY'
                            ? 'bg-brand-emerald-400'
                            : 'bg-brand-slate-500'
                        }`}
                      />
                      <span className="text-xs font-bold">
                        {isTranscoding
                          ? 'خط أنابيب FFmpeg قيد المعالجة المباشرة'
                          : transcodeStage === 'READY'
                          ? 'اكتملت المعالجة والتشفير بنجاح'
                          : 'خط أنابيب التحويل بانتظار رفع ملف'}
                      </span>
                    </div>

                    <span className="text-xs font-mono font-bold font-numeric text-brand-emerald-400">
                      {transcodeProgress}٪
                    </span>
                  </div>

                  {/* Multi-step pipeline tracker */}
                  <div className="grid grid-cols-4 gap-2 text-center text-[10px]">
                    <div
                      className={`p-1.5 rounded-lg border transition-all ${
                        transcodeProgress >= 25
                          ? 'bg-brand-emerald-500/20 border-brand-emerald-500/40 text-brand-emerald-300'
                          : transcodeStage === 'UPLOADING'
                          ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 animate-pulse'
                          : 'bg-brand-slate-800 border-brand-slate-700 text-brand-slate-400'
                      }`}
                    >
                      ١. رفع MP4 الخام
                    </div>
                    <div
                      className={`p-1.5 rounded-lg border transition-all ${
                        transcodeProgress >= 65
                          ? 'bg-brand-emerald-500/20 border-brand-emerald-500/40 text-brand-emerald-300'
                          : transcodeStage === 'HLS'
                          ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 animate-pulse'
                          : 'bg-brand-slate-800 border-brand-slate-700 text-brand-slate-400'
                      }`}
                    >
                      ٢. تحويل HLS
                    </div>
                    <div
                      className={`p-1.5 rounded-lg border transition-all ${
                        transcodeProgress >= 95
                          ? 'bg-brand-emerald-500/20 border-brand-emerald-500/40 text-brand-emerald-300'
                          : transcodeStage === 'AES_ENCRYPT'
                          ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 animate-pulse'
                          : 'bg-brand-slate-800 border-brand-slate-700 text-brand-slate-400'
                      }`}
                    >
                      ٣. تشفير AES-128
                    </div>
                    <div
                      className={`p-1.5 rounded-lg border transition-all ${
                        transcodeProgress === 100
                          ? 'bg-brand-emerald-500/20 border-brand-emerald-500/40 text-brand-emerald-300'
                          : 'bg-brand-slate-800 border-brand-slate-700 text-brand-slate-400'
                      }`}
                    >
                      ٤. فهرس .m3u8 جاهز
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-brand-slate-800 h-2.5 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-brand-emerald-500 to-teal-400 transition-all duration-200"
                      style={{ width: `${transcodeProgress}%` }}
                    />
                  </div>

                  {/* Pipeline Telemetry Strip */}
                  <div className="flex items-center justify-between text-[11px] text-brand-slate-400 font-numeric pt-1">
                    <span>معدل البث: {transcodeTelemetry.bitrate}</span>
                    <span>المقاطع المشفرة: {transcodeTelemetry.segments} chunk (.ts)</span>
                    <span>الزمن المتبقي: {transcodeTelemetry.timeRemaining}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Digital Library Upload Content */}
        {activeTab === 'pdf' && (
          <div className="p-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Form Metadata */}
              <div className="lg:col-span-5 space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-brand-slate-900 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-blue-600" />
                    بيانات الكتاب والمذكرة الرقمية
                  </h3>
                  <p className="text-xs text-brand-slate-500 mt-0.5">
                    سيتم إدراج علامة مائية جنائية مشفرة عند قيام أي طالب أو ولي أمر بتنزيل الكتاب لمنع إعادة النشر
                  </p>
                </div>

                <form onSubmit={handlePdfUpload} className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-brand-slate-700 mb-1">
                      عنوان الكتاب أو المذكرة
                    </label>
                    <input
                      type="text"
                      required
                      value={pdfTitle}
                      onChange={(e) => setPdfTitle(e.target.value)}
                      placeholder="مثال: دليل تجارب الكيمياء المعملية — الصف العاشر"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-brand-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-brand-slate-700 mb-1">
                        المسار الأكاديمي
                      </label>
                      <select
                        value={pdfDept}
                        onChange={(e) => setPdfDept(e.target.value as Department)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-brand-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
                      >
                        <option value="NATIONAL">وطني (National)</option>
                        <option value="IGCSE">بريطاني (IGCSE)</option>
                        <option value="AMERICAN">أمريكي (American)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-brand-slate-700 mb-1">
                        المادة الدراسية
                      </label>
                      <select
                        value={pdfSubject}
                        onChange={(e) => setPdfSubject(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-brand-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
                      >
                        <option value="الرياضيات">الرياضيات</option>
                        <option value="الفيزياء">الفيزياء</option>
                        <option value="الكيمياء">الكيمياء</option>
                        <option value="اللغة العربية">اللغة العربية</option>
                        <option value="التاريخ">التاريخ والدراسات</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-brand-slate-700 mb-1">
                        المرحلة والصف
                      </label>
                      <input
                        type="text"
                        value={pdfGrade}
                        onChange={(e) => setPdfGrade(e.target.value)}
                        placeholder="الصف العاشر"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-brand-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-brand-slate-700 mb-1">
                        المؤلف أو القسم المسؤول
                      </label>
                      <input
                        type="text"
                        value={pdfAuthor}
                        onChange={(e) => setPdfAuthor(e.target.value)}
                        placeholder="قسم العلوم — مدرسة صفي"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-brand-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isPdfUploading}
                    className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-sm"
                  >
                    {isPdfUploading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>جاري فحص المستند وتجهيز طبقة الحماية...</span>
                      </>
                    ) : (
                      <>
                        <FileCheck className="w-4 h-4" />
                        <span>حفظ المستند في المكتبة وتفعيل العلامة المائية</span>
                      </>
                    )}
                  </button>

                  {pdfWatermarkSuccess && (
                    <div className="p-3 bg-brand-emerald-50 text-brand-emerald-800 border border-brand-emerald-200 rounded-xl text-xs flex items-center gap-2 animate-fade-in">
                      <CheckCircle2 className="w-4 h-4 text-brand-emerald-600 shrink-0" />
                      <span>تمت إضافة الكتاب بنجاح مع ربطه بمحرك العلامة المائية الجنائية.</span>
                    </div>
                  )}
                </form>
              </div>

              {/* Watermark Policy Live Preview Visualizer */}
              <div className="lg:col-span-7 space-y-4">
                <div className="p-4 rounded-2xl bg-brand-slate-50 border border-brand-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-brand-slate-800 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-blue-600" />
                      معاينة محرك العلامة المائية الجنائية (Forensic Watermarking Preview)
                    </span>
                    <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded font-mono font-bold">
                      Dynamic Ghost-Stamps
                    </span>
                  </div>

                  {/* Mock Watermarked Document Page */}
                  <div className="relative bg-white border border-brand-slate-200 rounded-xl p-6 h-64 overflow-hidden shadow-inner flex flex-col justify-between select-none">
                    {/* Ghost Watermark Overlay Grid */}
                    <div className="absolute inset-0 pointer-events-none flex flex-col justify-around opacity-25 -rotate-12 scale-110">
                      {[1, 2, 3].map((row) => (
                        <div key={row} className="flex justify-around text-center text-[10px] font-mono text-rose-700 font-bold whitespace-nowrap">
                          <span>طالب: يوسف أحمد حسن | كود: STU-0094 | IP: 197.38.12.84 | 2026-09-22 15:30</span>
                          <span>طالب: يوسف أحمد حسن | كود: STU-0094 | IP: 197.38.12.84 | 2026-09-22 15:30</span>
                        </div>
                      ))}
                    </div>

                    {/* Fake Document Content Behind Watermark */}
                    <div className="space-y-2 opacity-60">
                      <div className="h-4 bg-brand-slate-300 rounded w-1/3" />
                      <div className="h-2.5 bg-brand-slate-200 rounded w-full" />
                      <div className="h-2.5 bg-brand-slate-200 rounded w-5/6" />
                      <div className="h-2.5 bg-brand-slate-200 rounded w-4/6" />
                    </div>

                    <div className="space-y-2 opacity-60">
                      <div className="h-3 bg-brand-slate-300 rounded w-1/4" />
                      <div className="h-2 bg-brand-slate-200 rounded w-full" />
                      <div className="h-2 bg-brand-slate-200 rounded w-3/4" />
                    </div>

                    {/* Footer Policy Info */}
                    <div className="z-10 bg-white/90 backdrop-blur-sm p-2 rounded-lg border border-brand-slate-200 flex items-center justify-between text-[11px] text-brand-slate-600">
                      <span>محرك التضمين: SafyEdu Dynamic PDF Watermarker</span>
                      <span className="font-mono text-rose-600 font-bold">بصمة المستند: SHA256-GUARD</span>
                    </div>
                  </div>

                  <p className="text-[11px] text-brand-slate-500 leading-relaxed">
                    يتم حقن بيانات الطالب الذي قام بالتنزيل (الاسم، المعرف المدرسي، رقم ولي الأمر، الـ IP والتاريخ) ديناميكياً داخل كل صفحة، مما يمنع تسريب المذكرات على منصات التواصل الاجتماعي.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Content Library Data Table ────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-brand-slate-200 shadow-sm overflow-hidden space-y-4 p-5">
        {/* Table Controls Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-brand-slate-900">
              سجل المحتوى الرقمي المرفوع
            </h2>
            <span className="text-xs font-numeric font-bold bg-brand-slate-100 text-brand-slate-600 px-2 py-0.5 rounded-full">
              {filteredContent.length} ملف
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-brand-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="بحث بالعنوان، المادة أو المعلم..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="ps-9 pe-3 py-1.5 text-xs rounded-xl border border-brand-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-emerald-500/20 focus:border-brand-emerald-500 w-64 bg-brand-slate-50/50"
              />
            </div>

            {/* Type Filters */}
            <div className="flex items-center gap-1 bg-brand-slate-100 p-1 rounded-xl text-xs">
              <button
                onClick={() => setFilterType('ALL')}
                className={`px-3 py-1 rounded-lg font-bold transition-all ${
                  filterType === 'ALL'
                    ? 'bg-white text-brand-slate-900 shadow-sm'
                    : 'text-brand-slate-500 hover:text-brand-slate-900'
                }`}
              >
                الكل
              </button>
              <button
                onClick={() => setFilterType('VIDEO')}
                className={`px-3 py-1 rounded-lg font-bold transition-all ${
                  filterType === 'VIDEO'
                    ? 'bg-white text-brand-slate-900 shadow-sm'
                    : 'text-brand-slate-500 hover:text-brand-slate-900'
                }`}
              >
                فيديو DRM
              </button>
              <button
                onClick={() => setFilterType('PDF')}
                className={`px-3 py-1 rounded-lg font-bold transition-all ${
                  filterType === 'PDF'
                    ? 'bg-white text-brand-slate-900 shadow-sm'
                    : 'text-brand-slate-500 hover:text-brand-slate-900'
                }`}
              >
                المكتبة الرقمية
              </button>
            </div>
          </div>
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs border-collapse">
            <thead>
              <tr className="border-b border-brand-slate-200 bg-brand-slate-50/75 text-brand-slate-500 font-bold">
                <th className="py-3 px-4 text-start">عنوان الملف ونوعه</th>
                <th className="py-3 px-4 text-start">المسار والمادة</th>
                <th className="py-3 px-4 text-start">المعلم / المسؤول</th>
                <th className="py-3 px-4 text-start">الحجم والمدة</th>
                <th className="py-3 px-4 text-start">تقنية الحماية المشفرة</th>
                <th className="py-3 px-4 text-start">حالة المعالجة</th>
                <th className="py-3 px-4 text-start">تاريخ الرفع</th>
                <th className="py-3 px-4 text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-slate-100 text-brand-slate-700">
              {filteredContent.map((item) => {
                const isVideo = item.type === 'VIDEO';
                const dept = deptBadges[item.department];

                return (
                  <tr key={item.id} className="hover:bg-brand-slate-50/80 transition-colors">
                    {/* Title & Icon */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            isVideo
                              ? 'bg-brand-emerald-50 text-brand-emerald-600 border border-brand-emerald-200'
                              : 'bg-blue-50 text-blue-600 border border-blue-200'
                          }`}
                        >
                          {isVideo ? <Film className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
                        </div>
                        <div>
                          <p className="font-bold text-brand-slate-900 line-clamp-1">{item.title}</p>
                          <p className="text-[11px] text-brand-slate-400 font-numeric">
                            {isVideo ? 'بث فيديو مشفر (HLS)' : 'مستند رقمي مائي'} • المعرف: {item.id}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Department & Subject */}
                    <td className="py-3.5 px-4">
                      <div className="space-y-1">
                        <span
                          className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border ${dept.className}`}
                        >
                          {dept.label}
                        </span>
                        <p className="text-[11px] text-brand-slate-600">
                          {item.subject} • {item.grade}
                        </p>
                      </div>
                    </td>

                    {/* Teacher */}
                    <td className="py-3.5 px-4 font-medium text-brand-slate-800">
                      {item.teacherName}
                    </td>

                    {/* Size & Duration */}
                    <td className="py-3.5 px-4 font-numeric text-brand-slate-600">
                      <div>{item.fileSize}</div>
                      {item.duration && (
                        <div className="text-[11px] text-brand-slate-400">{item.duration}</div>
                      )}
                    </td>

                    {/* Protection */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 text-[11px] text-brand-slate-700">
                        <Lock className="w-3.5 h-3.5 text-brand-emerald-600 shrink-0" />
                        <span className="truncate max-w-[190px]">{item.encryption}</span>
                      </div>
                    </td>

                    {/* Status Badge */}
                    <td className="py-3.5 px-4">
                      {item.status === 'READY' && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-brand-emerald-50 text-brand-emerald-700 border border-brand-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>جاهز للبث</span>
                        </span>
                      )}
                      {item.status === 'PROCESSING' && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>جاري التشفير</span>
                        </span>
                      )}
                      {item.status === 'FAILED' && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>فشل التحويل</span>
                        </span>
                      )}
                    </td>

                    {/* Date */}
                    <td className="py-3.5 px-4 text-brand-slate-500 font-numeric text-[11px]">
                      {new Date(item.uploadedAt).toLocaleDateString('ar-EG', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => setSelectedPreview(item)}
                        className="px-2.5 py-1.5 rounded-lg bg-brand-slate-100 hover:bg-brand-emerald-50 hover:text-brand-emerald-700 text-brand-slate-600 text-xs font-bold transition-all flex items-center justify-center gap-1 mx-auto"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>معاينة الأمان</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Test DRM / Watermark Preview Modal ───────────────────────────────── */}
      {selectedPreview && (
        <div className="fixed inset-0 bg-brand-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden border border-brand-slate-200">
            {/* Modal Header */}
            <div className="p-4 border-b border-brand-slate-200 flex items-center justify-between bg-brand-slate-50/50">
              <div className="flex items-center gap-3">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                    selectedPreview.type === 'VIDEO'
                      ? 'bg-brand-emerald-600 text-white'
                      : 'bg-blue-600 text-white'
                  }`}
                >
                  {selectedPreview.type === 'VIDEO' ? <Film className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-brand-slate-900">
                    {selectedPreview.type === 'VIDEO'
                      ? 'فحص مشغل البث المشفر (DRM Stream Player)'
                      : 'فحص العلامة المائية للمستند (PDF Forensic)'}
                  </h3>
                  <p className="text-[11px] text-brand-slate-500 font-numeric">{selectedPreview.id} • {selectedPreview.title}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedPreview(null)}
                className="p-1.5 rounded-lg hover:bg-brand-slate-100 text-brand-slate-500 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              {selectedPreview.type === 'VIDEO' ? (
                <div className="space-y-3">
                  {/* Mock Video Player */}
                  <div className="relative aspect-video bg-brand-slate-950 rounded-xl overflow-hidden flex flex-col justify-between p-4 border border-brand-slate-800">
                    {/* Top Player Badges */}
                    <div className="flex items-center justify-between text-xs text-white z-10">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-brand-emerald-400 animate-pulse" />
                        <span className="font-bold">HLS Stream Live</span>
                        <span className="text-[10px] font-mono bg-brand-emerald-500/20 text-brand-emerald-400 px-2 py-0.5 rounded border border-brand-emerald-500/30">
                          AES-128
                        </span>
                      </div>
                      <span className="text-[11px] text-brand-slate-400 font-numeric">1080p60 • H.264</span>
                    </div>

                    {/* Center Lock / Play Icon */}
                    <div className="flex flex-col items-center justify-center my-auto">
                      <div className="w-14 h-14 rounded-full bg-brand-emerald-600/90 text-white flex items-center justify-center shadow-lg shadow-brand-emerald-900/50">
                        <Play className="w-6 h-6 fill-white ms-0.5" />
                      </div>
                      <p className="text-xs text-brand-slate-300 mt-2 font-medium">
                        المحتوى محمي ضد تسجيل الشاشة وتطبيقات التحميل المباشر
                      </p>
                    </div>

                    {/* Bottom DRM Security Badge */}
                    <div className="bg-brand-slate-900/90 backdrop-blur-md p-2 rounded-lg border border-brand-slate-800 text-[11px] text-brand-slate-300 flex items-center justify-between font-mono">
                      <span>JWT Token: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...</span>
                      <span className="text-brand-emerald-400 font-bold">Key Authenticated</span>
                    </div>
                  </div>

                  {/* Encryption Diagnostics Table */}
                  <div className="bg-brand-slate-50 p-3 rounded-xl border border-brand-slate-200 text-xs space-y-1.5 font-numeric">
                    <div className="flex justify-between text-brand-slate-600">
                      <span>مسار قائمة التشغيل:</span>
                      <span className="font-mono text-brand-slate-900">/api/v1/content/stream/{selectedPreview.id}/master.m3u8</span>
                    </div>
                    <div className="flex justify-between text-brand-slate-600">
                      <span>خادم مفاتيح التشفير:</span>
                      <span className="font-mono text-brand-emerald-700 font-bold">/api/v1/content/hls-key/{selectedPreview.id}</span>
                    </div>
                    <div className="flex justify-between text-brand-slate-600">
                      <span>المقاطع المشفرة (Segments):</span>
                      <span className="font-bold text-brand-slate-900">{selectedPreview.hlsSegments ?? 240} مقطع (.ts)</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Mock PDF Watermark Overlay Display */}
                  <div className="relative h-64 bg-brand-slate-50 rounded-xl border border-brand-slate-200 p-6 flex flex-col justify-between overflow-hidden">
                    <div className="absolute inset-0 pointer-events-none flex flex-col justify-around opacity-30 -rotate-12 scale-110">
                      {[1, 2, 3].map((idx) => (
                        <div key={idx} className="flex justify-around text-center text-xs font-mono text-rose-800 font-bold whitespace-nowrap">
                          <span>طالب: يوسف أحمد حسن | كود: STU-0094 | تليفون: 01029384751 | تاريخ: 2026-09-22</span>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2 opacity-50">
                      <div className="h-4 bg-brand-slate-400 rounded w-1/2" />
                      <div className="h-2.5 bg-brand-slate-300 rounded w-full" />
                      <div className="h-2.5 bg-brand-slate-300 rounded w-5/6" />
                      <div className="h-2.5 bg-brand-slate-300 rounded w-4/6" />
                    </div>

                    <div className="p-3 bg-white/95 rounded-xl border border-brand-slate-200 text-xs text-brand-slate-700 flex items-center justify-between">
                      <span className="font-bold">سياسة التنزيل الآمنة:</span>
                      <span className="text-[11px] text-brand-emerald-700 font-bold">توليد تلقائي للعلامة المائية عند كل طلب تنزيل</span>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 space-y-1">
                    <p className="font-bold">لماذا العلامة المائية الجنائية؟</p>
                    <p className="text-[11px] text-blue-800 leading-relaxed">
                      في حال قام أي طالب بتصوير الورقة أو طباعتها أو إرسالها خارج تطبيق صفي، يمكن للمدرسة فوراً معرفة صاحب الحساب ورقم هاتفه والمطالبة بالتعويض عن تسريب المحتوى الحصري.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-brand-slate-200 bg-brand-slate-50/50 flex justify-end">
              <button
                onClick={() => setSelectedPreview(null)}
                className="px-4 py-2 bg-brand-slate-900 hover:bg-brand-slate-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
              >
                إغلاق نافذة المعاينة
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
