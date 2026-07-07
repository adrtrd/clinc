import React, { useState, useMemo, useEffect } from 'react';
import { supabase } from './supabaseClient';
import { authService, dbService } from './supabaseService';
import { reviewersApi } from './reviewersApi';
import {
  Activity,
  Users,
  Calendar,
  UserCheck,
  FileText,
  Pill,
  BarChart3,
  AlertTriangle,
  Plus,
  Search,
  Edit2,
  Trash2,
  Clock,
  Check,
  X,
  Printer,
  ChevronLeft,
  ChevronRight,
  Menu,
  Phone,
  Heart,
  Stethoscope,
  Info,
  DollarSign,
  TrendingUp,
  FileSpreadsheet,
  AlertCircle,
  CalendarDays,
  CalendarClock,
  CreditCard,
  Landmark,
  Wallet,
  Percent,
  Settings,
  ArrowRight,
  ClipboardList,
  Paperclip,
  ActivitySquare,
  ShieldAlert,
  Sun,
  Moon
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  PieChart,
  Pie,
  Cell
} from 'recharts';

// --- MOCK SERVICES PRICE LIST ---
const defaultServices = [
  { id: 'SRV001', name: 'كشفية استشارية باطنية', price: 25000 },
  { id: 'SRV002', name: 'كشفية استشارية قلبية', price: 35000 },
  { id: 'SRV003', name: 'كشفية أطفال حديثي الولادة', price: 20000 },
  { id: 'SRV004', name: 'تخطيط قلب كهربائي (ECG)', price: 15000 },
  { id: 'SRV005', name: 'سونار أحشاء بطن وحوض', price: 30000 },
  { id: 'SRV006', name: 'تحليل السكر التراكمي HbA1c', price: 10000 },
  { id: 'SRV007', name: 'فحص جهد القلب الكهربائي', price: 45000 }
];

// --- PERMISSIONS ENGINE CONSTANTS ---
const SECTIONS = [
  'dashboard',
  'patients',
  'patient_profile_history',
  'patient_profile_financial',
  'patient_profile_notes',
  'patient_profile_rx',
  'patient_profile_lab',
  'patient_profile_vitals',
  'patient_profile_visits',
  'appointments',
  'doctors',
  'records',
  'prescriptions',
  'inventory',
  'finance_stats',
  'finance_invoices',
  'finance_payments',
  'finance_expenses',
  'finance_prices',
  'reports',
  'users'
];

const COLORS = ['#0d9488', '#0f172a', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899'];

const SECTION_LABELS = {
  dashboard: 'لوحة التحكم الرئيسيّة',
  patients: 'إدارة المراجعين والملفات العامة',
  patient_profile_history: 'تبويب: التاريخ الطبي للمراجع',
  patient_profile_financial: 'تبويب: سجل الفواتير والمستحقات للمراجع',
  patient_profile_notes: 'تبويب: ملاحظات الأطباء الحرة للمراجع',
  patient_profile_rx: 'تبويب: الوصفات الطبية الخاصة للمراجع',
  patient_profile_lab: 'تبويب: الفحوصات وتحاليل المختبر للمراجع',
  patient_profile_vitals: 'تبويب: العلامات الحيوية للمراجع',
  patient_profile_visits: 'تبويب: سجل الزيارات السريرية للمراجع',
  appointments: 'حجز ومتابعة المواعيد والجدولة',
  doctors: 'إدارة طاقم الأطباء والعمولات',
  records: 'السجلات والتشخيصات الطبية',
  prescriptions: 'إصدار وصرف الوصفات الطبية',
  inventory: 'مستودع الأدوية ومخزون الصيدلية',
  finance_stats: 'مالية: إحصائيات الدخل العام والسيولة',
  finance_invoices: 'مالية: فواتير العيادة والذمم المترتبة',
  finance_payments: 'مالية: سندات قبض الدفعات المالية',
  finance_expenses: 'مالية: المصاريف والتشغيل اليومي',
  finance_prices: 'مالية: قائمة تسعير خدمات العيادة والتحاليل',
  reports: 'التقارير والإحصائيات البيانية العامة',
  users: 'إدارة حسابات الموظفين والصلاحيات'
};

// Database storage helper with fallback to API and localStorage
const storage = {
  get: async (key) => {
    try {
      const tenantId = localStorage.getItem('clinic_tenant_id') || 'T101';
      const res = await fetch(`./api/storage/${tenantId}/${encodeURIComponent(key)}`);
      if (res.ok) {
        const data = await res.json();
        return data.value;
      }
      const val = localStorage.getItem(key);
      return val ? JSON.parse(val) : null;
    } catch (e) {
      console.error(`Failed to read key ${key} from api storage`, e);
      const val = localStorage.getItem(key);
      return val ? JSON.parse(val) : null;
    }
  },
  set: async (key, val) => {
    try {
      localStorage.setItem(key, JSON.stringify(val));
      const tenantId = localStorage.getItem('clinic_tenant_id') || 'T101';
      await fetch('./api/storage/set', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenantId, key, value: val })
      });
    } catch (e) {
      console.error(`Failed to write key ${key} to api storage`, e);
    }
  },
  delete: async (key) => {
    try {
      localStorage.removeItem(key);
      const tenantId = localStorage.getItem('clinic_tenant_id') || 'T101';
      await fetch('./api/storage/set', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenantId, key, value: null })
      });
    } catch (e) {
      console.error(`Failed to delete key ${key} from api storage`, e);
    }
  },
  list: async () => {
    try {
      return Object.keys(localStorage);
    } catch (e) {
      return [];
    }
  }
};

// Storage database key constants
const STORAGE_KEYS = {
  patients: 'مراجعين:كل_البيانات',
  appointments: 'مواعيد:كل_البيانات',
  prescriptions: 'وصفات:كل_البيانات',
  records: 'زيارات:كل_البيانات',
  invoices: 'فواتير:كل_البيانات',
  payments: 'مدفوعات:كل_البيانات',
  expenses: 'مصروفات:كل_البيانات',
  inventory: 'مخزون:كل_البيانات',
  services: 'خدمات:كل_البيانات',
  users: 'مستخدمين:كل_البيانات',
  doctors: 'أطباء:كل_البيانات'
};



const createEmptyPermissions = (defaultValue = false) => {
  const perms = {};
  SECTIONS.forEach(sec => {
    perms[sec] = {
      view: defaultValue,
      create: defaultValue,
      edit: defaultValue,
      delete: defaultValue
    };
  });
  return perms;
};

// Helper to determine reviewer classification (جديد / دائم / VIP)
const getPatientClassification = (patient, appointmentsList = [], recordsList = []) => {
  if (patient.isVip) return 'VIP';
  
  // Count completed/past visits
  const apptCount = (appointmentsList || []).filter(a => a.patientId === patient.id && (a.status === 'مكتمل' || a.status === 'مؤكد')).length;
  const recordCount = (recordsList || []).filter(r => r.patientId === patient.id).length;
  const totalVisits = apptCount + recordCount;
  
  if (totalVisits > 3) return 'دائم';
  
  // Check if first visit/registration was within 30 days of 2026-07-02
  const regDateStr = patient.createdAt || (patient.vitals && patient.vitals[0] && patient.vitals[0].date) || '2026-06-15';
  const regDate = new Date(regDateStr);
  const sysDate = new Date('2026-07-02'); // Mock system date
  const diffTime = Math.abs(sysDate - regDate);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays <= 30) return 'جديد';
  
  return 'عادي';
};

// Helper to calculate reviewer financial balance (sum of net - paid for all invoices)
const getPatientBalance = (patient, invoicesList = []) => {
  return (invoicesList || []).reduce((sum, inv) => {
    if (inv.patientId === patient.id) {
      const due = (inv.net || 0) - (inv.paidAmount || 0);
      return sum + (due > 0 ? due : 0);
    }
    return sum;
  }, 0);
};

// Helper to determine reviewer last visit date
const getPatientLastVisit = (patient, appointmentsList = [], recordsList = []) => {
  const dates = [];
  (appointmentsList || []).forEach(a => {
    if (a.patientId === patient.id) {
      const d = new Date(a.date);
      if (!isNaN(d.getTime())) dates.push(d);
    }
  });
  (recordsList || []).forEach(r => {
    if (r.patientId === patient.id) {
      const d = new Date(r.date);
      if (!isNaN(d.getTime())) dates.push(d);
    }
  });
  if (dates.length === 0) return '';
  const maxDate = new Date(Math.max(...dates));
  return maxDate.toISOString().slice(0, 10);
};

const ROLE_TEMPLATES = {
  super_admin: createEmptyPermissions(true),
  branch_admin: createEmptyPermissions(true),
  doctor: {
    ...createEmptyPermissions(false),
    dashboard: { view: true, create: false, edit: false, delete: false },
    patients: { view: true, create: true, edit: true, delete: false },
    patient_profile_history: { view: true, create: true, edit: true, delete: false },
    patient_profile_financial: { view: false, create: false, edit: false, delete: false },
    patient_profile_notes: { view: true, create: true, edit: true, delete: false },
    patient_profile_rx: { view: true, create: true, edit: true, delete: false },
    patient_profile_lab: { view: true, create: true, edit: true, delete: false },
    patient_profile_vitals: { view: true, create: true, edit: true, delete: false },
    patient_profile_visits: { view: true, create: true, edit: true, delete: false },
    appointments: { view: true, create: false, edit: false, delete: false },
    doctors: { view: true, create: false, edit: false, delete: false },
    records: { view: true, create: true, edit: true, delete: false },
    prescriptions: { view: true, create: true, edit: true, delete: false },
    inventory: { view: true, create: false, edit: false, delete: false }
  },
  reception: {
    ...createEmptyPermissions(false),
    dashboard: { view: true, create: false, edit: false, delete: false },
    patients: { view: true, create: true, edit: true, delete: false },
    patient_profile_history: { view: false, create: false, edit: false, delete: false },
    patient_profile_financial: { view: true, create: true, edit: true, delete: false },
    patient_profile_notes: { view: false, create: false, edit: false, delete: false },
    patient_profile_rx: { view: false, create: false, edit: false, delete: false },
    patient_profile_lab: { view: false, create: false, edit: false, delete: false },
    patient_profile_vitals: { view: true, create: true, edit: true, delete: false },
    patient_profile_visits: { view: true, create: true, edit: true, delete: false },
    appointments: { view: true, create: true, edit: true, delete: false },
    doctors: { view: true, create: false, edit: false, delete: false },
    finance_stats: { view: false, create: false, edit: false, delete: false },
    finance_invoices: { view: true, create: true, edit: true, delete: false },
    finance_payments: { view: true, create: true, edit: false, delete: false },
    finance_expenses: { view: false, create: false, edit: false, delete: false },
    finance_prices: { view: true, create: false, edit: false, delete: false }
  },
  pharmacy: {
    ...createEmptyPermissions(false),
    dashboard: { view: true, create: false, edit: false, delete: false },
    patients: { view: true, create: false, edit: false, delete: false },
    patient_profile_rx: { view: true, create: false, edit: false, delete: false },
    doctors: { view: true, create: false, edit: false, delete: false },
    prescriptions: { view: true, create: false, edit: true, delete: false },
    inventory: { view: true, create: true, edit: true, delete: false }
  },
  laboratory: {
    ...createEmptyPermissions(false),
    dashboard: { view: true, create: false, edit: false, delete: false },
    patients: { view: true, create: false, edit: false, delete: false },
    patient_profile_lab: { view: true, create: true, edit: true, delete: false },
    doctors: { view: true, create: false, edit: false, delete: false }
  }
};

const DEFAULT_USERS = [
  {
    id: 'USR101',
    name: 'أحمد الفارسي (مدير عام)',
    username: 'admin',
    password: '123',
    branch: 'الكل',
    role: 'super_admin',
    status: 'نشط',
    lastLogin: '2026-07-02 10:15',
    permissions: ROLE_TEMPLATES.super_admin,
    auditTrail: [
      { date: '2026-07-01 09:00', action: 'إنشاء الحساب وتفعيل الصلاحيات الكاملة', performedBy: 'النظام تلقائياً' }
    ]
  },
  {
    id: 'USR102',
    name: 'أ. علي العتيبي (مدير فرع البصرة)',
    username: 'basra_admin',
    password: '123',
    branch: 'البصرة',
    role: 'branch_admin',
    status: 'نشط',
    lastLogin: '2026-07-02 09:30',
    permissions: ROLE_TEMPLATES.branch_admin,
    auditTrail: [
      { date: '2026-07-01 09:15', action: 'إنشاء حساب مدير فرع البصرة وتعيين الصلاحيات الافتراضية', performedBy: 'أحمد الفارسي' }
    ]
  },
  {
    id: 'USR103',
    name: 'د. خالد الشمري',
    username: 'dr_khaled',
    password: '123',
    branch: 'بغداد',
    role: 'doctor',
    doctorId: 'DOC01',
    status: 'نشط',
    lastLogin: '2026-07-02 08:00',
    seeAllBranchPatients: true,
    seeAllClinicPatients: false,
    permissions: {
      ...ROLE_TEMPLATES.doctor
    },
    auditTrail: [
      { date: '2026-07-01 09:30', action: 'إنشاء حساب طبيب وتخصيص صلاحية الاطلاع على كل مرضى الفرع', performedBy: 'أحمد الفارسي' }
    ]
  },
  {
    id: 'USR104',
    name: 'د. سارة القحطاني',
    username: 'dr_sara',
    password: '123',
    branch: 'البصرة',
    role: 'doctor',
    doctorId: 'DOC02',
    status: 'نشط',
    lastLogin: '2026-07-01 14:20',
    seeAllBranchPatients: false,
    seeAllClinicPatients: false,
    permissions: {
      ...ROLE_TEMPLATES.doctor
    },
    auditTrail: [
      { date: '2026-07-01 09:45', action: 'إنشاء حساب طبيب (مرضاه المباشرين فقط)', performedBy: 'علي العتيبي' }
    ]
  },
  {
    id: 'USR105',
    name: 'سارة علي (استقبال بغداد)',
    username: 'reception_baghdad',
    password: '123',
    branch: 'بغداد',
    role: 'reception',
    status: 'نشط',
    lastLogin: '2026-07-02 07:45',
    permissions: {
      ...ROLE_TEMPLATES.reception
    },
    auditTrail: [
      { date: '2026-07-01 10:00', action: 'إنشاء حساب موظفة استقبال لفرع بغداد', performedBy: 'أحمد الفارسي' }
    ]
  },
  {
    id: 'USR106',
    name: 'صيدلي أحمد (صيدلية بغداد)',
    username: 'ph_baghdad',
    password: '123',
    branch: 'بغداد',
    role: 'pharmacy',
    status: 'نشط',
    lastLogin: '2026-07-02 08:30',
    permissions: {
      ...ROLE_TEMPLATES.pharmacy
    },
    auditTrail: [
      { date: '2026-07-01 10:15', action: 'إنشاء حساب صيدلي لفرع بغداد', performedBy: 'أحمد الفارسي' }
    ]
  },
  {
    id: 'USR107',
    name: 'محلل عمر (مختبر البصرة)',
    username: 'lab_basra',
    password: '123',
    branch: 'البصرة',
    role: 'laboratory',
    status: 'معطّل',
    lastLogin: '2026-06-30 11:15',
    permissions: {
      ...ROLE_TEMPLATES.laboratory
    },
    auditTrail: [
      { date: '2026-07-01 10:30', action: 'إنشاء حساب محلل مختبر البصرة', performedBy: 'علي العتيبي' },
      { date: '2026-07-02 12:00', action: 'تعطيل الحساب مؤقتاً لمراجعة النشاط', performedBy: 'علي العتيبي' }
    ]
  }
];

// --- MOCK DATABASE INITIAL VALUES ---
const initialPatients = [
  { 
    id: 'PT101', 
    name: 'أحمد الفارسي', 
    gender: 'ذكر', 
    age: 34, 
    phone: '07712345678', 
    bloodGroup: 'A+', 
    address: 'بغداد، المنصور', 
    branch: 'بغداد',
    emergencyContact: 'ياسر الفارسي (أخ) - 0770998877',
    insuranceId: 'T-100234', 
    notes: 'مريض سكري من النوع الثاني، لديه حساسية شديدة من البنسلين ومشتقاته.',
    chronicDiseases: 'سكري النوع الثاني، ارتفاع ضغط الدم الشرياني',
    allergies: 'البنسلين، الفول السوداني',
    pastSurgeries: 'عملية الفتق الإربي (2018)، استئصال الزائدة الدودية (2010)',
    currentMeds: 'جلوكوفاج 1000ملغ (مرتين يومياً)، أملوديبين 5ملغ (مرة صباحاً)',
    familyHistory: 'الوالد مصاب بجلطة قلبية مبكرة، الوالدة مصابة بالسكري النوع الثاني',
    labResults: [
      { name: 'تحليل السكر التراكمي HbA1c', date: '2026-06-15', result: '7.2% (مرتفع)', attachment: 'HbA1c_Report.pdf' },
      { name: 'فحص الدهون الثلاثية والكوليسترول', date: '2026-05-10', result: 'الكوليسترول: 195 ملغ/دسل (طبيعي)', attachment: 'Lipid_Profile.pdf' }
    ],
    vitals: [
      { date: '2026-05-10', bpSystolic: 135, bpDiastolic: 85, sugar: 140, hr: 72, weight: 82, height: 178, bmi: 25.9 },
      { date: '2026-06-15', bpSystolic: 130, bpDiastolic: 82, sugar: 132, hr: 74, weight: 80, height: 178, bmi: 25.2 },
      { date: '2026-07-02', bpSystolic: 128, bpDiastolic: 80, sugar: 125, hr: 70, weight: 79, height: 178, bmi: 24.9 }
    ]
  },
  { 
    id: 'PT102', 
    name: 'فاطمة العتيبي', 
    gender: 'أنثى', 
    age: 28, 
    phone: '07876543210', 
    bloodGroup: 'O-', 
    address: 'البصرة، العشار', 
    branch: 'البصرة',
    emergencyContact: 'علي العتيبي (زوج) - 0780221144',
    insuranceId: 'B-998231', 
    notes: 'حامل في الشهر الخامس، متابعة دورية للجنين وضغط الدم وتناول فيتامينات حوامل.',
    chronicDiseases: 'لا يوجد',
    allergies: 'الفراولة (حساسية خفيفة)، صبغات اليود',
    pastSurgeries: 'لا يوجد',
    currentMeds: 'حمض الفوليك 5ملغ، مكمل غذائي حديد وكالسيوم',
    familyHistory: 'لا يوجد أمراض وراثية معروفة بالخلفية العائلية',
    labResults: [
      { name: 'صورة الدم الكاملة CBC', date: '2026-06-20', result: 'الهيموغلوبين: 11.5 غ/دسل (طبيعي للحوامل)', attachment: 'CBC_Fatima.pdf' }
    ],
    vitals: [
      { date: '2026-04-12', bpSystolic: 115, bpDiastolic: 70, sugar: 88, hr: 78, weight: 64, height: 162, bmi: 24.4 },
      { date: '2026-06-20', bpSystolic: 118, bpDiastolic: 72, sugar: 90, hr: 80, weight: 68, height: 162, bmi: 25.9 }
    ]
  },
  { 
    id: 'PT103', 
    name: 'عمر الحربي', 
    gender: 'ذكر', 
    age: 45, 
    phone: '07911122233', 
    bloodGroup: 'B+', 
    address: 'أربيل، عينكاوة', 
    branch: 'أربيل',
    emergencyContact: 'منى الحربي (زوجة) - 0790445566',
    insuranceId: 'بدون تأمين', 
    notes: 'متابعة بعد عملية استئصال الغدة الدرقية، يعالج بالثايروكسين بشكل مستمر مدى الحياة.',
    chronicDiseases: 'خمول الغدة الدرقية بعد الاستئصال',
    allergies: 'السلفا (Sulfa Drugs)',
    pastSurgeries: 'استئصال كلي للغدة الدرقية لوجود عقد حميدة (2024)',
    currentMeds: 'ليفوثيروكسين 100ميكروغرام (حبة واحدة يومياً على الريق)',
    familyHistory: 'الخال مصاب بورم الغدة الدرقية',
    labResults: [
      { name: 'فحص هرمونات الغدة TSH & Free T4', date: '2026-05-30', result: 'TSH: 2.1 mIU/L (طبيعي ومستقر)', attachment: 'Thyroid_Panel.pdf' }
    ],
    vitals: [
      { date: '2026-05-30', bpSystolic: 122, bpDiastolic: 78, sugar: 95, hr: 68, weight: 77, height: 172, bmi: 26.0 }
    ]
  }
];

const initialDoctors = [
  { id: 'DOC01', name: 'د. خالد الشمري', specialty: 'استشاري أمراض القلب والأوعية', phone: '07709998881', workingDays: ['السبت', 'الاثنين', 'الأربعاء'], email: 'k.shammari@shifa.com', shareRate: 35, branch: 'بغداد' },
  { id: 'DOC02', name: 'د. سارة القحطاني', specialty: 'أخصائية طب الأطفال وحديثي الولادة', phone: '07808887772', workingDays: ['الأحد', 'الثلاثاء', 'الخميس'], email: 's.qahtani@shifa.com', shareRate: 30, branch: 'البصرة' },
  { id: 'DOC03', name: 'د. محمد العتيبي', specialty: 'استشاري الأمراض الباطنية والجهاز الهضمي', phone: '07907776663', workingDays: ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'], email: 'm.otaibi@shifa.com', shareRate: 40, branch: 'بغداد' },
  { id: 'DOC04', name: 'د. أمل المطيري', specialty: 'أخصائية أمراض النساء والتوليد والعقم', phone: '07506665554', workingDays: ['السبت', 'الأربعاء', 'الخميس'], email: 'a.mutairi@shifa.com', shareRate: 30, branch: 'أربيل' }
];

const initialAppointments = [
  { id: 'APT201', patientId: 'PT101', doctorId: 'DOC03', date: '2026-07-02', time: '10:00', reason: 'مراجعة قراءة السكر التراكمي وتعديل الجرعات', type: 'متابعة', status: 'مؤكد', billed: true, branch: 'بغداد' },
  { id: 'APT202', patientId: 'PT101', doctorId: 'DOC03', date: '2026-07-02', time: '11:30', reason: 'فحص سكر مفاجئ ومغص معوي', type: 'طارئة', status: 'منتظر', billed: false, branch: 'بغداد' },
  { id: 'APT203', patientId: 'PT103', doctorId: 'DOC01', date: '2026-07-02', time: '13:00', reason: 'استشارة طبية بخصوص ألم خفيف بالصدر', type: 'كشفية', status: 'مؤكد', billed: false, branch: 'بغداد' },
  { id: 'APT204', patientId: 'PT102', doctorId: 'DOC04', date: '2026-07-03', time: '09:00', reason: 'أشعة صوتية (سونار) دورية للحمل', type: 'كشفية', status: 'مؤكد', billed: false, branch: 'أربيل' },
  { id: 'APT205', patientId: 'PT102', doctorId: 'DOC04', date: '2026-07-01', time: '16:00', reason: 'متابعة الحمل الدورية وحساب السونار', type: 'متابعة', status: 'مكتمل', billed: true, branch: 'أربيل' }
];

const initialMedicalRecords = [
  { id: 'REC301', patientId: 'PT101', doctorId: 'DOC03', date: '2026-06-15', diagnosis: 'سكري غير منضبط مع مغص معوي', notes: 'تم توجيه المريض بالالتزام بالحمية الغذائية وزيادة جرعة الميتفورمين لتصبح 1000 ملغ مرتين يومياً. العلامات الحيوية مستقرة.', vitals: { bp: '130/85', temp: '36.8', hr: '78' }, branch: 'بغداد' },
  { id: 'REC302', patientId: 'PT101', doctorId: 'DOC03', date: '2026-07-02', diagnosis: 'سكري نوع ثاني مستقر وجفاف بسيط', notes: 'متابعة سريعة. القراءات ممتازة ومؤشرات التحسن واضحة. يرجى الاستمرار على الجرعة الحالية.', vitals: { bp: '128/80', temp: '37.0', hr: '70' }, branch: 'بغداد' }
];

const initialPrescriptions = [
  {
    id: 'PR401',
    patientId: 'PT101',
    doctorId: 'DOC03',
    date: '2026-06-15',
    medications: [
      { name: 'جلوكوفاج (ميتفورمين) 1000 ملغ', dose: 'حبة واحدة', freq: 'مرتين يومياً بعد الأكل', duration: '3 أشهر' },
      { name: 'أوميبرازول (حموضة) 20 ملغ', dose: 'حبة واحدة', freq: 'مرة واحدة صباحاً على الريق', duration: 'شهر واحد' }
    ],
    notes: 'الالتزام التام بمواعيد الأكل والمتابعة بعد شهرين لفحص الكلى والسكر التراكمي.',
    status: 'مصروفة',
    branch: 'بغداد'
  },
  {
    id: 'PR402',
    patientId: 'PT101',
    doctorId: 'DOC03',
    date: '2026-07-02',
    medications: [
      { name: 'أملوديبين (ضغط الدم) 5 ملغ', dose: 'حبة واحدة', freq: 'مرة واحدة مساءً', duration: 'شهرين' }
    ],
    notes: 'الرجاء فحص الضغط كل صباح.',
    status: 'غير مصروفة',
    branch: 'بغداد'
  }
];

const initialInventory = [
  { id: 'MED501', name: 'جلوكوفاج (ميتفورمين) 1000 ملغ', quantity: 120, minQuantity: 50, expiryDate: '2028-12-01', price: 18000, branch: 'بغداد' },
  { id: 'MED502', name: 'أوميبرازول (حموضة) 20 ملغ', quantity: 15, minQuantity: 40, expiryDate: '2026-09-15', price: 10000, branch: 'بغداد' },
  { id: 'MED503', name: 'أموكسيسيلين (مضاد حيوي) 500 ملغ', quantity: 95, minQuantity: 30, expiryDate: '2027-05-10', price: 15000, branch: 'بغداد' },
  { id: 'MED504', name: 'أملوديبين (ضغط الدم) 5 ملغ', quantity: 200, minQuantity: 40, expiryDate: '2029-01-20', price: 8000, branch: 'بغداد' },
  { id: 'MED505', name: 'إنسولين لانتوس (قلم سولوستار)', quantity: 8, minQuantity: 15, expiryDate: '2026-08-30', price: 65000, branch: 'بغداد' }
];

const initialInvoices = [
  { id: 'INV001', patientId: 'PT101', doctorId: 'DOC03', date: '2026-06-15', items: [{ name: 'كشفية استشارية باطنية', price: 25000 }, { name: 'تحليل السكر التراكمي HbA1c', price: 10000 }], discount: 5000, tax: 0, total: 35000, net: 30000, paidAmount: 30000, status: 'مسددة', branch: 'بغداد' },
  { id: 'INV002', patientId: 'PT102', doctorId: 'DOC04', date: '2026-07-01', items: [{ name: 'كشفية استشارية قلبية', price: 35000 }, { name: 'سونار أحشاء بطن وحوض', price: 30000 }], discount: 0, tax: 5000, total: 65000, net: 70000, paidAmount: 40000, status: 'جزئية', branch: 'البصرة' },
  { id: 'INV003', patientId: 'PT101', doctorId: 'DOC03', date: '2026-07-02', items: [{ name: 'تخطيط قلب كهربائي (ECG)', price: 15000 }], discount: 0, tax: 0, total: 15000, net: 15000, paidAmount: 0, status: 'غير مسددة', branch: 'بغداد' }
];

const initialPayments = [
  { id: 'PAY001', invoiceId: 'INV001', amount: 30000, date: '2026-06-15', method: 'نقدي', branch: 'بغداد' },
  { id: 'PAY002', invoiceId: 'INV002', amount: 40000, date: '2026-07-01', method: 'بطاقة', branch: 'البصرة' }
];

const initialExpenses = [
  { id: 'EXP001', category: 'إيجار', name: 'إيجار مقر مجمع العيادات الطبي لشهر حزيران', amount: 1200000, date: '2026-06-01', branch: 'بغداد' },
  { id: 'EXP002', category: 'رواتب', name: 'رواتب موظفي الاستقبال والتمريض والمساعدين', amount: 950000, date: '2026-06-25', branch: 'البصرة' },
  { id: 'EXP003', category: 'أدوية ومستلزمات', name: 'شراء أجهزة تعقيم ومستلزمات طبية للاستعمال الواحد', amount: 350000, date: '2026-06-28', branch: 'أربيل' },
  { id: 'EXP004', category: 'خدمات', name: 'فاتورة الكهرباء والماء ومزود الإنترنت للعيادة', amount: 180000, date: '2026-06-30', branch: 'بغداد' }
];

function App() {
  // Navigation State
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [financeSubTab, setFinanceSubTab] = useState('stats'); // stats, invoices, payments, expenses, prices, reports
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [isMySQLMode, setIsMySQLMode] = useState(!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_ANON_KEY);
  const [toasts, setToasts] = useState([]);
  const [pulsingItemIds, setPulsingItemIds] = useState(new Set());

  // --- STATE-BASED DATABASE ---
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [medicalRecords, setMedicalRecords] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [services, setServices] = useState([]);

  // --- USER & SESSION STATE ---
  const [users, setUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState({
    id: 'USR_TENANT_T101',
    username: 'gm_t101',
    name: 'مستشفى الحياة التخصصي (تجربة)',
    role: 'super_admin',
    branch: 'الكل',
    branchId: 'b1000000-0000-0000-0000-000000000001',
    status: 'نشط'
  }); // default logged in after storage resolves

  // Theme Dark/Light Mode state
  const [isDarkMode, setIsDarkMode] = useState(() => localStorage.getItem('theme') === 'dark');

  // Active Detailed Reviewer state for Supabase Mode
  const [activeReviewerData, setActiveReviewerData] = useState(null);
  const [isActiveReviewerLoading, setIsActiveReviewerLoading] = useState(false);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  const [userModal, setUserModal] = useState({ open: false, mode: 'add', data: null });
  const [doctorModal, setDoctorModal] = useState({ open: false, mode: 'add', data: null });
  const [selectedUserForPermissions, setSelectedUserForPermissions] = useState(null);
  const [duplicateModal, setDuplicateModal] = useState({ open: false, existingPatient: null, pendingData: null });

  // Helper for Toast alerts
  const triggerToast = (message, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4500);
  };

  // Helper for play Notification Sound
  const playNotificationSound = () => {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5 note
      gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.15);
    } catch (e) {
      console.warn("Audio Context blocked or unsupported:", e);
    }
  };

  // Helper for visual item pulse animations
  const triggerVisualPulse = (id) => {
    if (!id) return;
    setPulsingItemIds(prev => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
    setTimeout(() => {
      setPulsingItemIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }, 4000);
  };

  // Load database - supports both MySQL Mode and Supabase Mode
  const loadAllData = async () => {
    setIsLoadingData(true);
    try {
      if (isMySQLMode) {
        const [
          storedDocs,
          storedPatients,
          storedAppts,
          storedPrescs,
          storedRecords,
          storedInvoices,
          storedPayments,
          storedExpenses,
          storedInv,
          storedServices,
          storedUsers
        ] = await Promise.all([
          storage.get(STORAGE_KEYS.doctors),
          storage.get(STORAGE_KEYS.patients),
          storage.get(STORAGE_KEYS.appointments),
          storage.get(STORAGE_KEYS.prescriptions),
          storage.get(STORAGE_KEYS.records),
          storage.get(STORAGE_KEYS.invoices),
          storage.get(STORAGE_KEYS.payments),
          storage.get(STORAGE_KEYS.expenses),
          storage.get(STORAGE_KEYS.inventory),
          storage.get(STORAGE_KEYS.services),
          storage.get(STORAGE_KEYS.users)
        ]);

        setDoctors(storedDocs && storedDocs.length > 0 ? storedDocs : initialDoctors);
        setPatients(storedPatients && storedPatients.length > 0 ? storedPatients : initialPatients);
        setAppointments(storedAppts && storedAppts.length > 0 ? storedAppts : initialAppointments);
        setPrescriptions(storedPrescs && storedPrescs.length > 0 ? storedPrescs : initialPrescriptions);
        setMedicalRecords(storedRecords && storedRecords.length > 0 ? storedRecords : initialMedicalRecords);
        setInvoices(storedInvoices && storedInvoices.length > 0 ? storedInvoices : initialInvoices);
        setPayments(storedPayments && storedPayments.length > 0 ? storedPayments : initialPayments);
        setExpenses(storedExpenses && storedExpenses.length > 0 ? storedExpenses : initialExpenses);
        setInventory(storedInv && storedInv.length > 0 ? storedInv : initialInventory);
        setServices(storedServices && storedServices.length > 0 ? storedServices : [
          { id: 'SRV01', name: 'كشفية استشارية باطنية', price: 25000, category: 'كشفية', branch: 'بغداد' },
          { id: 'SRV02', name: 'تحليل السكر التراكمي HbA1c', price: 10000, category: 'تحليل', branch: 'بغداد' },
          { id: 'SRV03', name: 'تخطيط قلب كهربائي (ECG)', price: 15000, category: 'تخطيط', branch: 'بغداد' },
          { id: 'SRV04', name: 'سونار أحشاء بطن وحوض', price: 30000, category: 'أشعة', branch: 'البصرة' }
        ]);
        setUsers(storedUsers && storedUsers.length > 0 ? storedUsers : DEFAULT_USERS);
      } else {
        // Supabase mode
        const [
          docs,
          pats,
          appts,
          visits,
          prescs,
          inv,
          invs,
          pays,
          exps,
          srvs,
          usrs
        ] = await Promise.all([
          dbService.getDoctors(),
          reviewersApi.getReviewers(),
          dbService.getAppointments(),
          dbService.getVisits(),
          dbService.getPrescriptions(),
          dbService.getInventory(),
          dbService.getInvoices(),
          dbService.getPayments(),
          dbService.getExpenses(),
          dbService.getPriceList(),
          dbService.getUsers()
        ]);

        setDoctors(docs);
        setPatients(pats);
        setAppointments(appts);
        setMedicalRecords(visits);
        setPrescriptions(prescs);
        setInventory(inv);
        setInvoices(invs);
        setPayments(pays);
        setExpenses(exps);
        setServices(srvs);
        setUsers(usrs);
      }
    } catch (err) {
      console.error("Error loading data:", err);
      triggerToast("خطأ في تحميل قاعدة البيانات.", "error");
    } finally {
      setIsLoadingData(false);
    }
  };

  // Fetch detailed reviewer profile in Supabase mode
  useEffect(() => {
    const fetchActiveReviewer = async () => {
      if (!selectedPatientId) {
        setActiveReviewerData(null);
        return;
      }
      if (isMySQLMode) {
        return;
      }
      try {
        setIsActiveReviewerLoading(true);
        const data = await reviewersApi.getReviewerById(selectedPatientId);
        if (!data) {
          setActiveReviewerData(null);
          return;
        }
        
        // Flatten medicalHistory fields and compute properties for UI compatibility
        const history = data.medicalHistory || {};
        
        // Map database vitals structure to frontend charting structure
        const mappedVitals = (data.vitals || []).map(v => {
          const bpStr = v.bloodPressure || '120/80';
          const [sys, dia] = bpStr.split('/').map(n => parseInt(n) || 120);
          const weight = parseFloat(v.weight) || 70;
          const height = parseFloat(v.height) || 170;
          const bmi = parseFloat((weight / Math.pow(height / 100, 2)).toFixed(1)) || 24.2;
          return {
            date: v.date,
            bpSystolic: sys,
            bpDiastolic: dia,
            hr: v.pulse || v.hr || 72,
            sugar: v.sugar || 90,
            weight: weight,
            height: height,
            bmi: bmi
          };
        }).sort((a, b) => a.date.localeCompare(b.date));

        const flatReviewer = {
          ...data,
          name: data.fullName,
          bloodGroup: data.bloodType || 'A+',
          insuranceId: data.insuranceId || 'بدون تأمين',
          chronicDiseases: Array.isArray(history.chronic_diseases) ? history.chronic_diseases.join('، ') : (history.chronic_diseases || 'لا يوجد'),
          allergies: Array.isArray(history.allergies) ? history.allergies.join('، ') : (history.allergies || 'لا يوجد'),
          pastSurgeries: history.past_surgeries || 'لا يوجد',
          currentMeds: history.current_meds || 'لا يوجد',
          familyHistory: history.family_history || 'لا يوجد',
          
          records: data.visits || [],
          appointments: data.appointments || [],
          prescriptions: data.prescriptions || [],
          labResults: data.labRequests || [],
          invoices: data.invoices || [],
          payments: data.payments || [],
          vitals: mappedVitals,
          
          balance: data.invoices ? data.invoices.reduce((acc, curr) => acc + ((curr.finalAmount || curr.amount || 0) - (curr.paidAmount || 0)), 0) : 0,
          lastVisit: data.visits && data.visits.length > 0 ? data.visits[0].visitDate : '2026-07-02',
          totalVisits: (data.visits || []).length,
          classification: data.category || 'عادي'
        };
        setActiveReviewerData(flatReviewer);
      } catch (err) {
        console.error("Failed to fetch detailed reviewer profile:", err);
        triggerToast("خطأ في تحميل سجلات المراجع التفصيلية.", "error");
      } finally {
        setIsActiveReviewerLoading(false);
      }
    };
    fetchActiveReviewer();
  }, [selectedPatientId, isMySQLMode]);

  // Check auth session and fetch data on mount
  useEffect(() => {
    const checkSession = async () => {
      try {
        const tenantId = localStorage.getItem('clinic_tenant_id');
        const storedUser = localStorage.getItem('clinic_current_user');
        
        if (isMySQLMode && tenantId) {
          const userObj = storedUser ? JSON.parse(storedUser) : {
            id: 'USR_TENANT_' + tenantId,
            username: 'gm_' + tenantId.toLowerCase(),
            name: 'مدير العيادة',
            role: 'super_admin',
            branch: 'الكل',
            branchId: 'b1000000-0000-0000-0000-000000000001',
            status: 'نشط'
          };
          setCurrentUser(userObj);
          await loadAllData();
          return;
        }

        if (!isMySQLMode) {
          const user = await authService.getCurrentUser();
          if (user) {
            setCurrentUser(user);
            await loadAllData();
          }
        }
      } catch (err) {
        console.error("Auth session check failed:", err);
      } finally {
        setIsLoadingData(false);
      }
    };
    checkSession();
  }, [isMySQLMode]);

  // Supabase Real-time postgres changes subscription
  useEffect(() => {
    if (!currentUser) return;

    // Listen to appointments table changes
    const appointmentsChannel = supabase
      .channel('public-appointments-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'appointments' },
        async (payload) => {
          console.log('Realtime Appointment Event:', payload);
          const docs = await dbService.getAppointments();
          setAppointments(docs);

          if (payload.eventType === 'INSERT') {
            const newAppt = payload.new;
            if (currentUser.role === 'doctor' && newAppt.doctor_id === currentUser.doctorId) {
              triggerVisualPulse(newAppt.id);
              triggerToast('تم حجز موعد جديد لك بالعيادة!', 'info');
              playNotificationSound();
            }
            if (currentUser.role === 'receptionist' && newAppt.branch_id === currentUser.branchId) {
              triggerVisualPulse(newAppt.id);
            }
          }
        }
      )
      .subscribe();

    // Listen to prescriptions table changes (Pharmacy Queue)
    const prescriptionsChannel = supabase
      .channel('public-prescriptions-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'prescriptions' },
        async (payload) => {
          console.log('Realtime Prescription Event:', payload);
          const prescs = await dbService.getPrescriptions();
          setPrescriptions(prescs);

          if (payload.eventType === 'INSERT') {
            const newRx = payload.new;
            if (currentUser.role === 'pharmacy' && newRx.branch_id === currentUser.branchId) {
              triggerVisualPulse(newRx.id);
              triggerToast('تم تلقي وصفة طبية جديدة للصرف!', 'success');
              playNotificationSound();
            }
          }
        }
      )
      .subscribe();

    // Listen to lab_requests table changes (Laboratory Queue)
    const labRequestsChannel = supabase
      .channel('public-lab-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'lab_requests' },
        async (payload) => {
          console.log('Realtime Lab Request Event:', payload);
          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            const pats = await dbService.getPatients();
            setPatients(pats);

            const newLab = payload.new;
            if (currentUser.role === 'laboratory' && newLab.branch_id === currentUser.branchId && payload.eventType === 'INSERT') {
              triggerToast('طلب تحليل جديد بالانتظار بقسم المختبر!', 'info');
              playNotificationSound();
            }
            if (currentUser.role === 'doctor' && newLab.doctor_id === currentUser.doctorId && newLab.status === 'completed') {
              triggerToast('نتيجة فحص طبي جاهزة الآن للمراجعة!', 'success');
              playNotificationSound();
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(appointmentsChannel);
      supabase.removeChannel(prescriptionsChannel);
      supabase.removeChannel(labRequestsChannel);
    };
  }, [currentUser]);

  // MySQL Mode Auto-saving hooks
  useEffect(() => {
    if (!isLoadingData && isMySQLMode) {
      storage.set(STORAGE_KEYS.patients, patients).catch(err => console.error(err));
    }
  }, [patients, isLoadingData, isMySQLMode]);

  useEffect(() => {
    if (!isLoadingData && isMySQLMode) {
      storage.set(STORAGE_KEYS.appointments, appointments).catch(err => console.error(err));
    }
  }, [appointments, isLoadingData, isMySQLMode]);

  useEffect(() => {
    if (!isLoadingData && isMySQLMode) {
      storage.set(STORAGE_KEYS.prescriptions, prescriptions).catch(err => console.error(err));
    }
  }, [prescriptions, isLoadingData, isMySQLMode]);

  useEffect(() => {
    if (!isLoadingData && isMySQLMode) {
      storage.set(STORAGE_KEYS.records, medicalRecords).catch(err => console.error(err));
    }
  }, [medicalRecords, isLoadingData, isMySQLMode]);

  useEffect(() => {
    if (!isLoadingData && isMySQLMode) {
      storage.set(STORAGE_KEYS.invoices, invoices).catch(err => console.error(err));
    }
  }, [invoices, isLoadingData, isMySQLMode]);

  useEffect(() => {
    if (!isLoadingData && isMySQLMode) {
      storage.set(STORAGE_KEYS.payments, payments).catch(err => console.error(err));
    }
  }, [payments, isLoadingData, isMySQLMode]);

  useEffect(() => {
    if (!isLoadingData && isMySQLMode) {
      storage.set(STORAGE_KEYS.expenses, expenses).catch(err => console.error(err));
    }
  }, [expenses, isLoadingData, isMySQLMode]);

  useEffect(() => {
    if (!isLoadingData && isMySQLMode) {
      storage.set(STORAGE_KEYS.inventory, inventory).catch(err => console.error(err));
    }
  }, [inventory, isLoadingData, isMySQLMode]);

  useEffect(() => {
    if (!isLoadingData && isMySQLMode) {
      storage.set(STORAGE_KEYS.services, services).catch(err => console.error(err));
    }
  }, [services, isLoadingData, isMySQLMode]);

  useEffect(() => {
    if (!isLoadingData && isMySQLMode) {
      storage.set(STORAGE_KEYS.users, users).catch(err => console.error(err));
    }
  }, [users, isLoadingData, isMySQLMode]);

  useEffect(() => {
    if (!isLoadingData && isMySQLMode) {
      storage.set(STORAGE_KEYS.doctors, doctors).catch(err => console.error(err));
    }
  }, [doctors, isLoadingData, isMySQLMode]);

  // Centralized hasPermission checking function
  const hasPermission = (user, section, action) => {
    if (!user) return false;
    if (user.role === 'super_admin') return true;
    if (section === 'settings') return true;
    return user.permissions?.[section]?.[action] ?? false;
  };

  // Helper to determine the default tab to load upon login based on permissions
  const getDefaultAllowedTab = (userObj) => {
    if (userObj.role === 'super_admin' || userObj.role === 'branch_admin') return 'dashboard';
    // Find first section they have view permission for
    const allowed = SECTIONS.find(sec => {
      // Skip patient profile since it's a detail sub-view
      if (sec === 'patient_profile_history' || sec.startsWith('patient_profile_')) return false;
      return userObj.permissions?.[sec]?.view === true;
    });
    return allowed || 'dashboard';
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const usernameInput = formData.get('username')?.trim();
    const passwordInput = formData.get('password')?.trim();

    if (!usernameInput || !passwordInput) {
      triggerToast('يرجى إدخال اسم المستخدم وكلمة المرور', 'error');
      return;
    }

    try {
      setIsSaving(true);
      
      // If it starts with gm_ (MySQL Tenant manager login)
      if (usernameInput.toLowerCase().startsWith('gm_')) {
        const response = await fetch('/api/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: usernameInput, password: passwordInput })
        });
        
        const data = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(data.message || 'خطأ في اسم المستخدم أو كلمة المرور الخاصة بالعيادة');
        }
        
        localStorage.setItem('clinic_tenant_id', data.tenantId);
        setIsMySQLMode(true);
        
        const managerProfile = {
          id: 'USR_TENANT_' + data.tenantId,
          username: usernameInput,
          name: data.tenant.name,
          role: 'super_admin',
          branch: 'الكل',
          branchId: 'b1000000-0000-0000-0000-000000000001',
          status: 'نشط'
        };
        
        localStorage.setItem('clinic_current_user', JSON.stringify(managerProfile));
        setCurrentUser(managerProfile);
        
        // Load MySQL Tenant data
        await loadAllData();
        setCurrentTab('dashboard');
        triggerToast('تم تسجيل الدخول بنجاح للعيادة!', 'success');
        return;
      }

      // Supabase Auth Login
      if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_ANON_KEY) {
        throw new Error('Supabase غير مهيأ بعد. يرجى تسجيل الدخول بحساب العيادة (gm_).');
      }

      const userProfile = await authService.signIn(usernameInput, passwordInput);
      setIsMySQLMode(false);
      setCurrentUser(userProfile);
      await loadAllData();
      
      const defaultTab = getDefaultAllowedTab(userProfile);
      setCurrentTab(defaultTab);
    } catch (err) {
      console.error(err);
      alert(err.message || 'خطأ في المصادقة، يرجى المحاولة لاحقاً');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      localStorage.removeItem('clinic_tenant_id');
      localStorage.removeItem('clinic_current_user');
      if (!isMySQLMode) {
        await authService.signOut();
      }
      setCurrentUser(null);
      setCurrentTab('dashboard');
      triggerToast('تم تسجيل الخروج بنجاح.', 'info');
    } catch (err) {
      console.error(err);
    }
  };

  // Search & Filter States
  const [patientSearch, setPatientSearch] = useState('');
  const [patientBranchFilter, setPatientBranchFilter] = useState('all'); // all, بغداد, البصرة, أربيل
  const [patientClassFilter, setPatientClassFilter] = useState('all'); // all, VIP, دائم, جديد, عادي
  const [patientFinanceFilter, setPatientFinanceFilter] = useState('all'); // all, paid (no dues), due (has dues)
  const [patientDoctorFilter, setPatientDoctorFilter] = useState('all'); // doctorId or all
  const [patientGenderFilter, setPatientGenderFilter] = useState('all'); // all, ذكر, أنثى
  const [patientAgeFilter, setPatientAgeFilter] = useState('all'); // all, child (under 18), adult (18-50), senior (over 50)
  const [patientSortField, setPatientSortField] = useState('name'); // name, lastVisit, balance, createdAt
  const [patientSortOrder, setPatientSortOrder] = useState('asc'); // asc, desc
  const [appointmentFilter, setAppointmentFilter] = useState('all'); // all, مؤكد, منتظر, مكتمل, ملغي
  const [inventorySearch, setInventorySearch] = useState('');
  const [recordSearch, setRecordSearch] = useState('');
  
  // Financial filters
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [paymentSearch, setPaymentSearch] = useState('');
  const [expenseSearch, setExpenseSearch] = useState('');

  // Users management filters
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [userBranchFilter, setUserBranchFilter] = useState('all');
  const [userStatusFilter, setUserStatusFilter] = useState('all');

  // Selected Objects for Details View / Printing
  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const [patientProfileTab, setPatientProfileTab] = useState('overview'); // overview, history, visits, rx, lab, vitals, financial, notes
  const [selectedPrescription, setSelectedPrescription] = useState(null);
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  // Modals Open States
  const [patientModal, setPatientModal] = useState({ open: false, mode: 'add', data: null });
  const [appointmentModal, setAppointmentModal] = useState({ open: false, mode: 'add', data: null });
  const [recordModal, setRecordModal] = useState({ open: false, data: null });
  const [prescriptionWizard, setPrescriptionWizard] = useState({ open: false, data: null });
  const [medicineModal, setMedicineModal] = useState({ open: false, mode: 'add', data: null });
  const [invoiceWizard, setInvoiceWizard] = useState({ open: false, apptData: null });
  const [paymentModal, setPaymentModal] = useState({ open: false, invoiceData: null });
  const [expenseModal, setExpenseModal] = useState({ open: false, mode: 'add', data: null });
  const [serviceModal, setServiceModal] = useState({ open: false, mode: 'add', data: null });

  // Users management modals and permission editing states
  const [permMatrixUserDoctorBinding, setPermMatrixUserDoctorBinding] = useState('');
  
  // Temporary states for tracking current edits in permission matrix
  const [tempPermissions, setTempPermissions] = useState(null);
  const [tempDoctorBranchOverride, setTempDoctorBranchOverride] = useState(false);
  const [tempDoctorClinicOverride, setTempDoctorClinicOverride] = useState(false);

  useEffect(() => {
    if (selectedUserForPermissions) {
      setTempPermissions(JSON.parse(JSON.stringify(selectedUserForPermissions.permissions || {})));
      setTempDoctorBranchOverride(!!selectedUserForPermissions.seeAllBranchPatients);
      setTempDoctorClinicOverride(!!selectedUserForPermissions.seeAllClinicPatients);
    } else {
      setTempPermissions(null);
      setTempDoctorBranchOverride(false);
      setTempDoctorClinicOverride(false);
    }
  }, [selectedUserForPermissions]);

  // Prescription Wizard Builder State (temporary state for wizard form)
  const [wizPatientId, setWizPatientId] = useState('');
  const [wizDoctorId, setWizDoctorId] = useState('');
  const [wizMeds, setWizMeds] = useState([{ name: '', dose: '', freq: '', duration: '' }]);
  const [wizNotes, setWizNotes] = useState('');

  // Invoice Wizard Builder State
  const [invPatientId, setInvPatientId] = useState('');
  const [invDoctorId, setInvDoctorId] = useState('');
  const [invItems, setInvItems] = useState([{ name: '', price: 0 }]);
  const [invDiscount, setInvDiscount] = useState(0);
  const [invTax, setInvTax] = useState(0);
  const [invAutoPay, setInvAutoPay] = useState('unpaid'); // unpaid, paid, partial
  const [invPartialAmt, setInvPartialAmt] = useState(0);

  // Vitals Builder State
  const [vitDate, setVitDate] = useState('2026-07-02');
  const [vitBPSys, setVitBPSys] = useState(120);
  const [vitBPDia, setVitBPDia] = useState(80);
  const [vitSugar, setVitSugar] = useState(90);
  const [vitHR, setVitHR] = useState(72);
  const [vitWeight, setVitWeight] = useState(70);
  const [vitHeight, setVitHeight] = useState(170);

  // General notes state inside patient extended tab
  const [patientNoteInput, setPatientNoteInput] = useState('');

  // Current System Date (for display and logic simulation)
  const currentSystemDate = '2026-07-02';

  // --- STATISTICAL CALCULATIONS ---
  const totals = useMemo(() => {
    const todayInvoices = invoices.filter(i => i.date === currentSystemDate);
    const todayRev = todayInvoices.reduce((acc, curr) => acc + curr.paidAmount, 0);
    const totalRevVal = invoices.reduce((acc, curr) => acc + curr.paidAmount, 0);
    const totalUnpaidVal = invoices.reduce((acc, curr) => acc + (curr.net - curr.paidAmount), 0);
    const totalExpVal = expenses.reduce((acc, curr) => acc + curr.amount, 0);
    const netProfit = totalRevVal - totalExpVal;

    const lowStockCount = inventory.filter(m => m.quantity <= m.minQuantity).length;
    const todayAppts = appointments.filter(a => a.date === currentSystemDate);

    return {
      todayRevenue: todayRev,
      monthlyRevenue: totalRevVal,
      unpaidDues: totalUnpaidVal,
      totalExpenses: totalExpVal,
      netProfit: netProfit,
      lowStock: lowStockCount,
      todayApptsCount: todayAppts.length,
      patientsCount: patients.length
    };
  }, [invoices, expenses, inventory, appointments, patients]);

  const dashboardAlerts = useMemo(() => {
    const alerts = [];
    // Check low stock
    inventory.forEach(m => {
      if (m.quantity <= m.minQuantity) {
        alerts.push({
          type: 'inventory',
          severity: 'warning',
          message: `المخزون منخفض لدواء: ${m.name} (${m.quantity} علبة متبقية، الحد الأدنى: ${m.minQuantity})`
        });
      }
    });

    // Check unpaid invoices over 30 days
    invoices.filter(i => i.status !== 'مسددة').forEach(i => {
      const p = patients.find(pat => pat.id === i.patientId);
      alerts.push({
        type: 'financial',
        severity: 'danger',
        message: `فاتورة معلقة #${i.id} للمراجع: ${p ? p.name : 'مراجع'} (المستحق: ${(i.net - i.paidAmount).toLocaleString('ar-IQ')} د.ع)`
      });
    });

    // Check waiting patients
    appointments.filter(a => a.date === currentSystemDate && a.status === 'منتظر').forEach(a => {
      const patient = patients.find(p => p.id === a.patientId);
      alerts.push({
        type: 'appointment',
        severity: 'info',
        message: `مراجع بانتظار الدخول: ${patient ? patient.name : 'مراجع'} (الموعد: ${a.time})`
      });
    });

    return alerts;
  }, [inventory, invoices, appointments, patients]);

  // --- CRUD METHODS WITH ROBUST DYNAMIC MAX-ID RESOLUTION ---

  // Patients
  const resolveBranchId = (branchName) => {
    if (branchName === 'البصرة' || branchName === 'فرع البصرة التخصصي') return 'b1000000-0000-0000-0000-000000000002';
    if (branchName === 'أربيل' || branchName === 'فرع أربيل الطبي') return 'b1000000-0000-0000-0000-000000000003';
    return 'b1000000-0000-0000-0000-000000000001'; // Default Baghdad
  };

  const handleSavePatient = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const branchName = patientModal.mode === 'add' 
      ? (currentUser.branch === 'الكل' ? (formData.get('branch') || 'بغداد') : currentUser.branch) 
      : (patientModal.data.branch || currentUser.branch);
      
    const patientData = {
      id: patientModal.mode === 'edit' ? patientModal.data.id : undefined,
      name: formData.get('name'),
      gender: formData.get('gender'),
      age: parseInt(formData.get('age')) || 0,
      phone: formData.get('phone'),
      bloodGroup: formData.get('bloodGroup'),
      address: formData.get('address'),
      branch: branchName,
      branchId: resolveBranchId(branchName),
      emergencyContact: formData.get('emergencyContact'),
      insuranceId: formData.get('insuranceId') || 'بدون تأمين',
      notes: formData.get('notes') || '',
      chronicDiseases: formData.get('chronicDiseases') || 'لا يوجد',
      allergies: formData.get('allergies') || 'لا يوجد',
      pastSurgeries: formData.get('pastSurgeries') || 'لا يوجد',
      currentMeds: formData.get('currentMeds') || 'لا يوجد',
      familyHistory: formData.get('familyHistory') || 'لا يوجد',
      labResults: patientModal.data?.labResults || [],
      vitals: patientModal.data?.vitals || [{ date: currentSystemDate, bpSystolic: 120, bpDiastolic: 80, sugar: 90, hr: 72, weight: 70, height: 170, bmi: 24.2 }],
      createdAt: patientModal.data?.createdAt || currentSystemDate,
      isVip: patientModal.data?.isVip || false
    };

    if (patientModal.mode === 'add') {
      const existing = patients.find(p => p.phone === patientData.phone);
      if (existing) {
        setDuplicateModal({
          open: true,
          existingPatient: existing,
          pendingData: patientData
        });
        return;
      }
    }

    if (isMySQLMode) {
      if (patientModal.mode === 'add') {
        setPatients(prev => [...prev, patientData]);
        triggerToast('تم حفظ ملف المراجع بنجاح!', 'success');
      } else {
        setPatients(prev => prev.map(p => p.id === patientData.id ? patientData : p));
        triggerToast('تم تحديث بيانات المراجع بنجاح!', 'success');
      }
      setPatientModal({ open: false, mode: 'add', data: null });
      return;
    }

    // Verify phone format
    const phonePattern = /^[0-9]{10,11}$/;
    if (patientData.phone && !phonePattern.test(patientData.phone)) {
      triggerToast("يرجى إدخال رقم هاتف صحيح (10 إلى 11 رقماً).", "error");
      return;
    }

    try {
      setIsSaving(true);
      if (patientModal.mode === 'add') {
        await reviewersApi.addReviewer(patientData);
        triggerToast('تم حفظ ملف المراجع السحابي بنجاح!', 'success');
      } else {
        await reviewersApi.updateReviewer(patientData.id, patientData);
        triggerToast('تم تحديث بيانات المراجع السحابية بنجاح!', 'success');
      }
      setPatientModal({ open: false, mode: 'add', data: null });
      
      const pats = await reviewersApi.getReviewers();
      setPatients(pats);
    } catch (err) {
      console.error(err);
      triggerToast('فشل حفظ المراجع: ' + err.message, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleMergeDuplicate = async () => {
    const { existingPatient, pendingData } = duplicateModal;
    const mergedPatient = {
      ...existingPatient,
      notes: `${existingPatient.notes}\nدمج: ${pendingData.notes}`,
      chronicDiseases: existingPatient.chronicDiseases === 'لا يوجد' ? pendingData.chronicDiseases : existingPatient.chronicDiseases,
      allergies: existingPatient.allergies === 'لا يوجد' ? pendingData.allergies : existingPatient.allergies,
      currentMeds: existingPatient.currentMeds === 'لا يوجد' ? pendingData.currentMeds : existingPatient.currentMeds,
      pastSurgeries: existingPatient.pastSurgeries === 'لا يوجد' ? pendingData.pastSurgeries : existingPatient.pastSurgeries,
      insuranceId: existingPatient.insuranceId === 'بدون تأمين' ? pendingData.insuranceId : existingPatient.insuranceId
    };
    
    if (isMySQLMode) {
      setPatients(prev => [...prev.filter(p => p.id !== existingPatient.id), mergedPatient]);
      triggerToast("تم دمج البيانات وحفظها بنجاح!", "success");
      setSelectedPatientId(existingPatient.id);
      setCurrentTab('patient-profile');
      setPatientProfileTab('overview');
      setDuplicateModal({ open: false, existingPatient: null, pendingData: null });
      setPatientModal({ open: false, mode: 'add', data: null });
      return;
    }

    try {
      setIsSaving(true);
      await dbService.savePatient(mergedPatient);
      triggerToast("تم دمج البيانات وحفظها سحابياً بنجاح!", "success");
      
      const pats = await dbService.getPatients();
      setPatients(pats);
      setSelectedPatientId(existingPatient.id);
      setCurrentTab('patient-profile');
      setPatientProfileTab('overview');
      setDuplicateModal({ open: false, existingPatient: null, pendingData: null });
      setPatientModal({ open: false, mode: 'add', data: null });
    } catch (err) {
      console.error(err);
      triggerToast('فشل دمج المريض: ' + err.message, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateSeparateDuplicate = async () => {
    const { pendingData } = duplicateModal;
    if (isMySQLMode) {
      setPatients(prev => [...prev, pendingData]);
      triggerToast("تم تسجيل المراجع كملف مستقل بنجاح!", "success");
      setDuplicateModal({ open: false, existingPatient: null, pendingData: null });
      setPatientModal({ open: false, mode: 'add', data: null });
      return;
    }

    try {
      setIsSaving(true);
      await dbService.savePatient(pendingData);
      triggerToast("تم تسجيل المراجع كملف مستقل بنجاح!", "success");
      
      const pats = await dbService.getPatients();
      setPatients(pats);
      setDuplicateModal({ open: false, existingPatient: null, pendingData: null });
      setPatientModal({ open: false, mode: 'add', data: null });
    } catch (err) {
      console.error(err);
      triggerToast('فشل تسجيل المريض: ' + err.message, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeletePatient = async (id) => {
    if (window.confirm('هل أنت متأكد من حذف هذا المراجع وجميع سجلاته الطبية والمالية المرتبطة به؟')) {
      if (isMySQLMode) {
        setPatients(prev => prev.filter(p => p.id !== id));
        setAppointments(prev => prev.filter(a => a.patientId !== id));
        setMedicalRecords(prev => prev.filter(v => v.patientId !== id));
        setPrescriptions(prev => prev.filter(p => p.patientId !== id));
        setInvoices(prev => prev.filter(inv => inv.patientId !== id));
        if (selectedPatientId === id) setSelectedPatientId(null);
        triggerToast('تم حذف المراجع بنجاح محلياً.', 'success');
        return;
      }

      try {
        setIsSaving(true);
        await reviewersApi.deleteReviewer(id);
        triggerToast('تم حذف المراجع بنجاح من قاعدة البيانات.', 'success');
        
        const pats = await reviewersApi.getReviewers();
        setPatients(pats);
        
        const appts = await dbService.getAppointments();
        setAppointments(appts);
        const visits = await dbService.getVisits();
        setMedicalRecords(visits);
        const prescs = await dbService.getPrescriptions();
        setPrescriptions(prescs);
        const invs = await dbService.getInvoices();
        setInvoices(invs);
        
        if (selectedPatientId === id) setSelectedPatientId(null);
      } catch (err) {
        console.error(err);
        triggerToast('خطأ في حذف المراجع: ' + err.message, 'error');
      } finally {
        setIsSaving(false);
      }
    }
  };

  // Doctors CRUD
  const handleSaveDoctor = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    
    const workingDays = [];
    ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'].forEach(d => {
      if (formData.get(`day_${d}`)) workingDays.push(d);
    });

    const docData = {
      id: doctorModal.mode === 'edit' ? doctorModal.data.id : undefined,
      name: formData.get('name'),
      specialty: formData.get('specialty'),
      phone: formData.get('phone'),
      email: formData.get('email'),
      commissionRate: parseFloat(formData.get('shareRate') || 0),
      status: formData.get('status') || 'نشط',
      branchId: formData.get('branchId') || currentUser.branchId,
      schedule: {
        days: workingDays,
        hours: formData.get('hours') || '09:00 - 15:00'
      }
    };

    if (isMySQLMode) {
      const doc = {
        id: doctorModal.mode === 'add' ? ('DOC' + Date.now().toString().slice(-4)) : doctorModal.data.id,
        name: docData.name,
        specialty: docData.specialty,
        phone: docData.phone,
        email: docData.email,
        shareRate: docData.commissionRate,
        status: docData.status,
        branch: branchName,
        workingDays: workingDays
      };
      
      if (doctorModal.mode === 'add') {
        setDoctors(prev => [...prev, doc]);
        triggerToast('تم حفظ بيانات الطبيب بنجاح!', 'success');
        
        const createAccount = formData.get('createUserAccount') === 'true';
        if (createAccount) {
          const username = formData.get('username')?.trim();
          const password = formData.get('password')?.trim();
          if (username && password) {
            const newUser = {
              id: 'USR' + Date.now().toString().slice(-4),
              name: doc.name,
              username,
              password,
              branch: doc.branch,
              role: 'doctor',
              status: 'نشط',
              doctorId: doc.id,
              permissions: ROLE_TEMPLATES.doctor,
              auditTrail: [{ date: currentSystemDate, action: 'إنشاء حساب الطبيب محلياً تلقائياً', performedBy: currentUser.name }]
            };
            setUsers(prev => [...prev, newUser]);
          }
        }
      } else {
        setDoctors(prev => prev.map(d => d.id === doc.id ? doc : d));
        triggerToast('تم تحديث بيانات الطبيب بنجاح!', 'success');
      }
      setDoctorModal({ open: false, mode: 'add', data: null });
      return;
    }

    try {
      setIsSaving(true);
      const savedDoc = await dbService.saveDoctor(docData);
      
      const createAccount = formData.get('createUserAccount') === 'true';
      if (createAccount && doctorModal.mode === 'add') {
        const username = formData.get('username')?.trim();
        const password = formData.get('password')?.trim();
        
        if (username && password && savedDoc.email) {
          const { data: authData, error: authErr } = await supabase.auth.signOut().then(() => supabase.auth.signUp({
            email: savedDoc.email,
            password,
            options: {
              data: {
                username,
                name: savedDoc.name,
                role: 'doctor',
                branch_id: savedDoc.branchId,
                doctor_id: savedDoc.id
              }
            }
          }));
          if (authErr) throw authErr;
        }
      }

      triggerToast('تم حفظ بيانات الطبيب بنجاح!', 'success');
      setDoctorModal({ open: false, mode: 'add', data: null });
      
      const docs = await dbService.getDoctors();
      setDoctors(docs);
    } catch (err) {
      console.error(err);
      triggerToast('خطأ في حفظ بيانات الطبيب: ' + err.message, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteDoctor = async (doctor) => {
    if (isMySQLMode) {
      if (window.confirm(`هل أنت متأكد من حذف الطبيب [${doctor.name}] نهائياً؟`)) {
        const hasAppts = appointments.some(a => a.doctorId === doctor.id);
        if (hasAppts) {
          if (window.confirm(`الطبيب لديه مواعيد مرتبطة به. هل تود تعطيل حساب الطبيب بدلاً من الحذف النهائي لسلامة السجلات؟`)) {
            setDoctors(prev => prev.map(d => d.id === doctor.id ? { ...d, status: 'موقوف' } : d));
            triggerToast('تم تعطيل حساب الطبيب بنجاح.', 'success');
            return;
          }
        }
        setDoctors(prev => prev.filter(d => d.id !== doctor.id));
        triggerToast('تم حذف الطبيب بنجاح محلياً.', 'success');
      }
      return;
    }

    try {
      if (window.confirm(`هل أنت متأكد من حذف الطبيب [${doctor.name}] نهائياً؟`)) {
        await dbService.deleteDoctor(doctor.id);
        triggerToast('تم حذف الطبيب بنجاح.', 'success');
        
        const docs = await dbService.getDoctors();
        setDoctors(docs);
      }
    } catch (err) {
      console.warn(err.message);
      if (window.confirm(`${err.message}\n\nهل تود تعطيل حساب الطبيب بدلاً من الحذف النهائي لسلامة السجلات؟`)) {
        try {
          await dbService.saveDoctor({ ...doctor, status: 'موقوف' });
          triggerToast('تم تعطيل حساب الطبيب بنجاح.', 'success');
          
          const docs = await dbService.getDoctors();
          setDoctors(docs);
        } catch (subErr) {
          triggerToast('فشل تعديل حالة الطبيب: ' + subErr.message, 'error');
        }
      }
    }
  };

  // Appointments
  const handleSaveAppointment = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const docId = formData.get('doctorId');
    const patId = formData.get('patientId');
    const selectedDoc = doctors.find(d => d.id === docId);

    const apptData = {
      id: appointmentModal.mode === 'edit' ? appointmentModal.data.id : undefined,
      patientId: patId,
      doctorId: docId,
      date: formData.get('date'),
      time: formData.get('time'),
      reason: formData.get('reason'),
      type: formData.get('type') || 'كشفية',
      status: formData.get('status') || 'منتظر',
      branchId: selectedDoc?.branchId || currentUser.branchId
    };

    if (isMySQLMode) {
      const appt = {
        id: appointmentModal.mode === 'edit' ? appointmentModal.data.id : ('APT' + Date.now().toString().slice(-4)),
        patientId: apptData.patientId,
        doctorId: apptData.doctorId,
        date: apptData.date,
        time: apptData.time,
        reason: apptData.reason,
        type: apptData.type,
        status: apptData.status,
        branch: selectedDoc?.branch || currentUser.branch,
        billed: appointmentModal.mode === 'edit' ? appointmentModal.data.billed : false
      };
      if (appointmentModal.mode === 'edit') {
        setAppointments(prev => prev.map(a => a.id === appt.id ? appt : a));
        triggerToast('تم تحديث الموعد بنجاح!', 'success');
      } else {
        setAppointments(prev => [...prev, appt]);
        triggerToast('تم تسجيل الموعد بنجاح بنظام المواعيد!', 'success');
      }
      setAppointmentModal({ open: false, mode: 'add', data: null });
      return;
    }

    try {
      setIsSaving(true);
      await dbService.saveAppointment(apptData);
      triggerToast('تم حفظ الموعد بنجاح بنظام المواعيد!', 'success');
      setAppointmentModal({ open: false, mode: 'add', data: null });
      
      const appts = await dbService.getAppointments();
      setAppointments(appts);
    } catch (err) {
      console.error(err);
      triggerToast('خطأ في حفظ الموعد: ' + err.message, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateAppointmentStatus = async (id, newStatus) => {
    if (isMySQLMode) {
      setAppointments(prev => prev.map(a => a.id === id ? { ...a, status: newStatus } : a));
      triggerToast('تم تحديث حالة الموعد بنجاح.', 'success');
      return;
    }

    try {
      await dbService.updateAppointmentStatus(id, newStatus);
      triggerToast('تم تحديث حالة الموعد بنجاح.', 'success');
      
      const appts = await dbService.getAppointments();
      setAppointments(appts);
    } catch (err) {
      console.error(err);
      triggerToast('خطأ في تحديث حالة الموعد: ' + err.message, 'error');
    }
  };

  // Add Vitals Log inside Extended File
  const handleAddVitals = async (e) => {
    e.preventDefault();
    if (!selectedPatientId) return;

    const w = parseFloat(vitWeight) || 70;
    const h = parseFloat(vitHeight) || 170;
    const calculatedBMI = parseFloat((w / Math.pow(h / 100, 2)).toFixed(1)) || 22.0;

    const newVital = {
      date: vitDate,
      bpSystolic: parseInt(vitBPSys) || 120,
      bpDiastolic: parseInt(vitBPDia) || 80,
      sugar: parseInt(vitSugar) || 90,
      hr: parseInt(vitHR) || 72,
      weight: w,
      height: h,
      bmi: calculatedBMI
    };

    if (isMySQLMode) {
      setPatients(patients.map(p => {
        if (p.id === selectedPatientId) {
          const existingVitals = p.vitals || [];
          return { ...p, vitals: [...existingVitals, newVital].sort((a, b) => a.date.localeCompare(b.date)) };
        }
        return p;
      }));

      // Reset vitals inputs
      setVitDate(currentSystemDate);
      setVitBPSys(120);
      setVitBPDia(80);
      setVitSugar(90);
      setVitHR(72);
      return;
    }

    try {
      setIsSaving(true);
      await reviewersApi.addVitals({
        reviewerId: selectedPatientId,
        date: newVital.date,
        bloodPressure: `${newVital.bpSystolic}/${newVital.bpDiastolic}`,
        sugar: newVital.sugar,
        pulse: newVital.hr,
        weight: newVital.weight,
        height: newVital.height
      });
      triggerToast('تم تسجيل العلامات الحيوية بنجاح سحابياً!', 'success');

      // Refresh local reviewer profile
      const updated = await reviewersApi.getReviewerById(selectedPatientId);
      if (updated) {
        const history = updated.medicalHistory || {};
        
        // Map database vitals structure to frontend charting structure
        const mappedVitals = (updated.vitals || []).map(v => {
          const bpStr = v.bloodPressure || '120/80';
          const [sys, dia] = bpStr.split('/').map(n => parseInt(n) || 120);
          const weight = parseFloat(v.weight) || 70;
          const height = parseFloat(v.height) || 170;
          const bmi = parseFloat((weight / Math.pow(height / 100, 2)).toFixed(1)) || 24.2;
          return {
            date: v.date,
            bpSystolic: sys,
            bpDiastolic: dia,
            hr: v.pulse || v.hr || 72,
            sugar: v.sugar || 90,
            weight: weight,
            height: height,
            bmi: bmi
          };
        }).sort((a, b) => a.date.localeCompare(b.date));

        const flatReviewer = {
          ...updated,
          name: updated.fullName,
          bloodGroup: updated.bloodType || 'A+',
          insuranceId: updated.insuranceId || 'بدون تأمين',
          chronicDiseases: Array.isArray(history.chronic_diseases) ? history.chronic_diseases.join('، ') : (history.chronic_diseases || 'لا يوجد'),
          allergies: Array.isArray(history.allergies) ? history.allergies.join('، ') : (history.allergies || 'لا يوجد'),
          pastSurgeries: history.past_surgeries || 'لا يوجد',
          currentMeds: history.current_meds || 'لا يوجد',
          familyHistory: history.family_history || 'لا يوجد',
          records: updated.visits || [],
          appointments: updated.appointments || [],
          prescriptions: updated.prescriptions || [],
          labResults: updated.labRequests || [],
          invoices: updated.invoices || [],
          payments: updated.payments || [],
          vitals: mappedVitals,
          balance: updated.invoices ? updated.invoices.reduce((acc, curr) => acc + ((curr.finalAmount || curr.amount || 0) - (curr.paidAmount || 0)), 0) : 0,
          lastVisit: updated.visits && updated.visits.length > 0 ? updated.visits[0].visitDate : '2026-07-02',
          totalVisits: (updated.visits || []).length,
          classification: updated.category || 'عادي'
        };
        setActiveReviewerData(flatReviewer);
      }

      // Reset vitals inputs
      setVitDate(currentSystemDate);
      setVitBPSys(120);
      setVitBPDia(80);
      setVitSugar(90);
      setVitHR(72);
    } catch (err) {
      console.error(err);
      triggerToast('فشل حفظ العلامات الحيوية: ' + err.message, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  // Save staff private note
  const handleSavePatientNotes = async () => {
    if (!selectedPatientId) return;
    
    if (isMySQLMode) {
      setPatients(patients.map(p => {
        if (p.id === selectedPatientId) {
          return { ...p, notes: patientNoteInput };
        }
        return p;
      }));
      alert('تم حفظ ملاحظات الطاقم الطبي بنجاح');
      return;
    }

    try {
      setIsSaving(true);
      const currentPatient = patients.find(p => p.id === selectedPatientId);
      if (currentPatient) {
        await reviewersApi.updateReviewer(selectedPatientId, {
          ...currentPatient,
          notes: patientNoteInput
        });
        triggerToast('تم حفظ ملاحظات الطاقم الطبي بنجاح سحابياً!', 'success');
        
        // Refresh local reviewer profile
        const updated = await reviewersApi.getReviewerById(selectedPatientId);
        if (updated) {
          const history = updated.medicalHistory || {};
          const flatReviewer = {
            ...updated,
            name: updated.fullName,
            bloodGroup: updated.bloodType || 'A+',
            insuranceId: updated.insuranceId || 'بدون تأمين',
            chronicDiseases: Array.isArray(history.chronic_diseases) ? history.chronic_diseases.join('، ') : (history.chronic_diseases || 'لا يوجد'),
            allergies: Array.isArray(history.allergies) ? history.allergies.join('، ') : (history.allergies || 'لا يوجد'),
            pastSurgeries: history.past_surgeries || 'لا يوجد',
            currentMeds: history.current_meds || 'لا يوجد',
            familyHistory: history.family_history || 'لا يوجد',
            records: updated.visits || [],
            appointments: updated.appointments || [],
            prescriptions: updated.prescriptions || [],
            labResults: updated.labRequests || [],
            invoices: updated.invoices || [],
            payments: updated.payments || [],
            balance: updated.invoices ? updated.invoices.reduce((acc, curr) => acc + ((curr.finalAmount || curr.amount || 0) - (curr.paidAmount || 0)), 0) : 0,
            lastVisit: updated.visits && updated.visits.length > 0 ? updated.visits[0].visitDate : '2026-07-02',
            totalVisits: (updated.visits || []).length,
            classification: updated.category || 'عادي'
          };
          setActiveReviewerData(flatReviewer);
        }
        
        const pats = await reviewersApi.getReviewers();
        setPatients(pats);
      }
    } catch (err) {
      console.error(err);
      triggerToast('فشل حفظ الملاحظات: ' + err.message, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  // Add new Visit/Record from Extended File
  const handleSaveRecord = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const maxId = medicalRecords.reduce((max, r) => {
      const idNum = parseInt(r.id?.replace?.('REC', '') || '');
      return isNaN(idNum) ? max : Math.max(max, idNum);
    }, 300);
    const newId = `REC${maxId + 1}`;
    const selectedDoc = doctors.find(d => d.id === formData.get('doctorId'));

    const recordData = {
      id: newId,
      patientId: selectedPatientId || formData.get('patientId'),
      doctorId: formData.get('doctorId'),
      date: formData.get('date'),
      diagnosis: formData.get('diagnosis'),
      notes: formData.get('notes'),
      vitals: {
        bp: formData.get('bp') || '120/80',
        temp: formData.get('temp') || '37.0',
        hr: formData.get('hr') || '75'
      },
      branch: currentUser.branch === 'الكل' ? (selectedDoc?.branch || 'بغداد') : currentUser.branch
    };

    if (isMySQLMode) {
      setMedicalRecords([...medicalRecords, recordData]);
      setRecordModal({ open: false, data: null });
      return;
    }

    try {
      setIsSaving(true);
      await reviewersApi.addVisit({
        reviewerId: recordData.patientId,
        doctorId: recordData.doctorId,
        branchId: resolveBranchId(recordData.branch),
        visitDate: recordData.date,
        diagnosis: recordData.diagnosis,
        treatment: '',
        notes: recordData.notes
      });
      triggerToast('تم تسجيل زيارة المراجع سحابياً بنجاح!', 'success');
      setRecordModal({ open: false, data: null });

      // Refresh local reviewer profile
      if (selectedPatientId) {
        const updated = await reviewersApi.getReviewerById(selectedPatientId);
        if (updated) {
          const history = updated.medicalHistory || {};
          const flatReviewer = {
            ...updated,
            name: updated.fullName,
            bloodGroup: updated.bloodType || 'A+',
            insuranceId: updated.insuranceId || 'بدون تأمين',
            chronicDiseases: Array.isArray(history.chronic_diseases) ? history.chronic_diseases.join('، ') : (history.chronic_diseases || 'لا يوجد'),
            allergies: Array.isArray(history.allergies) ? history.allergies.join('، ') : (history.allergies || 'لا يوجد'),
            pastSurgeries: history.past_surgeries || 'لا يوجد',
            currentMeds: history.current_meds || 'لا يوجد',
            familyHistory: history.family_history || 'لا يوجد',
            records: updated.visits || [],
            appointments: updated.appointments || [],
            prescriptions: updated.prescriptions || [],
            labResults: updated.labRequests || [],
            invoices: updated.invoices || [],
            payments: updated.payments || [],
            balance: updated.invoices ? updated.invoices.reduce((acc, curr) => acc + ((curr.finalAmount || curr.amount || 0) - (curr.paidAmount || 0)), 0) : 0,
            lastVisit: updated.visits && updated.visits.length > 0 ? updated.visits[0].visitDate : '2026-07-02',
            totalVisits: (updated.visits || []).length,
            classification: updated.category || 'عادي'
          };
          setActiveReviewerData(flatReviewer);
        }
      }

      const visits = await dbService.getVisits();
      setMedicalRecords(visits);
    } catch (err) {
      console.error(err);
      triggerToast('فشل حفظ الزيارة: ' + err.message, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  // Fake Upload File/Test in Extended File
  const handleFakeUploadTest = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const testName = formData.get('testName');
    const testDate = formData.get('testDate');
    const testResult = formData.get('testResult');
    const fileName = formData.get('file')?.name || 'Attachment_Report.pdf';

    if (!selectedPatientId) return;

    setPatients(patients.map(p => {
      if (p.id === selectedPatientId) {
        const tests = p.labResults || [];
        return {
          ...p,
          labResults: [...tests, { name: testName, date: testDate, result: testResult, attachment: fileName }]
        };
      }
      return p;
    }));

    e.target.reset();
    alert('تم رفع التقرير الطبي الوهمي بنجاح إلى ملف المراجع!');
  };

  // --- AUTOMATED WORKFLOWS ---

  // Dispense Prescription & Deduct Pharmacy inventory
  const handleDispensePrescription = async (id) => {
    const rx = prescriptions.find(p => p.id === id);
    if (!rx) return;
    if (rx.status === 'مصروفة') {
      alert('هذه الوصفة الطبية مصروفة بالفعل!');
      return;
    }

    let success = true;
    let missingMeds = [];
    const inventoryUpdates = [];

    for (const rxMed of rx.medications) {
      const invItem = inventory.find(inv => inv.name.toLowerCase().includes(rxMed.name.toLowerCase()) || rxMed.name.toLowerCase().includes(inv.name.toLowerCase()));
      if (invItem) {
        if (invItem.qty >= 30) {
          inventoryUpdates.push({ ...invItem, qty: invItem.qty - 30 });
        } else {
          success = false;
          missingMeds.push(rxMed.name);
        }
      }
    }

    if (!success) {
      if (!window.confirm(`المخزون غير كافي لبعض الأدوية الموصوفة: (${missingMeds.join('، ')}). هل تريد صرف المتاح فقط؟`)) {
        return;
      }
    }

    if (isMySQLMode) {
      setInventory(prev => prev.map(invItem => {
        const update = inventoryUpdates.find(u => u.id === invItem.id);
        return update ? { ...invItem, quantity: update.quantity } : invItem;
      }));
      setPrescriptions(prev => prev.map(p => p.id === id ? { ...p, status: 'مصروفة' } : p));
      triggerToast('تم صرف الوصفة الطبية بنجاح وخصم الكميات من المخزن!', 'success');
      return;
    }

    try {
      setIsSaving(true);
      for (const item of inventoryUpdates) {
        await dbService.saveInventoryItem(item);
      }

      await dbService.updatePrescriptionStatus(id, 'مصروفة');
      triggerToast('تم صرف الوصفة الطبية بنجاح وخصم الكميات من المخزن!', 'success');

      const prescs = await dbService.getPrescriptions();
      setPrescriptions(prescs);
      const inv = await dbService.getInventory();
      setInventory(inv);
    } catch (err) {
      console.error(err);
      triggerToast('فشل صرف الوصفة: ' + err.message, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  // General Prescription Creator Wizard
  const handleAddWizMedRow = () => {
    setWizMeds([...wizMeds, { name: '', dose: '', freq: '', duration: '' }]);
  };
  const handleRemoveWizMedRow = (idx) => {
    if (wizMeds.length > 1) setWizMeds(wizMeds.filter((_, i) => i !== idx));
  };
  const handleWizMedChange = (idx, field, value) => {
    setWizMeds(wizMeds.map((med, i) => i === idx ? { ...med, [field]: value } : med));
  };

  const handleSavePrescription = async (e) => {
    e.preventDefault();
    if (!wizPatientId || !wizDoctorId) {
      alert('يرجى اختيار المراجع والطبيب أولاً');
      return;
    }
    const selectedDoc = doctors.find(d => d.id === wizDoctorId);

    const newPresc = {
      patientId: wizPatientId,
      doctorId: wizDoctorId,
      medications: wizMeds.filter(m => m.name !== ''),
      notes: wizNotes,
      status: 'غير مصروفة',
      branchId: selectedDoc?.branchId || currentUser.branchId
    };

    if (isMySQLMode) {
      const presc = {
        id: 'RX' + Date.now().toString().slice(-4),
        patientId: newPresc.patientId,
        doctorId: newPresc.doctorId,
        medicines: newPresc.medications,
        notes: newPresc.notes,
        status: newPresc.status,
        branch: selectedDoc?.branch || currentUser.branch,
        createdAt: currentSystemDate
      };
      setPrescriptions(prev => [...prev, presc]);
      triggerToast('تم إصدار الوصفة الطبية بنجاح للصيدلية!', 'success');
      setSelectedPrescription(presc);
      setPrescriptionWizard({ open: false, data: null });

      setWizPatientId('');
      setWizDoctorId('');
      setWizMeds([{ name: '', dose: '', freq: '', duration: '' }]);
      setWizNotes('');
      return;
    }

    try {
      setIsSaving(true);
      const savedPresc = await reviewersApi.addPrescription({
        reviewerId: newPresc.patientId,
        doctorId: newPresc.doctorId,
        branchId: newPresc.branchId,
        status: newPresc.status,
        notes: newPresc.notes
      }, newPresc.medications);

      triggerToast('تم إصدار الوصفة الطبية بنجاح للصيدلية!', 'success');
      setSelectedPrescription(savedPresc);
      setPrescriptionWizard({ open: false, data: null });

      setWizPatientId('');
      setWizDoctorId('');
      setWizMeds([{ name: '', dose: '', freq: '', duration: '' }]);
      setWizNotes('');

      // Refresh patient profile if open
      if (selectedPatientId) {
        const updated = await reviewersApi.getReviewerById(selectedPatientId);
        if (updated) {
          const history = updated.medicalHistory || {};
          const flatReviewer = {
            ...updated,
            name: updated.fullName,
            bloodGroup: updated.bloodType || 'A+',
            insuranceId: updated.insuranceId || 'بدون تأمين',
            chronicDiseases: Array.isArray(history.chronic_diseases) ? history.chronic_diseases.join('، ') : (history.chronic_diseases || 'لا يوجد'),
            allergies: Array.isArray(history.allergies) ? history.allergies.join('، ') : (history.allergies || 'لا يوجد'),
            pastSurgeries: history.past_surgeries || 'لا يوجد',
            currentMeds: history.current_meds || 'لا يوجد',
            familyHistory: history.family_history || 'لا يوجد',
            records: updated.visits || [],
            appointments: updated.appointments || [],
            prescriptions: updated.prescriptions || [],
            labResults: updated.labRequests || [],
            invoices: updated.invoices || [],
            payments: updated.payments || [],
            balance: updated.invoices ? updated.invoices.reduce((acc, curr) => acc + ((curr.finalAmount || curr.amount || 0) - (curr.paidAmount || 0)), 0) : 0,
            lastVisit: updated.visits && updated.visits.length > 0 ? updated.visits[0].visitDate : '2026-07-02',
            totalVisits: (updated.visits || []).length,
            classification: updated.category || 'عادي'
          };
          setActiveReviewerData(flatReviewer);
        }
      }

      const prescs = await dbService.getPrescriptions();
      setPrescriptions(prescs);
    } catch (err) {
      console.error(err);
      triggerToast('خطأ في إصدار الوصفة: ' + err.message, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  // --- FINANCIAL LEDGER ACTIONS ---

  // Services price list crud
  const handleSaveService = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const srvData = {
      name: formData.get('name'),
      price: parseInt(formData.get('price')) || 0
    };

    if (serviceModal.mode === 'add') {
      const maxId = services.reduce((max, s) => {
        const idNum = parseInt(s.id.replace('SRV', ''));
        return isNaN(idNum) ? max : Math.max(max, idNum);
      }, 100);
      const newId = `SRV${maxId + 1}`;
      setServices([...services, { id: newId, ...srvData }]);
    } else {
      setServices(services.map(s => s.id === serviceModal.data.id ? { ...s, ...srvData } : s));
    }
    setServiceModal({ open: false, mode: 'add', data: null });
  };

  const handleDeleteService = (id) => {
    if (window.confirm('هل تريد حذف هذه الخدمة من قائمة الأسعار؟')) {
      setServices(services.filter(s => s.id !== id));
    }
  };

  // Expenses CRUD
  const handleSaveExpense = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const expData = {
      category: formData.get('category'),
      name: formData.get('name'),
      amount: parseInt(formData.get('amount')) || 0,
      date: formData.get('date'),
      branch: expenseModal.mode === 'add'
        ? (currentUser.branch === 'الكل' ? (formData.get('branch') || 'بغداد') : currentUser.branch)
        : (expenseModal.data.branch || currentUser.branch)
    };

    if (expenseModal.mode === 'add') {
      const maxId = expenses.reduce((max, ex) => {
        const idNum = parseInt(ex.id.replace('EXP', ''));
        return isNaN(idNum) ? max : Math.max(max, idNum);
      }, 100);
      const newId = `EXP${maxId + 1}`;
      setExpenses([...expenses, { id: newId, ...expData }]);
    } else {
      setExpenses(expenses.map(ex => ex.id === expenseModal.data.id ? { ...ex, ...expData } : ex));
    }
    setExpenseModal({ open: false, mode: 'add', data: null });
  };

  const handleDeleteExpense = (id) => {
    if (window.confirm('هل تريد حذف هذا القيد المالي للمصروفات؟')) {
      setExpenses(expenses.filter(ex => ex.id !== id));
    }
  };

  // Invoicing Wizard CRUD
  const handleAddInvoiceItemRow = () => {
    setInvItems([...invItems, { name: '', price: 0 }]);
  };
  const handleRemoveInvoiceItemRow = (idx) => {
    if (invItems.length > 1) setInvItems(invItems.filter((_, i) => i !== idx));
  };
  const handleInvoiceItemChange = (idx, srvId) => {
    const service = services.find(s => s.id === srvId);
    if (service) {
      const updated = invItems.map((item, i) => i === idx ? { name: service.name, price: service.price } : item);
      setInvItems(updated);
    }
  };

  const handleSaveInvoice = async (e) => {
    e.preventDefault();
    if (!invPatientId || !invDoctorId) {
      alert('يرجى تحديد المراجع والطبيب أولاً لإنشاء الفاتورة');
      return;
    }

    const total = invItems.reduce((acc, curr) => acc + curr.price, 0);
    const discount = parseInt(invDiscount) || 0;
    const tax = parseInt(invTax) || 0;
    const net = total - discount + tax;

    let paidAmount = 0;
    let status = 'غير مسددة';

    if (invAutoPay === 'paid') {
      paidAmount = net;
      status = 'مسددة';
    } else if (invAutoPay === 'partial') {
      paidAmount = parseInt(invPartialAmt) || 0;
      status = paidAmount >= net ? 'مسددة' : (paidAmount > 0 ? 'جزئية' : 'غير مسددة');
    }

    const maxId = invoices.reduce((max, inv) => {
      const idNum = parseInt(inv.id.replace('INV', ''));
      return isNaN(idNum) ? max : Math.max(max, idNum);
    }, 100);
    const newId = `INV${maxId + 1}`;
    const selectedDoc = doctors.find(d => d.id === invDoctorId);
    const invoiceBranch = currentUser.branch === 'الكل' ? (selectedDoc?.branch || 'بغداد') : currentUser.branch;

    const newInv = {
      id: newId,
      patientId: invPatientId,
      doctorId: invDoctorId,
      date: currentSystemDate,
      items: invItems.filter(item => item.name !== ''),
      discount: discount,
      tax: tax,
      total: total,
      net: net,
      paidAmount: paidAmount,
      status: status,
      branch: invoiceBranch
    };

    if (isMySQLMode) {
      setInvoices([...invoices, newInv]);

      // If there is immediate payment, log it to payments database
      if (paidAmount > 0) {
        const payMax = payments.reduce((max, pay) => {
          const idNum = parseInt(pay.id.replace('PAY', ''));
          return isNaN(idNum) ? max : Math.max(max, idNum);
        }, 100);
        const newPayId = `PAY${payMax + 1}`;
        setPayments([...payments, {
          id: newPayId,
          invoiceId: newId,
          amount: paidAmount,
          date: currentSystemDate,
          method: 'نقدي',
          branch: invoiceBranch
        }]);
      }

      // Mark the source appointment as billed (if creating from appointmentCompleted trigger)
      if (invoiceWizard.apptData) {
        setAppointments(appointments.map(a => a.id === invoiceWizard.apptData.id ? { ...a, billed: true } : a));
      }

      setInvoiceWizard({ open: false, apptData: null });
      setSelectedInvoice(newInv); // trigger view modal
    } else {
      // Supabase Mode
      try {
        setIsSaving(true);
        const invoiceData = {
          reviewerId: invPatientId,
          branchId: resolveBranchId(invoiceBranch),
          date: currentSystemDate,
          discount: discount,
          tax: tax,
          finalAmount: net,
          amount: total,
          paidAmount: paidAmount,
          status: status === 'مسددة' ? 'paid' : (status === 'جزئية' ? 'partially_paid' : 'unpaid')
        };

        const savedInv = await reviewersApi.addInvoice(invoiceData, invItems.filter(item => item.name !== ''));

        if (paidAmount > 0) {
          await reviewersApi.addPayment({
            reviewerId: invPatientId,
            invoiceId: savedInv.id,
            amount: paidAmount,
            method: 'نقدي',
            recordedBy: currentUser.id
          });
        }

        // Mark source appointment billed if active
        if (invoiceWizard.apptData) {
          await dbService.updateAppointmentStatus(invoiceWizard.apptData.id, 'مكتمل');
        }

        triggerToast('تم تسجيل الفاتورة بنجاح سحابياً!', 'success');
        setInvoiceWizard({ open: false, apptData: null });
        setSelectedInvoice({
          ...savedInv,
          patientName: patients.find(p => p.id === invPatientId)?.name || 'مراجع مجهول'
        });

        // Refresh patient profile if open
        if (selectedPatientId) {
          const updated = await reviewersApi.getReviewerById(selectedPatientId);
          if (updated) {
            const history = updated.medicalHistory || {};
            const flatReviewer = {
              ...updated,
              name: updated.fullName,
              bloodGroup: updated.bloodType || 'A+',
              insuranceId: updated.insuranceId || 'بدون تأمين',
              chronicDiseases: Array.isArray(history.chronic_diseases) ? history.chronic_diseases.join('، ') : (history.chronic_diseases || 'لا يوجد'),
              allergies: Array.isArray(history.allergies) ? history.allergies.join('، ') : (history.allergies || 'لا يوجد'),
              pastSurgeries: history.past_surgeries || 'لا يوجد',
              currentMeds: history.current_meds || 'لا يوجد',
              familyHistory: history.family_history || 'لا يوجد',
              records: updated.visits || [],
              appointments: updated.appointments || [],
              prescriptions: updated.prescriptions || [],
              labResults: updated.labRequests || [],
              invoices: updated.invoices || [],
              payments: updated.payments || [],
              balance: updated.invoices ? updated.invoices.reduce((acc, curr) => acc + ((curr.finalAmount || curr.amount || 0) - (curr.paidAmount || 0)), 0) : 0,
              lastVisit: updated.visits && updated.visits.length > 0 ? updated.visits[0].visitDate : '2026-07-02',
              totalVisits: (updated.visits || []).length,
              classification: updated.category || 'عادي'
            };
            setActiveReviewerData(flatReviewer);
          }
        }

        const invs = await dbService.getInvoices();
        setInvoices(invs);
        const pays = await dbService.getPayments();
        setPayments(pays);
      } catch (err) {
        console.error(err);
        triggerToast('فشل حفظ الفاتورة سحابياً: ' + err.message, 'error');
        return;
      } finally {
        setIsSaving(false);
      }
    }

    // Reset Invoice variables
    setInvPatientId('');
    setInvDoctorId('');
    setInvItems([{ name: '', price: 0 }]);
    setInvDiscount(0);
    setInvTax(0);
    setInvAutoPay('unpaid');
    setInvPartialAmt(0);
  };

  const handleOpenInvoiceWizardForPatient = (patientId) => {
    setInvPatientId(patientId);
    setInvDoctorId('');
    setInvItems([{ name: '', price: 0 }]);
    setInvDiscount(0);
    setInvTax(0);
    setInvAutoPay('unpaid');
    setInvPartialAmt(0);
    setInvoiceWizard({ open: true, apptData: null });
  };

  // Register payment against a specific unpaid/partial invoice
  const handleRegisterPayment = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const amount = parseInt(formData.get('amount')) || 0;
    const method = formData.get('method') || 'نقدي';
    const invoiceId = paymentModal.invoiceData.id;

    const invoice = invoices.find(i => i.id === invoiceId);
    if (!invoice) return;

    const newPaidAmount = invoice.paidAmount + amount;
    const status = newPaidAmount >= invoice.net ? 'مسددة' : (newPaidAmount > 0 ? 'جزئية' : 'غير مسددة');

    // Update invoice paid value and status
    setInvoices(invoices.map(i => i.id === invoiceId ? { ...i, paidAmount: newPaidAmount, status: status } : i));

    // Log payment record
    const payMax = payments.reduce((max, pay) => {
      const idNum = parseInt(pay.id.replace('PAY', ''));
      return isNaN(idNum) ? max : Math.max(max, idNum);
    }, 100);
    const newPayId = `PAY${payMax + 1}`;

    setPayments([...payments, {
      id: newPayId,
      invoiceId: invoiceId,
      amount: amount,
      date: currentSystemDate,
      method: method,
      branch: invoice.branch || 'بغداد'
    }]);

    setPaymentModal({ open: false, invoiceData: null });
    alert('تم تسجيل الدفعة المالية وتحديث حالة الفاتورة بنجاح!');
  };

  // Pharmacy Inventory CRUD
  const handleSaveMedicine = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const medData = {
      name: formData.get('name'),
      quantity: parseInt(formData.get('quantity')) || 0,
      minQuantity: parseInt(formData.get('minQuantity')) || 0,
      expiryDate: formData.get('expiryDate'),
      price: parseInt(formData.get('price')) || 0,
      branch: medicineModal.mode === 'add'
        ? (currentUser.branch === 'الكل' ? (formData.get('branch') || 'بغداد') : currentUser.branch)
        : (medicineModal.data.branch || currentUser.branch)
    };

    if (medicineModal.mode === 'add') {
      const maxId = inventory.reduce((max, m) => {
        const idNum = parseInt(m.id.replace('MED', ''));
        return isNaN(idNum) ? max : Math.max(max, idNum);
      }, 500);
      const newId = `MED${maxId + 1}`;
      setInventory([...inventory, { id: newId, ...medData }]);
    } else {
      setInventory(inventory.map(m => m.id === medicineModal.data.id ? { ...m, ...medData } : m));
    }
    setMedicineModal({ open: false, mode: 'add', data: null });
  };

  const handleSaveUser = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const uName = formData.get('name');
    const uUsername = formData.get('username').trim().toLowerCase();
    const uPassword = formData.get('password');
    const uRole = formData.get('role');
    
    // Check username uniqueness
    if (users.some(u => u.username === uUsername)) {
      alert('اسم المستخدم هذا مستخدم بالفعل! يرجى اختيار اسم مستخدم آخر.');
      return;
    }

    // Resolve branch
    const uBranch = currentUser.branch !== 'الكل' ? currentUser.branch : formData.get('branch');
    const uDoctorId = uRole === 'doctor' ? formData.get('doctorId') : null;

    // Get default role template permissions
    const defaultPermissions = JSON.parse(JSON.stringify(ROLE_TEMPLATES[uRole] || {}));

    const maxId = users.reduce((max, u) => {
      const idNum = parseInt(u.id.replace('USR', ''));
      return isNaN(idNum) ? max : Math.max(max, idNum);
    }, 100);
    const newId = `USR${maxId + 1}`;

    const dateStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
    
    const newUser = {
      id: newId,
      name: uName,
      username: uUsername,
      password: uPassword,
      role: uRole,
      branch: uBranch,
      status: 'نشط',
      lastLogin: null,
      doctorId: uDoctorId,
      seeAllBranchPatients: false,
      seeAllClinicPatients: false,
      permissions: defaultPermissions,
      auditTrail: [
        { date: dateStr, action: `إنشاء الحساب بالفرع [${uBranch}] وإسناد صلاحيات الدور الافتراضي [${uRole}]`, performedBy: currentUser.name }
      ]
    };

    setUsers([...users, newUser]);
    setUserModal({ open: false, mode: 'add', data: null });
    alert('تم إنشاء حساب المستخدم بنجاح وإسناد قالب الصلاحيات الخاص بدوره!');
  };

  const handleDeleteMedicine = (id) => {
    if (window.confirm('هل تريد حذف هذا الدواء نهائياً من مخزون الصيدلية؟')) {
      setInventory(inventory.filter(m => m.id !== id));
    }
  };

  // --- SUB-VIEW FILTERED LISTS ---

  // Cache for direct patients list of the logged-in doctor
  const myPatientIds = useMemo(() => {
    if (!currentUser || currentUser.role !== 'doctor') return new Set();
    const docId = currentUser.doctorId;
    const directPatientIds = new Set();
    appointments.forEach(a => {
      if (a.doctorId === docId) directPatientIds.add(a.patientId);
    });
    medicalRecords.forEach(r => {
      if (r.doctorId === docId) directPatientIds.add(r.patientId);
    });
    prescriptions.forEach(p => {
      if (p.doctorId === docId) directPatientIds.add(p.patientId);
    });
    return directPatientIds;
  }, [appointments, medicalRecords, prescriptions, currentUser]);

  const filteredPatients = useMemo(() => {
    // 1. Filter Patients/Reviewers
    let result = patients.filter(p => {
      // Search matches
      const matchesSearch = p.name.includes(patientSearch) ||
        p.phone.includes(patientSearch) ||
        (p.bloodGroup && p.bloodGroup.toLowerCase().includes(patientSearch.toLowerCase()));
      if (!matchesSearch) return false;

      // Branch filter (Locked by currentUser.branch, otherwise use patientBranchFilter)
      if (currentUser && currentUser.branch !== 'الكل') {
        if (p.branch !== currentUser.branch) return false;
      } else if (patientBranchFilter !== 'all') {
        if (p.branch !== patientBranchFilter) return false;
      }

      // Doctor filter (Direct patients only if doctor, otherwise use patientDoctorFilter if specified)
      if (currentUser && currentUser.role === 'doctor') {
        if (!currentUser.seeAllClinicPatients && !currentUser.seeAllBranchPatients) {
          if (!myPatientIds.has(p.id)) return false;
        }
      } else if (patientDoctorFilter !== 'all') {
        // Check if patient has any appointment or record with this doctor
        const hasDocAppt = appointments.some(a => a.patientId === p.id && a.doctorId === patientDoctorFilter);
        const hasDocRec = medicalRecords.some(r => r.patientId === p.id && r.doctorId === patientDoctorFilter);
        if (!hasDocAppt && !hasDocRec) return false;
      }

      // Classification filter
      if (patientClassFilter !== 'all') {
        const cls = getPatientClassification(p, appointments, medicalRecords);
        if (cls !== patientClassFilter) return false;
      }

      // Financial status filter
      if (patientFinanceFilter !== 'all') {
        const bal = getPatientBalance(p, invoices);
        if (patientFinanceFilter === 'due' && bal === 0) return false;
        if (patientFinanceFilter === 'paid' && bal > 0) return false;
      }

      // Gender filter
      if (patientGenderFilter !== 'all') {
        if (p.gender !== patientGenderFilter) return false;
      }

      // Age group filter
      if (patientAgeFilter !== 'all') {
        const age = p.age || 0;
        if (patientAgeFilter === 'child' && age >= 18) return false;
        if (patientAgeFilter === 'adult' && (age < 18 || age > 50)) return false;
        if (patientAgeFilter === 'senior' && age <= 50) return false;
      }

      return true;
    });

    // 2. Sort Patients/Reviewers
    result.sort((a, b) => {
      let valA = '';
      let valB = '';

      if (patientSortField === 'name') {
        valA = a.name || '';
        valB = b.name || '';
      } else if (patientSortField === 'lastVisit') {
        valA = getPatientLastVisit(a, appointments, medicalRecords) || '1970-01-01';
        valB = getPatientLastVisit(b, appointments, medicalRecords) || '1970-01-01';
      } else if (patientSortField === 'balance') {
        valA = getPatientBalance(a, invoices);
        valB = getPatientBalance(b, invoices);
      } else if (patientSortField === 'createdAt') {
        valA = a.createdAt || (a.vitals && a.vitals[0] && a.vitals[0].date) || '2026-01-01';
        valB = b.createdAt || (b.vitals && b.vitals[0] && b.vitals[0].date) || '2026-01-01';
      }

      if (typeof valA === 'string') {
        return patientSortOrder === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
      } else {
        return patientSortOrder === 'asc' ? valA - valB : valB - valA;
      }
    });

    return result;
  }, [
    patients,
    patientSearch,
    currentUser,
    myPatientIds,
    patientBranchFilter,
    patientClassFilter,
    patientFinanceFilter,
    patientDoctorFilter,
    patientGenderFilter,
    patientAgeFilter,
    patientSortField,
    patientSortOrder,
    appointments,
    medicalRecords,
    invoices
  ]);

  const filteredAppointments = useMemo(() => {
    return appointments.filter(a => {
      const matchesStatus = appointmentFilter === 'all' || a.status === appointmentFilter;
      if (!matchesStatus) return false;

      // Branch filter
      if (currentUser && currentUser.branch !== 'الكل') {
        if (a.branch !== currentUser.branch) return false;
      }

      // Doctor filter
      if (currentUser && currentUser.role === 'doctor') {
        if (!currentUser.seeAllClinicPatients && !currentUser.seeAllBranchPatients) {
          if (a.doctorId !== currentUser.doctorId) return false;
        }
      }

      return true;
    }).sort((a, b) => b.date.localeCompare(a.date) || a.time.localeCompare(b.time));
  }, [appointments, appointmentFilter, currentUser]);

  const filteredInventory = useMemo(() => {
    return inventory.filter(m => {
      const matchesSearch = m.name.toLowerCase().includes(inventorySearch.toLowerCase());
      if (!matchesSearch) return false;

      // Branch filter
      if (currentUser && currentUser.branch !== 'الكل') {
        if (m.branch !== currentUser.branch) return false;
      }

      return true;
    });
  }, [inventory, inventorySearch, currentUser]);

  const filteredRecords = useMemo(() => {
    return medicalRecords.filter(r => {
      const patient = patients.find(p => p.id === r.patientId);
      const doctor = doctors.find(d => d.id === r.doctorId);
      const search = recordSearch.toLowerCase();
      const matchesSearch = (patient && patient.name.toLowerCase().includes(search)) ||
        (doctor && doctor.name.toLowerCase().includes(search)) ||
        r.diagnosis.toLowerCase().includes(search);
      if (!matchesSearch) return false;

      // Branch filter
      if (currentUser && currentUser.branch !== 'الكل') {
        if (r.branch !== currentUser.branch) return false;
      }

      // Doctor filter
      if (currentUser && currentUser.role === 'doctor') {
        if (!currentUser.seeAllClinicPatients && !currentUser.seeAllBranchPatients) {
          if (r.doctorId !== currentUser.doctorId) return false;
        }
      }

      return true;
    });
  }, [medicalRecords, patients, doctors, recordSearch, currentUser]);

  // Financial Filters
  const filteredInvoices = useMemo(() => {
    return invoices.filter(i => {
      const patient = patients.find(p => p.id === i.patientId);
      const search = invoiceSearch.toLowerCase();
      const matchesSearch = i.id.toLowerCase().includes(search) ||
        (patient && patient.name.toLowerCase().includes(search)) ||
        i.status.includes(search);
      if (!matchesSearch) return false;

      // Branch filter
      if (currentUser && currentUser.branch !== 'الكل') {
        if (i.branch !== currentUser.branch) return false;
      }

      // Doctor filter
      if (currentUser && currentUser.role === 'doctor') {
        if (!currentUser.seeAllClinicPatients && !currentUser.seeAllBranchPatients) {
          if (i.doctorId !== currentUser.doctorId) return false;
        }
      }

      return true;
    }).sort((a, b) => b.date.localeCompare(a.date));
  }, [invoices, patients, invoiceSearch, currentUser]);

  const filteredPaymentsList = useMemo(() => {
    return payments.filter(p => {
      const inv = invoices.find(i => i.id === p.invoiceId);
      const pat = inv ? patients.find(patObj => patObj.id === inv.patientId) : null;
      const search = paymentSearch.toLowerCase();
      const matchesSearch = p.id.toLowerCase().includes(search) ||
        p.invoiceId.toLowerCase().includes(search) ||
        p.method.includes(search) ||
        (pat && pat.name.toLowerCase().includes(search));
      if (!matchesSearch) return false;

      // Branch filter
      if (currentUser && currentUser.branch !== 'الكل') {
        if (p.branch !== currentUser.branch) return false;
      }

      return true;
    }).sort((a, b) => b.date.localeCompare(a.date));
  }, [payments, invoices, patients, paymentSearch, currentUser]);

  const filteredExpensesList = useMemo(() => {
    return expenses.filter(ex => {
      const matchesSearch = ex.name.toLowerCase().includes(expenseSearch.toLowerCase()) ||
        ex.category.toLowerCase().includes(expenseSearch.toLowerCase());
      if (!matchesSearch) return false;

      // Branch filter
      if (currentUser && currentUser.branch !== 'الكل') {
        if (ex.branch !== currentUser.branch) return false;
      }

      return true;
    }).sort((a, b) => b.date.localeCompare(a.date));
  }, [expenses, expenseSearch, currentUser]);

  const filteredUsers = useMemo(() => {
    return users.filter(u => {
      // 1. Search text (name or username)
      const matchesSearch = u.name.toLowerCase().includes(userSearch.toLowerCase()) || 
        u.username.toLowerCase().includes(userSearch.toLowerCase());
      if (!matchesSearch) return false;

      // 2. Branch restriction: Branch Admin can only see users of their own branch!
      if (currentUser && currentUser.branch !== 'الكل') {
        if (u.branch !== currentUser.branch) return false;
      } else {
        // Super Admin can filter by branch dropdown
        if (userBranchFilter !== 'all' && u.branch !== userBranchFilter) return false;
      }

      // 3. Role filter
      if (userRoleFilter !== 'all' && u.role !== userRoleFilter) return false;

      // 4. Status filter
      if (userStatusFilter !== 'all' && u.status !== userStatusFilter) return false;

      return true;
    });
  }, [users, userSearch, userBranchFilter, userRoleFilter, userStatusFilter, currentUser]);

  const hasViewPermission = useMemo(() => {
    if (!currentUser) return false;
    if (currentUser.role === 'super_admin') return true;

    if (currentTab === 'settings') {
      return true;
    }

    if (currentTab === 'patient-profile') {
      return hasPermission(currentUser, 'patients', 'view');
    }

    if (currentTab === 'finance') {
      if (financeSubTab === 'stats') return hasPermission(currentUser, 'finance_stats', 'view');
      if (financeSubTab === 'invoices') return hasPermission(currentUser, 'finance_invoices', 'view');
      if (financeSubTab === 'payments') return hasPermission(currentUser, 'finance_payments', 'view');
      if (financeSubTab === 'expenses') return hasPermission(currentUser, 'finance_expenses', 'view');
      if (financeSubTab === 'prices') return hasPermission(currentUser, 'finance_prices', 'view');
      if (financeSubTab === 'reports') return hasPermission(currentUser, 'reports', 'view');
      return false;
    }

    return hasPermission(currentUser, currentTab, 'view');
  }, [currentUser, currentTab, financeSubTab]);



  // Active Patient Details for Clinical Profile View
  const derivedPatientData = useMemo(() => {
    if (!selectedPatientId) return null;
    const p = patients.find(p => p.id === selectedPatientId);
    if (!p) return null;

    // Security check: Branch scope
    if (currentUser && currentUser.branch !== 'الكل' && p.branch !== currentUser.branch) return null;

    // Security check: Doctor scope
    if (currentUser && currentUser.role === 'doctor') {
      if (!currentUser.seeAllClinicPatients && !currentUser.seeAllBranchPatients) {
        if (!myPatientIds.has(p.id)) return null;
      }
    }

    const patientAppts = appointments.filter(a => a.patientId === p.id);
    const patientRecords = medicalRecords.filter(r => r.patientId === p.id);
    const patientPrescriptions = prescriptions.filter(pr => pr.patientId === p.id);
    const patientInvoices = invoices.filter(i => i.patientId === p.id);

    const balance = getPatientBalance(p, invoices);
    const lastVisit = getPatientLastVisit(p, appointments, medicalRecords);
    const totalVisitsCount = patientAppts.filter(a => a.status === 'مكتمل' || a.status === 'مؤكد').length + patientRecords.length;
    const classification = getPatientClassification(p, appointments, medicalRecords);

    return {
      ...p,
      appointments: patientAppts,
      records: patientRecords,
      prescriptions: patientPrescriptions,
      invoices: patientInvoices,
      balance,
      lastVisit,
      totalVisits: totalVisitsCount,
      classification
    };
  }, [selectedPatientId, patients, appointments, medicalRecords, prescriptions, invoices, currentUser, myPatientIds]);

  const selectedPatientData = isMySQLMode ? derivedPatientData : activeReviewerData;

  // Aging Accounts Receivable calculation (Aging Report) - Scoped by branch
  const agingReport = useMemo(() => {
    let zeroTo30 = 0;
    let thirtyTo60 = 0;
    let sixtyPlus = 0;

    invoices
      .filter(i => i.status !== 'مسددة')
      .filter(i => currentUser && (currentUser.branch === 'الكل' || i.branch === currentUser.branch))
      .forEach(inv => {
        const remaining = inv.net - inv.paidAmount;
        if (inv.date === currentSystemDate || inv.date.includes('07')) {
          zeroTo30 += remaining;
        } else if (inv.date.includes('06')) {
          thirtyTo60 += remaining;
        } else {
          sixtyPlus += remaining;
        }
      });

    return [
      { name: '0-30 يوم', قيمة: zeroTo30 },
      { name: '30-60 يوم', قيمة: thirtyTo60 },
      { name: '60+ يوم', قيمة: sixtyPlus }
    ];
  }, [invoices, currentUser]);

  // Income by Doctor Report - Scoped by branch
  const incomeByDoctorReport = useMemo(() => {
    return doctors
      .filter(doc => currentUser && (currentUser.branch === 'الكل' || doc.branch === currentUser.branch))
      .map(doc => {
        const docInvs = invoices.filter(i => i.doctorId === doc.id);
        const totalIncome = docInvs.reduce((acc, curr) => acc + curr.paidAmount, 0);
        const sharePayout = Math.round(totalIncome * (doc.shareRate / 100));
        return {
          name: doc.name,
          مجموع_الإيرادات: totalIncome,
          عمولة_الطبيب: sharePayout
        };
      });
  }, [doctors, invoices, currentUser]);

  // Expenses distribution by Category Pie Chart data - Scoped by branch
  const expensePieData = useMemo(() => {
    const categories = ['إيجار', 'رواتب', 'أدوية ومستلزمات', 'خدمات', 'صيانة'];
    return categories.map(cat => {
      const total = expenses
        .filter(ex => ex.category === cat)
        .filter(ex => currentUser && (currentUser.branch === 'الكل' || ex.branch === currentUser.branch))
        .reduce((acc, curr) => acc + curr.amount, 0);
      return { name: cat, value: total };
    }).filter(item => item.value > 0);
  }, [expenses, currentUser]);

  // Monthly Visits & Revenue Data for Dashboard and Reports charts - Scoped by branch
  const monthlyVisitsData = useMemo(() => {
    const months = [
      { key: '01', name: 'يناير' },
      { key: '02', name: 'فبراير' },
      { key: '03', name: 'مارس' },
      { key: '04', name: 'أبريل' },
      { key: '05', name: 'مايو' },
      { key: '06', name: 'يونيو' },
      { key: '07', name: 'يوليو' },
    ];
    return months.map(m => {
      const monthAppts = appointments
        .filter(a => a.date && a.date.substring(5, 7) === m.key)
        .filter(a => currentUser && (currentUser.branch === 'الكل' || a.branch === currentUser.branch));
      const monthInvs = invoices
        .filter(i => i.date && i.date.substring(5, 7) === m.key)
        .filter(i => currentUser && (currentUser.branch === 'الكل' || i.branch === currentUser.branch));
      const rev = monthInvs.reduce((acc, curr) => acc + curr.paidAmount, 0);
      return {
        name: m.name,
        زيارات: monthAppts.length,
        إيرادات: rev
      };
    });
  }, [appointments, invoices, currentUser]);

  // Top Dispensed Medications for Reports Pie Chart - Scoped by branch
  const topMedicationsData = useMemo(() => {
    const medCounts = {};
    prescriptions
      .filter(rx => currentUser && (currentUser.branch === 'الكل' || rx.branch === currentUser.branch))
      .forEach(rx => {
        if (rx.medications) {
          rx.medications.forEach(med => {
            if (med.name) {
              medCounts[med.name] = (medCounts[med.name] || 0) + 1;
            }
          });
        }
      });
    const COLORS = ['#0d9488', '#0f172a', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899'];
    return Object.entries(medCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7)
      .map(([name, value], idx) => ({
        name,
        value,
        fill: COLORS[idx % COLORS.length]
      }));
  }, [prescriptions, currentUser]);

  const sidebarItems = [
    { id: 'dashboard', label: 'لوحة التحكم', icon: Activity },
    { id: 'patients', label: 'إدارة المراجعين', icon: Users },
    { id: 'appointments', label: 'المواعيد والجدولة', icon: Calendar },
    { id: 'doctors', label: 'طاقم الأطباء', icon: Stethoscope },
    { id: 'records', label: 'السجلات الطبية', icon: FileText },
    { id: 'prescriptions', label: 'الوصفات الطبية', icon: Pill },
    { id: 'inventory', label: 'مخزون الصيدلية', icon: FileSpreadsheet },
    { id: 'finance', label: 'الشؤون المالية', icon: Wallet },
    { id: 'reports', label: 'التقارير والإحصائيات', icon: BarChart3 },
    { id: 'users', label: 'المستخدمين والصلاحيات', icon: UserCheck }
  ];

  if (currentUser) {
    sidebarItems.push({ id: 'settings', label: 'الإعدادات', icon: Settings });
  }

  if (isLoadingData) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 relative font-ibm" dir="rtl">
        {/* Heartbeat Background Design */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none opacity-5 z-0">
          <svg viewBox="0 0 1440 200" className="w-full h-full object-cover animate-pulse" xmlns="http://www.w3.org/2000/svg">
            <path
              fill="none"
              stroke="#0d9488"
              strokeWidth="3"
              strokeMiterlimit="10"
              className="heartbeat-path"
              d="M0,100 L300,100 L320,80 L340,120 L360,60 L380,140 L400,90 L420,100 L800,100 L820,50 L840,150 L860,70 L880,130 L900,95 L920,100 L1440,100"
            />
          </svg>
        </div>

        <div className="space-y-6 text-center z-10 animate-pulse">
          <div className="w-16 h-16 rounded-2xl bg-teal-500 flex items-center justify-center mx-auto shadow-lg shadow-teal-500/20">
            <Activity className="w-9 h-9 text-slate-900" />
          </div>
          <div className="space-y-2">
            <h3 className="font-tajawal font-black text-lg text-white">جاري تحميل مجمع شِفاء الطبي...</h3>
            <p className="text-xs text-slate-400 font-tajawal">يرجى الانتظار بينما نقوم بمزامنة بيانات المراجعين والفروع من التخزين المحلي</p>
          </div>
          {/* Skeleton cards */}
          <div className="w-72 space-y-3 mx-auto mt-6">
            <div className="h-4 bg-slate-800 rounded-lg w-full"></div>
            <div className="h-4 bg-slate-800 rounded-lg w-5/6 mx-auto"></div>
            <div className="h-4 bg-slate-800 rounded-lg w-4/6 mx-auto"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 relative font-ibm" dir="rtl">
        {/* Heartbeat Background Design */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none opacity-5 z-0">
          <svg viewBox="0 0 1440 200" className="w-full h-full object-cover animate-pulse" xmlns="http://www.w3.org/2000/svg">
            <path
              fill="none"
              stroke="#0d9488"
              strokeWidth="3"
              strokeMiterlimit="10"
              className="heartbeat-path"
              d="M0,100 L300,100 L320,80 L340,120 L360,60 L380,140 L400,90 L420,100 L800,100 L820,50 L840,150 L860,70 L880,130 L900,95 L920,100 L1440,100"
            />
          </svg>
        </div>

        {/* Quick Swapper Bar / Testing Convenience */}
        <div className="w-full max-w-4xl mb-6 bg-slate-900/80 backdrop-blur-md rounded-2xl p-4 border border-teal-500/20 z-10 shadow-lg text-center space-y-3">
          <p className="text-xs text-teal-400 font-bold font-tajawal">بوابة المحاكاة والفحص السريع (اختر حساباً للدخول الفوري):</p>
          <div className="flex flex-wrap justify-center gap-2">
            {users.map(u => (
              <button
                key={u.id}
                onClick={() => handleQuickLogin(u)}
                className={`py-1.5 px-3 rounded-lg text-[11px] font-semibold font-tajawal transition-all flex items-center gap-1.5 cursor-pointer
                  ${u.status === 'معطّل'
                    ? 'bg-slate-800 text-slate-500 border border-slate-700/50 cursor-not-allowed'
                    : 'bg-teal-500/10 text-teal-400 hover:bg-teal-500 hover:text-slate-950 border border-teal-500/20 shadow-sm'}`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>{u.name}</span>
                <span className="text-[9px] px-1 bg-black/20 rounded">
                  {u.role === 'super_admin' ? 'مدير عام' : 
                   u.role === 'branch_admin' ? `مدير فرع ${u.branch}` : 
                   u.role === 'doctor' ? `طبيب` : 
                   u.role === 'reception' ? 'استقبال' : 
                   u.role === 'pharmacy' ? 'صيدلية' : 'مختبر'}
                </span>
                {u.status === 'معطّل' && <span className="text-[8px] bg-rose-500/20 text-rose-450 px-1 rounded text-rose-455 font-bold">معطّل</span>}
              </button>
            ))}
          </div>
        </div>

        {/* Main Login Card */}
        <div className="w-full max-w-md bg-slate-900/90 backdrop-blur-xl rounded-3xl p-8 border border-slate-800 shadow-2xl z-10 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-teal-550 flex items-center justify-center mx-auto shadow-lg shadow-teal-500/25 bg-teal-500">
              <Activity className="w-8 h-8 text-slate-950" />
            </div>
            <h2 className="font-tajawal font-black text-2xl text-white tracking-tight">نظام شِفاء الطبي</h2>
            <p className="text-xs text-slate-400 font-medium">سجل الدخول بحسابك لمتابعة إدارة المجمع والعيادات</p>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4 text-right">
            <div className="space-y-1.5 text-right">
              <label className="text-xs text-slate-400 font-bold font-tajawal">اسم المستخدم</label>
              <input
                type="text"
                name="username"
                required
                placeholder="أدخل اسم المستخدم (مثال: admin)"
                className="w-full px-4 py-3 bg-slate-950/50 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-600 focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none text-left"
              />
            </div>

            <div className="space-y-1.5 text-right">
              <label className="text-xs text-slate-400 font-bold font-tajawal">كلمة المرور</label>
              <input
                type="password"
                name="password"
                required
                placeholder="أدخل كلمة المرور (مثال: 123)"
                className="w-full px-4 py-3 bg-slate-950/50 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-600 focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none text-left"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-teal-500 hover:bg-teal-400 text-slate-950 font-tajawal font-bold text-xs py-3 rounded-xl transition-all shadow-lg shadow-teal-500/10 hover:shadow-teal-500/25 flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>تسجيل الدخول للنظام</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row w-full font-ibm text-slate-800 antialiased selection:bg-teal-500 selection:text-white" dir="rtl">
      
      {/* Toast Notifications */}
      <div className="fixed bottom-5 left-5 z-[9999] flex flex-col gap-2 max-w-sm w-full">
        {toasts.map(t => (
          <div
            key={t.id}
            className={`px-4 py-3.5 rounded-2xl shadow-xl border text-right font-tajawal text-xs font-bold text-white flex items-center justify-between gap-3 animate-fade-in
              ${t.type === 'success' ? 'bg-emerald-600 border-emerald-500 shadow-emerald-500/10' :
                t.type === 'error' ? 'bg-rose-600 border-rose-500 shadow-rose-500/10' :
                t.type === 'info' ? 'bg-blue-600 border-blue-500 shadow-blue-500/10' :
                'bg-slate-900 border-slate-800 shadow-slate-900/20'}`}
          >
            <span>{t.message}</span>
            <button onClick={() => setToasts(prev => prev.filter(x => x.id !== t.id))} className="text-white/70 hover:text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
      
      {/* HEARTBEAT BACKGROUND DESIGN LINE */}
      <div className="absolute top-0 left-0 w-full h-64 overflow-hidden pointer-events-none opacity-5 z-0">
        <svg viewBox="0 0 1440 200" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <path
            fill="none"
            stroke="#0d9488"
            strokeWidth="3"
            strokeMiterlimit="10"
            className="heartbeat-path"
            d="M0,100 L300,100 L320,80 L340,120 L360,60 L380,140 L400,90 L420,100 L800,100 L820,50 L840,150 L860,70 L880,130 L900,95 L920,100 L1440,100"
          />
        </svg>
      </div>

      {/* --- SIDEBAR NAVIGATION --- */}
      
      {/* Mobile Toolbar */}
      <div className="md:hidden flex items-center justify-between px-4 py-3 bg-white dark:bg-[#0d1321] text-slate-800 dark:text-white border-b border-slate-200 dark:border-slate-800/60 shadow-sm z-40 transition-colors duration-300">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-teal-500 flex items-center justify-center text-slate-900 font-extrabold text-lg shadow-md animate-pulse">
            ش
          </div>
          <span className="font-tajawal font-bold text-lg tracking-wide text-slate-800 dark:text-white">شِفاء للعيادات</span>
        </div>
        <button
          onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
          className="p-1 text-slate-500 dark:text-slate-300 hover:text-slate-800 dark:hover:text-white focus:outline-none transition-colors"
        >
          <Menu className="w-6 h-6" />
        </button>
      </div>

      {/* Backdrop */}
      {mobileSidebarOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Drawer Container */}
      <aside className={`
        fixed inset-y-0 right-0 w-64 bg-white dark:bg-[#0d1321] text-slate-800 dark:text-slate-200 z-50 flex flex-col justify-between transition-all duration-300 transform border-l border-slate-200/80 dark:border-slate-800/80 shadow-xl
        md:translate-x-0 md:static md:h-screen md:z-10 md:shadow-none
        ${mobileSidebarOpen ? 'translate-x-0' : 'translate-x-full'}
      `}>
        <div className="p-5 border-b border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-500 flex items-center justify-center text-slate-950 font-extrabold text-xl shadow-lg shadow-teal-500/20">
                <Activity className="w-6 h-6 text-slate-900" />
              </div>
              <div>
                <h1 className="font-tajawal font-extrabold text-xl tracking-tight text-slate-800 dark:text-white leading-none">شِفاء</h1>
                <span className="text-xs text-teal-600 dark:text-teal-400 font-medium">العيادات المتكاملة</span>
              </div>
            </div>
            <button onClick={() => setMobileSidebarOpen(false)} className="md:hidden p-1 text-slate-400 dark:text-slate-500 hover:text-slate-850 dark:hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex items-center gap-2 bg-slate-100/60 dark:bg-slate-800/40 rounded-lg py-1.5 px-2.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></span>
            <span>الخادم متصل بنجاح</span>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {sidebarItems
            .filter((item) => hasPermission(currentUser, item.id, 'view'))
            .map((item) => {
              const IconComp = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setCurrentTab(item.id);
                    setMobileSidebarOpen(false);
                  }}
                  className={`
                    w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-right font-tajawal text-sm font-semibold transition-all duration-200 group cursor-pointer
                    ${isActive
                      ? 'bg-teal-600 dark:bg-teal-500 text-white dark:text-slate-950 shadow-md shadow-teal-600/20 dark:shadow-teal-500/25 font-bold border-r-4 border-slate-900 dark:border-slate-950'
                      : 'text-slate-650 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'}
                  `}
                >
                  <IconComp className={`w-5 h-5 transition-transform group-hover:scale-110 ${isActive ? 'text-white dark:text-slate-950' : 'text-teal-600 dark:text-teal-500'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
        </nav>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-950/20 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center font-bold text-teal-600 dark:text-teal-400 border border-slate-300 dark:border-slate-600">
                {currentUser.name.slice(0, 2)}
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold text-slate-800 dark:text-white leading-snug truncate max-w-[130px]">{currentUser.name}</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                  {currentUser.role === 'super_admin' ? 'مدير عام' : 
                   currentUser.role === 'branch_admin' ? `مدير فرع ${currentUser.branch}` : 
                   currentUser.role === 'doctor' ? 'طبيب' : 
                   currentUser.role === 'reception' ? 'استقبال' : 
                   currentUser.role === 'pharmacy' ? 'صيدلية' : 'مختبر'} 
                  {currentUser.branch !== 'الكل' && currentUser.role !== 'branch_admin' && ` - ${currentUser.branch}`}
                </p>
              </div>
            </div>
          </div>
          <button
            onClick={() => {
              setCurrentUser(null);
              setCurrentTab('dashboard');
            }}
            className="w-full flex items-center justify-center gap-2 py-1.5 px-3 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs font-tajawal font-bold transition-all border border-rose-200 dark:border-rose-500/20 hover:border-rose-500/40 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* --- MAIN PAGE VIEW CONTENT --- */}
      <main className="flex-1 flex flex-col min-w-0 z-10">
        
        {/* Top Header */}
        <header className="bg-white/80 backdrop-blur-md border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-30 animate-fade-in">
          <div className="flex items-center gap-2.5">
            <h2 className="font-tajawal font-bold text-xl text-slate-900">
              {sidebarItems.find(i => i.id === currentTab)?.label || 'لوحة التحكم'}
            </h2>
            <span className="text-xs font-medium text-slate-400 px-2 py-0.5 bg-slate-100 rounded-full hidden sm:inline-block">
              تحديث مباشر
            </span>
          </div>

          <div className="flex items-center gap-4">
            {/* Theme Toggle Button */}
            <button
              onClick={() => setIsDarkMode(prev => !prev)}
              className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-850 dark:hover:bg-slate-800 dark:text-slate-200 transition-all duration-200 border border-slate-200/60 dark:border-slate-750 flex items-center justify-center cursor-pointer shadow-sm hover:shadow"
              title={isDarkMode ? "الوضع النهاري" : "الوضع الليلي"}
            >
              {isDarkMode ? <Sun className="w-4.5 h-4.5 text-amber-500" /> : <Moon className="w-4.5 h-4.5 text-teal-650" />}
            </button>

            <div className="text-left hidden lg:block">
              <p className="text-xs text-slate-400">تاريخ اليوم</p>
              <p className="text-xs font-semibold text-slate-700">الخميس، 2 تموز 2026</p>
            </div>
            <div className="h-8 w-[1px] bg-slate-200 hidden lg:block" />

            {hasPermission(currentUser, 'appointments', 'create') && (
              <button
                onClick={() => setAppointmentModal({ open: true, mode: 'add', data: null })}
                className="bg-slate-900 hover:bg-slate-800 text-white rounded-xl py-2 px-3.5 text-xs font-semibold font-tajawal flex items-center gap-2 shadow-sm transition-all duration-200 hover:shadow"
              >
                <Plus className="w-4 h-4 text-teal-400" />
                <span className="hidden md:inline">موعد جديد</span>
              </button>
            )}
          </div>
        </header>

        {/* View Main Content Area */}
        <div className="flex-1 p-6 space-y-6 overflow-y-auto max-w-[1600px] mx-auto w-full">
          {!hasViewPermission ? (
            <div className="bg-white rounded-3xl p-10 border border-slate-200 shadow-sm flex flex-col items-center justify-center text-center space-y-6 py-20 animate-fade-in">
              <div className="w-20 h-20 rounded-full bg-rose-50 flex items-center justify-center text-rose-600 shadow-inner">
                <ShieldAlert className="w-10 h-10" />
              </div>
              <div className="space-y-2">
                <h3 className="font-tajawal font-bold text-xl text-slate-900">لا تملك صلاحية الوصول لهذا القسم</h3>
                <p className="text-xs text-slate-500 max-w-md font-tajawal">تم تقييد وصولك إلى هذا الجزء من النظام. يرجى التواصل مع مسؤول النظام لتحديث صلاحياتك.</p>
              </div>
              <button
                onClick={() => setCurrentTab('dashboard')}
                className="bg-slate-900 hover:bg-slate-800 text-white rounded-xl py-2.5 px-6 text-xs font-semibold font-tajawal shadow-sm transition-all duration-200 flex items-center gap-2"
              >
                <ArrowRight className="w-4 h-4 ml-1 animate-pulse" />
                <span>العودة للوحة التحكم</span>
              </button>
            </div>
          ) : (
            <>
          
          {/* 1. VIEW: DASHBOARD */}
          {currentTab === 'dashboard' && (
            <div className="space-y-6 animate-fade-in">
              
              {/* KPI Summary Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                
                {/* Patients */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex items-center justify-between group hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
                  <div className="space-y-1">
                    <p className="text-[10px] font-semibold text-slate-400">إجمالي المسجلين</p>
                    <h3 className="font-tajawal font-black text-2xl text-slate-900">{totals.patientsCount}</h3>
                    <p className="text-[9px] text-emerald-500 font-semibold">+12% جديد</p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-teal-50 flex items-center justify-center">
                    <Users className="w-5 h-5 text-teal-600" />
                  </div>
                </div>

                {/* Today's appointments */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex items-center justify-between group hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
                  <div className="space-y-1">
                    <p className="text-[10px] font-semibold text-slate-400">مواعيد اليوم</p>
                    <h3 className="font-tajawal font-black text-2xl text-slate-900">{totals.todayApptsCount}</h3>
                    <p className="text-[9px] text-teal-600 font-semibold">
                      {appointments.filter(a => a.date === currentSystemDate && a.status === 'منتظر').length} في الانتظار
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center">
                    <Calendar className="w-5 h-5 text-indigo-600" />
                  </div>
                </div>

                {/* Monthly Revenue */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex items-center justify-between group hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
                  <div className="space-y-1">
                    <p className="text-[10px] font-semibold text-slate-400">إيرادات العيادة</p>
                    <h3 className="font-tajawal font-black text-lg text-slate-900 truncate">
                      {totals.monthlyRevenue.toLocaleString('ar-IQ')} <span className="text-[10px] text-teal-600">د.ع</span>
                    </h3>
                    <p className="text-[9px] text-emerald-500 font-semibold">تحديث اليوم</p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
                    <DollarSign className="w-5 h-5 text-emerald-600" />
                  </div>
                </div>

                {/* Unpaid dues */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex items-center justify-between group hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
                  <div className="space-y-1">
                    <p className="text-[10px] font-semibold text-slate-400">المستحقات غير المسددة</p>
                    <h3 className="font-tajawal font-black text-lg text-rose-600 truncate">
                      {totals.unpaidDues.toLocaleString('ar-IQ')} <span className="text-[10px] text-rose-600">د.ع</span>
                    </h3>
                    <p className="text-[9px] text-rose-500 font-semibold">فواتير معلقة</p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center">
                    <AlertTriangle className="w-5 h-5 text-rose-600" />
                  </div>
                </div>

                {/* Low Stock */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex items-center justify-between group hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
                  <div className="space-y-1">
                    <p className="text-[10px] font-semibold text-slate-400">الأدوية الناقصة</p>
                    <h3 className="font-tajawal font-black text-2xl text-amber-600">{totals.lowStock}</h3>
                    <p className="text-[9px] text-amber-500 font-semibold">مخزون منخفض</p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
                    <Pill className="w-5 h-5 text-amber-600" />
                  </div>
                </div>

              </div>

              {/* Alerts Box */}
              {dashboardAlerts.length > 0 && (
                <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 space-y-2">
                  <div className="flex items-center gap-2 text-amber-800 font-tajawal font-bold text-sm">
                    <AlertTriangle className="w-5 h-5 text-amber-600" />
                    <span>تنبيهات النظام المالية والمستودعية العاجلة ({dashboardAlerts.length})</span>
                  </div>
                  <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-amber-700">
                    {dashboardAlerts.map((alert, idx) => (
                      <li key={idx} className="flex items-start gap-1.5 bg-white/55 px-2.5 py-1.5 rounded-lg border border-amber-200/40">
                        <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${alert.severity === 'danger' ? 'bg-rose-600 animate-pulse' : alert.severity === 'warning' ? 'bg-amber-500' : 'bg-blue-500'}`} />
                        <span className="truncate">{alert.message}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Charts & Today Queue */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Visits & Revenue chart */}
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm lg:col-span-2 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-tajawal font-bold text-base text-slate-900">معدلات الزيارة والإيرادات</h4>
                      <p className="text-xs text-slate-400">ملخص إحصائي للنصف الأول من العام الحالي (بالدينار العراقي)</p>
                    </div>
                  </div>
                  
                  <div className="w-full h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={monthlyVisitsData}>
                        <defs>
                          <linearGradient id="colorVisits" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#0d9488" stopOpacity={0.2}/>
                            <stop offset="95%" stopColor="#0d9488" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                        <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                        <Tooltip formatter={(value, name) => [name === 'إيرادات' ? `${value.toLocaleString('ar-IQ')} د.ع` : value, name]} />
                        <Area type="monotone" dataKey="زيارات" stroke="#0d9488" strokeWidth={2} fillOpacity={1} fill="url(#colorVisits)" />
                        <Bar dataKey="إيرادات" fill="#0f172a" radius={[4, 4, 0, 0]} barSize={25} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Queue list */}
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-tajawal font-bold text-base text-slate-900">طابور مواعيد اليوم</h4>
                        <p className="text-xs text-slate-400">تاريخ: {currentSystemDate}</p>
                      </div>
                      <button onClick={() => setCurrentTab('appointments')} className="text-xs text-teal-600 hover:text-teal-700 font-semibold">
                        كل المواعيد
                      </button>
                    </div>

                    <div className="space-y-3 max-h-[300px] overflow-y-auto">
                      {appointments.filter(a => a.date === currentSystemDate).length === 0 ? (
                        <div className="text-center py-8 text-slate-400 text-xs">
                          لا توجد مواعيد مجدولة لليوم
                        </div>
                      ) : (
                        appointments.filter(a => a.date === currentSystemDate).map((appt) => {
                          const patient = patients.find(p => p.id === appt.patientId);
                          const doctor = doctors.find(d => d.id === appt.doctorId);
                          return (
                            <div key={appt.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100 hover:border-slate-300 hover:bg-slate-100/50 transition-all duration-200">
                              <div className="space-y-1">
                                <p className="text-xs font-bold text-slate-900">{patient ? patient.name : 'مراجع غير معروف'}</p>
                                <p className="text-[10px] text-slate-500">{doctor ? doctor.name : 'طبيب'} | {appt.reason}</p>
                              </div>
                              <div className="text-left space-y-1">
                                <span className="text-[10px] font-bold text-slate-600 bg-slate-200/60 px-2 py-0.5 rounded-full block">
                                  {appt.time}
                                </span>
                                <span className={`text-[9px] font-semibold px-2 py-0.5 rounded-full inline-block ${
                                  appt.status === 'مؤكد' ? 'bg-teal-100 text-teal-800' :
                                  appt.status === 'منتظر' ? 'bg-amber-100 text-amber-800' :
                                  appt.status === 'مكتمل' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                                }`}>
                                  {appt.status}
                                </span>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100">
                    <button
                      onClick={() => setAppointmentModal({ open: true, mode: 'add', data: null })}
                      className="w-full text-center bg-teal-500 hover:bg-teal-600 text-slate-950 rounded-xl py-2 text-xs font-bold font-tajawal transition-colors"
                    >
                      إضافة موعد مستعجل لليوم
                    </button>
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* 2. VIEW: REVIEWERS (formerly Patients) */}
          {currentTab === 'patients' && (
            <div className="space-y-6 animate-fade-in text-right">
              {/* Header and Add Action */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
                <div className="relative w-full sm:w-80">
                  <span className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-slate-400">
                    <Search className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    placeholder="ابحث باسم المراجع، الجوال، أو الفصيلة..."
                    value={patientSearch}
                    onChange={(e) => setPatientSearch(e.target.value)}
                    className="w-full pr-9 pl-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition-all"
                  />
                </div>

                {hasPermission(currentUser, 'patients', 'create') && (
                  <button
                    onClick={() => setPatientModal({ open: true, mode: 'add', data: null })}
                    className="w-full sm:w-auto bg-teal-500 hover:bg-teal-600 text-slate-950 font-tajawal font-bold text-xs py-2 px-5 rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>تسجيل مراجع جديد</span>
                  </button>
                )}
              </div>

              {/* Advanced Filter Panel */}
              <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-6 gap-3 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
                {/* 1. Branch filter */}
                {currentUser && currentUser.branch === 'الكل' ? (
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 font-bold">الفرع</label>
                    <select
                      value={patientBranchFilter}
                      onChange={(e) => setPatientBranchFilter(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all cursor-pointer"
                    >
                      <option value="all">كل الفروع</option>
                      <option value="بغداد">فرع بغداد</option>
                      <option value="البصرة">فرع البصرة</option>
                      <option value="أربيل">فرع أربيل</option>
                    </select>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 font-bold">الفرع</label>
                    <input
                      type="text"
                      disabled
                      value={currentUser ? currentUser.branch : ''}
                      className="w-full bg-slate-100 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs outline-none text-slate-500 cursor-not-allowed"
                    />
                  </div>
                )}

                {/* 2. Doctor filter */}
                {currentUser && currentUser.role !== 'doctor' ? (
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 font-bold">الطبيب المعالج</label>
                    <select
                      value={patientDoctorFilter}
                      onChange={(e) => setPatientDoctorFilter(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all cursor-pointer"
                    >
                      <option value="all">كل الأطباء</option>
                      {doctors.map(d => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 font-bold">الطبيب المعالج</label>
                    <input
                      type="text"
                      disabled
                      value={currentUser ? currentUser.name : ''}
                      className="w-full bg-slate-100 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs outline-none text-slate-500 cursor-not-allowed"
                    />
                  </div>
                )}

                {/* 3. Classification Filter */}
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">تصنيف المراجع</label>
                  <select
                    value={patientClassFilter}
                    onChange={(e) => setPatientClassFilter(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all cursor-pointer"
                  >
                     <option value="all">كل التصنيفات</option>
                     <option value="VIP">VIP</option>
                     <option value="دائم">دائم (أكثر من 3 زيارات)</option>
                     <option value="جديد">جديد (آخر 30 يوم)</option>
                     <option value="عادي">عادي</option>
                  </select>
                </div>

                {/* 4. Financial Status Filter */}
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">الوضعية المالية</label>
                  <select
                    value={patientFinanceFilter}
                    onChange={(e) => setPatientFinanceFilter(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all cursor-pointer"
                  >
                     <option value="all">كل الحالات المالية</option>
                     <option value="paid">مسدد (لا يوجد ذمم)</option>
                     <option value="due">مستحقات معلقة (عليه ديون)</option>
                  </select>
                </div>

                {/* 5. Gender Filter */}
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">الجنس</label>
                  <select
                    value={patientGenderFilter}
                    onChange={(e) => setPatientGenderFilter(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all cursor-pointer"
                  >
                     <option value="all">الكل (ذكور وإناث)</option>
                     <option value="ذكر">ذكور فقط</option>
                     <option value="أنثى">إناث فقط</option>
                  </select>
                </div>

                {/* 6. Age Group Filter */}
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">الفئة العمرية</label>
                  <select
                    value={patientAgeFilter}
                    onChange={(e) => setPatientAgeFilter(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all cursor-pointer"
                  >
                     <option value="all">كل الأعمار</option>
                     <option value="child">أطفال ومراهقين (تحت 18)</option>
                     <option value="adult">بالغين (18 - 50 سنة)</option>
                     <option value="senior">كبار السن (فوق 50 سنة)</option>
                  </select>
                </div>
              </div>

              {/* Data Table */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-right border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#0b2b28] text-white font-tajawal font-semibold border-b border-slate-800">
                        <th className="p-4 rounded-tr-xl">المعرف</th>
                        <th 
                          onClick={() => {
                            if (patientSortField === 'name') { setPatientSortOrder(patientSortOrder === 'asc' ? 'desc' : 'asc'); }
                            else { setPatientSortField('name'); setPatientSortOrder('asc'); }
                          }}
                          className="p-4 cursor-pointer hover:bg-[#071c1a] transition-colors select-none"
                        >
                          اسم المراجع {patientSortField === 'name' ? (patientSortOrder === 'asc' ? ' ↑' : ' ↓') : ''}
                        </th>
                        <th className="p-4">التصنيف</th>
                        <th className="p-4">الجنس والسن</th>
                        <th className="p-4">رقم الجوال</th>
                        <th className="p-4">الفرع</th>
                        <th 
                          onClick={() => {
                            if (patientSortField === 'balance') { setPatientSortOrder(patientSortOrder === 'asc' ? 'desc' : 'asc'); }
                            else { setPatientSortField('balance'); setPatientSortOrder('asc'); }
                          }}
                          className="p-4 cursor-pointer hover:bg-[#071c1a] transition-colors select-none"
                        >
                          الرصيد المالي {patientSortField === 'balance' ? (patientSortOrder === 'asc' ? ' ↑' : ' ↓') : ''}
                        </th>
                        <th 
                          onClick={() => {
                            if (patientSortField === 'lastVisit') { setPatientSortOrder(patientSortOrder === 'asc' ? 'desc' : 'asc'); }
                            else { setPatientSortField('lastVisit'); setPatientSortOrder('asc'); }
                          }}
                          className="p-4 cursor-pointer hover:bg-[#071c1a] transition-colors select-none"
                        >
                          آخر زيارة {patientSortField === 'lastVisit' ? (patientSortOrder === 'asc' ? ' ↑' : ' ↓') : ''}
                        </th>
                        <th className="p-4 text-center">إجراءات سريعة</th>
                        <th className="p-4 rounded-tl-xl text-left">الملف الموحد</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredPatients.length === 0 ? (
                        <tr>
                          <td colSpan="10" className="p-8 text-center text-slate-450 font-tajawal">
                            لا يوجد مراجعين يطابقون معايير البحث والتصفية المحددة.
                          </td>
                        </tr>
                      ) : (
                        filteredPatients.map((patient) => {
                          const cls = getPatientClassification(patient, appointments, medicalRecords);
                          const balance = getPatientBalance(patient, invoices);
                          const lastVisit = getPatientLastVisit(patient, appointments, medicalRecords);
                          
                          // Badge color config
                          let classBadgeClass = "bg-slate-50 text-slate-700 border-slate-200";
                          if (cls === 'VIP') classBadgeClass = "bg-amber-50 text-amber-700 border-amber-200";
                          else if (cls === 'دائم') classBadgeClass = "bg-indigo-50 text-indigo-700 border-indigo-200";
                          else if (cls === 'جديد') classBadgeClass = "bg-emerald-50 text-emerald-700 border-emerald-200";

                          return (
                            <tr key={patient.id} className="hover:bg-teal-50/20 hover:shadow-sm transition-all duration-150 align-middle">
                              <td className="p-4 font-mono font-bold text-slate-500">{patient.id}</td>
                              <td className="p-4 font-bold text-slate-900">{patient.name}</td>
                              <td className="p-4">
                                <span className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold ${classBadgeClass}`}>
                                  {cls}
                                </span>
                              </td>
                              <td className="p-4">{patient.gender} / {patient.age} سنة</td>
                              <td className="p-4 dir-ltr text-right">{patient.phone}</td>
                              <td className="p-4">{patient.branch}</td>
                              <td className="p-4 font-bold font-ibm">
                                {balance > 0 ? (
                                  <span className="text-rose-600 font-bold">{balance.toLocaleString('ar-IQ')} د.ع</span>
                                ) : (
                                  <span className="text-emerald-600 font-medium">0 د.ع</span>
                                )}
                              </td>
                              <td className="p-4 font-mono text-slate-600">{lastVisit || 'لا يوجد'}</td>
                              <td className="p-4 text-center">
                                <div className="inline-flex gap-1.5 items-center justify-center">
                                  {/* Call link */}
                                  <a 
                                    href={`tel:${patient.phone}`} 
                                    className="p-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-700 transition-colors inline-flex items-center justify-center cursor-pointer"
                                    title="اتصال هاتفي سريع"
                                  >
                                    <Phone className="w-3.5 h-3.5" />
                                  </a>
                                  
                                  {/* Quick Appointment */}
                                  <button
                                    onClick={() => setAppointmentModal({ open: true, mode: 'add', data: { patientId: patient.id } })}
                                    className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-750 transition-colors inline-flex items-center justify-center cursor-pointer"
                                    title="حجز موعد جديد"
                                  >
                                    <Calendar className="w-3.5 h-3.5" />
                                  </button>

                                  {/* Quick Payment */}
                                  <button
                                    onClick={() => {
                                      const unpaid = invoices.find(i => i.patientId === patient.id && (i.net - i.paidAmount) > 0);
                                      if (unpaid) {
                                        setPaymentModal({ open: true, invoiceData: unpaid });
                                      } else {
                                        alert("هذا المراجع مسدد بالكامل ولا توجد عليه مستحقات حالياً!");
                                      }
                                    }}
                                    className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 transition-colors inline-flex items-center justify-center cursor-pointer"
                                    title="سند قبض سريع"
                                  >
                                    <DollarSign className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                              <td className="p-4 text-left space-x-2 space-x-reverse">
                                <button
                                  onClick={() => {
                                    setSelectedPatientId(patient.id);
                                    setPatientNoteInput(patient.notes || '');
                                    setCurrentTab('patient-profile');
                                    setPatientProfileTab('overview');
                                  }}
                                  className="bg-teal-50 hover:bg-teal-100 text-teal-700 font-bold px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                                >
                                  الملف الطبي والمالي
                                </button>
                                {hasPermission(currentUser, 'patients', 'edit') && (
                                  <button
                                    onClick={() => setPatientModal({ open: true, mode: 'edit', data: patient })}
                                    className="text-slate-500 hover:text-slate-900 p-1 inline-block cursor-pointer"
                                    title="تعديل المراجع"
                                  >
                                    <Edit2 className="w-4 h-4" />
                                  </button>
                                )}
                                {hasPermission(currentUser, 'patients', 'delete') && (
                                  <button
                                    onClick={() => handleDeletePatient(patient.id)}
                                    className="text-rose-500 hover:text-rose-700 p-1 inline-block cursor-pointer"
                                    title="حذف المراجع"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 3. VIEW: PATIENT EXTENDED PROFILE VIEW */}
          {currentTab === 'patient-profile' && isActiveReviewerLoading && (
            <div className="space-y-6 animate-pulse">
              <div className="bg-slate-900/10 dark:bg-slate-900/40 rounded-3xl p-8 border border-slate-200 dark:border-slate-800 space-y-6">
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-full bg-slate-200 dark:bg-slate-800"></div>
                  <div className="space-y-3 flex-1">
                    <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded-lg w-1/3"></div>
                    <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded-lg w-1/2"></div>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4">
                  <div className="h-20 bg-slate-200/60 dark:bg-slate-800/60 rounded-2xl"></div>
                  <div className="h-20 bg-slate-200/60 dark:bg-slate-800/60 rounded-2xl"></div>
                  <div className="h-20 bg-slate-200/60 dark:bg-slate-800/60 rounded-2xl"></div>
                  <div className="h-20 bg-slate-200/60 dark:bg-slate-800/60 rounded-2xl"></div>
                </div>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="h-96 bg-slate-100 dark:bg-slate-900/20 rounded-3xl border border-slate-200 dark:border-slate-800/50"></div>
                <div className="lg:col-span-2 h-96 bg-slate-100 dark:bg-slate-900/20 rounded-3xl border border-slate-200 dark:border-slate-800/50"></div>
              </div>
            </div>
          )}

          {currentTab === 'patient-profile' && !isActiveReviewerLoading && selectedPatientData && (
            <div className="space-y-6 animate-fade-in">
              
              {/* Profile Card Header Info */}
              {(() => {
                const cls = selectedPatientData.classification;
                const balance = selectedPatientData.balance;
                const lastVisit = selectedPatientData.lastVisit;
                const totalVisits = selectedPatientData.totalVisits;

                let classBadgeClass = "bg-slate-50 text-slate-700 border-slate-200";
                if (cls === 'VIP') classBadgeClass = "bg-amber-50 text-amber-700 border-amber-200";
                else if (cls === 'دائم') classBadgeClass = "bg-indigo-50 text-indigo-700 border-indigo-200";
                else if (cls === 'جديد') classBadgeClass = "bg-emerald-50 text-emerald-700 border-emerald-200";

                return (
                  <div className="bg-gradient-to-r from-slate-950 via-teal-950 to-slate-900 text-white rounded-3xl p-6 shadow-md border border-teal-500/20 flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-6 relative overflow-hidden text-right">
                    <div className="flex items-center gap-4">
                      <div className="relative shrink-0">
                        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-teal-500 to-teal-700 text-slate-950 flex items-center justify-center font-tajawal font-black text-2xl shadow-xl shadow-teal-500/10 border border-teal-400/30">
                          {selectedPatientData.name.split(' ').slice(0, 2).map(n => n[0]).join('')}
                        </div>
                        <span className={`absolute -bottom-1.5 -right-1 px-2.5 py-0.5 rounded-full text-[9px] font-extrabold border ${classBadgeClass} shadow-md`}>
                          {cls}
                        </span>
                      </div>
                      <div className="space-y-1">
                        <h3 className="font-cairo font-black text-xl text-white tracking-wide">{selectedPatientData.name}</h3>
                        <p className="text-xs text-teal-400 font-tajawal">
                          المعرف الوطني للمراجع: {selectedPatientData.id} | الجنس: {selectedPatientData.gender} | فصيلة الدم: {selectedPatientData.bloodGroup} | الفرع: {selectedPatientData.branch}
                        </p>
                      </div>
                    </div>

                    {/* KPI Cards */}
                    <div className="flex flex-wrap items-center gap-3 text-xs xl:border-r xl:border-slate-800 xl:pr-6 flex-1 xl:flex-initial">
                      <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-3 text-center min-w-[90px] flex-1">
                        <p className="text-[10px] text-teal-300 font-semibold mb-0.5 font-tajawal">إجمالي الزيارات</p>
                        <p className="font-bold text-white text-base font-ibm">{totalVisits}</p>
                      </div>
                      <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-3 text-center min-w-[100px] flex-1 font-mono">
                        <p className="text-[10px] text-teal-300 font-semibold mb-0.5 font-tajawal">آخر زيارة</p>
                        <p className="font-bold text-white text-xs mt-1">{lastVisit || 'لا يوجد'}</p>
                      </div>
                      <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-3 text-center min-w-[130px] flex-1">
                        <p className="text-[10px] text-teal-300 font-semibold mb-0.5 font-tajawal">المستحقات المطلوبة</p>
                        <p className={`font-black text-base font-ibm ${balance > 0 ? (balance >= 500000 ? 'text-rose-400' : 'text-amber-400') : 'text-emerald-400'}`}>
                          {balance.toLocaleString('ar-IQ')} د.ع
                        </p>
                      </div>
                      <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-3 text-center min-w-[100px] flex-1 font-mono">
                        <p className="text-[10px] text-teal-300 font-semibold mb-0.5 font-tajawal">تاريخ التسجيل</p>
                        <p className="font-bold text-white text-xs mt-1">
                          {selectedPatientData.createdAt || (selectedPatientData.vitals && selectedPatientData.vitals[0] && selectedPatientData.vitals[0].date) || '2026-01-01'}
                        </p>
                      </div>
                    </div>

                    {/* Quick actions bar */}
                    <div className="flex flex-wrap gap-2 justify-end self-end xl:self-center font-tajawal">
                      <button
                        onClick={() => setAppointmentModal({ open: true, mode: 'add', data: { patientId: selectedPatientData.id } })}
                        className="bg-teal-500 hover:bg-teal-600 text-slate-950 text-[10px] font-bold py-2 px-3 rounded-xl transition-all cursor-pointer shadow-sm shadow-teal-500/10"
                      >
                        حجز موعد
                      </button>
                      <button
                        onClick={() => handleOpenInvoiceWizardForPatient(selectedPatientData.id)}
                        className="bg-indigo-500 hover:bg-indigo-600 text-white text-[10px] font-bold py-2 px-3 rounded-xl transition-all cursor-pointer shadow-sm shadow-indigo-500/10"
                      >
                        فاتورة جديدة
                      </button>
                      <button
                        onClick={() => {
                          const outstanding = invoices.find(inv => inv.patientId === selectedPatientData.id && (inv.net - inv.paidAmount) > 0);
                          if (outstanding) {
                            setPaymentModal({ open: true, invoiceData: outstanding });
                          } else {
                            alert("هذا المراجع مسدد بالكامل ولا توجد عليه مستحقات حالياً!");
                          }
                        }}
                        className="bg-amber-500 hover:bg-amber-600 text-slate-950 text-[10px] font-bold py-2 px-3 rounded-xl transition-all cursor-pointer shadow-sm shadow-amber-500/10"
                      >
                        تسجيل دفعة
                      </button>
                      <button
                        onClick={() => {
                          window.print();
                        }}
                        className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold py-2 px-3 rounded-xl transition-all cursor-pointer border border-slate-700"
                      >
                        طباعة السجل
                      </button>
                      <button
                        onClick={() => setCurrentTab('patients')}
                        className="bg-slate-800 hover:bg-slate-700 text-white text-[10px] font-bold py-2 px-3 rounded-xl flex items-center gap-1.5 transition-all border border-slate-700 cursor-pointer"
                      >
                        <ArrowRight className="w-3.5 h-3.5 text-teal-400" />
                        <span>العودة</span>
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Sub tabs Layout */}
              <div className="flex flex-col lg:flex-row gap-6">
                
                {/* Tabs Panel List - Collapses into Select on Mobile */}
                <div className="w-full lg:w-1/4 shrink-0">
                  
                  {/* Mobile Select tab */}
                  <div className="lg:hidden">
                    <label className="text-[10px] text-slate-400 font-bold block mb-1">انتقل إلى تبويب:</label>
                    <select
                      value={patientProfileTab}
                      onChange={(e) => setPatientProfileTab(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-tajawal"
                    >
                      {[
                        { id: 'overview', label: 'نظرة عامة والبيانات', permissionKey: 'patients' },
                        { id: 'history', label: 'التاريخ الطبي المرضي', permissionKey: 'patient_profile_history' },
                        { id: 'visits', label: 'السجل السريري للزيارات', permissionKey: 'patient_profile_visits' },
                        { id: 'rx', label: 'الوصفات الطبية (Rx)', permissionKey: 'patient_profile_rx' },
                        { id: 'lab', label: 'الفحوصات والمختبر', permissionKey: 'patient_profile_lab' },
                        { id: 'vitals', label: 'مؤشرات العلامات الحيوية', permissionKey: 'patient_profile_vitals' },
                        { id: 'financial', label: 'القيود والذمم المالية', permissionKey: 'patient_profile_financial' },
                        { id: 'notes', label: 'ملاحظات الطاقم الحرّة', permissionKey: 'patient_profile_notes' }
                      ]
                        .filter(t => hasPermission(currentUser, t.permissionKey, 'view'))
                        .map(t => (
                          <option key={t.id} value={t.id}>{t.label}</option>
                        ))
                      }
                    </select>
                  </div>

                  {/* Desktop side panel tabs */}
                  <div className="hidden lg:flex flex-col bg-white rounded-2xl border border-slate-200/80 p-3 space-y-1 shadow-sm">
                    {[
                      { id: 'overview', label: 'نظرة عامة والبيانات الأساسية', permissionKey: 'patients' },
                      { id: 'history', label: 'التاريخ الطبي والمرضي', permissionKey: 'patient_profile_history' },
                      { id: 'visits', label: 'السجل السريري للزيارات', permissionKey: 'patient_profile_visits' },
                      { id: 'rx', label: 'الوصفات الطبية (Rx)', permissionKey: 'patient_profile_rx' },
                      { id: 'lab', label: 'الفحوصات والمختبر', permissionKey: 'patient_profile_lab' },
                      { id: 'vitals', label: 'مؤشرات العلامات الحيوية', permissionKey: 'patient_profile_vitals' },
                      { id: 'financial', label: 'القيود والذمم المالية', permissionKey: 'patient_profile_financial' },
                      { id: 'notes', label: 'ملاحظات الطاقم الحرّة', permissionKey: 'patient_profile_notes' }
                    ]
                      .filter(t => hasPermission(currentUser, t.permissionKey, 'view'))
                      .map(tab => (
                        <button
                          key={tab.id}
                          onClick={() => setPatientProfileTab(tab.id)}
                          className={`
                            w-full flex items-center gap-3.5 px-4 py-2.5 rounded-xl text-right font-tajawal text-xs font-semibold transition-all
                            ${patientProfileTab === tab.id
                              ? 'bg-teal-500 text-slate-950 font-bold shadow-sm shadow-teal-500/20'
                              : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}
                          `}
                        >
                          <span>{tab.label}</span>
                        </button>
                      ))}
                  </div>
                </div>

                {/* Sub Tab View Render */}
                <div className="flex-1 min-w-0">
                  
                  {/* TAB 1: OVERVIEW */}
                  {patientProfileTab === 'overview' && (
                    <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-6 animate-fade-in text-right">
                      <h4 className="font-tajawal font-bold text-sm text-slate-900 border-r-4 border-teal-500 pr-2">البيانات الأساسية للملف</h4>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 text-xs text-slate-600">
                        <div className="space-y-1">
                          <span className="text-[10px] text-slate-400 font-bold block">الاسم الكامل</span>
                          <span className="font-bold text-slate-800 text-sm block">{selectedPatientData.name}</span>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[10px] text-slate-400 font-bold block">رقم الجوال</span>
                          <span className="font-bold text-slate-800 text-sm block dir-ltr text-right">{selectedPatientData.phone}</span>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[10px] text-slate-400 font-bold block">العمر والجنس</span>
                          <span className="font-bold text-slate-800 text-sm block">{selectedPatientData.age} سنة / {selectedPatientData.gender}</span>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[10px] text-slate-400 font-bold block">فصيلة الدم</span>
                          <span className="bg-rose-50 text-rose-700 font-bold px-2 py-0.5 rounded border border-rose-100 text-xs inline-block">
                            {selectedPatientData.bloodGroup}
                          </span>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[10px] text-slate-400 font-bold block">عنوان السكن الحالي</span>
                          <span className="font-bold text-slate-800 text-sm block">{selectedPatientData.address}</span>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[10px] text-slate-400 font-bold block">جهة الاتصال في الطوارئ</span>
                          <span className="font-bold text-slate-800 text-sm block">{selectedPatientData.emergencyContact}</span>
                        </div>
                      </div>

                      {/* Quick Summary Cards */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/50">
                          <p className="text-[10px] text-slate-400">آخر علامات حيوية مسجلة</p>
                          <p className="font-bold text-slate-800 text-xs mt-1">
                            {selectedPatientData.vitals.length > 0
                              ? `ضغط: ${selectedPatientData.vitals[selectedPatientData.vitals.length - 1].bpSystolic}/${selectedPatientData.vitals[selectedPatientData.vitals.length - 1].bpDiastolic} | نبض: ${selectedPatientData.vitals[selectedPatientData.vitals.length - 1].hr}`
                              : 'لا يوجد قراءات'}
                          </p>
                        </div>
                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/50">
                          <p className="text-[10px] text-slate-400">الحالة التأمينية</p>
                          <p className="font-bold text-slate-800 text-xs mt-1">{selectedPatientData.insuranceId}</p>
                        </div>
                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/50">
                          <p className="text-[10px] text-slate-400">الرصيد المعلق بالذمة</p>
                          <p className="font-bold text-rose-600 text-xs mt-1">
                            {selectedPatientData.invoices.reduce((acc, curr) => acc + (curr.net - curr.paidAmount), 0).toLocaleString('ar-IQ')} د.ع
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: MEDICAL HISTORY */}
                  {patientProfileTab === 'history' && (
                    <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-6 animate-fade-in text-right">
                      <h4 className="font-tajawal font-bold text-sm text-slate-900 border-r-4 border-teal-500 pr-2">تاريخ المراجع والتشخيصات السابقة</h4>

                      {/* Chronic Diseases and Allergies Warning Box */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
                          <span className="text-[10px] text-slate-400 font-bold block mb-1">الأمراض المزمنة الحالية</span>
                          <p className="text-xs font-semibold text-slate-800 leading-relaxed">
                            {selectedPatientData.chronicDiseases}
                          </p>
                        </div>

                        {/* Critical Allergies - marked in custom visual warning (Red/Pink highlight) */}
                        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4">
                          <div className="flex items-center gap-1.5 text-rose-800 font-bold text-xs mb-1">
                            <ShieldAlert className="w-4 h-4 text-rose-650" />
                            <span>ملاحظات الحساسية الدوائية والغذائية</span>
                          </div>
                          <p className="text-xs font-bold text-rose-700 leading-relaxed">
                            {selectedPatientData.allergies}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-4 pt-4 border-t border-slate-100">
                        <div className="space-y-1">
                          <span className="text-[10px] text-slate-400 font-bold block">العمليات الجراحية السابقة</span>
                          <p className="text-xs text-slate-700 leading-relaxed">{selectedPatientData.pastSurgeries}</p>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[10px] text-slate-400 font-bold block">الأدوية المستمرة (تأخذ بانتظام)</span>
                          <p className="text-xs text-slate-750 font-semibold">{selectedPatientData.currentMeds}</p>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[10px] text-slate-400 font-bold block">التاريخ العائلي المرضي الموثق</span>
                          <p className="text-xs text-slate-700 leading-relaxed">{selectedPatientData.familyHistory}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 3: VISITS TIMELINE */}
                  {patientProfileTab === 'visits' && (
                    <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-6 animate-fade-in text-right">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <h4 className="font-tajawal font-bold text-sm text-slate-900 border-r-4 border-teal-500 pr-2">تاريخ الزيارات وسجل الفحوصات السريرية</h4>
                        <button
                          onClick={() => setRecordModal({ open: true, data: null })}
                          className="bg-slate-900 hover:bg-slate-800 text-white rounded-lg py-1 px-3 text-[10px] font-tajawal font-bold flex items-center gap-1 shadow-sm"
                        >
                          <Plus className="w-3.5 h-3.5" /> تسجيل زيارة
                        </button>
                      </div>

                      <div className="relative border-r-2 border-teal-500/35 pr-4 mr-2 space-y-6 py-2">
                        {selectedPatientData.records.length === 0 ? (
                          <p className="text-xs text-slate-400 italic">لا توجد زيارات سابقة مسجلة للمريض</p>
                        ) : (
                          selectedPatientData.records.map((rec) => {
                            const doc = doctors.find(d => d.id === rec.doctorId);
                            return (
                              <div key={rec.id} className="relative group space-y-2">
                                {/* pulsating bullet on timeline */}
                                <span className="absolute -right-[23px] top-1.5 w-3.5 h-3.5 rounded-full bg-teal-500 border-2 border-white ring-2 ring-teal-500/25 block" />
                                
                                <div className="flex items-center justify-between text-xs">
                                  <span className="font-bold text-teal-800">{rec.diagnosis}</span>
                                  <span className="text-[10px] text-slate-400 font-mono">{rec.date}</span>
                                </div>
                                <p className="text-[11px] text-slate-650 leading-relaxed font-ibm bg-slate-50 p-3 rounded-xl border border-slate-200/40">
                                  {rec.notes}
                                </p>
                                <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
                                  <span>الطبيب المعالج: {doc ? doc.name : 'طبيب'}</span>
                                  <span>الضغط: {rec.vitals.bp} | النبض: {rec.vitals.hr} | الحرارة: {rec.vitals.temp}°م</span>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}

                  {/* TAB 4: PATIENT Rx PRESCRIPTIONS */}
                  {patientProfileTab === 'rx' && (
                    <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-6 animate-fade-in text-right">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <h4 className="font-tajawal font-bold text-sm text-slate-900 border-r-4 border-teal-500 pr-2">وصفات المراجع الطبية</h4>
                        <button
                          onClick={() => {
                            setWizPatientId(selectedPatientId);
                            setPrescriptionWizard({ open: true, data: null });
                          }}
                          className="bg-slate-900 hover:bg-slate-800 text-white rounded-lg py-1 px-3 text-[10px] font-tajawal font-bold flex items-center gap-1 shadow-sm"
                        >
                          <Plus className="w-3.5 h-3.5" /> إنشاء وصفة جديدة
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {selectedPatientData.prescriptions.length === 0 ? (
                          <p className="text-xs text-slate-400 italic col-span-2">لا توجد وصفات مسجلة للمريض</p>
                        ) : (
                          selectedPatientData.prescriptions.map((presc) => {
                            const doc = doctors.find(d => d.id === presc.doctorId);
                            return (
                              <div key={presc.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 flex flex-col justify-between hover:border-slate-300 transition-colors">
                                <div className="space-y-3">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-mono text-slate-400">{presc.date}</span>
                                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                                      presc.status === 'مصروفة' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                                    }`}>
                                      {presc.status}
                                    </span>
                                  </div>
                                  <p className="text-xs font-bold text-slate-900">الوصفة #{presc.id}</p>
                                  
                                  <ul className="text-[11px] text-slate-600 bg-white p-2 rounded-lg border border-slate-150 space-y-1">
                                    {presc.medications.map((m, idx) => (
                                      <li key={idx} className="flex justify-between">
                                        <strong className="text-slate-800">{m.name}</strong>
                                        <span className="text-slate-500 font-mono text-[9px]">{m.dose} | {m.freq}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>

                                <div className="mt-4 pt-3 border-t border-slate-200/40 flex items-center justify-between text-[10px]">
                                  <span className="text-slate-450">بواسطة: {doc ? doc.name : 'طبيب'}</span>
                                  <div className="flex gap-2">
                                    {presc.status === 'غير مصروفة' && (
                                      <button
                                        onClick={() => handleDispensePrescription(presc.id)}
                                        className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 px-2 py-1 rounded font-semibold text-[9px] transition-colors"
                                      >
                                        صرف الدواء
                                      </button>
                                    )}
                                    <button
                                      onClick={() => setSelectedPrescription(presc)}
                                      className="text-teal-600 hover:text-teal-700 font-bold flex items-center gap-1"
                                    >
                                      <Printer className="w-3.5 h-3.5" /> عرض
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}

                  {/* TAB 5: LAB & LAB RESULTS */}
                  {patientProfileTab === 'lab' && (
                    <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-6 animate-fade-in text-right">
                      <h4 className="font-tajawal font-bold text-sm text-slate-900 border-r-4 border-teal-500 pr-2">الفحوصات والأشعة والمختبر</h4>

                      {/* Fake Upload Form */}
                      <form onSubmit={handleFakeUploadTest} className="bg-slate-50 p-4 rounded-xl border border-slate-200/50 space-y-3">
                        <p className="text-xs font-bold text-slate-800">إضافة أو تسجيل فحص/تحليل جديد للملف:</p>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <input
                            type="text"
                            name="testName"
                            required
                            placeholder="اسم الفحص (صورة الدم، أشعة سينية)"
                            className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                          />
                          <input
                            type="date"
                            name="testDate"
                            required
                            defaultValue={currentSystemDate}
                            className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono"
                          />
                          <input
                            type="text"
                            name="testResult"
                            required
                            placeholder="النتيجة والتشخيص الملخص"
                            className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                          />
                        </div>
                        <div className="flex items-center justify-between pt-2">
                          <label className="text-[10px] text-slate-500 flex items-center gap-1 cursor-pointer hover:text-teal-600">
                            <Paperclip className="w-4 h-4" />
                            <span>محاكاة إرفاق ملف PDF</span>
                            <input type="file" name="file" className="hidden" />
                          </label>
                          <button
                            type="submit"
                            className="bg-slate-900 hover:bg-slate-800 text-white rounded-lg py-1 px-4 text-xs font-semibold"
                          >
                            تسجيل الفحص
                          </button>
                        </div>
                      </form>

                      {/* Tests list */}
                      <div className="space-y-3">
                        {selectedPatientData.labResults.length === 0 ? (
                          <p className="text-xs text-slate-400 italic">لا توجد تقارير مخبرية مسجلة</p>
                        ) : (
                          selectedPatientData.labResults.map((test, idx) => (
                            <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-150 flex items-center justify-between text-xs hover:border-slate-300 transition-colors">
                              <div className="space-y-1">
                                <p className="font-bold text-slate-900">{test.name}</p>
                                <p className="text-[10px] text-slate-500">التاريخ: {test.date} | النتيجة: <strong className="text-slate-700">{test.result}</strong></p>
                              </div>
                              <span className="text-[10px] text-teal-600 bg-teal-50 border border-teal-100 px-2 py-1 rounded-lg flex items-center gap-1 font-mono">
                                <FileText className="w-3.5 h-3.5" />
                                {test.attachment}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}

                  {/* TAB 6: VITALS HISTORY CHART */}
                  {patientProfileTab === 'vitals' && (
                    <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-6 animate-fade-in text-right">
                      
                      {/* Vitals addition trigger */}
                      <form onSubmit={handleAddVitals} className="bg-slate-50 p-4 rounded-xl border border-slate-200/50 space-y-3">
                        <p className="text-xs font-bold text-slate-800">أضف مؤشرات العلامات الحيوية الحالية:</p>
                        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
                          <input
                            type="date"
                            value={vitDate}
                            onChange={(e) => setVitDate(e.target.value)}
                            required
                            className="px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono"
                          />
                          <input
                            type="number"
                            placeholder="الضغط الانقباضي (SYS)"
                            value={vitBPSys}
                            onChange={(e) => setVitBPSys(e.target.value)}
                            required
                            className="px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                          />
                          <input
                            type="number"
                            placeholder="الضغط الانبساطي (DIA)"
                            value={vitBPDia}
                            onChange={(e) => setVitBPDia(e.target.value)}
                            required
                            className="px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                          />
                          <input
                            type="number"
                            placeholder="السكر (مغم/دسل)"
                            value={vitSugar}
                            onChange={(e) => setVitSugar(e.target.value)}
                            required
                            className="px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                          />
                          <input
                            type="number"
                            placeholder="الوزن (كغم)"
                            value={vitWeight}
                            onChange={(e) => setVitWeight(e.target.value)}
                            required
                            className="px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                          />
                          <input
                            type="number"
                            placeholder="الطول (سم)"
                            value={vitHeight}
                            onChange={(e) => setVitHeight(e.target.value)}
                            required
                            className="px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                          />
                        </div>
                        <div className="flex items-center justify-between pt-2">
                          <p className="text-[10px] text-slate-500">
                            * مؤشر كتلة الجسم BMI سيُحسب تلقائياً ويُقاس تاريخياً.
                          </p>
                          <button
                            type="submit"
                            className="bg-slate-900 hover:bg-slate-800 text-white rounded-lg py-1 px-4 text-xs font-semibold"
                          >
                            حفظ القياسات
                          </button>
                        </div>
                      </form>

                      {/* Display Vitals trends */}
                      <div>
                        <h5 className="text-xs font-bold text-slate-900 border-r-2 border-teal-500 pr-1.5 mb-3">مخطط التغير التاريخي للعلامات الحيوية:</h5>
                        
                        {selectedPatientData.vitals.length === 0 ? (
                          <p className="text-xs text-slate-400 italic">لا توجد سجلات قياس بعد</p>
                        ) : (
                          <div className="space-y-6">
                            {/* Recharts trend */}
                            <div className="w-full h-64 bg-slate-50 rounded-xl p-3 border border-slate-200/40">
                              <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={selectedPatientData.vitals}>
                                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={9} />
                                  <YAxis stroke="#94a3b8" fontSize={9} />
                                  <Tooltip />
                                  <Legend verticalAlign="top" height={36} iconSize={10} style={{ fontSize: 9 }} />
                                  <Line type="monotone" name="الضغط الانقباضي" dataKey="bpSystolic" stroke="#e11d48" strokeWidth={2} />
                                  <Line type="monotone" name="الضغط الانبساطي" dataKey="bpDiastolic" stroke="#64748b" strokeWidth={1.5} />
                                  <Line type="monotone" name="مستوى السكر" dataKey="sugar" stroke="#f59e0b" strokeWidth={2} />
                                  <Line type="monotone" name="النبض (HR)" dataKey="hr" stroke="#0d9488" strokeWidth={1.5} />
                                </LineChart>
                              </ResponsiveContainer>
                            </div>

                            {/* Summary list with BMI check */}
                            <div className="overflow-x-auto">
                              <table className="w-full text-right text-[11px] border-collapse">
                                <thead>
                                  <tr className="bg-slate-900 text-white font-tajawal font-medium">
                                    <th className="p-2">التاريخ</th>
                                    <th className="p-2">ضغط الدم</th>
                                    <th className="p-2">السكر</th>
                                    <th className="p-2">النبض</th>
                                    <th className="p-2">الوزن / الطول</th>
                                    <th className="p-2">مؤشر BMI</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {selectedPatientData.vitals.map((vit, idx) => {
                                    let bmiColor = 'text-emerald-600 font-bold';
                                    let bmiLabel = 'طبيعي';
                                    if (vit.bmi >= 30) { bmiColor = 'text-rose-600 font-bold'; bmiLabel = 'سمنة مفرطة'; }
                                    else if (vit.bmi >= 25) { bmiColor = 'text-amber-600 font-bold'; bmiLabel = 'وزن زائد'; }
                                    else if (vit.bmi < 18.5) { bmiColor = 'text-blue-500 font-bold'; bmiLabel = 'نقص وزن'; }
                                    
                                    return (
                                      <tr key={idx} className="hover:bg-slate-50 font-mono">
                                        <td className="p-2">{vit.date}</td>
                                        <td className="p-2 font-bold text-slate-800">{vit.bpSystolic}/{vit.bpDiastolic} ملم زئبق</td>
                                        <td className="p-2 font-bold text-amber-600">{vit.sugar} مغم/دسل</td>
                                        <td className="p-2">{vit.hr} نبضة/د</td>
                                        <td className="p-2 font-ibm">{vit.weight} كغم / {vit.height} سم</td>
                                        <td className="p-2 font-ibm">
                                          <span className="font-bold">{vit.bmi}</span> ({bmiLabel})
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* TAB 7: PATIENT FINANCIALS */}
                  {patientProfileTab === 'financial' && (
                    <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-6 animate-fade-in text-right">
                      
                      {/* Dues Balance Banner */}
                      {(() => {
                        const balance = selectedPatientData.balance;
                        return (
                          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-5 rounded-2xl bg-slate-50 border border-slate-200">
                            <div className="space-y-1">
                              <p className="text-[10px] text-slate-400 font-bold">الرصيد المستحق على المراجع حالياً</p>
                              <h3 className={`font-cairo font-black text-2xl ${
                                balance === 0 ? 'text-emerald-600' :
                                balance < 500000 ? 'text-amber-500' : 'text-rose-600'
                              }`}>
                                {balance.toLocaleString('ar-IQ')} د.ع
                              </h3>
                            </div>
                            
                            <div className="flex gap-2 font-tajawal">
                              <button
                                onClick={() => handleOpenInvoiceWizardForPatient(selectedPatientData.id)}
                                className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs py-2.5 px-4 rounded-xl transition-all cursor-pointer border border-indigo-200"
                              >
                                إنشاء فاتورة جديدة
                              </button>
                              <button
                                onClick={() => {
                                  const outstanding = invoices.find(inv => inv.patientId === selectedPatientData.id && (inv.net - inv.paidAmount) > 0);
                                  if (outstanding) {
                                    setPaymentModal({ open: true, invoiceData: outstanding });
                                  } else {
                                    alert("لا توجد مستحقات مالية معلقة على هذا المراجع!");
                                  }
                                }}
                                className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs py-2.5 px-4 rounded-xl transition-all cursor-pointer shadow-sm shadow-amber-500/10"
                              >
                                تسجيل دفعة قبض
                              </button>
                            </div>
                          </div>
                        );
                      })()}

                      {/* Recharts Comparative Chart */}
                      {(() => {
                        const totalNet = selectedPatientData.invoices.reduce((acc, curr) => acc + (curr.net || 0), 0);
                        const totalPaid = selectedPatientData.invoices.reduce((acc, curr) => acc + (curr.paidAmount || 0), 0);
                        const totalRemaining = totalNet - totalPaid;

                        if (totalNet === 0) return null;

                        const data = [
                          { name: 'المبالغ المدفوعة', value: totalPaid, color: '#10b981' },
                          { name: 'الذمم المتبقية', value: totalRemaining > 0 ? totalRemaining : 0, color: '#f43f5e' }
                        ];

                        return (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center border-b border-slate-100 pb-6">
                            {/* Distribution figures */}
                            <div className="space-y-3 font-tajawal">
                              <h5 className="font-bold text-slate-800 text-xs border-r-2 border-teal-500 pr-1.5">ملخص التوزيع المالي للمراجع</h5>
                              <div className="space-y-2 bg-slate-50 p-4 rounded-xl border border-slate-100">
                                <div className="flex justify-between text-xs border-b border-slate-200/60 pb-2">
                                  <span className="text-slate-500">إجمالي قيمة الفواتير:</span>
                                  <span className="font-bold text-slate-900 font-ibm">{totalNet.toLocaleString('ar-IQ')} د.ع</span>
                                </div>
                                <div className="flex justify-between text-xs border-b border-slate-200/60 pb-2">
                                  <span className="text-emerald-600 flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                                    إجمالي المبالغ المدفوعة:
                                  </span>
                                  <span className="font-bold text-emerald-600 font-ibm">{totalPaid.toLocaleString('ar-IQ')} د.ع</span>
                                </div>
                                <div className="flex justify-between text-xs">
                                  <span className="text-rose-600 flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                                    إجمالي الذمم المعلقة:
                                  </span>
                                  <span className="font-bold text-rose-600 font-ibm">{totalRemaining.toLocaleString('ar-IQ')} د.ع</span>
                                </div>
                              </div>
                            </div>

                            {/* Recharts graph */}
                            <div className="h-44 w-full flex items-center justify-center">
                              <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                  <Pie
                                    data={data}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={50}
                                    outerRadius={70}
                                    paddingAngle={4}
                                    dataKey="value"
                                  >
                                    {data.map((entry, index) => (
                                      <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                  </Pie>
                                  <Tooltip formatter={(value) => `${value.toLocaleString('ar-IQ')} د.ع`} />
                                  <Legend formatter={(value) => <span className="text-xs text-slate-650 font-tajawal">{value}</span>} />
                                </PieChart>
                              </ResponsiveContainer>
                            </div>
                          </div>
                        );
                      })()}

                      {/* Invoices List */}
                      <div className="space-y-3 border-b border-slate-100 pb-6">
                        <h4 className="font-tajawal font-bold text-xs text-slate-900 border-r-2 border-teal-500 pr-1.5">سجل فواتير العيادات والخدمات</h4>
                        <div className="overflow-x-auto">
                          <table className="w-full text-right text-xs border-collapse">
                            <thead>
                              <tr className="bg-slate-900 text-white font-tajawal font-semibold">
                                <th className="p-3">رقم الفاتورة</th>
                                <th className="p-3">تاريخ الإصدار</th>
                                <th className="p-3">الفرع</th>
                                <th className="p-3 font-ibm">المبلغ الصافي</th>
                                <th className="p-3 font-ibm">المسدد منه</th>
                                <th className="p-3 font-ibm">المتبقي بالذمة</th>
                                <th className="p-3">الحالة</th>
                                <th className="p-3 text-left">الإجراءات</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-mono">
                              {selectedPatientData.invoices.length === 0 ? (
                                <tr>
                                  <td colSpan="8" className="p-8 text-center text-slate-400 font-tajawal">
                                    لا توجد أي فواتير معلقة أو مدفوعة مسجلة باسم هذا المراجع.
                                  </td>
                                </tr>
                              ) : (
                                selectedPatientData.invoices.map((inv) => {
                                  const remaining = inv.net - inv.paidAmount;
                                  return (
                                    <tr key={inv.id} className="hover:bg-slate-50">
                                      <td className="p-3 font-bold text-slate-800">{inv.id}</td>
                                      <td className="p-3 text-slate-600">{inv.date}</td>
                                      <td className="p-3 font-tajawal text-slate-600">{inv.branch || 'بغداد'}</td>
                                      <td className="p-3 font-bold text-slate-900 font-ibm">{inv.net.toLocaleString('ar-IQ')} د.ع</td>
                                      <td className="p-3 text-emerald-600 font-bold font-ibm">{inv.paidAmount.toLocaleString('ar-IQ')} د.ع</td>
                                      <td className="p-3 text-rose-600 font-bold font-ibm">{remaining.toLocaleString('ar-IQ')} د.ع</td>
                                      <td className="p-3 font-ibm">
                                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                          inv.status === 'مسددة' ? 'bg-emerald-100 text-emerald-800' :
                                          inv.status === 'جزئية' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
                                        }`}>
                                          {inv.status}
                                        </span>
                                      </td>
                                      <td className="p-3 text-left space-x-1.5 space-x-reverse font-ibm">
                                        {remaining > 0 && (
                                          <button
                                            onClick={() => setPaymentModal({ open: true, invoiceData: inv })}
                                            className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 px-2 py-1 rounded text-[10px] font-semibold cursor-pointer"
                                          >
                                            تسجيل دفعة
                                          </button>
                                        )}
                                        <button
                                          onClick={() => setSelectedInvoice(inv)}
                                          className="text-teal-650 hover:underline text-[10px] font-bold cursor-pointer"
                                        >
                                          معاينة
                                        </button>
                                      </td>
                                    </tr>
                                  );
                                })
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Payments Ledger */}
                      {(() => {
                        const reviewerInvoicesIds = new Set(selectedPatientData.invoices.map(i => i.id));
                        const reviewerPayments = payments.filter(pay => reviewerInvoicesIds.has(pay.invoiceId));
                        
                        return (
                          <div className="space-y-3">
                            <h5 className="font-tajawal font-bold text-xs text-slate-900 border-r-2 border-teal-500 pr-1.5">سجل دفعات وسندات قبض المراجع</h5>
                            <div className="overflow-x-auto">
                              <table className="w-full text-right text-xs border-collapse">
                                <thead>
                                  <tr className="bg-slate-50 text-slate-700 font-tajawal font-semibold border-b border-slate-200">
                                    <th className="p-3">رقم السند</th>
                                    <th className="p-3">الفاتورة المرتبطة</th>
                                    <th className="p-3">تاريخ الدفعة</th>
                                    <th className="p-3">طريقة الدفع</th>
                                    <th className="p-3 font-ibm">المبلغ المدفوع</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 font-mono">
                                  {reviewerPayments.length === 0 ? (
                                    <tr>
                                      <td colSpan="5" className="p-4 text-center text-slate-400 font-tajawal">
                                        لا توجد دفعات مالية مسجلة لهذا المراجع بعد.
                                      </td>
                                    </tr>
                                  ) : (
                                    reviewerPayments.map((pay) => (
                                      <tr key={pay.id} className="hover:bg-slate-50">
                                        <td className="p-3 font-bold text-slate-500">{pay.id}</td>
                                        <td className="p-3 font-bold text-teal-600">{pay.invoiceId}</td>
                                        <td className="p-3 text-slate-650">{pay.date}</td>
                                        <td className="p-3 font-tajawal">{pay.method || 'نقدي'}</td>
                                        <td className="p-3 text-emerald-600 font-bold font-ibm">{pay.amount.toLocaleString('ar-IQ')} د.ع</td>
                                      </tr>
                                    ))
                                  )}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  {/* TAB 8: STAFF GENERAL NOTES */}
                  {patientProfileTab === 'notes' && (
                    <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-6 animate-fade-in text-right">
                      <h4 className="font-tajawal font-bold text-sm text-slate-900 border-r-4 border-teal-500 pr-2">ملاحظات حرة وتوصيات الطاقم الطبي</h4>
                      
                      <div className="space-y-4">
                        <textarea
                          value={patientNoteInput}
                          onChange={(e) => setPatientNoteInput(e.target.value)}
                          rows="8"
                          placeholder="اكتب ملاحظات طبية دورية للعيادة، أو تعليمات للاستقبال، أو أي محضر فحص حر هنا..."
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none resize-none"
                        />
                        <div className="flex items-center justify-end">
                          <button
                            onClick={handleSavePatientNotes}
                            className="bg-slate-900 hover:bg-slate-800 text-white rounded-xl py-2 px-5 text-xs font-bold transition-all"
                          >
                            حفظ وتعديل الملاحظات بالملف
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                </div>

              </div>

            </div>
          )}

          {/* 4. VIEW: APPOINTMENTS */}
          {currentTab === 'appointments' && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
                <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto">
                  <span className="text-xs text-slate-400 shrink-0">تصفية حسب الحالة:</span>
                  {['all', 'مؤكد', 'منتظر', 'مكتمل', 'ملغي'].map((status) => (
                    <button
                      key={status}
                      onClick={() => setAppointmentFilter(status)}
                      className={`
                        text-xs font-semibold px-3 py-1.5 rounded-lg border transition-all shrink-0
                        ${appointmentFilter === status
                          ? 'bg-slate-950 text-white border-slate-950 shadow-sm'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'}
                      `}
                    >
                      {status === 'all' ? 'الكل' : status}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => setAppointmentModal({ open: true, mode: 'add', data: null })}
                  className="w-full md:w-auto bg-teal-500 hover:bg-teal-600 text-slate-950 font-tajawal font-bold text-xs py-2 px-4 rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all"
                >
                  <Plus className="w-4 h-4" />
                  <span>حجز موعد جديد</span>
                </button>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-right border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#0b2b28] text-white font-tajawal font-semibold border-b border-slate-800">
                        <th className="p-4">رقم الموعد</th>
                        <th className="p-4">المريض</th>
                        <th className="p-4">الطبيب</th>
                        <th className="p-4">التاريخ والوقت</th>
                        <th className="p-4">النوع</th>
                        <th className="p-4">السبب</th>
                        <th className="p-4">الحالة</th>
                        <th className="p-4 text-left">تعديل الحالة / الفوترة</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredAppointments.length === 0 ? (
                        <tr>
                          <td colSpan="8" className="p-8 text-center text-slate-400">
                            لا توجد مواعيد تطابق الفلتر المختار
                          </td>
                        </tr>
                      ) : (
                        filteredAppointments.map((appt) => {
                          const patient = patients.find(p => p.id === appt.patientId);
                          const doctor = doctors.find(d => d.id === appt.doctorId);
                          const isPulsing = pulsingItemIds.has(appt.id);
                          return (
                            <tr key={appt.id} className={`transition-all duration-300 ${isPulsing ? 'animate-pulse bg-teal-100/40 border-r-4 border-teal-500 shadow-md' : 'hover:bg-teal-50/20 hover:shadow-sm'}`}>
                              <td className="p-4 font-mono font-bold text-slate-500">{appt.id}</td>
                              <td className="p-4 font-bold text-slate-900">
                                <button
                                  onClick={() => {
                                    setSelectedPatientId(appt.patientId);
                                    setPatientNoteInput(patient?.notes || '');
                                    setCurrentTab('patient-profile');
                                  }}
                                  className="hover:underline text-teal-700 text-right"
                                >
                                  {patient ? patient.name : 'مريض غير مسجل'}
                                </button>
                              </td>
                              <td className="p-4 font-medium">{doctor ? doctor.name : 'طبيب'}</td>
                              <td className="p-4 font-mono">{appt.date} - {appt.time}</td>
                              <td className="p-4">
                                <span className={`text-[9px] font-bold px-2 py-0.5 rounded ${
                                  appt.type === 'طارئة' ? 'bg-rose-100 text-rose-800' :
                                  appt.type === 'متابعة' ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-800'
                                }`}>
                                  {appt.type}
                                </span>
                              </td>
                              <td className="p-4 text-slate-500">{appt.reason}</td>
                              <td className="p-4">
                                <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                                  appt.status === 'مؤكد' ? 'bg-teal-100 text-teal-800' :
                                  appt.status === 'منتظر' ? 'bg-amber-100 text-amber-800' :
                                  appt.status === 'مكتمل' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                                }`}>
                                  {appt.status}
                                </span>
                              </td>
                              <td className="p-4 text-left space-x-1.5 space-x-reverse">
                                
                                {/* Link Completed Appointment to Invoice Creation */}
                                {appt.status === 'مكتمل' && !appt.billed && (
                                  <button
                                    onClick={() => {
                                      // Pre-fill invoice wizard
                                      setInvPatientId(appt.patientId);
                                      setInvDoctorId(appt.doctorId);
                                      // Check doctor specialty to pre-fill consultations
                                      const defaultConsult = services.find(s => s.name.includes(doctor?.name.includes('أطفال') ? 'أطفال' : 'قلبية')) || services[0];
                                      setInvItems([{ name: defaultConsult.name, price: defaultConsult.price }]);
                                      setInvoiceWizard({ open: true, apptData: appt });
                                    }}
                                    className="bg-amber-500 hover:bg-amber-600 text-slate-950 px-2 py-1 rounded font-semibold text-[10px] transition-colors"
                                  >
                                    إصدار فاتورة
                                  </button>
                                )}

                                {appt.status === 'منتظر' && (
                                  <button
                                    onClick={() => handleUpdateAppointmentStatus(appt.id, 'مكتمل')}
                                    className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 px-2 py-1 rounded font-semibold text-[10px] transition-colors"
                                  >
                                    إكمال الموعد
                                  </button>
                                )}
                                {appt.status === 'مؤكد' && (
                                  <button
                                    onClick={() => handleUpdateAppointmentStatus(appt.id, 'منتظر')}
                                    className="bg-amber-50 hover:bg-amber-100 text-amber-700 px-2 py-1 rounded font-semibold text-[10px] transition-colors"
                                  >
                                    تم الوصول
                                  </button>
                                )}

                                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                                  <button
                                    onClick={() => handleUpdateAppointmentStatus(appt.id, 'ملغي')}
                                    className="text-slate-400 hover:text-rose-600 p-1"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => setAppointmentModal({ open: true, mode: 'edit', data: appt })}
                                    className="text-slate-400 hover:text-slate-900 p-1"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* 5. VIEW: DOCTORS */}
          {currentTab === 'doctors' && (
            <div className="space-y-6 animate-fade-in">
              {hasPermission(currentUser, 'doctors', 'create') && (
                <div className="flex justify-end">
                  <button
                    onClick={() => setDoctorModal({ open: true, mode: 'add', data: null })}
                    className="bg-slate-900 hover:bg-slate-800 text-white rounded-xl py-2.5 px-4 text-xs font-bold font-tajawal flex items-center gap-2 shadow-sm transition-all"
                  >
                    <Plus className="w-4 h-4 text-teal-400" />
                    <span>إضافة طبيب جديد</span>
                  </button>
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {doctors.map((doctor) => {
                  const todayWork = (doctor.workingDays || []).includes('الخميس') ? 'يعمل اليوم' : 'إجازة اليوم';
                  
                  // Calculate patients count dynamically
                  const doctorPatientsCount = appointments.filter(a => a.doctorId === doctor.id).length;

                  return (
                    <div key={doctor.id} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between group hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
                      <div className="space-y-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-teal-700 text-lg">
                            {doctor.name.slice(0, 2)}
                          </div>
                          <div>
                            <h4 className="font-tajawal font-bold text-sm text-slate-900">{doctor.name}</h4>
                            <p className="text-[10px] text-teal-600 font-semibold">{doctor.specialty}</p>
                          </div>
                        </div>

                        <div className="space-y-2 text-xs">
                          <p className="text-slate-400 text-[10px]">جدول الدوام الأسبوعي:</p>
                          <div className="flex flex-wrap gap-1">
                            {['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'].map((day) => {
                              const active = (doctor.workingDays || []).includes(day);
                              return (
                                <span
                                  key={day}
                                  className={`text-[9px] px-2 py-0.5 rounded ${
                                    active ? 'bg-teal-50 text-teal-700 font-bold border border-teal-100' : 'bg-slate-50 text-slate-400'
                                  }`}
                                >
                                  {day.slice(0, 3)}
                                </span>
                              );
                            })}
                          </div>
                        </div>

                        <div className="space-y-1 text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                          <p>العمولة والنسبة: <strong className="text-slate-700">{doctor.shareRate}% من الإيرادات</strong></p>
                          <p>الهاتف: {doctor.phone}</p>
                          <p>البريد: {doctor.email}</p>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                        <span>إجمالي الحالات: {doctorPatientsCount} حالة</span>
                        <span className={`font-semibold px-2 py-0.5 rounded-full ${
                          todayWork === 'يعمل اليوم' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        }`}>
                          {todayWork}
                        </span>
                      </div>

                      {hasPermission(currentUser, 'doctors', 'edit') && (
                        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                          <button
                            onClick={() => setDoctorModal({ open: true, mode: 'edit', data: doctor })}
                            className="p-1.5 text-teal-650 hover:bg-teal-50 rounded-lg transition-all cursor-pointer text-teal-600"
                            title="تعديل بيانات الطبيب"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          {hasPermission(currentUser, 'doctors', 'delete') && (
                            <button
                              onClick={() => handleDeleteDoctor(doctor)}
                              className="p-1.5 text-rose-655 hover:bg-rose-50 rounded-lg transition-all cursor-pointer text-rose-600"
                              title="حذف الطبيب"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 6. VIEW: MEDICAL RECORDS */}
          {currentTab === 'records' && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
                <div className="relative w-full sm:w-80">
                  <span className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-slate-400">
                    <Search className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    placeholder="ابحث باسم المريض، الطبيب أو التشخيص..."
                    value={recordSearch}
                    onChange={(e) => setRecordSearch(e.target.value)}
                    className="w-full pr-9 pl-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition-all"
                  />
                </div>

                <button
                  onClick={() => setRecordModal({ open: true, data: null })}
                  className="w-full sm:w-auto bg-teal-500 hover:bg-teal-600 text-slate-950 font-tajawal font-bold text-xs py-2 px-4 rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all"
                >
                  <Plus className="w-4 h-4" />
                  <span>تسجيل زيارة / تشخيص جديد</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredRecords.length === 0 ? (
                  <div className="col-span-2 bg-white rounded-2xl p-10 border border-slate-200/80 shadow-sm text-center text-slate-400 text-xs">
                    لا توجد سجلات طبية مطابقة لمدخل البحث
                  </div>
                ) : (
                  filteredRecords.map((record) => {
                    const patient = patients.find(p => p.id === record.patientId);
                    const doctor = doctors.find(d => d.id === record.doctorId);
                    return (
                      <div key={record.id} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4 hover:shadow-lg transition-all duration-200">
                        <div className="flex items-start justify-between">
                          <div>
                            <span className="text-[10px] font-mono text-slate-400 block mb-1">تاريخ الزيارة: {record.date}</span>
                            <h4 className="font-tajawal font-bold text-base text-teal-800">{record.diagnosis}</h4>
                          </div>
                          <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full font-mono">
                            رقم السجل: {record.id}
                          </span>
                        </div>

                        <div className="flex items-center gap-4 text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-150">
                          <div>
                            <p className="text-[9px] text-slate-400">المراجع:</p>
                            <button
                              onClick={() => {
                                setSelectedPatientId(record.patientId);
                                setPatientNoteInput(patient?.notes || '');
                                setCurrentTab('patient-profile');
                              }}
                              className="font-bold text-slate-900 hover:underline text-right"
                            >
                              {patient ? patient.name : 'مراجع غير معروف'}
                            </button>
                          </div>
                          <div className="h-6 w-[1px] bg-slate-200" />
                          <div>
                            <p className="text-[9px] text-slate-400">الطبيب المعالج:</p>
                            <p className="font-medium text-slate-700">{doctor ? doctor.name : 'طبيب'}</p>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <p className="text-[10px] text-slate-400 font-bold">الملاحظات الطبية وخطة العلاج:</p>
                          <p className="text-xs text-slate-600 leading-relaxed font-ibm">{record.notes}</p>
                        </div>

                        <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500">
                          <div className="flex items-center gap-3">
                            <span>ضغط الدم: <strong className="text-slate-800 font-mono">{record.vitals.bp}</strong></span>
                            <span>النبض: <strong className="text-slate-800 font-mono">{record.vitals.hr} نبضة</strong></span>
                            <span>الحرارة: <strong className="text-slate-800 font-mono">{record.vitals.temp} °م</strong></span>
                          </div>
                          
                          <button
                            onClick={() => {
                              setWizPatientId(record.patientId);
                              setWizDoctorId(record.doctorId);
                              setPrescriptionWizard({ open: true, data: null });
                              setCurrentTab('prescriptions');
                            }}
                            className="text-teal-650 hover:text-teal-700 font-bold hover:underline"
                          >
                            صرف وصفة طبية لهذا السجل
                          </button>
                        </div>

                      </div>
                    );
                  })
                )}
              </div>

            </div>
          )}

          {/* 7. VIEW: PRESCRIPTIONS */}
          {currentTab === 'prescriptions' && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
                <div>
                  <h4 className="font-tajawal font-bold text-sm text-slate-900">أرشيف الوصفات وصرف الأدوية</h4>
                  <p className="text-xs text-slate-400">إجمالي الوصفات الصادرة: {prescriptions.length}</p>
                </div>
                
                <button
                  onClick={() => setPrescriptionWizard({ open: true, data: null })}
                  className="bg-teal-500 hover:bg-teal-600 text-slate-950 font-tajawal font-bold text-xs py-2 px-4 rounded-xl flex items-center gap-2 shadow-sm transition-all"
                >
                  <Plus className="w-4 h-4" />
                  <span>إنشاء وصفة جديدة</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {prescriptions.map((presc) => {
                  const patient = patients.find(p => p.id === presc.patientId);
                  const doctor = doctors.find(d => d.id === presc.doctorId);
                  return (
                    <div key={presc.id} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between hover:shadow-lg transition-all duration-300">
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-mono text-slate-400">{presc.date}</span>
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                            presc.status === 'مصروفة' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {presc.status}
                          </span>
                        </div>

                        <div className="text-xs text-right">
                           <p className="text-slate-400 text-[10px]">المراجع:</p>
                          <p className="font-bold text-slate-900">{patient ? patient.name : 'مراجع'}</p>
                          <p className="text-slate-400 text-[10px] mt-1.5">الطبيب الموصي:</p>
                          <p className="font-medium text-slate-700">{doctor ? doctor.name : 'طبيب'}</p>
                        </div>

                        <div className="space-y-2 border-t border-slate-100 pt-3 text-right">
                          <p className="text-[10px] font-bold text-slate-500">الأدوية الموصوفة:</p>
                          <ul className="space-y-1.5 text-xs text-slate-700 bg-slate-50 p-2.5 rounded-xl border border-slate-200/40">
                            {presc.medications.map((m, idx) => (
                              <li key={idx} className="flex items-start justify-between gap-1.5">
                                <span className="font-bold text-slate-800">{m.name}</span>
                                <span className="text-[10px] text-slate-500 text-left">{m.dose} | {m.freq} ({m.duration})</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                        {presc.status === 'غير مصروفة' ? (
                          <button
                            onClick={() => handleDispensePrescription(presc.id)}
                            className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold px-2.5 py-1 rounded-lg text-xs"
                          >
                            صرف الدواء
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-400">تم الخصم والمستودع آمن</span>
                        )}
                        <button
                          onClick={() => setSelectedPrescription(presc)}
                          className="bg-slate-900 hover:bg-slate-800 text-white rounded-lg py-1.5 px-3 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>عرض وطباعة</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

            </div>
          )}

          {/* 8. VIEW: PHARMACY INVENTORY */}
          {currentTab === 'inventory' && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
                <div className="relative w-full sm:w-80">
                  <span className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-slate-400">
                    <Search className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    placeholder="ابحث باسم الدواء أو المادة الفعالة..."
                    value={inventorySearch}
                    onChange={(e) => setInventorySearch(e.target.value)}
                    className="w-full pr-9 pl-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition-all"
                  />
                </div>

                <button
                  onClick={() => setMedicineModal({ open: true, mode: 'add', data: null })}
                  className="w-full sm:w-auto bg-teal-500 hover:bg-teal-600 text-slate-950 font-tajawal font-bold text-xs py-2 px-4 rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all"
                >
                  <Plus className="w-4 h-4" />
                  <span>إضافة دواء للمخزون</span>
                </button>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-right border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#0b2b28] text-white font-tajawal font-semibold border-b border-slate-800">
                        <th className="p-4">كود المستودع</th>
                        <th className="p-4">اسم الدواء</th>
                        <th className="p-4">الكمية المتوفرة</th>
                        <th className="p-4">الحد الأدنى للأمان</th>
                        <th className="p-4">تاريخ انتهاء الصلاحية</th>
                        <th className="p-4">السعر الافتراضي</th>
                        <th className="p-4 text-center">الحالة والتنبيهات</th>
                        <th className="p-4 text-left">العمليات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredInventory.length === 0 ? (
                        <tr>
                          <td colSpan="8" className="p-8 text-center text-slate-400">
                            لا توجد أدوية تطابق مدخل البحث
                          </td>
                        </tr>
                      ) : (
                        filteredInventory.map((med) => {
                          const isLowStock = med.quantity <= med.minQuantity;
                          const expDate = new Date(med.expiryDate);
                          const targetDate = new Date('2026-10-01'); // 3 months warning
                          const isExpiring = expDate <= targetDate;
                          
                          return (
                            <tr key={med.id} className="hover:bg-teal-50/20 hover:shadow-sm transition-all duration-150">
                              <td className="p-4 font-mono font-bold text-slate-500">{med.id}</td>
                              <td className="p-4 font-bold text-slate-900">{med.name}</td>
                              <td className="p-4 font-mono font-bold text-slate-800">{med.quantity} علبة</td>
                              <td className="p-4 font-mono text-slate-500">{med.minQuantity} علبة</td>
                              <td className="p-4 font-mono">{med.expiryDate}</td>
                              <td className="p-4 font-mono font-semibold text-slate-900">{med.price.toLocaleString('ar-IQ')} د.ع</td>
                              <td className="p-4 text-center">
                                {isLowStock && (
                                  <span className="bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded text-[9px] ml-1.5 inline-block">
                                    مخزون منخفض
                                  </span>
                                )}
                                {isExpiring && (
                                  <span className="bg-rose-100 text-rose-800 font-bold px-2 py-0.5 rounded text-[9px] inline-block animate-pulse">
                                    تنتهي الصلاحية قريباً
                                  </span>
                                )}
                                {!isLowStock && !isExpiring && (
                                  <span className="bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded text-[9px] inline-block">
                                    آمن
                                  </span>
                                )}
                              </td>
                              <td className="p-4 text-left space-x-2 space-x-reverse">
                                <button
                                  onClick={() => setMedicineModal({ open: true, mode: 'edit', data: med })}
                                  className="text-slate-500 hover:text-slate-900 p-1 inline-block"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDeleteMedicine(med.id)}
                                  className="text-rose-500 hover:text-rose-700 p-1 inline-block"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* 9. VIEW: FINANCIAL CONTROL HUB (INDEPENDENT SIDEBAR SECTION) */}
          {currentTab === 'finance' && (
            <div className="space-y-6 animate-fade-in text-right">
              
              {/* Secondary Navigation Sub Tab menu */}
              <div className="flex items-center gap-1.5 overflow-x-auto bg-white p-2.5 rounded-2xl border border-slate-200/80 shadow-sm">
                {[
                  { id: 'stats', label: 'لوحة المال والأرباح', icon: ActivitySquare },
                  { id: 'invoices', label: 'الفواتير والذمم', icon: ClipboardList },
                  { id: 'payments', label: 'سجل المقبوضات والمدفوعات', icon: CreditCard },
                  { id: 'expenses', label: 'مصروفات العيادة العادية', icon: Landmark },
                  { id: 'prices', label: 'قائمة تسعير الخدمات', icon: Settings },
                  { id: 'aging', label: 'تقارير الذمم وأعمار الديون', icon: FileSpreadsheet }
                ].map(sub => {
                  const SubIcon = sub.icon;
                  return (
                    <button
                      key={sub.id}
                      onClick={() => setFinanceSubTab(sub.id)}
                      className={`
                        flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold font-tajawal transition-all shrink-0
                        ${financeSubTab === sub.id
                          ? 'bg-slate-900 text-white shadow'
                          : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}
                      `}
                    >
                      <SubIcon className="w-4 h-4 text-teal-400" />
                      <span>{sub.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* FINANCE SUB-TAB 1: FINANCIAL GENERAL DASHBOARD */}
              {financeSubTab === 'stats' && (
                <div className="space-y-6 animate-fade-in">
                  
                  {/* Financial KPIs */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
                      <p className="text-xs text-slate-400">إجمالي إيرادات العيادة (الشهرية)</p>
                      <h3 className="font-tajawal font-black text-2xl text-emerald-600 mt-1">
                        {totals.monthlyRevenue.toLocaleString('ar-IQ')} د.ع
                      </h3>
                      <p className="text-[9px] text-slate-400 mt-1">المبالغ النقدية المحصلة فعلياً</p>
                    </div>
                    <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
                      <p className="text-xs text-slate-400">إجمالي مصروفات العيادة</p>
                      <h3 className="font-tajawal font-black text-2xl text-rose-600 mt-1">
                        {totals.totalExpenses.toLocaleString('ar-IQ')} د.ع
                      </h3>
                      <p className="text-[9px] text-slate-400 mt-1">رواتب، إيجار، مستلزمات وخدمات</p>
                    </div>
                    <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
                      <p className="text-xs text-slate-400">صافي الأرباح المحققة</p>
                      <h3 className={`font-tajawal font-black text-2xl mt-1 ${totals.netProfit >= 0 ? 'text-teal-600' : 'text-rose-600'}`}>
                        {totals.netProfit.toLocaleString('ar-IQ')} د.ع
                      </h3>
                      <p className="text-[9px] text-slate-400 mt-1">الفرق بين المقبوض والمصروف</p>
                    </div>
                    <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
                      <p className="text-xs text-slate-400">إجمالي الديون والذمم المتبقية</p>
                      <h3 className="font-tajawal font-black text-2xl text-amber-600 mt-1">
                        {totals.unpaidDues.toLocaleString('ar-IQ')} د.ع
                      </h3>
                      <p className="text-[9px] text-rose-500 font-semibold mt-1">مستحقات غير محصلة بالذمة</p>
                    </div>
                  </div>

                  {/* Profit-Revenue Area chart */}
                  <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
                    <div>
                      <h4 className="font-tajawal font-bold text-base text-slate-900">مخطط التدفق المالي والأرباح التقديري</h4>
                      <p className="text-xs text-slate-400">مقارنة الإيرادات والنفقات شهرياً</p>
                    </div>
                    <div className="w-full h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={[
                          { name: 'كانون الثاني', إيرادات: 4500000, مصروفات: 2500000 },
                          { name: 'شباط', إيرادات: 5800000, مصروفات: 2600000 },
                          { name: 'آذار', إيرادات: 7200000, مصروفات: 2800000 },
                          { name: 'نيسان', إيرادات: 6500000, مصروفات: 2500000 },
                          { name: 'أيار', إيرادات: 8900000, مصروفات: 3100000 },
                          { name: 'حزيران', إيرادات: 11200000, مصروفات: 2680000 }
                        ]}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                          <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} />
                          <YAxis stroke="#94a3b8" fontSize={10} />
                          <Tooltip formatter={(value) => [`${value.toLocaleString('ar-IQ')} د.ع`]} />
                          <Legend />
                          <Area type="monotone" name="المقبوضات" dataKey="إيرادات" stroke="#0d9488" fill="#0d9488" fillOpacity={0.1} />
                          <Area type="monotone" name="النفقات والمصاريف" dataKey="مصروفات" stroke="#e11d48" fill="#e11d48" fillOpacity={0.05} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                </div>
              )}

              {/* FINANCE SUB-TAB 2: INVOICES CRUD */}
              {financeSubTab === 'invoices' && (
                <div className="space-y-6 animate-fade-in">
                  
                  {/* Search and create buttons */}
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
                    <div className="relative w-full sm:w-80">
                      <span className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-slate-400">
                        <Search className="w-4 h-4" />
                      </span>
                      <input
                        type="text"
                        placeholder="ابحث برقم الفاتورة، أو اسم المراجع..."
                        value={invoiceSearch}
                        onChange={(e) => setInvoiceSearch(e.target.value)}
                        className="w-full pr-9 pl-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition-all"
                      />
                    </div>

                    <button
                      onClick={() => setInvoiceWizard({ open: true, apptData: null })}
                      className="w-full sm:w-auto bg-teal-500 hover:bg-teal-600 text-slate-950 font-tajawal font-bold text-xs py-2 px-4 rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all"
                    >
                      <Plus className="w-4 h-4" />
                      <span>إصدار فاتورة عيادة جديدة</span>
                    </button>
                  </div>

                  {/* Invoices list */}
                  <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-right border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#0b2b28] text-white font-tajawal font-semibold border-b border-slate-800">
                            <th className="p-4">رقم الفاتورة</th>
                            <th className="p-4">اسم المريض</th>
                            <th className="p-4">تاريخ الإصدار</th>
                            <th className="p-4">المبلغ الكلي</th>
                            <th className="p-4">الخصم</th>
                            <th className="p-4">المبلغ الصافي</th>
                            <th className="p-4">المدفوع منه</th>
                            <th className="p-4">المتبقي بالذمة</th>
                            <th className="p-4">حالة الفاتورة</th>
                            <th className="p-4 text-left">التسديد / الإجراءات</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredInvoices.length === 0 ? (
                            <tr>
                              <td colSpan="10" className="p-8 text-center text-slate-400">
                                لا توجد فواتير مطابقة لبحثك
                              </td>
                            </tr>
                          ) : (
                            filteredInvoices.map((inv) => {
                              const patient = patients.find(p => p.id === inv.patientId);
                              const remaining = inv.net - inv.paidAmount;
                              return (
                                <tr key={inv.id} className="hover:bg-teal-50/20 transition-all font-mono">
                                  <td className="p-4 font-bold text-slate-800">{inv.id}</td>
                                  <td className="p-4 font-bold font-ibm text-slate-900">{patient ? patient.name : 'مريض'}</td>
                                  <td className="p-4">{inv.date}</td>
                                  <td className="p-4">{inv.total.toLocaleString('ar-IQ')} د.ع</td>
                                  <td className="p-4 text-rose-500">{inv.discount.toLocaleString('ar-IQ')} د.ع</td>
                                  <td className="p-4 font-bold text-slate-900">{inv.net.toLocaleString('ar-IQ')} د.ع</td>
                                  <td className="p-4 text-emerald-600 font-bold">{inv.paidAmount.toLocaleString('ar-IQ')} د.ع</td>
                                  <td className="p-4 text-rose-600 font-bold">{remaining.toLocaleString('ar-IQ')} د.ع</td>
                                  <td className="p-4 font-ibm">
                                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                                      inv.status === 'مسددة' ? 'bg-emerald-100 text-emerald-800' :
                                      inv.status === 'جزئية' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
                                    }`}>
                                      {inv.status}
                                    </span>
                                  </td>
                                  <td className="p-4 text-left space-x-2 space-x-reverse font-ibm">
                                    {remaining > 0 && (
                                      <button
                                        onClick={() => setPaymentModal({ open: true, invoiceData: inv })}
                                        className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded text-[10px] font-semibold"
                                      >
                                        تسديد دفعة
                                      </button>
                                    )}
                                    <button
                                      onClick={() => setSelectedInvoice(inv)}
                                      className="text-teal-650 font-bold hover:underline"
                                    >
                                      معاينة وطباعة
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                </div>
              )}

              {/* FINANCE SUB-TAB 3: PAYMENTS LOG */}
              {financeSubTab === 'payments' && (
                <div className="space-y-6 animate-fade-in">
                  <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm relative">
                    <div className="relative w-full sm:w-80">
                      <span className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-slate-400">
                        <Search className="w-4 h-4" />
                      </span>
                      <input
                        type="text"
                        placeholder="ابحث برقم الفاتورة، طريقة الدفع أو المراجع..."
                        value={paymentSearch}
                        onChange={(e) => setPaymentSearch(e.target.value)}
                        className="w-full pr-9 pl-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition-all"
                      />
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-right border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#0b2b28] text-white font-tajawal font-semibold border-b border-slate-800">
                            <th className="p-4">رقم القيد</th>
                            <th className="p-4">رقم الفاتورة الأصلي</th>
                            <th className="p-4">اسم المريض</th>
                            <th className="p-4">تاريخ السند</th>
                            <th className="p-4">المبلغ المستلم</th>
                            <th className="p-4">طريقة الاستلام والدفع</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredPaymentsList.length === 0 ? (
                            <tr>
                              <td colSpan="6" className="p-8 text-center text-slate-400">
                                لا توجد مقبوضات مالية تطابق فلاتر البحث
                              </td>
                            </tr>
                          ) : (
                            filteredPaymentsList.map((pay) => {
                              const inv = invoices.find(i => i.id === pay.invoiceId);
                              const patient = inv ? patients.find(p => p.id === inv.patientId) : null;
                              return (
                                <tr key={pay.id} className="hover:bg-slate-50 transition-colors font-mono">
                                  <td className="p-4 font-bold text-slate-500">{pay.id}</td>
                                  <td className="p-4 font-bold text-slate-800">{pay.invoiceId}</td>
                                  <td className="p-4 font-bold font-ibm text-slate-900">{patient ? patient.name : 'مريض'}</td>
                                  <td className="p-4">{pay.date}</td>
                                  <td className="p-4 text-emerald-600 font-bold">{pay.amount.toLocaleString('ar-IQ')} د.ع</td>
                                  <td className="p-4 font-ibm">
                                    <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200/40 text-[10px]">
                                      {pay.method}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                </div>
              )}

              {/* FINANCE SUB-TAB 4: EXPENSES LEDGER */}
              {financeSubTab === 'expenses' && (
                <div className="space-y-6 animate-fade-in">
                  
                  {/* controls and categories graph */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    
                    {/* Expenses distribution visual chart */}
                    <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4 flex flex-col justify-between">
                      <div>
                        <h4 className="font-tajawal font-bold text-sm text-slate-900 border-r-2 border-teal-500 pr-1.5">توزيع المصروفات حسب التصنيف</h4>
                        <p className="text-[10px] text-slate-400">مخطط دائري يوضح توزيع التكاليف الشهرية للعيادة</p>
                      </div>
                      <div className="flex flex-col sm:flex-row items-center gap-6">
                        <div className="w-full sm:w-1/2 h-44">
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie
                                data={expensePieData}
                                cx="50%"
                                cy="50%"
                                outerRadius={60}
                                dataKey="value"
                              >
                                {expensePieData.map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                              </Pie>
                              <Tooltip formatter={(value) => [`${value.toLocaleString('ar-IQ')} د.ع`]} />
                            </PieChart>
                          </ResponsiveContainer>
                        </div>
                        <div className="space-y-1.5 text-[10px] w-full sm:w-1/2">
                          {expensePieData.map((item, idx) => (
                            <div key={idx} className="flex items-center justify-between p-1.5 bg-slate-50 rounded-lg">
                              <div className="flex items-center gap-1.5">
                                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[idx] }} />
                                <span className="font-bold text-slate-700">{item.name}</span>
                              </div>
                              <span className="font-mono text-slate-500 font-bold">{item.value.toLocaleString('ar-IQ')} د.ع</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* list and entry button */}
                    <div className="lg:col-span-2 space-y-4">
                      
                      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
                        <div className="relative w-full sm:w-72">
                          <span className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-slate-400">
                            <Search className="w-4 h-4" />
                          </span>
                          <input
                            type="text"
                            placeholder="ابحث بالمصروف أو التصنيف..."
                            value={expenseSearch}
                            onChange={(e) => setExpenseSearch(e.target.value)}
                            className="w-full pr-9 pl-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition-all"
                          />
                        </div>

                        <button
                          onClick={() => setExpenseModal({ open: true, mode: 'add', data: null })}
                          className="w-full sm:w-auto bg-slate-900 hover:bg-slate-800 text-white font-tajawal font-bold text-xs py-2 px-4 rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all"
                        >
                          <Plus className="w-4 h-4 text-teal-400" />
                          <span>تسجيل بند مصروفات</span>
                        </button>
                      </div>

                      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                        <div className="overflow-x-auto">
                          <table className="w-full text-right border-collapse text-xs">
                            <thead>
                              <tr className="bg-[#0b2b28] text-white font-tajawal font-semibold border-b border-slate-800">
                                <th className="p-3">رقم المصروف</th>
                                <th className="p-3">التصنيف</th>
                                <th className="p-3">اسم المصروف التفصيلي</th>
                                <th className="p-3">التاريخ</th>
                                <th className="p-3">المبلغ المصروف</th>
                                <th className="p-3 text-left">العمليات</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {filteredExpensesList.length === 0 ? (
                                <tr>
                                  <td colSpan="6" className="p-8 text-center text-slate-400">
                                    لا توجد مصروفات مسجلة تطابق البحث
                                  </td>
                                </tr>
                              ) : (
                                filteredExpensesList.map((ex) => (
                                  <tr key={ex.id} className="hover:bg-slate-50 transition-colors font-mono">
                                    <td className="p-3 font-bold text-slate-500">{ex.id}</td>
                                    <td className="p-3 font-ibm font-bold text-slate-700">{ex.category}</td>
                                    <td className="p-3 font-ibm text-slate-650">{ex.name}</td>
                                    <td className="p-3">{ex.date}</td>
                                    <td className="p-3 text-rose-600 font-bold">{ex.amount.toLocaleString('ar-IQ')} د.ع</td>
                                    <td className="p-3 text-left font-ibm">
                                      <button
                                        onClick={() => handleDeleteExpense(ex.id)}
                                        className="text-rose-500 hover:text-rose-700 p-1 inline-block"
                                      >
                                        <Trash2 className="w-4.5 h-4.5" />
                                      </button>
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>

                    </div>

                  </div>

                </div>
              )}

              {/* FINANCE SUB-TAB 5: CLINIC PRICE LIST SERVICES */}
              {financeSubTab === 'prices' && (
                <div className="space-y-6 animate-fade-in">
                  
                  {/* Service price list */}
                  <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
                    <div>
                      <h4 className="font-tajawal font-bold text-sm text-slate-900">تسعير خدمات العيادة والتحاليل</h4>
                      <p className="text-xs text-slate-400">تستخدم هذه القائمة لتحديد الأسعار تلقائياً عند إصدار الفواتير للمرضى</p>
                    </div>

                    <button
                      onClick={() => setServiceModal({ open: true, mode: 'add', data: null })}
                      className="bg-teal-500 hover:bg-teal-600 text-slate-950 font-tajawal font-bold text-xs py-2 px-4 rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all"
                    >
                      <Plus className="w-4 h-4" />
                      <span>إضافة خدمة جديدة</span>
                    </button>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden max-w-3xl">
                    <table className="w-full text-right border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#0b2b28] text-white font-tajawal font-semibold border-b border-slate-800">
                          <th className="p-4">رقم الخدمة</th>
                          <th className="p-4">اسم الإجراء الطبي / الخدمة</th>
                          <th className="p-4">السعر الافتراضي المحدد</th>
                          <th className="p-4 text-left">العمليات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {services.map((srv) => (
                          <tr key={srv.id} className="hover:bg-slate-50 transition-colors font-mono">
                            <td className="p-4 font-bold text-slate-500">{srv.id}</td>
                            <td className="p-4 font-bold font-ibm text-slate-950">{srv.name}</td>
                            <td className="p-4 text-emerald-600 font-bold">{srv.price.toLocaleString('ar-IQ')} د.ع</td>
                            <td className="p-4 text-left space-x-2 space-x-reverse font-ibm">
                              <button
                                onClick={() => setServiceModal({ open: true, mode: 'edit', data: srv })}
                                className="text-slate-500 hover:text-slate-900 p-1 inline-block"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteService(srv.id)}
                                className="text-rose-500 hover:text-rose-700 p-1 inline-block"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                </div>
              )}

              {/* FINANCE SUB-TAB 6: AGING REPORT & CLINICAL REPORTS */}
              {financeSubTab === 'reports' && (
                <div className="space-y-6 animate-fade-in">
                  
                  {/* Export Trigger Simulates */}
                  <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
                    <div>
                      <h4 className="font-tajawal font-bold text-sm text-slate-900">تقارير الحسابات الختامية والذمم المعلقة</h4>
                      <p className="text-xs text-slate-400">تقارير أعمار الديون وحصص أطباء المجمع للعام الحالي</p>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => alert('تم تصدير التقرير المالي الشامل بصيغة Excel وهمياً!')}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl py-2 px-4 text-xs font-semibold"
                      >
                        تصدير Excel
                      </button>
                      <button
                        onClick={() => alert('تم تصدير التقارير الضريبية بصيغة PDF وهمياً!')}
                        className="bg-slate-900 hover:bg-slate-800 text-white rounded-xl py-2 px-4 text-xs font-semibold"
                      >
                        تصدير PDF
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    
                    {/* Aging Receivables report */}
                    <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
                      <div>
                        <h4 className="font-tajawal font-bold text-sm text-slate-900 border-r-2 border-rose-500 pr-1.5">Aging Report: تقرير أعمار ذمم المرضى المعلقة</h4>
                        <p className="text-[10px] text-slate-450">توزيع المستحقات غير المسددة حسب فترة التأخر بالدفع</p>
                      </div>
                      <div className="w-full h-60">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={agingReport}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                            <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} />
                            <YAxis stroke="#94a3b8" fontSize={10} />
                            <Tooltip formatter={(value) => [`${value.toLocaleString('ar-IQ')} د.ع`]} />
                            <Bar dataKey="قيمة" fill="#e11d48" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Doctor share report */}
                    <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
                      <div>
                        <h4 className="font-tajawal font-bold text-sm text-slate-900 border-r-2 border-teal-500 pr-1.5">حساب حصص الأطباء من الدخل العام</h4>
                        <p className="text-[10px] text-slate-450">حصص الاستشاريين استناداً إلى نسب العمولات المحصلة</p>
                      </div>
                      <div className="space-y-2">
                        {incomeByDoctorReport.map((doc, idx) => (
                          <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-150 flex items-center justify-between text-xs font-mono">
                            <div className="font-ibm">
                              <p className="font-bold text-slate-900">{doc.name}</p>
                              <p className="text-[9px] text-slate-400">إيرادات الفحص: {doc.مجموع_الإيرادات.toLocaleString('ar-IQ')} د.ع</p>
                            </div>
                            <div className="text-left">
                              <p className="text-[10px] text-slate-400">العمولة المستحقة للتحويل</p>
                              <p className="font-bold text-teal-700">{doc.عمولة_الطبيب.toLocaleString('ar-IQ')} د.ع</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>

                </div>
              )}

            </div>
          )}

          {/* 10. VIEW: GENERAL STATS REPORTS */}
          {currentTab === 'reports' && (
            <div className="space-y-6 animate-fade-in">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
                  <div>
                    <h4 className="font-tajawal font-bold text-base text-slate-900">إجمالي المراجعين شهرياً للعيادات</h4>
                    <p className="text-xs text-slate-400">إحصائيات المرضى للنصف الأول من عام 2026</p>
                  </div>
                  <div className="w-full h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthlyVisitsData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                        <YAxis stroke="#94a3b8" fontSize={11} />
                        <Tooltip />
                        <Bar dataKey="زيارات" fill="#0d9488" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
                  <div>
                    <h4 className="font-tajawal font-bold text-base text-slate-900">حجم الدخل والسيولة المتدفقة (د.ع)</h4>
                    <p className="text-xs text-slate-400">الإيرادات المحصلة شهرياً بالدينار العراقي</p>
                  </div>
                  <div className="w-full h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={monthlyVisitsData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                        <YAxis stroke="#94a3b8" fontSize={11} />
                        <Tooltip formatter={(value) => [`${value.toLocaleString('ar-IQ')} د.ع`, 'الإيرادات']} />
                        <Line type="monotone" dataKey="إيرادات" stroke="#0f172a" strokeWidth={3} activeDot={{ r: 8 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4 flex flex-col justify-between">
                  <div>
                    <h4 className="font-tajawal font-bold text-base text-slate-900">الأدوية الأكثر صرفاً وصيدلية المراجعين</h4>
                    <p className="text-xs text-slate-400">نسب الأدوية الأكثر تكراراً في الوصفات المصروفة</p>
                  </div>
                  <div className="flex flex-col sm:flex-row items-center gap-6">
                    <div className="w-full sm:w-1/2 h-52">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={topMedicationsData}
                            cx="50%"
                            cy="50%"
                            innerRadius={50}
                            outerRadius={70}
                            paddingAngle={5}
                            dataKey="value"
                          >
                            {topMedicationsData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="space-y-2 text-xs w-full sm:w-1/2 text-right">
                      {topMedicationsData.map((med, idx) => (
                        <div key={idx} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg">
                          <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[idx] }} />
                            <span className="font-bold text-slate-700">{med.name}</span>
                          </div>
                          <span className="font-mono text-slate-550 font-bold">{med.value} علبة</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
                  <div>
                    <h4 className="font-tajawal font-bold text-base text-slate-900">معدلات الحضور ونسبة الإلغاء للمواعيد</h4>
                    <p className="text-xs text-slate-400">مؤشر التزام المرضى بالحضور في الوقت المجدد</p>
                  </div>
                  <div className="flex flex-col sm:flex-row items-center gap-6">
                    <div className="w-full sm:w-1/2 h-52">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={[
                              { name: 'حضر في الوقت', value: 78 },
                              { name: 'تم الإلغاء', value: 12 },
                              { name: 'غياب بدون إبلاغ', value: 10 }
                            ]}
                            cx="50%"
                            cy="50%"
                            outerRadius={75}
                            dataKey="value"
                          >
                            <Cell fill="#0d9488" />
                            <Cell fill="#cbd5e1" />
                            <Cell fill="#e11d48" />
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="space-y-2 text-xs w-full sm:w-1/2 text-right">
                      <div className="flex items-center justify-between p-2 bg-slate-50 rounded-lg">
                        <span className="flex items-center gap-2"><span className="w-3 h-3 bg-teal-500 rounded-full" /> حضور ملتزم</span>
                        <span className="font-bold">78%</span>
                      </div>
                      <div className="flex items-center justify-between p-2 bg-slate-50 rounded-lg">
                        <span className="flex items-center gap-2"><span className="w-3 h-3 bg-slate-300 rounded-full" /> إلغاء مسبق</span>
                        <span className="font-bold">12%</span>
                      </div>
                      <div className="flex items-center justify-between p-2 bg-slate-50 rounded-lg">
                        <span className="flex items-center gap-2"><span className="w-3 h-3 bg-rose-500 rounded-full" /> غياب غير مبرر</span>
                        <span className="font-bold">10%</span>
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* 11. VIEW: USERS & PERMISSIONS */}
          {currentTab === 'users' && (
            <div className="space-y-6 animate-fade-in text-right">
              {/* Header card */}
              <div className="bg-gradient-to-r from-slate-900 to-teal-950 text-white rounded-3xl p-6 border border-teal-500/10 shadow-xl flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="font-tajawal font-black text-xl text-teal-400">إدارة المستخدمين والأذونات</h3>
                  <p className="text-xs text-slate-300">خصص الصلاحيات والقيود لكل حساب بشكل مستقل، وأدر حسابات موظفي مجمع شِفاء الطبي</p>
                </div>
                {hasPermission(currentUser, 'users', 'create') && (
                  <button
                    onClick={() => setUserModal({ open: true, mode: 'add', data: null })}
                    className="bg-teal-50 hover:bg-teal-400 text-slate-950 rounded-xl py-2.5 px-5 text-xs font-semibold font-tajawal shadow-md hover:shadow-teal-500/20 transition-all flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4 text-slate-950" />
                    <span>إضافة مستخدم جديد</span>
                  </button>
                )}
              </div>

              {/* KPI Summary Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-[10px] text-slate-455 font-bold text-slate-400">إجمالي المستخدمين بالفرع</p>
                    <h3 className="font-tajawal font-black text-xl text-slate-900">
                      {users.filter(u => currentUser.branch === 'الكل' || u.branch === currentUser.branch).length} مستخدم
                    </h3>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-teal-50 flex items-center justify-center text-teal-600">
                    <Users className="w-4 h-4" />
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-[10px] text-slate-455 font-bold text-slate-400">الحسابات النشطة</p>
                    <h3 className="font-tajawal font-black text-xl text-emerald-600">
                      {users.filter(u => (currentUser.branch === 'الكل' || u.branch === currentUser.branch) && u.status === 'نشط').length} نشط
                    </h3>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                    <Check className="w-4 h-4 text-emerald-650" />
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-[10px] text-slate-455 font-bold text-slate-400">الحسابات المعطلة</p>
                    <h3 className="font-tajawal font-black text-xl text-rose-600">
                      {users.filter(u => (currentUser.branch === 'الكل' || u.branch === currentUser.branch) && u.status === 'معطّل').length} معطّل
                    </h3>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600">
                    <X className="w-4 h-4 text-rose-650" />
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-[10px] text-slate-455 font-bold text-slate-400">فرعك الحالي</p>
                    <h3 className="font-tajawal font-black text-base text-teal-700 truncate">
                      {currentUser.branch === 'الكل' ? 'كل الفروع والمجمع' : `فرع ${currentUser.branch}`}
                    </h3>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-slate-105 flex items-center justify-center text-slate-600 bg-slate-50">
                    <Activity className="w-4 h-4" />
                  </div>
                </div>
              </div>

              {/* Toolbar Controls */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
                <div className="relative w-full sm:w-80">
                  <span className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-slate-400">
                    <Search className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    placeholder="ابحث باسم الموظف أو اسم المستخدم..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    className="w-full pr-9 pl-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition-all text-right"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  {currentUser.branch === 'الكل' && (
                    <select
                      value={userBranchFilter}
                      onChange={(e) => setUserBranchFilter(e.target.value)}
                      className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none font-tajawal cursor-pointer"
                    >
                      <option value="all">كل الفروع</option>
                      <option value="بغداد">فرع بغداد</option>
                      <option value="البصرة">فرع البصرة</option>
                      <option value="أربيل">فرع أربيل</option>
                    </select>
                  )}

                  <select
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value)}
                    className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none font-tajawal cursor-pointer"
                  >
                    <option value="all">كل الأدوار</option>
                    <option value="super_admin">مدير عام</option>
                    <option value="branch_admin">مدير فرع</option>
                    <option value="doctor">طبيب</option>
                    <option value="reception">استقبال</option>
                    <option value="pharmacy">صيدلية</option>
                    <option value="laboratory">مختبر</option>
                  </select>

                  <select
                    value={userStatusFilter}
                    onChange={(e) => setUserStatusFilter(e.target.value)}
                    className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none font-tajawal cursor-pointer"
                  >
                    <option value="all">كل الحالات</option>
                    <option value="نشط">نشط</option>
                    <option value="معطّل">معطّل</option>
                  </select>
                </div>
              </div>

              {/* Users Grid Table */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-right border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#0b2b28] text-white font-tajawal font-semibold border-b border-slate-800">
                        <th className="p-4 rounded-tr-xl">اسم الموظف</th>
                        <th className="p-4">اسم المستخدم</th>
                        <th className="p-4">الدور الوظيفي</th>
                        <th className="p-4">الفرع</th>
                        <th className="p-4">الحالة</th>
                        <th className="p-4">آخر تسجيل دخول</th>
                        <th className="p-4 rounded-tl-xl text-left">العمليات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredUsers.length === 0 ? (
                        <tr>
                          <td colSpan="7" className="p-8 text-center text-slate-400">
                            لا يوجد مستخدمين يطابقون معايير البحث
                          </td>
                        </tr>
                      ) : (
                        filteredUsers.map((user) => (
                          <tr key={user.id} className="hover:bg-teal-50/20 hover:shadow-sm transition-all duration-150">
                            <td className="p-4 font-bold text-slate-900 flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-teal-600 text-[10px]">
                                {user.name.slice(0, 2)}
                              </div>
                              <span>{user.name}</span>
                            </td>
                            <td className="p-4 font-mono text-slate-500">{user.username}</td>
                            <td className="p-4 font-bold text-slate-700">
                              {user.role === 'super_admin' ? 'مدير عام' : 
                               user.role === 'branch_admin' ? 'مدير فرع' : 
                               user.role === 'doctor' ? 'طبيب' : 
                               user.role === 'reception' ? 'استقبال' : 
                               user.role === 'pharmacy' ? 'صيدلية' : 'مختبر'}
                            </td>
                            <td className="p-4">
                              <span className="bg-slate-100 text-slate-700 font-bold px-2 py-0.5 rounded text-[10px]">
                                {user.branch}
                              </span>
                            </td>
                            <td className="p-4">
                              <span className={`font-bold px-2 py-0.5 rounded text-[10px] ${user.status === 'نشط' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-rose-50 text-rose-700 border border-rose-100'}`}>
                                {user.status}
                              </span>
                            </td>
                            <td className="p-4 text-slate-500 font-mono">{user.lastLogin || 'لم يسجل دخول بعد'}</td>
                            <td className="p-4 text-left space-x-2 space-x-reverse">
                              {hasPermission(currentUser, 'users', 'edit') && (
                                <>
                                  <button
                                    onClick={() => setSelectedUserForPermissions(user)}
                                    className="bg-teal-50 hover:bg-teal-100 text-teal-700 font-semibold px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                                  >
                                    تعديل الصلاحيات والمصفوفة
                                  </button>
                                  <button
                                    onClick={() => {
                                      const newStatus = user.status === 'نشط' ? 'معطّل' : 'نشط';
                                      if (user.id === currentUser.id) {
                                        alert('لا يمكنك تعطيل حسابك الشخصي الحالي!');
                                        return;
                                      }
                                      const actor = currentUser.name;
                                      const dateStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
                                      setUsers(users.map(u => u.id === user.id ? {
                                        ...u,
                                        status: newStatus,
                                        auditTrail: [
                                          ...u.auditTrail,
                                          { date: dateStr, action: `تغيير حالة الحساب إلى [${newStatus}]`, performedBy: actor }
                                        ]
                                      } : u));
                                    }}
                                    className={`font-semibold px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${user.status === 'نشط' ? 'bg-rose-50 hover:bg-rose-100 text-rose-700' : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'}`}
                                  >
                                    {user.status === 'نشط' ? 'تعطيل الحساب' : 'تفعيل الحساب'}
                                  </button>
                                </>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {currentTab === 'settings' && (
            <div className="space-y-6 text-right animate-fade-in">
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-2">
                <h3 className="font-tajawal font-black text-xl text-slate-900">الإعدادات والمظهر</h3>
                <p className="text-xs text-slate-400">تخصيص مظهر التطبيق وإدارة حسابك وملفات النظام</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* 1. Appearance / Theme selector */}
                <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
                  <h4 className="font-tajawal font-bold text-sm text-slate-800 flex items-center gap-2">
                    <Sun className="w-4.5 h-4.5 text-teal-500" />
                    <span>مظهر النظام</span>
                  </h4>
                  <p className="text-xs text-slate-400">اختر مظهر الواجهة المفضل لديك لتسهيل القراءة وتخفيف إجهاد العين</p>
                  
                  <div className="grid grid-cols-2 gap-4 pt-2">
                    {/* Light Mode Card */}
                    <button
                      onClick={() => setIsDarkMode(false)}
                      className={`flex flex-col items-center gap-3 p-4 rounded-2xl border-2 transition-all duration-200 cursor-pointer ${!isDarkMode ? 'border-teal-550 bg-teal-50/10' : 'border-slate-100 bg-slate-50 hover:bg-slate-100'}`}
                    >
                      <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center text-amber-600">
                        <Sun className="w-5 h-5" />
                      </div>
                      <span className="font-tajawal text-xs font-bold text-slate-800">الوضع النهاري (مضيء)</span>
                    </button>

                    {/* Dark Mode Card */}
                    <button
                      onClick={() => setIsDarkMode(true)}
                      className={`flex flex-col items-center gap-3 p-4 rounded-2xl border-2 transition-all duration-200 cursor-pointer ${isDarkMode ? 'border-teal-550 bg-teal-950/10' : 'border-slate-100 bg-slate-50 hover:bg-slate-100'}`}
                    >
                      <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-teal-400">
                        <Moon className="w-5 h-5" />
                      </div>
                      <span className="font-tajawal text-xs font-bold text-slate-800">الوضع الليلي (داكن)</span>
                    </button>
                  </div>
                </div>

                {/* 2. Current User Profile Card */}
                <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
                  <h4 className="font-tajawal font-bold text-sm text-slate-800 flex items-center gap-2">
                    <UserCheck className="w-4.5 h-4.5 text-teal-500" />
                    <span>معلومات الحساب الحالي</span>
                  </h4>
                  <p className="text-xs text-slate-400">تفاصيل جلسة العمل والفرع والصلاحيات النشطة</p>
                  
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                      <span className="text-slate-400">الاسم الكامل:</span>
                      <span className="font-bold text-slate-800">{currentUser.name}</span>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                      <span className="text-slate-400">اسم المستخدم:</span>
                      <span className="font-mono text-slate-800">{currentUser.username}</span>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                      <span className="text-slate-400">الدور الوظيفي:</span>
                      <span className="font-bold text-teal-600">
                        {currentUser.role === 'super_admin' ? 'مدير عام' : 
                         currentUser.role === 'branch_admin' ? `مدير فرع` : 
                         currentUser.role === 'doctor' ? 'طبيب' : 
                         currentUser.role === 'reception' ? 'استقبال' : 
                         currentUser.role === 'pharmacy' ? 'صيدلية' : 'مختبر'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                      <span className="text-slate-400">الفرع الحالي:</span>
                      <span className="font-bold text-slate-800">{currentUser.branch}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. System Reset Card (Only for super_admin) */}
              {currentUser.role === 'super_admin' && (
                <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
                  <h4 className="font-tajawal font-bold text-sm text-rose-600 flex items-center gap-2">
                    <AlertTriangle className="w-4.5 h-4.5 text-rose-500" />
                    <span>إدارة بيانات النظام (إجراءات حساسة)</span>
                  </h4>
                  <p className="text-xs text-slate-400">
                    إعادة تهيئة قاعدة البيانات والتخزين بالكامل وإرجاع البيانات إلى وضعها الأصلي للتثبيت النظيف.
                  </p>
                  <div className="p-4 rounded-2xl bg-rose-50/50 border border-rose-100 space-y-4">
                    <p className="text-xs text-rose-750 leading-relaxed">
                      تنبيه هام: هذا الإجراء سيقوم بحذف كافة المراجعين المضافين، الفواتير، المواعيد، سجلات الأدوية والمصروفات، وإعادة ضبط الداتا التجريبية الأصلية للنظام. لا يمكن التراجع عن هذا الإجراء بعد تنفيذه.
                    </p>
                    <button
                      onClick={async () => {
                        if (window.confirm("تحذير أمني: هل أنت متأكد تماماً من رغبتك في حذف كافة السجلات الطبية والمالية والملفات وإعادة النظام لوضع البداية؟")) {
                          setIsLoadingData(true);
                          try {
                            if (isMySQLMode) {
                              await Promise.all([
                                storage.set(STORAGE_KEYS.patients, []),
                                storage.set(STORAGE_KEYS.appointments, []),
                                storage.set(STORAGE_KEYS.prescriptions, []),
                                storage.set(STORAGE_KEYS.records, []),
                                storage.set(STORAGE_KEYS.invoices, []),
                                storage.set(STORAGE_KEYS.payments, []),
                                storage.set(STORAGE_KEYS.expenses, []),
                                storage.set(STORAGE_KEYS.inventory, []),
                                storage.set(STORAGE_KEYS.services, []),
                                storage.set(STORAGE_KEYS.users, []),
                                storage.set(STORAGE_KEYS.doctors, [])
                              ]);
                            } else {
                              await storage.delete(STORAGE_KEYS.patients);
                              await storage.delete(STORAGE_KEYS.appointments);
                              await storage.delete(STORAGE_KEYS.prescriptions);
                              await storage.delete(STORAGE_KEYS.records);
                              await storage.delete(STORAGE_KEYS.invoices);
                              await storage.delete(STORAGE_KEYS.payments);
                              await storage.delete(STORAGE_KEYS.expenses);
                              await storage.delete(STORAGE_KEYS.inventory);
                              await storage.delete(STORAGE_KEYS.services);
                              await storage.delete(STORAGE_KEYS.users);
                              await storage.delete(STORAGE_KEYS.doctors);
                            }
                            window.location.reload();
                          } catch (err) {
                            console.error("Failed to reset storage:", err);
                            alert("حدث خطأ أثناء محاولة تهيئة النظام.");
                          } finally {
                            setIsLoadingData(false);
                          }
                        }
                      }}
                      className="bg-rose-600 hover:bg-rose-700 text-white rounded-xl py-2.5 px-5 text-xs font-bold font-tajawal shadow-sm transition-all duration-200 cursor-pointer"
                    >
                      إعادة تعيين البيانات التجريبية للنظام بالكامل
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          </>
          )}
        </div>
      </main>

      {/* --- ALL POPUP MODALS IN CLINIC MANAGEMENT SYSTEM --- */}

      {/* Phone Duplicate Detection Modal */}
      {duplicateModal.open && duplicateModal.existingPatient && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-rose-500/20 animate-fade-in overflow-hidden text-right">
            <div className="bg-[#5f1a1a] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-tajawal font-bold text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-300" />
                <span>تنبيه: رقم الهاتف مسجل مسبقاً!</span>
              </h3>
              <button
                onClick={() => setDuplicateModal({ open: false, existingPatient: null, pendingData: null })}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              <p className="text-xs text-slate-500 leading-relaxed font-tajawal">
                وجدنا مراجعاً مسجلاً بالفعل بنفس رقم الهاتف: <strong className="text-slate-800 font-mono">{duplicateModal.existingPatient.phone}</strong>.
              </p>
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 text-xs space-y-1.5 font-ibm">
                <div><strong>الاسم المسجل:</strong> {duplicateModal.existingPatient.name}</div>
                <div><strong>المعرف الحالي:</strong> {duplicateModal.existingPatient.id}</div>
                <div><strong>الفرع:</strong> {duplicateModal.existingPatient.branch}</div>
              </div>
              <p className="text-[11px] text-slate-400 font-tajawal">
                ما الإجراء الذي ترغب في اتخاذه؟
              </p>

              <div className="grid grid-cols-1 gap-2 pt-2 font-tajawal">
                <button
                  onClick={() => {
                    setSelectedPatientId(duplicateModal.existingPatient.id);
                    setPatientNoteInput(duplicateModal.existingPatient.notes || '');
                    setCurrentTab('patient-profile');
                    setPatientProfileTab('overview');
                    setDuplicateModal({ open: false, existingPatient: null, pendingData: null });
                    setPatientModal({ open: false, mode: 'add', data: null });
                  }}
                  className="w-full bg-teal-50 hover:bg-teal-100 text-teal-750 font-bold py-2.5 px-4 rounded-xl text-xs transition-colors cursor-pointer"
                >
                  فتح الملف المسجل مسبقاً (إلغاء التكرار)
                </button>
                <button
                  onClick={handleMergeDuplicate}
                  className="w-full bg-indigo-50 hover:bg-indigo-100 text-indigo-750 font-bold py-2.5 px-4 rounded-xl text-xs transition-colors cursor-pointer"
                >
                  دمج ملف المراجع الجديد مع الملف القديم
                </button>
                <button
                  onClick={handleCreateSeparateDuplicate}
                  className="w-full bg-slate-100 hover:bg-slate-200 text-slate-750 font-bold py-2.5 px-4 rounded-xl text-xs transition-colors cursor-pointer"
                >
                  تخطي وحفظ كملف مراجع منفصل
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 1. Patient Add/Edit Modal */}
      {patientModal.open && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-teal-500/20 animate-fade-in overflow-hidden">
            <div className="bg-[#0a201e] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-tajawal font-bold text-sm">
                {patientModal.mode === 'add' ? 'تسجيل مراجع جديد بملف منفصل' : 'تعديل بيانات مراجع'}
              </h3>
              <button
                onClick={() => setPatientModal({ open: false, mode: 'add', data: null })}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleSavePatient} className="p-6 space-y-4 text-right overflow-y-auto max-h-[80vh]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">اسم المراجع الكامل *</label>
                  <input
                    type="text"
                    name="name"
                    required
                    defaultValue={patientModal.data?.name || ''}
                    placeholder="الاسم الثلاثي"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">رقم الجوال النشط *</label>
                  <input
                    type="tel"
                    name="phone"
                    required
                    defaultValue={patientModal.data?.phone || ''}
                    placeholder="07xxxxxxxx"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none text-left"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">العمر *</label>
                  <input
                    type="number"
                    name="age"
                    required
                    defaultValue={patientModal.data?.age || ''}
                    placeholder="السن"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">الجنس *</label>
                  <select
                    name="gender"
                    required
                    defaultValue={patientModal.data?.gender || 'ذكر'}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                  >
                    <option value="ذكر">ذكر</option>
                    <option value="أنثى">أنثى</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">فصيلة الدم *</label>
                  <select
                    name="bloodGroup"
                    required
                    defaultValue={patientModal.data?.bloodGroup || 'A+'}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                  >
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(f => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">عنوان السكن</label>
                  <input
                    type="text"
                    name="address"
                    defaultValue={patientModal.data?.address || ''}
                    placeholder="المحافظة والحي"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">جهة اتصال الطوارئ *</label>
                  <input
                    type="text"
                    name="emergencyContact"
                    required
                    defaultValue={patientModal.data?.emergencyContact || ''}
                    placeholder="الاسم والعلاقة والهاتف"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">وثيقة الضمان التأميني</label>
                  <input
                    type="text"
                    name="insuranceId"
                    defaultValue={patientModal.data?.insuranceId === 'بدون تأمين' ? '' : patientModal.data?.insuranceId}
                    placeholder="رقم التأمين إن وجد"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">الأمراض المزمنة</label>
                  <input
                    type="text"
                    name="chronicDiseases"
                    defaultValue={patientModal.data?.chronicDiseases || ''}
                    placeholder="سكري، ضغط، كبد"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">تنبيه الحساسية (حساسية بنسلين)</label>
                  <input
                    type="text"
                    name="allergies"
                    defaultValue={patientModal.data?.allergies || ''}
                    placeholder="بنسلين، فول، أكلات"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none text-rose-700 font-semibold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">العمليات السابقة</label>
                  <input
                    type="text"
                    name="pastSurgeries"
                    defaultValue={patientModal.data?.pastSurgeries || ''}
                    placeholder="استئصال زائدة، فتق"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">أدوية مستمرة للمريض</label>
                  <input
                    type="text"
                    name="currentMeds"
                    defaultValue={patientModal.data?.currentMeds || ''}
                    placeholder="الأسبرين، منظم سكر"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">التاريخ العائلي المرضي</label>
                  <input
                    type="text"
                    name="familyHistory"
                    defaultValue={patientModal.data?.familyHistory || ''}
                    placeholder="أمراض قلب أو سرطان عائلي"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 font-bold">ملاحظات إدارية أولية</label>
                <textarea
                  name="notes"
                  rows="3"
                  defaultValue={patientModal.data?.notes || ''}
                  placeholder="ملاحظات العيادة العامة..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none resize-none"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPatientModal({ open: false, mode: 'add', data: null })}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-tajawal font-bold text-xs py-2 px-5 rounded-xl transition-all"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-teal-500 hover:bg-teal-600 text-slate-950 font-tajawal font-bold text-xs py-2 px-5 rounded-xl transition-all"
                >
                  حفظ البيانات
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Appointment Add/Edit Modal */}
      {appointmentModal.open && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-teal-500/20 animate-fade-in overflow-hidden">
            <div className="bg-[#0a201e] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-tajawal font-bold text-sm">
                {appointmentModal.mode === 'add' ? 'حجز وجدولة موعد مراجع جديد' : 'تعديل بيانات وتوقيت الموعد'}
              </h3>
              <button
                onClick={() => setAppointmentModal({ open: false, mode: 'add', data: null })}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAppointment} className="p-6 space-y-4 text-right">
              
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 font-bold">اختيار المراجع المسجل *</label>
                <select
                  name="patientId"
                  required
                  defaultValue={appointmentModal.data?.patientId || ''}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                >
                  <option value="" disabled>اختر مراجعاً...</option>
                  {patients.map(p => (
                    <option key={p.id} value={p.id}>{p.name} ({p.phone})</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 font-bold">الطبيب المعالج *</label>
                <select
                  name="doctorId"
                  required
                  defaultValue={appointmentModal.data?.doctorId || ''}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                >
                  <option value="" disabled>اختر الطبيب المختص...</option>
                  {doctors.map(d => (
                    <option key={d.id} value={d.id}>{d.name} - {d.specialty}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1 col-span-2">
                  <label className="text-[10px] text-slate-400 font-bold">تاريخ الزيارة *</label>
                  <input
                    type="date"
                    name="date"
                    required
                    defaultValue={appointmentModal.data?.date || currentSystemDate}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">وقت الموعد *</label>
                  <input
                    type="time"
                    name="time"
                    required
                    defaultValue={appointmentModal.data?.time || '10:00'}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none text-left font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">نوع الموعد والجدولة *</label>
                  <select
                    name="type"
                    required
                    defaultValue={appointmentModal.data?.type || 'كشفية'}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                  >
                    <option value="كشفية">كشفية استشارية</option>
                    <option value="متابعة">مراجعة واستشارة متابعة</option>
                    <option value="طارئة">حالة مستعجلة / طارئة</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">حالة الموعد</label>
                  <select
                    name="status"
                    defaultValue={appointmentModal.data?.status || 'مؤكد'}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                  >
                    <option value="مؤكد">مؤكد</option>
                    <option value="منتظر">منتظر (في العيادة)</option>
                    <option value="مكتمل">مكتمل</option>
                    <option value="ملغي">ملغي</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 font-bold">سبب الزيارة أو الأعراض</label>
                <input
                  type="text"
                  name="reason"
                  required
                  defaultValue={appointmentModal.data?.reason || ''}
                  placeholder="مثال: فحص دوري، مغص، ألم بالصدر"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAppointmentModal({ open: false, mode: 'add', data: null })}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-tajawal font-bold text-xs py-2 px-5 rounded-xl transition-all"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-teal-500 hover:bg-teal-600 text-slate-950 font-tajawal font-bold text-xs py-2 px-5 rounded-xl transition-all"
                >
                  جدولة الموعد
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Medical Record Addition Modal */}
      {recordModal.open && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-xl shadow-2xl border border-teal-500/20 animate-fade-in overflow-hidden">
            <div className="bg-[#0a201e] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-tajawal font-bold text-sm">تسجيل تشخيص وزيارة مريض جديدة</h3>
              <button
                onClick={() => setRecordModal({ open: false, data: null })}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRecord} className="p-6 space-y-4 text-right">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">المراجع المحول *</label>
                  <select
                    name="patientId"
                    disabled={selectedPatientId !== null}
                    required={selectedPatientId === null}
                    defaultValue={selectedPatientId || ''}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                  >
                    <option value="" disabled>اختر المراجع...</option>
                    {patients.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">الطبيب الفاحص *</label>
                  <select
                    name="doctorId"
                    required
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                  >
                    <option value="" disabled selected>اختر الطبيب المعالج...</option>
                    {doctors.map(d => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">ضغط الدم (BP)</label>
                  <input
                    type="text"
                    name="bp"
                    defaultValue="120/80"
                    placeholder="120/80"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none text-left font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">نبضات القلب (HR)</label>
                  <input
                    type="text"
                    name="hr"
                    defaultValue="75"
                    placeholder="75"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none text-left font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">درجة الحرارة (Temp)</label>
                  <input
                    type="text"
                    name="temp"
                    defaultValue="37.0"
                    placeholder="37.0"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none text-left font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">التشخيص الطبي الأولي *</label>
                  <input
                    type="text"
                    name="diagnosis"
                    required
                    placeholder="مثال: التهاب الشعب الهوائية"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">تاريخ الزيارة</label>
                  <input
                    type="date"
                    name="date"
                    required
                    defaultValue={currentSystemDate}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 font-bold">التفاصيل والوصف السريري</label>
                <textarea
                  name="notes"
                  required
                  rows="4"
                  placeholder="تفاصيل الفحص، الشكاوى والأعراض، التوصيات الطبية والملاحظات العلاجية..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none resize-none"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRecordModal({ open: false, data: null })}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-tajawal font-bold text-xs py-2 px-5 rounded-xl transition-all"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-teal-500 hover:bg-teal-600 text-slate-950 font-tajawal font-bold text-xs py-2 px-5 rounded-xl transition-all"
                >
                  حفظ في السجل الطبي
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. Prescription Wizard Creator Modal */}
      {prescriptionWizard.open && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-teal-500/20 animate-fade-in">
            <div className="bg-[#0a201e] text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
              <h3 className="font-tajawal font-bold text-sm">إنشاء وصرف وصفة طبية إلكترونية</h3>
              <button
                onClick={() => setPrescriptionWizard({ open: false, data: null })}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePrescription} className="p-6 space-y-4 text-right flex-1 overflow-y-auto">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">اختر المراجع *</label>
                  <select
                    value={wizPatientId}
                    onChange={(e) => setWizPatientId(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                  >
                    <option value="">حدد المراجع المستهدف...</option>
                    {patients.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">الطبيب المعالج / الكاتب *</label>
                  <select
                    value={wizDoctorId}
                    onChange={(e) => setWizDoctorId(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                  >
                    <option value="">حدد الطبيب الكاتب للوصفة...</option>
                    {doctors.map(d => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Dynamic drug rows builder */}
              <div className="space-y-3 pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-900 border-r-2 border-teal-500 pr-1.5">الأدوية والجرعات المطلوبة:</label>
                  <button
                    type="button"
                    onClick={handleAddWizMedRow}
                    className="text-[10px] bg-slate-105 hover:bg-slate-200 text-slate-800 font-bold py-1 px-3 rounded-lg flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> إضافة دواء للوصفة
                  </button>
                </div>

                <div className="space-y-2.5 max-h-[220px] overflow-y-auto">
                  {wizMeds.map((med, idx) => (
                    <div key={idx} className="flex flex-col sm:flex-row items-center gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200/50">
                      <div className="w-full sm:w-2/5 space-y-1">
                        <select
                          value={med.name}
                          onChange={(e) => handleWizMedChange(idx, 'name', e.target.value)}
                          required
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                        >
                          <option value="">اختر الدواء من الصيدلية...</option>
                          {inventory.map(m => (
                            <option key={m.id} value={m.name}>{m.name} ({m.quantity} متوفر)</option>
                          ))}
                        </select>
                      </div>

                      <input
                        type="text"
                        placeholder="الجرعة (حبة واحدة)"
                        value={med.dose}
                        onChange={(e) => handleWizMedChange(idx, 'dose', e.target.value)}
                        required
                        className="w-full sm:w-1/5 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                      />

                      <input
                        type="text"
                        placeholder="التكرار (مثال: مرتين)"
                        value={med.freq}
                        onChange={(e) => handleWizMedChange(idx, 'freq', e.target.value)}
                        required
                        className="w-full sm:w-1/5 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                      />

                      <input
                        type="text"
                        placeholder="المدة (مثال: أسبوع)"
                        value={med.duration}
                        onChange={(e) => handleWizMedChange(idx, 'duration', e.target.value)}
                        required
                        className="w-full sm:w-1/5 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                      />

                      <button
                        type="button"
                        onClick={() => handleRemoveWizMedRow(idx)}
                        disabled={wizMeds.length === 1}
                        className="text-slate-400 hover:text-rose-600 disabled:opacity-30 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 font-bold">توجيهات صيدلانية خاصة للمراجع</label>
                <input
                  type="text"
                  value={wizNotes}
                  onChange={(e) => setWizNotes(e.target.value)}
                  placeholder="مثال: يرجى التوقف عن تناول الدواء عند ظهور طفح جلدي..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2 bg-slate-50 p-4 -mx-6 -mb-6">
                <button
                  type="button"
                  onClick={() => setPrescriptionWizard({ open: false, data: null })}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-tajawal font-bold text-xs py-2 px-5 rounded-xl transition-all"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-teal-500 hover:bg-teal-600 text-slate-950 font-tajawal font-bold text-xs py-2 px-5 rounded-xl transition-all shadow"
                >
                  حفظ وإصدار الوصفة
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* 5. Invoicing Wizard Modal */}
      {invoiceWizard.open && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-teal-500/20 animate-fade-in">
            
            <div className="bg-[#0a201e] text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
              <h3 className="font-tajawal font-bold text-sm">إصدار وفواتير مجمع شِفاء الطبي</h3>
              <button
                onClick={() => setInvoiceWizard({ open: false, apptData: null })}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveInvoice} className="p-6 space-y-4 text-right flex-1 overflow-y-auto">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">المراجع المستهدف بالفاتورة *</label>
                  <select
                    value={invPatientId}
                    onChange={(e) => setInvPatientId(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                  >
                    <option value="">اختر مراجعاً...</option>
                    {patients.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">الطبيب المعالج *</label>
                  <select
                    value={invDoctorId}
                    onChange={(e) => setInvDoctorId(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                  >
                    <option value="">اختر طبيباً...</option>
                    {doctors.map(d => (
                      <option key={d.id} value={d.id}>{d.name} - {d.specialty}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Dynamic Service items */}
              <div className="space-y-3 pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-900 border-r-2 border-teal-500 pr-1.5">الخدمات الطبية والفحوصات المقدمة:</label>
                  <button
                    type="button"
                    onClick={handleAddInvoiceItemRow}
                    className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold py-1 px-3 rounded-lg flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> إضافة خدمة للفاتورة
                  </button>
                </div>

                <div className="space-y-2">
                  {invItems.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200/50">
                      <div className="w-2/3">
                        <select
                          value={services.find(s => s.name === item.name)?.id || ''}
                          onChange={(e) => handleInvoiceItemChange(idx, e.target.value)}
                          required
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                        >
                          <option value="">اختر خدمة من القائمة...</option>
                          {services.map(s => (
                            <option key={s.id} value={s.id}>{s.name} ({s.price.toLocaleString('ar-IQ')} د.ع)</option>
                          ))}
                        </select>
                      </div>

                      <div className="w-1/3 text-left pl-2">
                        <span className="font-mono text-xs font-bold text-slate-800">
                          {(item.price || 0).toLocaleString('ar-IQ')} د.ع
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveInvoiceItemRow(idx)}
                        disabled={invItems.length === 1}
                        className="text-slate-400 hover:text-rose-600 disabled:opacity-30 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Discount / Taxes */}
              <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-3">
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">الخصم المالي المباشر (د.ع)</label>
                  <input
                    type="number"
                    value={invDiscount}
                    onChange={(e) => setInvDiscount(e.target.value)}
                    placeholder="خصم بالدينار"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">الضرائب أو الرسوم المضافة (د.ع)</label>
                  <input
                    type="number"
                    value={invTax}
                    onChange={(e) => setInvTax(e.target.value)}
                    placeholder="رسوم مضافة"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none font-mono"
                  />
                </div>
              </div>

              {/* Immediate Payment check */}
              <div className="grid grid-cols-2 gap-4 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">الحالة المالية للتسديد الفوري *</label>
                  <select
                    value={invAutoPay}
                    onChange={(e) => setInvAutoPay(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                  >
                    <option value="unpaid">آجل (غير مسددة)</option>
                    <option value="paid">مسددة بالكامل فوري</option>
                    <option value="partial">دفعة جزئية أولى</option>
                  </select>
                </div>
                {invAutoPay === 'partial' && (
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 font-bold">المبلغ المستلم باليد حالياً (د.ع)</label>
                    <input
                      type="number"
                      value={invPartialAmt}
                      onChange={(e) => setInvPartialAmt(e.target.value)}
                      placeholder="دفعة جزئية"
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-mono"
                    />
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2 bg-slate-50 p-4 -mx-6 -mb-6">
                <button
                  type="button"
                  onClick={() => setInvoiceWizard({ open: false, apptData: null })}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-tajawal font-bold text-xs py-2 px-5 rounded-xl transition-all"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-teal-50 hover:bg-teal-600 text-slate-950 font-tajawal font-bold text-xs py-2 px-5 rounded-xl transition-all shadow"
                >
                  إصدار وحفظ الفاتورة
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* 6. Payment Register Modal */}
      {paymentModal.open && paymentModal.invoiceData && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl border border-teal-500/20 animate-fade-in overflow-hidden">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-tajawal font-bold text-sm">تسجيل دفعة إيراد للفاتورة #{paymentModal.invoiceData.id}</h3>
              <button
                onClick={() => setPaymentModal({ open: false, invoiceData: null })}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRegisterPayment} className="p-6 space-y-4 text-right">
              
              <div className="space-y-1.5 bg-slate-50 p-3 rounded-lg text-xs text-slate-650 border">
                <p>صافي الفاتورة: <strong>{paymentModal.invoiceData.net.toLocaleString('ar-IQ')} د.ع</strong></p>
                <p>المبلغ المقبوض سابقاً: <strong className="text-emerald-600">{paymentModal.invoiceData.paidAmount.toLocaleString('ar-IQ')} د.ع</strong></p>
                <p>المتبقي بالذمة: <strong className="text-rose-600">{(paymentModal.invoiceData.net - paymentModal.invoiceData.paidAmount).toLocaleString('ar-IQ')} د.ع</strong></p>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 font-bold">مبلغ الدفعة الحالي (د.ع) *</label>
                <input
                  type="number"
                  name="amount"
                  max={paymentModal.invoiceData.net - paymentModal.invoiceData.paidAmount}
                  required
                  placeholder="المبلغ المدفوع بالدينار"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 font-bold">طريقة الاستلام *</label>
                <select
                  name="method"
                  required
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  <option value="نقدي">نقدي (كاش)</option>
                  <option value="بطاقة">بطاقة دفع إلكتروني (كي كارد / فيزا)</option>
                  <option value="تحويل">تحويل مالي محلي (زين كاش / مصرفي)</option>
                </select>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentModal({ open: false, invoiceData: null })}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-tajawal font-bold text-xs py-2 px-5 rounded-xl"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-teal-500 hover:bg-teal-600 text-slate-950 font-tajawal font-bold text-xs py-2 px-5 rounded-xl shadow"
                >
                  تأكيد وقبض الدفعة
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* 7. Expense Modal */}
      {expenseModal.open && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl border border-teal-500/20 animate-fade-in overflow-hidden">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-tajawal font-bold text-sm">تسجيل قيد مصروفات إداري</h3>
              <button
                onClick={() => setExpenseModal({ open: false, mode: 'add', data: null })}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveExpense} className="p-6 space-y-4 text-right">
              
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 font-bold">تصنيف المصروف *</label>
                <select
                  name="category"
                  required
                  defaultValue={expenseModal.data?.category || 'رواتب'}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                >
                  <option value="رواتب">رواتب ومكافآت الموظفين</option>
                  <option value="إيجار">إيجار مقر مجمع العيادات</option>
                  <option value="أدوية ومستلزمات">مشتريات أدوية ومستلزمات طبية</option>
                  <option value="صيانة">صيانة أجهزة طبية ومعدات</option>
                  <option value="خدمات">فواتير وخدمات عامة (ماء، كهرباء)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 font-bold">الوصف والتفاصيل *</label>
                <input
                  type="text"
                  name="name"
                  required
                  defaultValue={expenseModal.data?.name || ''}
                  placeholder="مثال: فاتورة صيانة مولدة الكهرباء"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">المبلغ المصروف *</label>
                  <input
                    type="number"
                    name="amount"
                    required
                    defaultValue={expenseModal.data?.amount || ''}
                    placeholder="التكلفة بالدينار"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">تاريخ الصرف</label>
                  <input
                    type="date"
                    name="date"
                    required
                    defaultValue={expenseModal.data?.date || currentSystemDate}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none font-mono"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setExpenseModal({ open: false, mode: 'add', data: null })}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-tajawal font-bold text-xs py-2 px-5 rounded-xl"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-teal-500 hover:bg-teal-600 text-slate-950 font-tajawal font-bold text-xs py-2 px-5 rounded-xl shadow"
                >
                  تسجيل المصروف
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* 8. Service Price List Modal */}
      {serviceModal.open && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl border border-teal-500/20 animate-fade-in overflow-hidden">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-tajawal font-bold text-sm">
                {serviceModal.mode === 'add' ? 'إدخال خدمة طبية جديدة للتسعيرة' : 'تعديل سعر خدمة'}
              </h3>
              <button
                onClick={() => setServiceModal({ open: false, mode: 'add', data: null })}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveService} className="p-6 space-y-4 text-right">
              
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 font-bold">اسم الخدمة أو الإجراء *</label>
                <input
                  type="text"
                  name="name"
                  required
                  defaultValue={serviceModal.data?.name || ''}
                  placeholder="مثال: تحليل الدم الكلي CBC"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 font-bold">سعر الخدمة بالدينار العراقي *</label>
                <input
                  type="number"
                  name="price"
                  required
                  defaultValue={serviceModal.data?.price || ''}
                  placeholder="مثال: 15000"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none font-mono"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setServiceModal({ open: false, mode: 'add', data: null })}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-tajawal font-bold text-xs py-2 px-5 rounded-xl"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-teal-500 hover:bg-teal-600 text-slate-950 font-tajawal font-bold text-xs py-2 px-5 rounded-xl shadow"
                >
                  حفظ التعديل
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* 9. Pharmacy Drug Inventory Add/Edit Modal */}
      {medicineModal.open && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-teal-500/20 animate-fade-in overflow-hidden">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-tajawal font-bold text-sm">
                {medicineModal.mode === 'add' ? 'إدخال صنف دواء جديد للمستودع' : 'تحديث كمية دواء أو بياناته'}
              </h3>
              <button
                onClick={() => setMedicineModal({ open: false, mode: 'add', data: null })}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMedicine} className="p-6 space-y-4 text-right">
              
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 font-bold">اسم الدواء والتركيز *</label>
                <input
                  type="text"
                  name="name"
                  required
                  defaultValue={medicineModal.data?.name || ''}
                  placeholder="مثال: أسبرين 100 ملغ"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">الكمية المدخلة (علبة) *</label>
                  <input
                    type="number"
                    name="quantity"
                    required
                    defaultValue={medicineModal.data?.quantity || ''}
                    placeholder="الكمية"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">الحد الأدنى للأمان (التنبيه) *</label>
                  <input
                    type="number"
                    name="minQuantity"
                    required
                    defaultValue={medicineModal.data?.minQuantity || '10'}
                    placeholder="التنبيه عند..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">تاريخ انتهاء الصلاحية *</label>
                  <input
                    type="date"
                    name="expiryDate"
                    required
                    defaultValue={medicineModal.data?.expiryDate || ''}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">السعر الافتراضي للعلبة (د.ع) *</label>
                  <input
                    type="number"
                    name="price"
                    required
                    defaultValue={medicineModal.data?.price || ''}
                    placeholder="السعر بالدينار"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none text-left font-mono"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMedicineModal({ open: false, mode: 'add', data: null })}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-tajawal font-bold text-xs py-2 px-5 rounded-xl"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-teal-500 hover:bg-teal-600 text-slate-950 font-tajawal font-bold text-xs py-2 px-5 rounded-xl shadow"
                >
                  حفظ الصنف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 9.5. Add/Edit Doctor Modal */}
      {doctorModal.open && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl border border-teal-500/20 animate-fade-in overflow-hidden max-h-[90vh] flex flex-col">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between shrink-0">
              <h3 className="font-tajawal font-bold text-sm">
                {doctorModal.mode === 'edit' ? `تعديل بيانات الطبيب: ${doctorModal.data?.name}` : 'تسجيل وإعداد طبيب جديد'}
              </h3>
              <button
                onClick={() => setDoctorModal({ open: false, mode: 'add', data: null })}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDoctor} className="p-6 space-y-4 text-right overflow-y-auto flex-1 font-tajawal">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">الاسم الكامل للطبيب *</label>
                  <input
                    type="text"
                    name="name"
                    required
                    defaultValue={doctorModal.mode === 'edit' ? doctorModal.data?.name : ''}
                    placeholder="مثال: د. علي العتيبي"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none text-right"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">التخصص الطبي *</label>
                  <input
                    type="text"
                    name="specialty"
                    required
                    defaultValue={doctorModal.mode === 'edit' ? doctorModal.data?.specialty : ''}
                    placeholder="مثال: طب وجراحة العيون"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none text-right"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">رقم الهاتف *</label>
                  <input
                    type="tel"
                    name="phone"
                    required
                    defaultValue={doctorModal.mode === 'edit' ? doctorModal.data?.phone : ''}
                    placeholder="مثال: 07701234567"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none text-left"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">البريد الإلكتروني *</label>
                  <input
                    type="email"
                    name="email"
                    required
                    defaultValue={doctorModal.mode === 'edit' ? doctorModal.data?.email : ''}
                    placeholder="مثال: ali@clinic.com"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none text-left"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">نسبة الطبيب من العوائد (%) *</label>
                  <input
                    type="number"
                    name="shareRate"
                    required
                    min="0"
                    max="100"
                    defaultValue={doctorModal.mode === 'edit' ? doctorModal.data?.shareRate : '50'}
                    placeholder="نسبة العمولة المئوية"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none text-right"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">ساعات الدوام اليومي</label>
                  <input
                    type="text"
                    name="hours"
                    defaultValue={doctorModal.mode === 'edit' ? (doctorModal.data?.schedule?.hours || '09:00 - 15:00') : '09:00 - 15:00'}
                    placeholder="مثال: 09:00 - 15:00"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none text-left"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">فرع الدوام *</label>
                  <select
                    name="branchId"
                    defaultValue={doctorModal.mode === 'edit' ? doctorModal.data?.branchId : 'b1000000-0000-0000-0000-000000000001'}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none font-tajawal text-right"
                  >
                    <option value="b1000000-0000-0000-0000-000000000001">فرع بغداد الرئيسي</option>
                    <option value="b1000000-0000-0000-0000-000000000002">فرع البصرة التخصصي</option>
                    <option value="b1000000-0000-0000-0000-000000000003">فرع أربيل الطبي</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">حالة الحساب</label>
                  <select
                    name="status"
                    defaultValue={doctorModal.mode === 'edit' ? doctorModal.data?.status : 'نشط'}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none font-tajawal text-right"
                  >
                    <option value="نشط">نشط</option>
                    <option value="موقوف">موقوف/مجمد</option>
                  </select>
                </div>
              </div>

              {/* Working Days Checkboxes */}
              <div className="space-y-1.5 pt-2">
                <label className="text-[10px] text-slate-400 font-bold block">أيام العمل الأسبوعية</label>
                <div className="grid grid-cols-4 gap-2 text-right">
                  {['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'].map(day => {
                    const isChecked = doctorModal.mode === 'edit' && (doctorModal.data?.workingDays || []).includes(day);
                    return (
                      <label key={day} className="flex items-center gap-2 bg-slate-50 border border-slate-100 p-2 rounded-lg cursor-pointer hover:bg-slate-100/50">
                        <input
                          type="checkbox"
                          name={`day_${day}`}
                          defaultChecked={isChecked}
                          className="accent-teal-500"
                        />
                        <span className="text-[10px] font-tajawal">{day}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Optional: User account creation during Doctor Registration */}
              {doctorModal.mode === 'add' && (
                <div className="bg-teal-50/50 border border-teal-100/50 rounded-2xl p-4 space-y-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      name="createUserAccount"
                      value="true"
                      className="accent-teal-500"
                      onChange={(e) => {
                        const panel = document.getElementById('doctor-account-panel');
                        if (panel) panel.style.display = e.target.checked ? 'grid' : 'none';
                      }}
                    />
                    <span className="text-[11px] font-tajawal font-bold text-teal-800">إنشاء حساب مستخدم دخول لهذا الطبيب مباشرة</span>
                  </label>
                  <div id="doctor-account-panel" className="grid grid-cols-2 gap-4" style={{ display: 'none' }}>
                    <div className="space-y-1">
                      <label className="text-[10px] text-teal-700 font-bold">اسم المستخدم (Username) *</label>
                      <input
                        type="text"
                        name="username"
                        placeholder="مثال: dr_ali"
                        className="w-full px-3 py-2 bg-white border border-teal-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none text-left"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] text-teal-700 font-bold">كلمة المرور (Password) *</label>
                      <input
                        type="password"
                        name="password"
                        placeholder="أدخل كلمة مرور قوية"
                        className="w-full px-3 py-2 bg-white border border-teal-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none text-left"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100 shrink-0">
                <button
                  type="button"
                  onClick={() => setDoctorModal({ open: false, mode: 'add', data: null })}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-500 text-xs font-bold font-tajawal hover:bg-slate-50 transition-all cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2 bg-teal-500 hover:bg-teal-400 disabled:bg-slate-300 text-slate-950 font-tajawal font-bold text-xs rounded-xl shadow-lg transition-all flex items-center gap-2 cursor-pointer"
                >
                  <span>{isSaving ? 'جاري الحفظ...' : 'حفظ البيانات'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 10. Add User Modal */}
      {userModal.open && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-teal-500/20 animate-fade-in overflow-hidden">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-tajawal font-bold text-sm">إضافة مستخدم جديد للنظام</h3>
              <button
                onClick={() => {
                  setUserModal({ open: false, mode: 'add', data: null });
                  setPermMatrixUserDoctorBinding('');
                }}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="p-6 space-y-4 text-right">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">الاسم الكامل *</label>
                  <input
                    type="text"
                    name="name"
                    required
                    placeholder="مثال: أحمد الفارسي"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none font-tajawal text-right"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">اسم المستخدم (بالإنجليزي) *</label>
                  <input
                    type="text"
                    name="username"
                    required
                    placeholder="مثال: ahmad"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none text-left font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">كلمة المرور المؤقتة *</label>
                  <input
                    type="password"
                    name="password"
                    required
                    placeholder="كلمة المرور"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none text-left font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold">الدور الافتراضي *</label>
                  <select
                    name="role"
                    required
                    onChange={(e) => setPermMatrixUserDoctorBinding(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none font-tajawal cursor-pointer"
                  >
                    <option value="reception">موظف استقبال</option>
                    <option value="doctor">طبيب معالج</option>
                    <option value="pharmacy">صيدلي</option>
                    <option value="laboratory">مخبري (مختبر)</option>
                    {currentUser.role === 'super_admin' && (
                      <option value="branch_admin">مدير فرع</option>
                    )}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {currentUser.branch === 'الكل' ? (
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 font-bold">الفرع *</label>
                    <select
                      name="branch"
                      required
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none font-tajawal cursor-pointer"
                    >
                      <option value="بغداد">فرع بغداد</option>
                      <option value="البصرة">فرع البصرة</option>
                      <option value="أربيل">فرع أربيل</option>
                    </select>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 font-bold">الفرع</label>
                    <input
                      type="text"
                      disabled
                      value={currentUser.branch}
                      className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-500 font-tajawal"
                    />
                  </div>
                )}

                {permMatrixUserDoctorBinding === 'doctor' && (
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 font-bold">ربط بملف طبيب موجود *</label>
                    <select
                      name="doctorId"
                      required
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none font-tajawal cursor-pointer"
                    >
                      <option value="">-- اختر طبيباً من القائمة --</option>
                      {doctors
                        .filter(d => currentUser.branch === 'الكل' || d.branch === currentUser.branch)
                        .map(d => (
                          <option key={d.id} value={d.id}>{d.name} ({d.specialty})</option>
                        ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setUserModal({ open: false, mode: 'add', data: null });
                    setPermMatrixUserDoctorBinding('');
                  }}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-tajawal font-bold text-xs py-2 px-5 rounded-xl cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-teal-500 hover:bg-teal-600 text-slate-950 font-tajawal font-bold text-xs py-2 px-5 rounded-xl shadow cursor-pointer"
                >
                  إنشاء الحساب وقالب الصلاحيات
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 11. Custom Permissions Matrix Override Editor Modal */}
      {selectedUserForPermissions && tempPermissions && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto font-ibm text-slate-800 antialiased">
          <div className="bg-white rounded-3xl w-full max-w-4xl shadow-2xl border border-teal-500/20 animate-fade-in overflow-hidden my-8 max-h-[90vh] flex flex-col">
            
            {/* Header */}
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between shrink-0">
              <div>
                <h3 className="font-tajawal font-bold text-sm">
                  مصفوفة صلاحيات حساب الموظف: <span className="text-teal-400">{selectedUserForPermissions.name}</span>
                </h3>
                <p className="text-[10px] text-slate-400 font-tajawal">
                  الدور: {selectedUserForPermissions.role === 'super_admin' ? 'مدير عام' : selectedUserForPermissions.role === 'branch_admin' ? 'مدير فرع' : 'موظف'} | الفرع: {selectedUserForPermissions.branch}
                </p>
              </div>
              <button
                onClick={() => setSelectedUserForPermissions(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content Body */}
            <div className="p-6 overflow-y-auto flex-1 space-y-6 text-right">
              {/* Doctor overrides section */}
              {selectedUserForPermissions.role === 'doctor' && (
                <div className="bg-teal-50/50 rounded-2xl p-4 border border-teal-105 space-y-3 bg-teal-50 border-teal-200">
                  <h4 className="font-tajawal font-bold text-xs text-teal-800 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-teal-600" />
                    <span>صلاحيات وتوسيع نطاقات استعراض ملفات المرضى للأطباء:</span>
                  </h4>
                  <p className="text-[10px] text-slate-500 font-tajawal">
                    بشكل افتراضي، يرى الطبيب فقط مرضاه الذين يملكون مواعيد أو سجلات طبية معه. يمكنك تفعيل الصلاحيات التالية لتوسيع نطاقه:
                  </p>
                  <div className="flex flex-col sm:flex-row gap-4 pt-1">
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer font-tajawal">
                      <input
                        type="checkbox"
                        checked={tempDoctorBranchOverride}
                        onChange={(e) => setTempDoctorBranchOverride(e.target.checked)}
                        className="rounded text-teal-600 focus:ring-teal-500/20 w-4 h-4 border-slate-350 cursor-pointer"
                      />
                      <span>الاطلاع على جميع مرضى الفرع (د. خالد، أطباء مناوبين، إلخ)</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer font-tajawal">
                      <input
                        type="checkbox"
                        checked={tempDoctorClinicOverride}
                        onChange={(e) => setTempDoctorClinicOverride(e.target.checked)}
                        className="rounded text-teal-600 focus:ring-teal-500/20 w-4 h-4 border-slate-350 cursor-pointer"
                      />
                      <span>الاطلاع على مرضى العيادات بكافة الفروع (الكل)</span>
                    </label>
                  </div>
                </div>
              )}

              {/* Quick Actions Panel */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                <div className="space-y-0.5">
                  <h5 className="font-tajawal font-bold text-xs text-slate-700">تطبيق سريع وتعديل جماعي:</h5>
                  <p className="text-[9px] text-slate-400 font-tajawal">تحكم بجميع صلاحيات الجدول بنقرة واحدة</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      if (window.confirm('هل تريد إعادة تعيين الصلاحيات لقالب الدور الافتراضي؟')) {
                        const defaultPerms = ROLE_TEMPLATES[selectedUserForPermissions.role] || {};
                        setTempPermissions(JSON.parse(JSON.stringify(defaultPerms)));
                      }
                    }}
                    className="bg-white hover:bg-slate-100 text-slate-750 border border-slate-200 px-3 py-1.5 rounded-lg text-[10px] font-tajawal transition-colors cursor-pointer"
                  >
                    إعادة تعيين للدور الافتراضي
                  </button>
                  <button
                    onClick={() => {
                      const updated = { ...tempPermissions };
                      Object.keys(updated).forEach(k => {
                        updated[k] = { view: true, create: true, edit: true, delete: true };
                      });
                      setTempPermissions(updated);
                    }}
                    className="bg-teal-50 hover:bg-teal-100 text-teal-700 px-3 py-1.5 rounded-lg text-[10px] font-tajawal transition-colors cursor-pointer"
                  >
                    تفعيل جميع الصلاحيات
                  </button>
                  <button
                    onClick={() => {
                      const updated = { ...tempPermissions };
                      Object.keys(updated).forEach(k => {
                        updated[k] = { view: false, create: false, edit: false, delete: false };
                      });
                      setTempPermissions(updated);
                    }}
                    className="bg-rose-50 hover:bg-rose-100 text-rose-700 px-3 py-1.5 rounded-lg text-[10px] font-tajawal transition-colors cursor-pointer"
                  >
                    إلغاء جميع الصلاحيات
                  </button>
                </div>
              </div>

              {/* The Matrix Table */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                {/* Desktop View Table */}
                <div className="hidden sm:block overflow-x-auto">
                  <table className="w-full text-right border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#0b2b28] text-white font-tajawal font-semibold border-b border-slate-800">
                        <th className="p-3 text-right">القسم والنظام الفرعي</th>
                        <th className="p-3 text-center w-24">
                          <div className="flex flex-col items-center">
                            <span>استعراض</span>
                            <input
                              type="checkbox"
                              className="mt-1 w-3.5 h-3.5 rounded cursor-pointer"
                              onChange={(e) => {
                                const val = e.target.checked;
                                const updated = { ...tempPermissions };
                                Object.keys(updated).forEach(k => { updated[k].view = val; });
                                setTempPermissions(updated);
                              }}
                            />
                          </div>
                        </th>
                        <th className="p-3 text-center w-24">
                          <div className="flex flex-col items-center">
                            <span>إضافة</span>
                            <input
                              type="checkbox"
                              className="mt-1 w-3.5 h-3.5 rounded cursor-pointer"
                              onChange={(e) => {
                                const val = e.target.checked;
                                const updated = { ...tempPermissions };
                                Object.keys(updated).forEach(k => { updated[k].create = val; });
                                setTempPermissions(updated);
                              }}
                            />
                          </div>
                        </th>
                        <th className="p-3 text-center w-24">
                          <div className="flex flex-col items-center">
                            <span>تعديل</span>
                            <input
                              type="checkbox"
                              className="mt-1 w-3.5 h-3.5 rounded cursor-pointer"
                              onChange={(e) => {
                                const val = e.target.checked;
                                const updated = { ...tempPermissions };
                                Object.keys(updated).forEach(k => { updated[k].edit = val; });
                                setTempPermissions(updated);
                              }}
                            />
                          </div>
                        </th>
                        <th className="p-3 text-center w-24">
                          <div className="flex flex-col items-center">
                            <span>حذف</span>
                            <input
                              type="checkbox"
                              className="mt-1 w-3.5 h-3.5 rounded cursor-pointer"
                              onChange={(e) => {
                                const val = e.target.checked;
                                const updated = { ...tempPermissions };
                                Object.keys(updated).forEach(k => { updated[k].delete = val; });
                                setTempPermissions(updated);
                              }}
                            />
                          </div>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {Object.keys(tempPermissions).map((sectionKey) => (
                        <tr key={sectionKey} className="hover:bg-slate-50">
                          <td className="p-3 font-semibold text-slate-700">
                            {SECTION_LABELS[sectionKey] || sectionKey}
                          </td>
                          {['view', 'create', 'edit', 'delete'].map((action) => (
                            <td key={action} className="p-3 text-center">
                              <input
                                type="checkbox"
                                checked={tempPermissions[sectionKey]?.[action] || false}
                                onChange={(e) => {
                                  const val = e.target.checked;
                                  setTempPermissions({
                                    ...tempPermissions,
                                    [sectionKey]: {
                                      ...tempPermissions[sectionKey],
                                      [action]: val
                                    }
                                  });
                                }}
                                className="rounded text-teal-650 focus:ring-teal-500/20 w-4.5 h-4.5 border-slate-350 cursor-pointer"
                              />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Accordion cards list (small viewports) */}
                <div className="block sm:hidden divide-y divide-slate-100 bg-white">
                  {Object.keys(tempPermissions).map((sectionKey) => (
                    <div key={sectionKey} className="p-3.5 space-y-2">
                      <div className="font-bold text-slate-800 text-xs">{SECTION_LABELS[sectionKey] || sectionKey}</div>
                      <div className="grid grid-cols-4 gap-2">
                        {['view', 'create', 'edit', 'delete'].map((action) => {
                          const labels = { view: 'رؤية', create: 'إضافة', edit: 'تعديل', delete: 'حذف' };
                          return (
                            <label key={action} className="flex flex-col items-center justify-center p-2 border border-slate-100 rounded-lg bg-slate-50/50 cursor-pointer">
                              <span className="text-[9px] text-slate-400 mb-1">{labels[action]}</span>
                              <input
                                type="checkbox"
                                checked={tempPermissions[sectionKey]?.[action] || false}
                                onChange={(e) => {
                                  const val = e.target.checked;
                                  setTempPermissions({
                                    ...tempPermissions,
                                    [sectionKey]: {
                                      ...tempPermissions[sectionKey],
                                      [action]: val
                                    }
                                  });
                                }}
                                className="rounded text-teal-600 focus:ring-teal-500/20 w-4 h-4 border-slate-300 cursor-pointer"
                              />
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Audit trail list viewer per user */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3">
                <h4 className="font-tajawal font-bold text-xs text-slate-700">سجل التغييرات وتتبع التدقيق المالي للحساب (Audit Trail):</h4>
                <div className="max-h-40 overflow-y-auto space-y-2 pr-1">
                  {(!selectedUserForPermissions.auditTrail || selectedUserForPermissions.auditTrail.length === 0) ? (
                    <p className="text-[10px] text-slate-400 font-tajawal">لا يوجد سجل تاريخي مسجل لهذا المستخدم.</p>
                  ) : (
                    selectedUserForPermissions.auditTrail.map((log, idx) => (
                      <div key={idx} className="bg-white rounded-lg p-2.5 border border-slate-150 text-[10px] flex items-center justify-between gap-4 shadow-sm">
                        <div className="space-y-1">
                          <p className="font-semibold text-slate-800">{log.action}</p>
                          <p className="text-[9px] text-slate-400">بواسطة: <span className="font-bold">{log.performedBy}</span></p>
                        </div>
                        <span className="text-[9px] text-slate-500 font-mono shrink-0">{log.date}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-100 flex items-center justify-end gap-2 shrink-0 bg-slate-50 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setSelectedUserForPermissions(null)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-tajawal font-bold text-xs py-2 px-5 rounded-xl cursor-pointer"
              >
                إلغاء
              </button>
              <button
                onClick={() => {
                  const actor = currentUser.name;
                  const dateStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
                  setUsers(users.map(u => u.id === selectedUserForPermissions.id ? {
                    ...u,
                    permissions: tempPermissions,
                    seeAllBranchPatients: tempDoctorBranchOverride,
                    seeAllClinicPatients: tempDoctorClinicOverride,
                    auditTrail: [
                      ...u.auditTrail,
                      { date: dateStr, action: "تعديل مصفوفة الصلاحيات المخصصة واستثناءات الطبيب", performedBy: actor }
                    ]
                  } : u));
                  setSelectedUserForPermissions(null);
                  alert('تم حفظ وتعديل صلاحيات المستخدم وتوثيق العملية في سجل التدقيق بنجاح!');
                }}
                className="bg-teal-500 hover:bg-teal-650 hover:bg-teal-600 text-slate-950 font-tajawal font-bold text-xs py-2 px-5 rounded-xl shadow cursor-pointer"
              >
                حفظ مصفوفة الصلاحيات المخصصة
              </button>
            </div>

          </div>
        </div>
      )}

      {/* 12. Printable Prescription Card View (A4 layout overlay) */}
      {selectedPrescription && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white text-slate-950 rounded-2xl w-full max-w-lg shadow-2xl p-8 flex flex-col justify-between my-8 animate-fade-in relative">
            
            <button
              onClick={() => setSelectedPrescription(null)}
              className="absolute top-4 left-4 p-2 bg-slate-100 text-slate-600 hover:bg-slate-200 rounded-full transition-colors print:hidden"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-6 text-right">
              <div className="border-b-2 border-slate-900 pb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-tajawal font-bold text-lg text-slate-900">مجمع عيادات شِفاء الطبي</h2>
                  <p className="text-[10px] text-slate-500">العراق، بغداد، المنصور</p>
                  <p className="text-[10px] text-slate-500">هاتف الاستفسارات: 07701122334</p>
                </div>
                <div className="text-left font-tajawal text-[10px] text-slate-500">
                  <p>تاريخ الوصفة: <strong className="font-mono">{selectedPrescription.date}</strong></p>
                  <p>الرقم: <strong className="font-mono">#{selectedPrescription.id}</strong></p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div>
                  <p className="text-[9px] text-slate-400">اسم المريض:</p>
                  <p className="font-bold text-slate-900">{patients.find(p => p.id === selectedPrescription.patientId)?.name || 'مريض'}</p>
                  <p className="text-[9px] text-slate-400 mt-2">العمر / الجنس:</p>
                  <p className="font-semibold text-slate-700">
                    {patients.find(p => p.id === selectedPrescription.patientId)?.age} سنة / {patients.find(p => p.id === selectedPrescription.patientId)?.gender}
                  </p>
                </div>
                <div>
                  <p className="text-[9px] text-slate-400">الطبيب الموصي:</p>
                  <p className="font-bold text-slate-900">{doctors.find(d => d.id === selectedPrescription.doctorId)?.name || 'دكتور'}</p>
                  <p className="text-[9px] text-slate-400 mt-2">التخصص:</p>
                  <p className="font-semibold text-slate-700">
                    {doctors.find(d => d.id === selectedPrescription.doctorId)?.specialty}
                  </p>
                </div>
              </div>

              <div className="space-y-4 pt-2">
                <div className="flex items-center gap-2 font-tajawal font-black text-xl text-teal-800 border-b border-teal-800 pb-1.5">
                  <span>Rx</span>
                  <span className="text-xs text-slate-400 font-normal">(وصفة معتمدة الكترونياً)</span>
                </div>

                <div className="space-y-3">
                  {selectedPrescription.medications.map((m, idx) => (
                    <div key={idx} className="border-b border-slate-150 pb-2 flex items-start justify-between text-xs">
                      <div>
                        <p className="font-bold text-slate-900">{idx + 1}. {m.name}</p>
                        <p className="text-[10px] text-slate-500 mr-2.5 mt-0.5">ملاحظات: {m.dose} | {m.freq}</p>
                      </div>
                      <span className="font-mono text-slate-500 font-semibold">{m.duration}</span>
                    </div>
                  ))}
                </div>
              </div>

              {selectedPrescription.notes && (
                <div className="bg-amber-50 p-2.5 rounded-lg border border-amber-200 text-[10px] text-slate-650">
                  <strong>تعليمات الطبيب الإضافية:</strong>
                  <p className="mt-1 leading-relaxed">{selectedPrescription.notes}</p>
                </div>
              )}

              <div className="pt-10 flex items-center justify-between border-t border-slate-200 mt-6">
                <div>
                  <div className="w-24 h-10 border border-dashed border-slate-300 rounded flex items-center justify-center text-[10px] text-slate-400 italic font-mono">
                    رمز الاستجابة QR
                  </div>
                  <span className="text-[9px] text-slate-400 font-mono block mt-1">تشفير إلكتروني آمن للوصفة</span>
                </div>
                <div className="text-center font-tajawal text-xs space-y-1">
                  <p className="text-slate-400">ختم وتوقيع الطبيب</p>
                  <div className="h-8" />
                  <p className="font-bold text-slate-800">{doctors.find(d => d.id === selectedPrescription.doctorId)?.name}</p>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-slate-200 flex items-center justify-end gap-2 print:hidden">
              <button
                onClick={() => setSelectedPrescription(null)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-tajawal font-bold text-xs py-2 px-5 rounded-xl transition-all"
              >
                إغلاق
              </button>
              <button
                onClick={() => window.print()}
                className="bg-teal-500 hover:bg-teal-600 text-slate-950 font-tajawal font-bold text-xs py-2 px-5 rounded-xl flex items-center gap-2 transition-all shadow"
              >
                <Printer className="w-4 h-4" />
                <span>إرسال لآلة الطباعة</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* 11. Printable Invoice View (A4 layout overlay) */}
      {selectedInvoice && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white text-slate-950 rounded-2xl w-full max-w-xl shadow-2xl p-8 flex flex-col justify-between my-8 animate-fade-in relative">
            
            <button
              onClick={() => setSelectedInvoice(null)}
              className="absolute top-4 left-4 p-2 bg-slate-100 text-slate-600 hover:bg-slate-200 rounded-full transition-colors print:hidden"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-6 text-right">
              {/* header info */}
              <div className="border-b-2 border-slate-900 pb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-tajawal font-bold text-lg text-slate-900">مجمع عيادات شِفاء الطبي</h2>
                  <p className="text-[10px] text-slate-500">العراق، بغداد، المنصور</p>
                  <p className="text-[10px] text-slate-500">سجل محاسبة الإيرادات الختامية</p>
                </div>
                <div className="text-left font-tajawal text-[10px] text-slate-500">
                  <p>تاريخ الفاتورة: <strong className="font-mono">{selectedInvoice.date}</strong></p>
                  <p>الرقم الرقمي: <strong className="font-mono">#{selectedInvoice.id}</strong></p>
                </div>
              </div>

              {/* Patient/Doctor metadata */}
              <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div>
                  <p className="text-[9px] text-slate-400">العميل / المريض:</p>
                  <p className="font-bold text-slate-900">{patients.find(p => p.id === selectedInvoice.patientId)?.name || 'مريض'}</p>
                  <p className="text-[9px] text-slate-400 mt-1">الهاتف:</p>
                  <p className="font-semibold text-slate-700 dir-ltr text-right">{patients.find(p => p.id === selectedInvoice.patientId)?.phone}</p>
                </div>
                <div>
                  <p className="text-[9px] text-slate-400">الطبيب المعالج:</p>
                  <p className="font-bold text-slate-900">{doctors.find(d => d.id === selectedInvoice.doctorId)?.name || 'دكتور'}</p>
                  <p className="text-[9px] text-slate-400 mt-1">الحالة المالية للفاتورة:</p>
                  <p className="font-bold text-teal-850">{selectedInvoice.status}</p>
                </div>
              </div>

              {/* Items Table */}
              <div className="space-y-3 pt-2">
                <table className="w-full text-right text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-900 text-white font-tajawal">
                      <th className="p-2.5 rounded-r">الإجراء / الخدمة الطبية</th>
                      <th className="p-2.5 text-left rounded-l">سعر الخدمة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {selectedInvoice.items.map((item, idx) => (
                      <tr key={idx} className="font-mono">
                        <td className="p-2.5 font-ibm">{item.name}</td>
                        <td className="p-2.5 text-left font-bold text-slate-900">{item.price.toLocaleString('ar-IQ')} د.ع</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals Summary */}
              <div className="border-t border-slate-200 pt-3 space-y-1.5 text-xs">
                <div className="flex justify-between font-mono">
                  <span className="text-slate-500 font-ibm">المبلغ الإجمالي المبدئي:</span>
                  <span className="font-bold">{selectedInvoice.total.toLocaleString('ar-IQ')} د.ع</span>
                </div>
                <div className="flex justify-between font-mono text-rose-500">
                  <span className="font-ibm">الخصم الممنوح:</span>
                  <span className="font-bold">-{selectedInvoice.discount.toLocaleString('ar-IQ')} د.ع</span>
                </div>
                <div className="flex justify-between font-mono text-slate-700">
                  <span className="font-ibm">الضرائب المضافة:</span>
                  <span className="font-bold">+{selectedInvoice.tax.toLocaleString('ar-IQ')} د.ع</span>
                </div>
                <div className="flex justify-between font-mono text-base font-bold text-slate-900 border-t border-slate-300 pt-1.5">
                  <span className="font-ibm">المبلغ الصافي النهائي:</span>
                  <span>{selectedInvoice.net.toLocaleString('ar-IQ')} د.ع</span>
                </div>
                <div className="flex justify-between font-mono text-emerald-600 font-bold">
                  <span className="font-ibm">المبلغ المدفوع (المحصل):</span>
                  <span>{selectedInvoice.paidAmount.toLocaleString('ar-IQ')} د.ع</span>
                </div>
                <div className="flex justify-between font-mono text-rose-600 font-bold">
                  <span className="font-ibm">المتبقي بالذمة كديون:</span>
                  <span>{(selectedInvoice.net - selectedInvoice.paidAmount).toLocaleString('ar-IQ')} د.ع</span>
                </div>
              </div>

              {/* footer stamp */}
              <div className="pt-10 flex items-center justify-between border-t border-slate-200 mt-6">
                <div>
                  <div className="w-24 h-10 border border-dashed border-slate-300 rounded flex items-center justify-center text-[10px] text-slate-400 italic font-mono">
                    شفرة الفوترة الرقمية
                  </div>
                </div>
                <div className="text-center font-tajawal text-xs space-y-1">
                  <p className="text-slate-400">توقيع المستلم والختم المالي</p>
                  <div className="h-8" />
                  <p className="font-bold text-slate-800">مكتب الحسابات - العيادة</p>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-slate-200 flex items-center justify-end gap-2 print:hidden">
              <button
                onClick={() => setSelectedInvoice(null)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-tajawal font-bold text-xs py-2 px-5 rounded-xl"
              >
                إغلاق
              </button>
              <button
                onClick={() => window.print()}
                className="bg-teal-500 hover:bg-teal-600 text-slate-950 font-tajawal font-bold text-xs py-2 px-5 rounded-xl flex items-center gap-2 transition-all shadow"
              >
                <Printer className="w-4 h-4" />
                <span>طباعة السند</span>
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

export default App;
