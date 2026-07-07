import React, { useState, useMemo, useEffect } from 'react';
import {
  Activity,
  Users,
  CreditCard,
  TrendingUp,
  AlertCircle,
  Settings,
  Layers,
  Search,
  Plus,
  Lock,
  LogOut,
  Check,
  X,
  RefreshCw,
  Phone,
  Mail,
  Shield,
  Clock,
  Sliders,
  Bell,
  Sparkles,
  ChevronRight,
  Building,
  CheckCircle,
  HelpCircle,
  Send,
  Calendar,
  AlertTriangle,
  Download,
  Server,
  Cpu,
  Database,
  Radio,
  FileSpreadsheet,
  ArrowDownToLine,
  ArrowLeft,
  Eye,
  EyeOff,
  Copy,
  Edit3,
  Award,
  Hourglass
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell
} from 'recharts';

// --- LOCAL STORAGE KEYS FOR PLATFORM PROVIDER ---
const SA_KEYS = {
  tenants: 'sa_tenants:v3_advanced',
  payments: 'sa_payments:v3_advanced',
  tickets: 'sa_tickets:v3_advanced',
  broadcasts: 'sa_broadcasts:v3_advanced',
  activities: 'sa_activities:v3_advanced',
  session: 'sa_session_active_advanced'
};

// --- INITIAL MOCK DATA ---
const initialTenants = [
  {
    tenantId: "T101",
    name: "مستشفى الحياة التخصصي",
    owner: { name: "د. خالد الشمري", phone: "07709998881", email: "k.shammari@shifa.com" },
    password: "life1234",
    branchesCount: 3,
    usersCount: 15,
    patientsCount: 840,
    appointments30Days: 320,
    branchesLimit: 5,
    usersLimit: 20,
    subscription: {
      startDate: "2026-01-01",
      renewalDate: "2026-07-28",
      billingCycle: "monthly", // monthly / yearly / lifetime
      status: "active", // active / suspended / trial
      paymentStatus: "paid", // paid / due_soon / late
      amount: 150000
    }
  },
  {
    tenantId: "T102",
    name: "مركز النخبة لطب الأسنان",
    owner: { name: "د. سارة القحطاني", phone: "07808887772", email: "s.qahtani@shifa.com" },
    password: "dental88",
    branchesCount: 2,
    usersCount: 8,
    patientsCount: 420,
    appointments30Days: 190,
    branchesLimit: 3,
    usersLimit: 12,
    subscription: {
      startDate: "2025-10-15",
      renewalDate: "2027-10-15",
      billingCycle: "yearly",
      status: "active",
      paymentStatus: "paid",
      amount: 1500000
    }
  },
  {
    tenantId: "T103",
    name: "عيادات الأمل للأطفال",
    owner: { name: "د. محمد العتيبي", phone: "07907776663", email: "m.otaibi@shifa.com" },
    password: "kids5555",
    branchesCount: 1,
    usersCount: 4,
    patientsCount: 210,
    appointments30Days: 60,
    branchesLimit: 2,
    usersLimit: 8,
    subscription: {
      startDate: "2026-04-01",
      renewalDate: "2026-06-30", // Overdue / suspended
      billingCycle: "monthly",
      status: "suspended",
      paymentStatus: "late",
      amount: 150000
    }
  },
  {
    tenantId: "T104",
    name: "مجمع الشفاء الطبي",
    owner: { name: "د. أمل المطيري", phone: "07506665554", email: "a.mutairi@shifa.com" },
    password: "heal9999",
    branchesCount: 3,
    usersCount: 12,
    patientsCount: 680,
    appointments30Days: 240,
    branchesLimit: 4,
    usersLimit: 15,
    subscription: {
      startDate: "2026-02-08",
      renewalDate: "2026-07-08", // Renewing in 5 days
      billingCycle: "monthly",
      status: "active",
      paymentStatus: "due_soon",
      amount: 150000
    }
  },
  {
    tenantId: "T105",
    name: "عيادة ابن رشد للعيون",
    owner: { name: "د. علي الفياض", phone: "07702223334", email: "a.fayadh@shifa.com" },
    password: "eyes2026",
    branchesCount: 1,
    usersCount: 2,
    patientsCount: 95,
    appointments30Days: 45,
    branchesLimit: 2,
    usersLimit: 5,
    subscription: {
      startDate: "2026-06-20",
      renewalDate: "2026-07-20", // Trial ending
      billingCycle: "monthly",
      status: "trial",
      paymentStatus: "paid",
      amount: 0
    }
  },
  {
    tenantId: "T106",
    name: "مركز بغداد للعلاج الطبيعي",
    owner: { name: "أ. جعفر الهاشمي", phone: "07812345678", email: "j.hashimi@shifa.com" },
    password: "physio26",
    branchesCount: 0,
    usersCount: 0,
    patientsCount: 0,
    appointments30Days: 0,
    branchesLimit: 1,
    usersLimit: 5,
    subscription: {
      startDate: "2026-07-01",
      renewalDate: "2026-07-10", // Pending first activation
      billingCycle: "monthly",
      status: "trial",
      paymentStatus: "due_soon",
      amount: 150000
    }
  }
];

const initialPayments = [
  { id: "TX1001", tenantId: "T101", tenantName: "مستشفى الحياة التخصصي", date: "2026-06-28", amount: 150000, method: "زين كاش", status: "completed" },
  { id: "TX1002", tenantId: "T102", tenantName: "مركز النخبة لطب الأسنان", date: "2025-10-15", amount: 1500000, method: "تحويل بنكي", status: "completed" },
  { id: "TX1003", tenantId: "T104", tenantName: "مجمع الشفاء الطبي", date: "2026-06-08", amount: 150000, method: "زين كاش", status: "completed" },
  { id: "TX1004", tenantId: "T101", tenantName: "مستشفى الحياة التخصصي", date: "2026-05-28", amount: 150000, method: "نقدي", status: "completed" },
  { id: "TX1005", tenantId: "T103", tenantName: "عيادات الأمل للأطفال", date: "2026-05-01", amount: 150000, method: "تحويل بنكي", status: "completed" }
];

const initialTickets = [
  { id: "TK201", tenantId: "T101", tenantName: "مستشفى الحياة التخصصي", title: "بطء في تحميل شارت الأرباح في فرع بغداد", priority: "medium", status: "open", date: "2026-07-02" },
  { id: "TK202", tenantId: "T103", tenantName: "عيادات الأمل للأطفال", title: "استفسار بخصوص تجديد الاشتراك المعلق", priority: "high", status: "in_progress", date: "2026-07-01" },
  { id: "TK203", tenantId: "T104", tenantName: "مجمع الشفاء الطبي", title: "طلب إضافة حقل مخصص لملف التأمين الصحي", priority: "low", status: "resolved", date: "2026-06-25" }
];

const initialBroadcasts = [
  { id: "BC301", title: "صيانة مجدولة للمنصة", content: "تنبيه لكافة المستخدمين: سيتم إجراء صيانة دورية مجدولة لخوادم النظام يوم الجمعة القادم من الساعة 2 صباحاً وحتى 4 صباحاً بتوقيت بغداد.", date: "2026-06-29" },
  { id: "BC302", title: "إطلاق الميزات الجديدة", content: "يسرنا إبلاغكم بإضافة ميزة دمج الملفات الطبية المكررة للمراجعين وتسهيل الفوترة الجزئية لتبسيط العمل بالعيادة.", date: "2026-06-20" }
];

const initialActivities = [
  { id: 1, text: "تسجيل دخول مجمع الشفاء الطبي بنجاح", time: "منذ دقيقتين", type: "info" },
  { id: 2, text: "استلام دفعة اشتراك شهري 150,000 د.ع من مستشفى الحياة التخصصي", time: "منذ 15 دقيقة", type: "success" },
  { id: 3, text: "فتح تذكرة دعم فني جديدة من مركز النخبة لطب الأسنان", time: "منذ ساعة", type: "warning" },
  { id: 4, text: "تعليق حساب عيادات الأمل للأطفال تلقائياً لتأخر السداد", time: "منذ يومين", type: "danger" }
];

const changelog = [
  { version: "v2.5.0", date: "2026-06-20", title: "ميزات الـ SaaS والفوترة المحدثة", items: ["إضافة نظام التنبيه للمتأخرات المالية وتجديد الاشتراكات", "تحسين دمج الملفات المكررة الذكي", "عزل البيانات التشغيلية للعيادات 100% برمجياً"] },
  { version: "v2.4.1", date: "2026-05-15", title: "إصلاح وتحسين الأداء للتقارير والطباعة", items: ["تحديث محرك توليد الفواتير الطبية والوصفات", "تسريع استعلامات الرسوم البيانية لأرباح الفروع"] }
];

export default function SuperAdminApp() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [activeSection, setActiveSection] = useState('overview'); // overview, tenants, billing, analytics, support, settings
  
  // Data States
  const [tenants, setTenants] = useState([]);
  const [payments, setPayments] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [broadcasts, setBroadcasts] = useState([]);
  const [activities, setActivities] = useState([]);
  const [toasts, setToasts] = useState([]);

  // Modals / Detail Views
  const [selectedTenantId, setSelectedTenantId] = useState(null);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [onboardedTenantInfo, setOnboardedTenantInfo] = useState(null);
  const [manualPaymentOpen, setManualPaymentOpen] = useState(false);

  // Advanced features states
  const [showPassword, setShowPassword] = useState(false);
  const [customTrialDays, setCustomTrialDays] = useState(30);

  // Simulated server dynamic health states
  const [serverCpu, setServerCpu] = useState(12);
  const [serverMemory, setServerMemory] = useState(35.2);
  const [serverLatency, setServerLatency] = useState(21);
  const [serverChannels, setServerChannels] = useState(142);
  
  // Report export states
  const [exportingProgress, setExportingProgress] = useState(null);
  const [exportFileName, setExportFileName] = useState('');
  
  // Filtering and Searching
  const [tenantSearch, setTenantSearch] = useState('');
  const [tenantStatusFilter, setTenantStatusFilter] = useState('all');
  
  const [paymentSearch, setPaymentSearch] = useState('');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState('all');

  const [ticketStatusFilter, setTicketStatusFilter] = useState('all');

  // Handle Admin Login
  const handleLoginSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const username = formData.get('username')?.trim();
    const password = formData.get('password')?.trim();

    if (username === 'admin' && password === 'admin123') {
      setIsLoggedIn(true);
      localStorage.setItem(SA_KEYS.session, 'true');
      setLoginError('');
      triggerToast('مرحباً بك مجدداً في لوحة المزوّد!', 'success');
      logActivity("تسجيل دخول مسؤول المنصة الرئيسي للوحة التحكم", "info");
    } else {
      setLoginError('خطأ في اسم المستخدم أو كلمة المرور الخاصة بالمزوّد.');
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    localStorage.removeItem(SA_KEYS.session);
    triggerToast('تم تسجيل الخروج بنجاح.', 'info');
  };

  // Load Data on Mount
  useEffect(() => {
    const activeSession = localStorage.getItem(SA_KEYS.session);
    if (activeSession === 'true') {
      setIsLoggedIn(true);
    }

    const loadAllDataFromApi = async () => {
      try {
        const tenantsRes = await fetch('./api/tenants');
        if (tenantsRes.ok) {
          const data = await tenantsRes.json();
          setTenants(data);
        } else {
          const stored = localStorage.getItem(SA_KEYS.tenants);
          setTenants(stored ? JSON.parse(stored) : initialTenants);
        }

        const paymentsRes = await fetch('./api/payments');
        if (paymentsRes.ok) {
          const data = await paymentsRes.json();
          setPayments(data);
        } else {
          const stored = localStorage.getItem(SA_KEYS.payments);
          setPayments(stored ? JSON.parse(stored) : initialPayments);
        }

        const ticketsRes = await fetch('./api/tickets');
        if (ticketsRes.ok) {
          const data = await ticketsRes.json();
          setTickets(data);
        } else {
          const stored = localStorage.getItem(SA_KEYS.tickets);
          setTickets(stored ? JSON.parse(stored) : initialTickets);
        }

        const broadcastsRes = await fetch('./api/broadcasts');
        if (broadcastsRes.ok) {
          const data = await broadcastsRes.json();
          setBroadcasts(data);
        } else {
          const stored = localStorage.getItem(SA_KEYS.broadcasts);
          setBroadcasts(stored ? JSON.parse(stored) : initialBroadcasts);
        }

        const activitiesRes = await fetch('./api/activities');
        if (activitiesRes.ok) {
          const data = await activitiesRes.json();
          setActivities(data);
        } else {
          const stored = localStorage.getItem(SA_KEYS.activities);
          setActivities(stored ? JSON.parse(stored) : initialActivities);
        }
      } catch (e) {
        console.error("API loading failed, using local fallback", e);
        const storedTenants = localStorage.getItem(SA_KEYS.tenants);
        setTenants(storedTenants ? JSON.parse(storedTenants) : initialTenants);
        const storedPayments = localStorage.getItem(SA_KEYS.payments);
        setPayments(storedPayments ? JSON.parse(storedPayments) : initialPayments);
        const storedTickets = localStorage.getItem(SA_KEYS.tickets);
        setTickets(storedTickets ? JSON.parse(storedTickets) : initialTickets);
        const storedBroadcasts = localStorage.getItem(SA_KEYS.broadcasts);
        setBroadcasts(storedBroadcasts ? JSON.parse(storedBroadcasts) : initialBroadcasts);
        const storedActivities = localStorage.getItem(SA_KEYS.activities);
        setActivities(storedActivities ? JSON.parse(storedActivities) : initialActivities);
      }
    };

    loadAllDataFromApi();
  }, []);

  // Server health dynamic simulator
  useEffect(() => {
    const timer = setInterval(() => {
      setServerCpu(Math.floor(8 + Math.random() * 8));
      setServerMemory(parseFloat((34.8 + Math.random() * 1.5).toFixed(1)));
      setServerLatency(Math.floor(18 + Math.random() * 7));
      setServerChannels(prev => prev + (Math.random() > 0.5 ? 1 : -1));
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  // Toast alert system handler
  const triggerToast = (message, type = 'success') => {
    const id = Date.now();
    const newToast = { id, message, type };
    setToasts(prev => [...prev, newToast]);
    
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3500);
  };

  // Add activity log event helper
  const logActivity = async (text, type = 'info') => {
    const newAct = {
      id: Date.now(),
      text,
      time: "الآن",
      type
    };
    const updated = [newAct, ...activities.slice(0, 19)];
    setActivities(updated);
    localStorage.setItem(SA_KEYS.activities, JSON.stringify(updated));
    
    try {
      await fetch('./api/activities/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newAct)
      });
    } catch (e) {
      console.error("Failed to sync activity to API", e);
    }
  };

  // Storage updates helpers
  const saveTenantsToStorage = async (updated) => {
    setTenants(updated);
    localStorage.setItem(SA_KEYS.tenants, JSON.stringify(updated));
    
    try {
      for (const t of updated) {
        await fetch('./api/tenants/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(t)
        });
      }
    } catch (e) {
      console.error("Failed to sync tenants to API", e);
    }
  };

  const savePaymentsToStorage = async (updated) => {
    setPayments(updated);
    localStorage.setItem(SA_KEYS.payments, JSON.stringify(updated));
    
    try {
      if (updated.length > 0) {
        await fetch('./api/payments/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updated[0])
        });
      }
    } catch (e) {
      console.error("Failed to sync payments to API", e);
    }
  };

  const saveTicketsToStorage = async (updated) => {
    setTickets(updated);
    localStorage.setItem(SA_KEYS.tickets, JSON.stringify(updated));
    
    try {
      for (const tk of updated) {
        await fetch('./api/tickets/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(tk)
        });
      }
    } catch (e) {
      console.error("Failed to sync tickets to API", e);
    }
  };

  const saveBroadcastsToStorage = async (updated) => {
    setBroadcasts(updated);
    localStorage.setItem(SA_KEYS.broadcasts, JSON.stringify(updated));
    
    try {
      if (updated.length > 0) {
        await fetch('./api/broadcasts/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updated[0])
        });
      }
    } catch (e) {
      console.error("Failed to sync broadcasts to API", e);
    }
  };

  // Onboard New Tenant (Clinic)
  const handleOnboardingSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const name = formData.get('clinicName');
    const ownerName = formData.get('ownerName');
    const ownerPhone = formData.get('ownerPhone');
    const ownerEmail = formData.get('ownerEmail');
    const billingCycle = formData.get('billingCycle');
    const startDate = formData.get('startDate') || new Date().toISOString().split('T')[0];

    const maxId = tenants.reduce((max, t) => {
      const idNum = parseInt(t.tenantId.replace('T', ''));
      return isNaN(idNum) ? max : Math.max(max, idNum);
    }, 100);
    const newTenantId = `T${maxId + 1}`;
    const generatedUsername = `gm_${newTenantId.toLowerCase()}`;
    const generatedPassword = Math.floor(100000 + Math.random() * 900000).toString();

    const newTenant = {
      tenantId: newTenantId,
      name,
      owner: { name: ownerName, phone: ownerPhone, email: ownerEmail },
      password: generatedPassword,
      branchesCount: 1,
      usersCount: 1,
      patientsCount: 0,
      appointments30Days: 0,
      branchesLimit: 3,
      usersLimit: 10,
      subscription: {
        startDate,
        renewalDate: calculateNextRenewalDate(startDate, billingCycle),
        billingCycle,
        status: "trial", 
        paymentStatus: "paid",
        amount: billingCycle === 'monthly' ? 150000 : 1500000
      }
    };

    const updated = [...tenants, newTenant];
    saveTenantsToStorage(updated);

    setOnboardedTenantInfo({
      tenantId: newTenantId,
      name,
      username: generatedUsername,
      password: generatedPassword
    });

    logActivity(`تهيئة مساحة بيانات عزل جديدة للعيادة "${name}" بمعرف ${newTenantId}`, "success");
    triggerToast(`تم إنشاء حساب العيادة "${name}" بنجاح!`, "success");

    setOnboardingOpen(false);
    e.target.reset();
  };

  const calculateNextRenewalDate = (start, cycle) => {
    const d = new Date(start);
    if (cycle === 'yearly') {
      d.setFullYear(d.getFullYear() + 1);
    } else {
      d.setMonth(d.getMonth() + 1);
    }
    return d.toISOString().split('T')[0];
  };

  // Record Manual Subscription Payment
  const handleManualPaymentSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const tenantId = formData.get('paymentTenantId');
    const amount = parseInt(formData.get('paymentAmount')) || 0;
    const method = formData.get('paymentMethod');
    const date = formData.get('paymentDate') || new Date().toISOString().split('T')[0];

    const targetTenant = tenants.find(t => t.tenantId === tenantId);
    if (!targetTenant) return;

    const maxTx = payments.reduce((max, p) => {
      const idNum = parseInt(p.id.replace('TX', ''));
      return isNaN(idNum) ? max : Math.max(max, idNum);
    }, 1000);
    const newTxId = `TX${maxTx + 1}`;

    const newTx = {
      id: newTxId,
      tenantId,
      tenantName: targetTenant.name,
      date,
      amount,
      method,
      status: "completed"
    };

    savePaymentsToStorage([newTx, ...payments]);

    const updatedTenants = tenants.map(t => {
      if (t.tenantId === tenantId) {
        const baseDate = new Date(t.subscription.renewalDate) > new Date()
          ? t.subscription.renewalDate 
          : new Date().toISOString().split('T')[0];

        const nextRenewal = calculateNextRenewalDate(baseDate, t.subscription.billingCycle);

        return {
          ...t,
          subscription: {
            ...t.subscription,
            status: "active",
            paymentStatus: "paid",
            renewalDate: t.subscription.billingCycle === 'lifetime' ? 'lifetime' : nextRenewal
          }
        };
      }
      return t;
    });

    saveTenantsToStorage(updatedTenants);
    
    logActivity(`تسجيل استلام دفعة مالية بقيمة ${amount.toLocaleString('ar-IQ')} د.ع وتفعيل اشتراك مجمع "${targetTenant.name}"`, "success");
    triggerToast("تم تسجيل المعاملة وتجديد الاشتراك!", "success");
    
    setManualPaymentOpen(false);
    e.target.reset();
  };

  // Suspend Tenant
  const handleSuspendTenant = (tenantId) => {
    const target = tenants.find(t => t.tenantId === tenantId);
    if (!target) return;

    if (window.confirm(`هل أنت متأكد من تعليق حساب عيادة "${target.name}"؟`)) {
      const updated = tenants.map(t => {
        if (t.tenantId === tenantId) {
          return {
            ...t,
            subscription: { ...t.subscription, status: "suspended" }
          };
        }
        return t;
      });
      saveTenantsToStorage(updated);
      logActivity(`تعليق حساب العيادة "${target.name}" بطلب من مزود النظام`, "danger");
      triggerToast(`تم تعليق حساب العيادة "${target.name}"`, "warning");
    }
  };

  // Reactivate Tenant
  const handleReactivateTenant = (tenantId) => {
    const target = tenants.find(t => t.tenantId === tenantId);
    if (!target) return;

    const updated = tenants.map(t => {
      if (t.tenantId === tenantId) {
        return {
          ...t,
          subscription: { ...t.subscription, status: "active", paymentStatus: "paid" }
        };
      }
      return t;
    });
    saveTenantsToStorage(updated);
    logActivity(`إعادة تنشيط حساب عيادة "${target.name}" وتأكيد سريان الاشتراك`, "success");
    triggerToast(`تم إعادة تنشيط حساب العيادة "${target.name}" بنجاح!`, "success");
  };

  // Extend Subscription Manually by days
  const handleExtendSubscriptionDays = (tenantId, days = 30) => {
    const target = tenants.find(t => t.tenantId === tenantId);
    if (!target) return;

    const updated = tenants.map(t => {
      if (t.tenantId === tenantId) {
        const currentRenewal = new Date(t.subscription.renewalDate);
        currentRenewal.setDate(currentRenewal.getDate() + days);
        const newRenewalDate = currentRenewal.toISOString().split('T')[0];
        return {
          ...t,
          subscription: {
            ...t.subscription,
            renewalDate: newRenewalDate,
            status: t.subscription.status === 'suspended' ? 'active' : t.subscription.status,
            paymentStatus: "paid"
          }
        };
      }
      return t;
    });
    saveTenantsToStorage(updated);
    logActivity(`تمديد مدة الاشتراك يدوياً لعيادة "${target.name}" بمقدار ${days} يوماً`, "info");
    triggerToast(`تم تمديد الاشتراك لـ ${days} يوماً مجاناً`, "info");
  };

  // --- ADVANCED LICENSING CONTROLS HANDLERS (NEW FEATURES) ---

  // Activate Permanent Lifetime License
  const handleActivateLifetimeLicense = (tenantId) => {
    const target = tenants.find(t => t.tenantId === tenantId);
    if (!target) return;

    if (window.confirm(`هل أنت متأكد من تفعيل "الترخيص الدائم مدى الحياة" لعيادة "${target.name}"؟ سيؤدي ذلك لإلغاء الدفعات الدورية والفوترة القادمة.`)) {
      
      const maxTx = payments.reduce((max, p) => {
        const idNum = parseInt(p.id.replace('TX', ''));
        return isNaN(idNum) ? max : Math.max(max, idNum);
      }, 1000);
      const newTxId = `TX${maxTx + 1}`;

      const newTx = {
        id: newTxId,
        tenantId,
        tenantName: target.name,
        date: new Date().toISOString().split('T')[0],
        amount: 5000000, // 5 Million IQD for Lifetime license
        method: "تحويل بنكي",
        status: "completed"
      };

      savePaymentsToStorage([newTx, ...payments]);

      const updated = tenants.map(t => {
        if (t.tenantId === tenantId) {
          return {
            ...t,
            subscription: {
              ...t.subscription,
              billingCycle: "lifetime",
              renewalDate: "lifetime",
              status: "active",
              paymentStatus: "paid",
              amount: 5000000
            }
          };
        }
        return t;
      });
      saveTenantsToStorage(updated);
      logActivity(`منح ترخيص دائم مدى الحياة (Lifetime Purchase) لعيادة "${target.name}" بقيمة 5,000,000 د.ع`, "success");
      triggerToast(`تم تفعيل الترخيص الدائم بنجاح!`, "success");
    }
  };

  // Grant Custom Trial Period
  const handleGrantCustomTrial = (e) => {
    e.preventDefault();
    if (!selectedTenantId || !selectedTenant) return;

    const days = parseInt(customTrialDays) || 30;
    
    // Calculate new expiration date (current date + custom days)
    const d = new Date();
    d.setDate(d.getDate() + days);
    const customRenewalDate = d.toISOString().split('T')[0];

    const updated = tenants.map(t => {
      if (t.tenantId === selectedTenantId) {
        return {
          ...t,
          subscription: {
            ...t.subscription,
            status: "trial",
            paymentStatus: "paid", // trial is active
            renewalDate: customRenewalDate,
            amount: 0 // no amount for trials
          }
        };
      }
      return t;
    });

    saveTenantsToStorage(updated);
    logActivity(`منح فترة تجريبية مخصصة لـ ${days} يوم لعيادة "${selectedTenant.name}" (تاريخ الانتهاء الجديد: ${customRenewalDate})`, "warning");
    triggerToast(`تم منح فترة تجريبية مخصصة لـ ${days} يوم!`, "success");
  };

  // --- PASSWORD & ACCOUNT CREDENTIALS HANDLERS (NEW FEATURES) ---

  const handleUpdatePassword = (e) => {
    e.preventDefault();
    if (!selectedTenantId || !selectedTenant) return;

    const formData = new FormData(e.target);
    const newPassword = formData.get('newPassword')?.trim();

    if (!newPassword) {
      triggerToast("يرجى كتابة كلمة مرور صالحة", "danger");
      return;
    }

    const updated = tenants.map(t => {
      if (t.tenantId === selectedTenantId) {
        return { ...t, password: newPassword };
      }
      return t;
    });

    saveTenantsToStorage(updated);
    logActivity(`تعديل كلمة المرور يدوياً لحساب المدير العام للعيادة "${selectedTenant.name}"`, "warning");
    triggerToast("تم تحديث كلمة المرور للعيادة بنجاح!", "success");
    e.target.reset();
  };

  const handleGenerateRandomPassword = () => {
    if (!selectedTenantId || !selectedTenant) return;

    const randomPass = Math.floor(100000 + Math.random() * 900000).toString();
    
    const updated = tenants.map(t => {
      if (t.tenantId === selectedTenantId) {
        return { ...t, password: randomPass };
      }
      return t;
    });

    saveTenantsToStorage(updated);
    logActivity(`توليد وتحديث كلمة مرور عشوائية جديدة للعيادة "${selectedTenant.name}"`, "warning");
    triggerToast(`تم توليد وتحديث كلمة المرور عشوائياً: ${randomPass}`, "success");
  };

  const handleCopyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    triggerToast("تم نسخ البيانات إلى الحافظة!", "success");
  };

  // --- QUOTA LIMITS & META EDITOR HANDLER (NEW FEATURES) ---

  const handleUpdateTenantInfo = (e) => {
    e.preventDefault();
    if (!selectedTenantId || !selectedTenant) return;

    const formData = new FormData(e.target);
    const name = formData.get('name')?.trim();
    const ownerName = formData.get('ownerName')?.trim();
    const phone = formData.get('phone')?.trim();
    const email = formData.get('email')?.trim();
    const branchesLimit = parseInt(formData.get('branchesLimit')) || 3;
    const usersLimit = parseInt(formData.get('usersLimit')) || 10;

    if (!name || !ownerName || !phone || !email) {
      triggerToast("يرجى ملء جميع الحقول المطلوبة", "danger");
      return;
    }

    const updated = tenants.map(t => {
      if (t.tenantId === selectedTenantId) {
        return {
          ...t,
          name,
          owner: { name: ownerName, phone, email },
          branchesLimit,
          usersLimit
        };
      }
      return t;
    });

    saveTenantsToStorage(updated);
    logActivity(`تعديل الحصص المخصصة والبيانات التشغيلية للعيادة "${name}"`, "info");
    triggerToast("تم تحديث معلومات العيادة وحدود المنصة!", "success");
  };


  // --- SUPPORT TICKETS HANDLERS ---

  const handleResolveTicket = (ticketId) => {
    const target = tickets.find(t => t.id === ticketId);
    if (!target) return;

    const updated = tickets.map(tk => {
      if (tk.id === ticketId) {
        return { ...tk, status: "resolved" };
      }
      return tk;
    });
    saveTicketsToStorage(updated);
    logActivity(`تم إغلاق تذكرة الدعم الفني رقم ${ticketId} كـ تم الحل لعيادة "${target.tenantName}"`, "success");
    triggerToast(`تم إغلاق التذكرة رقم ${ticketId} بنجاح!`, "success");
  };

  const handleProgressTicket = (ticketId) => {
    const target = tickets.find(t => t.id === ticketId);
    if (!target) return;

    const updated = tickets.map(tk => {
      if (tk.id === ticketId) {
        return { ...tk, status: "in_progress" };
      }
      return tk;
    });
    saveTicketsToStorage(updated);
    logActivity(`تحويل حالة التذكرة رقم ${ticketId} إلى قيد المعالجة للعيادة "${target.tenantName}"`, "info");
    triggerToast(`التذكرة رقم ${ticketId} قيد المتابعة الآن`, "info");
  };

  // Broadcast announcement
  const handleBroadcastSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const title = formData.get('bcTitle');
    const content = formData.get('bcContent');

    const maxBc = broadcasts.reduce((max, b) => {
      const idNum = parseInt(b.id.replace('BC', ''));
      return isNaN(idNum) ? max : Math.max(max, idNum);
    }, 300);
    const newBcId = `BC${maxBc + 1}`;

    const newBc = {
      id: newBcId,
      title,
      content,
      date: new Date().toISOString().split('T')[0]
    };

    saveBroadcastsToStorage([newBc, ...broadcasts]);
    
    logActivity(`إرسال وبث إشعار عام جماعي للعيادات: "${title}"`, "info");
    triggerToast(`تم بث الإشعار بنجاح لجميع العيادات!`, "success");

    e.target.reset();
  };

  // Simulated PDF / Excel Export Progress Bar
  const simulateExport = (fileName) => {
    setExportFileName(fileName);
    setExportingProgress(0);
    
    let current = 0;
    const interval = setInterval(() => {
      current += 20;
      setExportingProgress(current);
      if (current >= 100) {
        clearInterval(interval);
        setTimeout(() => {
          setExportingProgress(null);
          triggerToast(`تم تصدير وتحميل ملف "${fileName}" بنجاح!`, "success");
          logActivity(`تصدير ملف البيانات "${fileName}" وتنزيله على الجهاز`, "info");
        }, 300);
      }
    }, 250);
  };


  // --- COMPUTED STATS ---

  const platformStats = useMemo(() => {
    const total = tenants.length;
    const active = tenants.filter(t => t.subscription.status === 'active').length;
    const suspended = tenants.filter(t => t.subscription.status === 'suspended').length;
    const trial = tenants.filter(t => t.subscription.status === 'trial').length;

    const totalSrvRevenue = payments
      .filter(p => p.status === 'completed')
      .reduce((sum, p) => sum + p.amount, 0);

    const alerts = [];
    const today = new Date();
    
    tenants.forEach(t => {
      if (t.subscription.renewalDate === 'lifetime') return;

      const renDate = new Date(t.subscription.renewalDate);
      const diffTime = renDate - today;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (t.subscription.status === 'suspended') {
        alerts.push({
          id: `alert-susp-${t.tenantId}`,
          type: 'danger',
          message: `اشتراك مجمع "${t.name}" معلق بسبب تأخر الدفع (موعد التجديد كان: ${t.subscription.renewalDate})`
        });
      } else if (diffDays <= 7 && diffDays >= 0) {
        alerts.push({
          id: `alert-exp-${t.tenantId}`,
          type: 'warning',
          message: `ينتهي اشتراك مجمع "${t.name}" خلال ${diffDays} أيام (التجديد: ${t.subscription.renewalDate})`
        });
      }

      if (t.branchesCount === 0) {
        alerts.push({
          id: `alert-new-${t.tenantId}`,
          type: 'info',
          message: `مجمع "${t.name}" بانتظار تهيئة الفروع وإعداد الحساب لأول مرة`
        });
      }
    });

    return {
      total,
      active,
      suspended,
      trial,
      totalSrvRevenue,
      alerts
    };
  }, [tenants, payments]);

  const selectedTenant = useMemo(() => {
    if (!selectedTenantId) return null;
    return tenants.find(t => t.tenantId === selectedTenantId);
  }, [tenants, selectedTenantId]);

  const selectedTenantPayments = useMemo(() => {
    if (!selectedTenantId) return [];
    return payments.filter(p => p.tenantId === selectedTenantId);
  }, [payments, selectedTenantId]);

  const selectedTenantTickets = useMemo(() => {
    if (!selectedTenantId) return [];
    return tickets.filter(tk => tk.tenantId === selectedTenantId);
  }, [tickets, selectedTenantId]);


  // --- FILTERED TABLES ---

  const filteredTenants = useMemo(() => {
    return tenants.filter(t => {
      const matchSearch = t.name.includes(tenantSearch) || t.owner.name.includes(tenantSearch) || t.tenantId.toLowerCase().includes(tenantSearch.toLowerCase());
      const matchStatus = tenantStatusFilter === 'all' || t.subscription.status === tenantStatusFilter;
      return matchSearch && matchStatus;
    });
  }, [tenants, tenantSearch, tenantStatusFilter]);

  const filteredPayments = useMemo(() => {
    return payments.filter(p => {
      const matchSearch = p.tenantName.includes(paymentSearch) || p.id.toLowerCase().includes(paymentSearch.toLowerCase());
      const matchMethod = paymentMethodFilter === 'all' || p.method === paymentMethodFilter;
      return matchSearch && matchMethod;
    });
  }, [payments, paymentSearch, paymentMethodFilter]);

  const filteredTickets = useMemo(() => {
    return tickets.filter(tk => {
      return ticketStatusFilter === 'all' || tk.status === ticketStatusFilter;
    });
  }, [tickets, ticketStatusFilter]);


  // --- CHART DATA ---

  const monthlyRevenueData = [
    { month: 'يناير', revenue: 1650000, clinics: 3 },
    { month: 'فبراير', revenue: 1800000, clinics: 4 },
    { month: 'مارس', revenue: 1800000, clinics: 4 },
    { month: 'أبريل', revenue: 1950000, clinics: 5 },
    { month: 'مايو', revenue: 2100000, clinics: 5 },
    { month: 'يونيو', revenue: 3600000, clinics: 6 },
    { month: 'يوليو', revenue: 3750000, clinics: 6 }
  ];

  const tenantActivityData = useMemo(() => {
    return tenants.map(t => ({
      name: t.name,
      appointments: t.appointments30Days,
      patients: t.patientsCount
    })).filter(t => t.appointments > 0);
  }, [tenants]);

  const subscriptionPieData = useMemo(() => {
    return [
      { name: 'نشط', value: platformStats.active, color: '#10b981' },
      { name: 'معلق', value: platformStats.suspended, color: '#ef4444' },
      { name: 'تجريبي', value: platformStats.trial, color: '#eab308' }
    ].filter(d => d.value > 0);
  }, [platformStats]);


  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-100 via-purple-50 to-slate-200 flex flex-col justify-between items-center p-4 antialiased" dir="rtl">
        <div className="w-full max-w-md my-auto bg-white/80 backdrop-blur-md border border-white/60 rounded-3xl p-8 shadow-2xl space-y-6">
          <div className="text-center space-y-3">
            <div className="inline-flex p-4 bg-gradient-to-br from-purple-600 to-indigo-700 text-white rounded-2xl shadow-lg">
              <Building className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h1 className="text-2xl font-bold text-slate-800">بوابة المزوّد (Super Admin)</h1>
              <p className="text-xs text-slate-400 font-semibold">لوحة تحكم إدارة منصة شِفاء SaaS الطبية</p>
            </div>
          </div>

          {loginError && (
            <div className="p-3.5 bg-red-50 border border-red-150 rounded-xl flex items-center gap-2.5 text-xs text-red-650 font-bold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs font-semibold text-right">
            <div className="space-y-1.5">
              <label className="block text-slate-505 font-bold">اسم المستخدم للمزوّد</label>
              <input
                name="username"
                type="text"
                placeholder="ادخل اسم المستخدم..."
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 font-semibold"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-slate-505 font-bold">كلمة المرور الخاصة بالمزود</label>
              <input
                name="password"
                type="password"
                placeholder="ادخل كلمة المرور..."
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 font-semibold"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-purple-600 hover:bg-purple-550 text-white rounded-xl font-bold text-sm transition-all shadow-md shadow-purple-100 cursor-pointer text-center"
            >
              تسجيل الدخول للوحة التحكم
            </button>
          </form>

          <div className="text-center text-[10px] text-slate-400 font-semibold">
            <span>الوصول مقتصر على مالكي منصة شِفاء SaaS فقط.</span>
          </div>
        </div>

        <div className="text-center text-[10px] text-slate-400 font-semibold">
          <span>نظام شِفاء SaaS الطبي المتكامل © 2026.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col antialiased">
      
      {/* Visual Identity Header Ribbon */}
      <div className="bg-gradient-to-r from-purple-700 via-indigo-800 to-slate-900 px-4 py-2 text-xs font-semibold text-purple-100 flex justify-between items-center select-none shadow-sm">
        <div className="flex items-center gap-2">
          <span className="inline-block w-2.5 h-2.5 bg-emerald-400 rounded-full animate-pulse"></span>
          <span>لوحة التحكم لمزوّد المنصة | Super Admin Dashboard</span>
        </div>
        <div className="flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-purple-300" />
          <span>نسخة النظام: v2.5.0 Light SaaS</span>
        </div>
      </div>

      {/* Main Container */}
      <div className="flex flex-1 flex-col md:flex-row">
        
        {/* Sidebar Nav */}
        <aside className="w-full md:w-64 bg-white border-l border-slate-200 flex flex-col shrink-0">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-gradient-to-br from-purple-600 to-indigo-700 text-white rounded-xl shadow-md">
                <Building className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-md font-bold text-slate-800 leading-none">شِفاء SaaS</h2>
                <span className="text-[10px] text-purple-600 font-semibold">مساحة المزوّد</span>
              </div>
            </div>
          </div>

          <nav className="p-4 space-y-1.5 flex-1">
            <button
              onClick={() => { setActiveSection('overview'); setSelectedTenantId(null); }}
              className={`w-full px-4 py-3 rounded-xl text-right text-sm font-semibold transition-all flex items-center gap-3 cursor-pointer ${
                activeSection === 'overview' ? 'bg-purple-550 text-white shadow-md shadow-purple-200' : 'text-slate-505 hover:bg-slate-50 hover:text-slate-800'
              }`}
            >
              <Activity className="w-4.5 h-4.5 shrink-0" />
              <span>نظرة عامة والمنصة</span>
            </button>

            <button
              onClick={() => { setActiveSection('tenants'); setSelectedTenantId(null); }}
              className={`w-full px-4 py-3 rounded-xl text-right text-sm font-semibold transition-all flex items-center gap-3 cursor-pointer ${
                activeSection === 'tenants' ? 'bg-purple-550 text-white shadow-md shadow-purple-200' : 'text-slate-505 hover:bg-slate-50 hover:text-slate-800'
              }`}
            >
              <Layers className="w-4.5 h-4.5 shrink-0" />
              <span>إدارة العيادات المشتركة</span>
              <span className={`mr-auto text-[10px] px-2 py-0.5 rounded-full ${activeSection === 'tenants' ? 'bg-purple-700 text-white' : 'bg-slate-100 text-slate-600'}`}>{tenants.length}</span>
            </button>

            <button
              onClick={() => { setActiveSection('billing'); setSelectedTenantId(null); }}
              className={`w-full px-4 py-3 rounded-xl text-right text-sm font-semibold transition-all flex items-center gap-3 cursor-pointer ${
                activeSection === 'billing' ? 'bg-purple-550 text-white shadow-md shadow-purple-200' : 'text-slate-505 hover:bg-slate-50 hover:text-slate-800'
              }`}
            >
              <CreditCard className="w-4.5 h-4.5 shrink-0" />
              <span>الفوترة والاشتراكات</span>
            </button>

            <button
              onClick={() => { setActiveSection('analytics'); setSelectedTenantId(null); }}
              className={`w-full px-4 py-3 rounded-xl text-right text-sm font-semibold transition-all flex items-center gap-3 cursor-pointer ${
                activeSection === 'analytics' ? 'bg-purple-550 text-white shadow-md shadow-purple-200' : 'text-slate-505 hover:bg-slate-50 hover:text-slate-800'
              }`}
            >
              <TrendingUp className="w-4.5 h-4.5 shrink-0" />
              <span>تحليلات المنصة</span>
            </button>

            <button
              onClick={() => { setActiveSection('support'); setSelectedTenantId(null); }}
              className={`w-full px-4 py-3 rounded-xl text-right text-sm font-semibold transition-all flex items-center gap-3 cursor-pointer ${
                activeSection === 'support' ? 'bg-purple-550 text-white shadow-md shadow-purple-200' : 'text-slate-505 hover:bg-slate-50 hover:text-slate-800'
              }`}
            >
              <AlertCircle className="w-4.5 h-4.5 shrink-0" />
              <span>الدعم الفني والطلبات</span>
              <span className={`mr-auto text-[10px] font-bold px-2 py-0.5 rounded-full ${
                activeSection === 'support' ? 'bg-red-700 text-white' : 'bg-red-50 text-red-650'
              }`}>
                {tickets.filter(t => t.status !== 'resolved').length}
              </span>
            </button>

            <button
              onClick={() => { setActiveSection('settings'); setSelectedTenantId(null); }}
              className={`w-full px-4 py-3 rounded-xl text-right text-sm font-semibold transition-all flex items-center gap-3 cursor-pointer ${
                activeSection === 'settings' ? 'bg-purple-550 text-white shadow-md shadow-purple-200' : 'text-slate-505 hover:bg-slate-50 hover:text-slate-800'
              }`}
            >
              <Settings className="w-4.5 h-4.5 shrink-0" />
              <span>إعدادات وبث الإعلانات</span>
            </button>
          </nav>

          <div className="p-4 border-t border-slate-100 bg-slate-50">
            <button
              onClick={handleLogout}
              className="w-full px-4 py-2.5 bg-white border border-slate-200 text-red-650 hover:bg-red-50 hover:border-red-300 transition-all text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer rounded-xl"
            >
              <LogOut className="w-4.5 h-4.5" />
              <span>خروج الآمن</span>
            </button>
          </div>
        </aside>

        {/* Content Area */}
        <main className="flex-1 overflow-auto p-6 md:p-8 space-y-6">
          
          {/* Header Row */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-slate-200">
            <div>
              <h1 className="text-2xl font-bold text-slate-850">
                {activeSection === 'overview' && "نظرة عامة على المنصة"}
                {activeSection === 'tenants' && "إدارة العيادات المشتركة"}
                {activeSection === 'billing' && "سجل الفوترة ومدفوعات العيادات"}
                {activeSection === 'analytics' && "تحليلات واحصائيات المنصة"}
                {activeSection === 'support' && "مركز الدعم الفني وتذاكر العيادات"}
                {activeSection === 'settings' && "إعدادات المنصة وبث الإعلانات"}
              </h1>
              <p className="text-sm text-slate-450 mt-1">
                تاريخ النظام الحالي: 03 يوليو 2026 - مراقبة كاملة لـ {tenants.length} عيادات.
              </p>
            </div>

            {activeSection === 'tenants' && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => simulateExport("Tenants_List_2026.xlsx")}
                  className="px-4 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer bg-white"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>تصدير قائمة العيادات</span>
                </button>
                
                <button
                  onClick={() => setOnboardingOpen(true)}
                  className="px-5 py-2.5 bg-purple-600 hover:bg-purple-550 text-white rounded-xl text-sm font-semibold transition-all shadow-sm flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4.5 h-4.5" />
                  <span>إضافة عيادة جديدة (Onboarding)</span>
                </button>
              </div>
            )}

            {activeSection === 'billing' && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => simulateExport("Platform_Revenue_Report.pdf")}
                  className="px-4 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer bg-white"
                >
                  <Download className="w-4 h-4" />
                  <span>تصدير تقرير الإيرادات</span>
                </button>
                
                <button
                  onClick={() => setManualPaymentOpen(true)}
                  className="px-5 py-2.5 bg-purple-600 hover:bg-purple-550 text-white rounded-xl text-sm font-semibold transition-all shadow-sm flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4.5 h-4.5" />
                  <span>تسجيل دفعة اشتراك يدوية</span>
                </button>
              </div>
            )}
          </div>

          {/* URGENT ALERTS SECTION */}
          {platformStats.alerts.length > 0 && activeSection === 'overview' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2 shadow-sm">
              <div className="flex items-center gap-2 text-amber-600 font-semibold text-sm mb-1">
                <AlertTriangle className="w-4.5 h-4.5 animate-bounce" />
                <span>تنبيهات المنصة العاجلة ({platformStats.alerts.length})</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {platformStats.alerts.map((alert) => (
                  <div 
                    key={alert.id} 
                    className={`p-3 rounded-xl border text-xs flex items-center gap-2 font-medium ${
                      alert.type === 'danger' ? 'bg-red-50 border-red-200 text-red-700' :
                      alert.type === 'warning' ? 'bg-amber-50 border-amber-200 text-amber-700' :
                      'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-current shrink-0"></span>
                    <span>{alert.message}</span>
                  </div>
                ))}
              </div>
            </div>
          )}


          {/* -------------------- SECTION 1: OVERVIEW / DASHBOARD -------------------- */}
          {activeSection === 'overview' && !selectedTenantId && (
            <div className="space-y-6">
              
              {/* Stats Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                
                <div className="p-5 bg-white border border-slate-100 rounded-2xl flex items-center justify-between shadow-sm">
                  <div className="space-y-1">
                    <span className="text-xs text-slate-400 font-semibold">إجمالي العيادات</span>
                    <h3 className="text-3xl font-bold text-slate-800">{platformStats.total}</h3>
                    <div className="text-[10px] text-slate-400 font-semibold">مشتركين في نظام SaaS</div>
                  </div>
                  <div className="p-3.5 bg-purple-50 text-purple-600 rounded-2xl border border-purple-100 shadow-sm">
                    <Building className="w-6 h-6" />
                  </div>
                </div>

                <div className="p-5 bg-white border border-slate-100 rounded-2xl flex items-center justify-between shadow-sm">
                  <div className="space-y-1">
                    <span className="text-xs text-slate-400 font-semibold">العيادات النشطة</span>
                    <h3 className="text-3xl font-bold text-emerald-600">{platformStats.active}</h3>
                    <div className="text-[10px] text-slate-400 font-semibold">استخدام يومي نشط حالياً</div>
                  </div>
                  <div className="p-3.5 bg-emerald-50 text-emerald-600 rounded-2xl border border-emerald-100 shadow-sm">
                    <CheckCircle className="w-6 h-6" />
                  </div>
                </div>

                <div className="p-5 bg-white border border-slate-100 rounded-2xl flex items-center justify-between shadow-sm">
                  <div className="space-y-1">
                    <span className="text-xs text-slate-400 font-semibold">الحسابات المعلقة</span>
                    <h3 className="text-3xl font-bold text-red-600">{platformStats.suspended}</h3>
                    <div className="text-[10px] text-slate-400 font-semibold">متأخرين بالدفع بالمنصة</div>
                  </div>
                  <div className="p-3.5 bg-red-50 text-red-650 rounded-2xl border border-red-100 shadow-sm">
                    <X className="w-6 h-6" />
                  </div>
                </div>

                <div className="p-5 bg-white border border-slate-100 rounded-2xl flex items-center justify-between shadow-sm">
                  <div className="space-y-1">
                    <span className="text-xs text-slate-400 font-semibold">إيرادات المنصة الكلية</span>
                    <h3 className="text-2xl font-bold text-indigo-650">
                      {(platformStats.totalSrvRevenue).toLocaleString('ar-IQ')} <span className="text-xs font-semibold">د.ع</span>
                    </h3>
                    <div className="text-[10px] text-slate-400 font-semibold">رسوم اشتراكات العيادات الكلية</div>
                  </div>
                  <div className="p-3.5 bg-indigo-50 text-indigo-600 rounded-2xl border border-indigo-100 shadow-sm">
                    <CreditCard className="w-6 h-6" />
                  </div>
                </div>

              </div>

              {/* Server Health Metric Widget & Live Activity split */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Server Uptime & CPU Status Widget */}
                <div className="lg:col-span-2 bg-white border border-slate-100 rounded-2xl p-5 space-y-4 shadow-sm flex flex-col justify-between">
                  <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <Server className="w-5 h-5 text-purple-600" />
                      <h3 className="text-sm font-bold text-slate-800">مراقبة صحة الخوادم وأداء منصة SaaS</h3>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-full border border-emerald-100">
                      <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>
                      <span>مستقرة وجيدة جداً</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-2">
                    
                    <div className="text-right space-y-1">
                      <span className="text-[10px] text-slate-450 font-semibold block">معدل تشغيل النظام</span>
                      <div className="flex items-center gap-1">
                        <Radio className="w-4 h-4 text-emerald-500 animate-pulse" />
                        <span className="text-lg font-extrabold text-slate-850">99.98%</span>
                      </div>
                      <span className="text-[9px] text-slate-400 block font-semibold">30 يوم السابقة</span>
                    </div>

                    <div className="text-right space-y-1">
                      <span className="text-[10px] text-slate-450 font-semibold block">ضغط المعالج (CPU)</span>
                      <div className="flex items-center gap-1">
                        <Cpu className="w-4 h-4 text-purple-500" />
                        <span className="text-lg font-extrabold text-slate-850">{serverCpu}%</span>
                      </div>
                      <div className="w-full bg-slate-100 h-1 rounded overflow-hidden">
                        <div className="bg-purple-600 h-1 transition-all duration-1000" style={{ width: `${serverCpu}%` }}></div>
                      </div>
                    </div>

                    <div className="text-right space-y-1">
                      <span className="text-[10px] text-slate-450 font-semibold block">ذاكرة الخوادم</span>
                      <div className="flex items-center gap-1">
                        <Database className="w-4 h-4 text-indigo-500" />
                        <span className="text-lg font-extrabold text-slate-850">{serverMemory}GB</span>
                      </div>
                      <div className="w-full bg-slate-100 h-1 rounded overflow-hidden">
                        <div className="bg-indigo-600 h-1 transition-all duration-1000" style={{ width: `${(serverMemory/64)*100}%` }}></div>
                      </div>
                    </div>

                    <div className="text-right space-y-1">
                      <span className="text-[10px] text-slate-450 font-semibold block">زمن استجابة الاستعلامات</span>
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4 text-emerald-500" />
                        <span className="text-lg font-extrabold text-slate-850">{serverLatency}ms</span>
                      </div>
                      <span className="text-[9px] text-slate-400 block font-semibold">معدل سرعة DB</span>
                    </div>

                  </div>

                  <div className="p-3 bg-purple-50/50 border border-purple-100 rounded-xl flex items-center justify-between text-xs text-purple-700">
                    <span>قنوات الاتصال المباشرة النشطة (WebSocket Clients):</span>
                    <span className="font-mono font-bold text-sm bg-purple-100 text-purple-800 px-2 py-0.5 rounded">{serverChannels} قناة</span>
                  </div>
                </div>

                {/* Subscriptions breakdown pie chart */}
                <div className="bg-white border border-slate-100 rounded-2xl p-5 flex flex-col justify-between shadow-sm">
                  <h3 className="text-sm font-bold text-slate-800 mb-2">حالة اشتراكات المنصة</h3>
                  
                  <div className="h-40 w-full relative flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={subscriptionPieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={45}
                          outerRadius={65}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {subscriptionPieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute text-center">
                      <span className="text-[9px] text-slate-400 block leading-none font-semibold">إجمالي</span>
                      <span className="text-xl font-extrabold text-slate-800">{tenants.length}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1 mt-4 text-[10px] text-center font-semibold">
                    {subscriptionPieData.map((d, i) => (
                      <div key={i} className="p-1 bg-slate-50 border border-slate-100 rounded-lg">
                        <span className="w-1.5 h-1.5 rounded-full inline-block mb-1" style={{ backgroundColor: d.color }}></span>
                        <div className="text-slate-450">{d.name}</div>
                        <div className="text-slate-800 font-bold">{d.value}</div>
                      </div>
                    ))}
                  </div>

                </div>

              </div>

              {/* Main Growth Chart */}
              <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm">
                <h3 className="text-md font-bold text-slate-800 mb-4">نمو إيرادات الاشتراكات الشهرية وتعداد العيادات</h3>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={monthlyRevenueData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorRevenueLight" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.25}/>
                          <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="month" stroke="#64748b" fontSize={11} />
                      <YAxis yAxisId="left" stroke="#64748b" fontSize={11} tickFormatter={(val) => `${val / 1000}k`} />
                      <YAxis yAxisId="right" orientation="right" stroke="#64748b" fontSize={11} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', color: '#1e293b', textAlign: 'right' }} 
                        formatter={(value, name) => name === 'revenue' ? [`${value.toLocaleString('ar-IQ')} د.ع`, 'إيرادات المنصة'] : [value, 'العيادات'] }
                      />
                      <Legend />
                      <Area yAxisId="left" type="monotone" dataKey="revenue" name="revenue" stroke="#8b5cf6" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRevenueLight)" />
                      <Area yAxisId="right" type="monotone" dataKey="clinics" name="clinics" stroke="#10b981" strokeWidth={2.5} fillOpacity={0} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Active Tickets and Live Activity Split */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Tech Support Widget */}
                <div className="lg:col-span-2 bg-white border border-slate-100 rounded-2xl p-5 space-y-4 shadow-sm">
                  <div className="flex justify-between items-center">
                    <h3 className="text-sm font-bold text-slate-800">تذاكر الدعم الفني النشطة</h3>
                    <button 
                      onClick={() => setActiveSection('support')}
                      className="text-xs text-purple-600 hover:text-purple-750 font-semibold cursor-pointer"
                    >
                      عرض الكل ←
                    </button>
                  </div>
                  
                  <div className="space-y-2">
                    {tickets.filter(t => t.status !== 'resolved').length === 0 ? (
                      <p className="text-sm text-slate-400 text-center py-4">لا توجد تذاكر دعم فني مفتوحة حالياً.</p>
                    ) : (
                      tickets.filter(t => t.status !== 'resolved').slice(0, 3).map((tk) => (
                        <div key={tk.id} className="p-3 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between text-xs hover:bg-slate-100/50 transition-all">
                          <div className="space-y-1">
                            <span className="font-bold text-slate-850">{tk.title}</span>
                            <div className="flex items-center gap-2 text-slate-400 font-semibold text-[10px]">
                              <span>الجهة: {tk.tenantName}</span>
                              <span>•</span>
                              <span>التاريخ: {tk.date}</span>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-3">
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                              tk.priority === 'high' ? 'bg-red-50 text-red-650 border border-red-100' :
                              tk.priority === 'medium' ? 'bg-amber-50 text-amber-650 border border-amber-100' :
                              'bg-slate-100 text-slate-500'
                            }`}>
                              {tk.priority === 'high' ? 'عاجلة' : tk.priority === 'medium' ? 'متوسطة' : 'عادية'}
                            </span>
                            
                            <span className="text-[9px] bg-amber-500/10 text-amber-700 px-2 py-0.5 rounded-full font-bold border border-amber-100">
                              {tk.status === 'open' ? 'مفتوحة' : 'قيد المتابعة'}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Live Activity Feed Widget */}
                <div className="bg-white border border-slate-100 rounded-2xl p-5 space-y-4 shadow-sm flex flex-col justify-between">
                  <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                    <h3 className="text-sm font-bold text-slate-800">أحداث ونشاطات المنصة المباشرة</h3>
                    <Clock className="w-4 h-4 text-purple-600 animate-spin" style={{ animationDuration: '6s' }} />
                  </div>

                  <div className="space-y-3 flex-1 overflow-y-auto max-h-[160px] pr-1 mt-2">
                    {activities.slice(0, 4).map((act) => (
                      <div key={act.id} className="text-xs flex gap-2 items-start hover:translate-x-[-2px] transition-transform">
                        <span className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${
                          act.type === 'success' ? 'bg-emerald-500' :
                          act.type === 'danger' ? 'bg-red-500' :
                          act.type === 'warning' ? 'bg-amber-500' :
                          'bg-indigo-500'
                        }`}></span>
                        <div className="space-y-0.5">
                          <p className="text-slate-650 leading-tight text-[11px]">{act.text}</p>
                          <span className="text-[9px] text-slate-400 block">{act.time}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="text-[10px] text-slate-400 text-center font-semibold border-t border-slate-100 pt-2 select-none">
                    يتم تحديث الخلاصة تلقائياً مع أحداث SaaS
                  </div>
                </div>

              </div>

            </div>
          )}


          {/* -------------------- SECTION 2: TENANTS MANAGEMENT -------------------- */}
          {activeSection === 'tenants' && !selectedTenantId && (
            <div className="space-y-4">
              
              {/* Search and Filters */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-white rounded-2xl border border-slate-150 shadow-sm">
                <div className="relative">
                  <input
                    type="text"
                    value={tenantSearch}
                    onChange={(e) => setTenantSearch(e.target.value)}
                    placeholder="ابحث عن عيادة، صاحب الحساب، أو المعرف..."
                    className="w-full pl-3 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 text-sm"
                  />
                  <Search className="absolute right-3.5 top-3.5 w-4 h-4 text-slate-400" />
                </div>

                <div>
                  <select
                    value={tenantStatusFilter}
                    onChange={(e) => setTenantStatusFilter(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 text-sm font-semibold"
                  >
                    <option value="all">كل حالات الاشتراك</option>
                    <option value="active">نشطة فقط</option>
                    <option value="suspended">معلقة</option>
                    <option value="trial">الفترة التجريبية</option>
                  </select>
                </div>

                <div className="flex items-center justify-end text-xs text-slate-400 font-semibold">
                  <span>تم العثور على {filteredTenants.length} عيادة مشتركة</span>
                </div>
              </div>

              {/* Tenants Table */}
              <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-sm">
                    <thead className="bg-slate-50 text-slate-505 text-xs border-b border-slate-100">
                      <tr>
                        <th className="p-4 font-bold">المعرف</th>
                        <th className="p-4 font-bold">العيادة الطبية</th>
                        <th className="p-4 font-bold">صاحب الحساب / الهاتف</th>
                        <th className="p-4 font-bold">الحصص الحالية (الفروع / المستخدمين)</th>
                        <th className="p-4 font-bold">تجديد الاشتراك القادم</th>
                        <th className="p-4 font-bold">الفوترة والتكلفة</th>
                        <th className="p-4 font-bold">حالة الحساب</th>
                        <th className="p-4 font-bold text-center">الإجراءات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {filteredTenants.length === 0 ? (
                        <tr>
                          <td colSpan="8" className="p-8 text-center text-slate-400 font-semibold">لا توجد عيادات مطابقة لمعايير البحث.</td>
                        </tr>
                      ) : (
                        filteredTenants.map((tenant) => (
                          <tr key={tenant.tenantId} className="hover:bg-slate-50/50 transition-colors">
                            <td className="p-4 font-mono text-purple-600 text-xs font-bold">{tenant.tenantId}</td>
                            <td className="p-4 font-bold text-slate-800">
                              <div>{tenant.name}</div>
                              <span className="text-[9px] text-slate-400 block font-mono">حساب المسؤول: gm_{tenant.tenantId.toLowerCase()}</span>
                            </td>
                            <td className="p-4 text-xs font-semibold">
                              <div className="text-slate-700">{tenant.owner.name}</div>
                              <div className="text-slate-400">{tenant.owner.phone}</div>
                            </td>
                            <td className="p-4">
                              <div className="text-xs text-slate-500 font-semibold">
                                <div>الفروع: {tenant.branchesCount} / {tenant.branchesLimit || 3}</div>
                                <div>المستخدمين: {tenant.usersCount} / {tenant.usersLimit || 10}</div>
                              </div>
                            </td>
                            <td className="p-4">
                              <div className="text-xs font-semibold">
                                <div className="text-slate-700">
                                  {tenant.subscription.renewalDate === 'lifetime' ? (
                                    <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-700 font-bold border border-purple-100">مدى الحياة - دائم</span>
                                  ) : (
                                    tenant.subscription.renewalDate
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="p-4">
                              <div className="text-xs">
                                <span className="font-bold text-slate-700">
                                  {tenant.subscription.billingCycle === 'lifetime' ? (
                                    <span>شراء لمرة واحدة</span>
                                  ) : (
                                    <span>{(tenant.subscription.amount).toLocaleString('ar-IQ')} د.ع</span>
                                  )}
                                </span>
                                <span className="text-slate-400 text-[10px] block font-semibold">
                                  {tenant.subscription.billingCycle === 'monthly' ? 'شهري' : 
                                   tenant.subscription.billingCycle === 'yearly' ? 'سنوي' : 'مدى الحياة'}
                                </span>
                              </div>
                            </td>
                            <td className="p-4">
                              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                                tenant.subscription.status === 'active' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                                tenant.subscription.status === 'trial' ? 'bg-yellow-50 text-yellow-700 border-yellow-100' :
                                'bg-red-50 text-red-700 border-red-100'
                              }`}>
                                {tenant.subscription.status === 'active' ? 'نشط' :
                                 tenant.subscription.status === 'trial' ? 'تجريبي' : 'معلّق'}
                              </span>
                            </td>
                            <td className="p-4 text-center">
                              <div className="flex items-center justify-center gap-2">
                                <button
                                  onClick={() => setSelectedTenantId(tenant.tenantId)}
                                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-all cursor-pointer border border-slate-200"
                                >
                                  فتح التفاصيل والتحكم
                                </button>
                                
                                {tenant.subscription.status === 'suspended' ? (
                                  <button
                                    onClick={() => handleReactivateTenant(tenant.tenantId)}
                                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-555 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-sm shadow-emerald-100"
                                  >
                                    تنشيط
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => handleSuspendTenant(tenant.tenantId)}
                                    className="px-3 py-1.5 bg-white border border-red-200 hover:bg-red-50 text-red-650 rounded-lg text-xs font-bold transition-all cursor-pointer"
                                  >
                                    تعليق
                                  </button>
                                )}
                              </div>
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


          {/* -------------------- SECTION 2.5: TENANT DETAIL VIEW -------------------- */}
          {selectedTenantId && selectedTenant && (
            <div className="space-y-6">
              
              {/* Back Button */}
              <button
                onClick={() => setSelectedTenantId(null)}
                className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-all flex items-center gap-2 cursor-pointer shadow-sm"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>العودة لإدارة العيادات</span>
              </button>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Tenant Card Info Column */}
                <div className="space-y-6">
                  
                  {/* General Status Card */}
                  <div className="bg-white border border-slate-100 rounded-2xl p-6 space-y-6 shadow-sm">
                    <div className="space-y-2">
                      <span className="text-xs text-purple-600 font-mono font-bold block">{selectedTenant.tenantId}</span>
                      <h2 className="text-lg font-bold text-slate-800">{selectedTenant.name}</h2>
                      
                      <div className="flex items-center gap-2">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                          selectedTenant.subscription.status === 'active' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                          selectedTenant.subscription.status === 'trial' ? 'bg-yellow-50 text-yellow-700 border-yellow-100' :
                          'bg-red-50 text-red-700 border-red-100'
                        }`}>
                          {selectedTenant.subscription.status === 'active' ? 'نشط' :
                           selectedTenant.subscription.status === 'trial' ? 'فترة تجريبية' : 'معلّق'}
                        </span>
                        
                        {selectedTenant.subscription.billingCycle === 'lifetime' && (
                          <span className="px-2 py-0.5 rounded-full text-xs font-bold border bg-purple-50 text-purple-700 border-purple-100">
                            ترخيص مدى الحياة
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-4 space-y-3.5 text-xs font-semibold">
                      <h4 className="text-[10px] text-slate-450 font-bold uppercase">بيانات مالك الحساب الحالية</h4>
                      <div className="space-y-3">
                        <div className="flex items-center gap-3 text-slate-700">
                          <Users className="w-4 h-4 text-slate-400" />
                          <span>{selectedTenant.owner.name}</span>
                        </div>
                        <div className="flex items-center gap-3 text-slate-700">
                          <Phone className="w-4 h-4 text-slate-400" />
                          <span>{selectedTenant.owner.phone}</span>
                        </div>
                        <div className="flex items-center gap-3 text-slate-700">
                          <Mail className="w-4 h-4 text-slate-400" />
                          <span className="font-mono">{selectedTenant.owner.email}</span>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-4 space-y-4">
                      <h4 className="text-[10px] text-slate-450 font-bold uppercase">التحكم الفوري بحالة الحساب</h4>
                      
                      <div className="grid grid-cols-1 gap-2 text-xs font-bold">
                        <button
                          onClick={() => handleExtendSubscriptionDays(selectedTenant.tenantId, 30)}
                          className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl text-slate-700 transition-all cursor-pointer"
                        >
                          تمديد الاشتراك 30 يوم مجاناً
                        </button>

                        {selectedTenant.subscription.status === 'suspended' ? (
                          <button
                            onClick={() => handleReactivateTenant(selectedTenant.tenantId)}
                            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-555 text-white rounded-xl transition-all cursor-pointer shadow-sm shadow-emerald-100"
                          >
                            تنشيط الحساب المعلق
                          </button>
                        ) : (
                          <button
                            onClick={() => handleSuspendTenant(selectedTenant.tenantId)}
                            className="w-full py-2.5 bg-white border border-red-200 hover:bg-red-50 text-red-650 rounded-xl transition-all cursor-pointer"
                          >
                            تعليق حساب العيادة
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* GM CREDENTIALS CARD (NEW ADVANCED FEATURE) */}
                  <div className="bg-white border border-slate-100 rounded-2xl p-6 space-y-4 shadow-sm text-xs">
                    <div className="flex justify-between items-center border-b border-slate-100 pb-2.5">
                      <div className="flex items-center gap-2">
                        <Lock className="w-4.5 h-4.5 text-purple-650" />
                        <h4 className="font-bold text-slate-800">بيانات حساب مسؤول العيادة (GM)</h4>
                      </div>
                    </div>

                    <div className="space-y-3 font-semibold">
                      
                      <div>
                        <span className="text-slate-400 block mb-0.5">اسم مستخدم المدير العام (GM)</span>
                        <div className="flex items-center justify-between p-2 bg-slate-50 border border-slate-200 rounded-xl">
                          <span className="font-mono text-slate-700 font-bold select-all">gm_{selectedTenant.tenantId.toLowerCase()}</span>
                          <button 
                            onClick={() => handleCopyToClipboard(`gm_${selectedTenant.tenantId.toLowerCase()}`)}
                            className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                            title="نسخ اسم المستخدم"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div>
                        <span className="text-slate-400 block mb-0.5">رمز مرور الحساب الفعّال</span>
                        <div className="flex items-center justify-between p-2 bg-slate-50 border border-slate-200 rounded-xl">
                          <span className="font-mono text-slate-700 font-bold select-all">
                            {showPassword ? selectedTenant.password : "••••••••"}
                          </span>
                          
                          <div className="flex items-center gap-1.5">
                            <button 
                              onClick={() => setShowPassword(!showPassword)}
                              className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                              title={showPassword ? "إخفاء الرمز" : "إظهار الرمز"}
                            >
                              {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                            <button 
                              onClick={() => handleCopyToClipboard(selectedTenant.password)}
                              className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                              title="نسخ رمز المرور"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="border-t border-slate-100 pt-3">
                        <span className="text-slate-400 block mb-2">تحديث/إعادة تعيين رمز المرور للعيادة</span>
                        
                        <form onSubmit={handleUpdatePassword} className="flex gap-2">
                          <input 
                            name="newPassword"
                            type="text"
                            placeholder="اكتب رمز مرور جديد..."
                            className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-1 focus:ring-purple-500 text-xs"
                            required
                          />
                          <button
                            type="submit"
                            className="px-3 py-2 bg-purple-600 hover:bg-purple-550 text-white rounded-xl font-bold cursor-pointer"
                          >
                            حفظ
                          </button>
                        </form>

                        <button
                          type="button"
                          onClick={handleGenerateRandomPassword}
                          className="w-full mt-2 py-2 bg-slate-100 hover:bg-slate-200 text-slate-750 font-bold rounded-xl transition-all cursor-pointer text-center"
                        >
                          توليد كلمة مرور عشوائية جديدة
                        </button>
                      </div>

                    </div>
                  </div>

                </div>

                {/* Tenant Stats & Subscriptions Column */}
                <div className="lg:col-span-2 space-y-6">
                  
                  {/* Aggregated Usage stats */}
                  <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
                    <h3 className="text-sm font-bold text-slate-800 mb-4">احصائيات ومؤشرات استخدام المنصة</h3>
                    
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      
                      <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl text-right">
                        <span className="text-xs text-slate-400 font-semibold block">الفروع المنشأة</span>
                        <span className="text-2xl font-extrabold text-slate-850">{selectedTenant.branchesCount} / {selectedTenant.branchesLimit || 3}</span>
                        <p className="text-[9px] text-slate-450 mt-1 font-semibold">فروع العيادة الحالية</p>
                      </div>

                      <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl text-right">
                        <span className="text-xs text-slate-400 font-semibold block">المستخدمين المسجلين</span>
                        <span className="text-2xl font-extrabold text-slate-850">{selectedTenant.usersCount} / {selectedTenant.usersLimit || 10}</span>
                        <p className="text-[9px] text-slate-450 mt-1 font-semibold">أطباء واستقبال وصيادلة</p>
                      </div>

                      <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl text-right">
                        <span className="text-xs text-slate-400 font-semibold block">المرضى الكلي</span>
                        <span className="text-2xl font-extrabold text-slate-850">{selectedTenant.patientsCount}</span>
                        <p className="text-[9px] text-slate-450 mt-1 font-semibold">ملفات مراجعين مخزونة</p>
                      </div>

                      <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl text-right">
                        <span className="text-xs text-slate-400 font-semibold block">مواضيع/حجوزات 30 يوم</span>
                        <span className="text-2xl font-extrabold text-slate-850">{selectedTenant.appointments30Days}</span>
                        <p className="text-[9px] text-slate-450 mt-1 font-semibold">مواعيد كشف مسجلة</p>
                      </div>

                    </div>
                  </div>

                  {/* ADVANCED LICENSING & SUBSCRIPTION MANAGER CARD (NEW ADVANCED FEATURE) */}
                  <div className="bg-white border border-slate-100 rounded-2xl p-6 space-y-5 shadow-sm text-xs">
                    <div className="border-b border-slate-100 pb-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Award className="w-5 h-5 text-purple-650" />
                        <h3 className="text-sm font-bold text-slate-800">إدارة الاشتراكات والتراخيص المتقدمة (SaaS Licensing)</h3>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      
                      {/* Lifetime License activator */}
                      <div className="space-y-3 bg-slate-50 border border-slate-150 p-4 rounded-2xl flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-1.5 text-purple-700 font-bold mb-1">
                            <CheckCircle className="w-4 h-4" />
                            <span>ترقية لترخيص دائم مدى الحياة (Lifetime)</span>
                          </div>
                          <p className="text-[10px] text-slate-500 leading-relaxed font-semibold">
                            عند تفعيل هذا الخيار، سيتم تسجيل دفعة مالية بقيمة 5,000,000 د.ع بالسيستم لمرة واحدة فقط وإعفاء العيادة من الرسوم الدورية القادمة مدى الحياة.
                          </p>
                        </div>

                        <div className="pt-2">
                          {selectedTenant.subscription.billingCycle === 'lifetime' ? (
                            <div className="p-2.5 bg-purple-100 border border-purple-200 text-purple-800 rounded-xl font-bold text-center">
                              العيادة حاصلة على ترخيص دائم مدى الحياة ✓
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleActivateLifetimeLicense(selectedTenant.tenantId)}
                              className="w-full py-2.5 bg-purple-600 hover:bg-purple-550 text-white rounded-xl font-bold shadow-sm shadow-purple-100 cursor-pointer text-center"
                            >
                              شراء وتفعيل ترخيص مدى الحياة (Lifetime)
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Custom Trial Period form */}
                      <div className="space-y-3 bg-slate-50 border border-slate-150 p-4 rounded-2xl flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-1.5 text-amber-700 font-bold mb-1">
                            <Hourglass className="w-4 h-4" />
                            <span>منح/تحديث فترة تجريبية مخصصة (Custom Trial)</span>
                          </div>
                          <p className="text-[10px] text-slate-500 leading-relaxed font-semibold">
                            يمكنك يدوياً تحويل حالة العيادة إلى الفترة التجريبية وتحديد عدد الأيام التي تريد إتاحتها لهم للتجربة من تاريخ اليوم.
                          </p>
                        </div>

                        <form onSubmit={handleGrantCustomTrial} className="space-y-2 pt-2">
                          <div className="flex items-center gap-2">
                            <label className="text-[10px] font-bold text-slate-600 shrink-0">أيام التجربة:</label>
                            <input 
                              type="number"
                              value={customTrialDays}
                              onChange={(e) => setCustomTrialDays(e.target.value)}
                              placeholder="30"
                              min="1"
                              max="365"
                              className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-slate-850 text-center font-mono font-bold focus:outline-none focus:ring-1 focus:ring-purple-500 text-xs"
                              required
                            />
                          </div>
                          <button
                            type="submit"
                            className="w-full py-2 bg-amber-600 hover:bg-amber-550 text-white rounded-xl font-bold shadow-sm shadow-amber-100 cursor-pointer text-center"
                          >
                            منح ترخيص تجريبي
                          </button>
                        </form>
                      </div>

                    </div>
                  </div>

                  {/* RESOURCE LIMITS & CLINIC INFO EDITOR (NEW ADVANCED FEATURE) */}
                  <div className="bg-white border border-slate-100 rounded-2xl p-6 space-y-4 shadow-sm text-xs">
                    <div className="border-b border-slate-100 pb-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Edit3 className="w-5 h-5 text-purple-650" />
                        <h3 className="text-sm font-bold text-slate-800">تعديل بيانات العيادة وحصص المنصة (Resources & Details)</h3>
                      </div>
                    </div>

                    <form onSubmit={handleUpdateTenantInfo} className="space-y-4 font-semibold">
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-slate-500 mb-1.5">اسم العيادة الطبية / المجمع</label>
                          <input 
                            name="name"
                            type="text"
                            defaultValue={selectedTenant.name}
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-1 focus:ring-purple-500"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-slate-500 mb-1.5">اسم الطبيب/المسؤول</label>
                          <input 
                            name="ownerName"
                            type="text"
                            defaultValue={selectedTenant.owner.name}
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-1 focus:ring-purple-500"
                            required
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-slate-500 mb-1.5">هاتف الاتصال</label>
                          <input 
                            name="phone"
                            type="text"
                            defaultValue={selectedTenant.owner.phone}
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-1 focus:ring-purple-500"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-slate-500 mb-1.5">البريد الإلكتروني</label>
                          <input 
                            name="email"
                            type="email"
                            defaultValue={selectedTenant.owner.email}
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-1 focus:ring-purple-500 font-mono text-left"
                            required
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-100 pt-3.5">
                        <div>
                          <label className="block text-slate-500 mb-1.5 font-bold">الحد الأقصى للفروع (Branches Quota)</label>
                          <input 
                            name="branchesLimit"
                            type="number"
                            defaultValue={selectedTenant.branchesLimit || 3}
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-mono font-bold focus:outline-none focus:ring-1 focus:ring-purple-500"
                            min="1"
                            max="50"
                            required
                          />
                          <span className="text-[9px] text-slate-400 block mt-1 font-semibold">* العيادة تمتلك حالياً {selectedTenant.branchesCount} فرع مستخدم</span>
                        </div>
                        <div>
                          <label className="block text-slate-500 mb-1.5 font-bold">الحد الأقصى للمستخدمين (Users Quota)</label>
                          <input 
                            name="usersLimit"
                            type="number"
                            defaultValue={selectedTenant.usersLimit || 10}
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-mono font-bold focus:outline-none focus:ring-1 focus:ring-purple-500"
                            min="1"
                            max="200"
                            required
                          />
                          <span className="text-[9px] text-slate-400 block mt-1 font-semibold">* العيادة تمتلك حالياً {selectedTenant.usersCount} مستخدم نشط</span>
                        </div>
                      </div>

                      <div className="flex justify-end pt-2">
                        <button
                          type="submit"
                          className="px-5 py-2.5 bg-purple-600 hover:bg-purple-550 text-white font-bold rounded-xl shadow-sm shadow-purple-100 cursor-pointer"
                        >
                          حفظ كافة تعديلات العيادة
                        </button>
                      </div>

                    </form>
                  </div>

                  {/* Billing history for this tenant */}
                  <div className="bg-white border border-slate-100 rounded-2xl p-6 space-y-4 shadow-sm">
                    <div className="flex justify-between items-center">
                      <h3 className="text-sm font-bold text-slate-800 font-sans">سجل فواتير ودفعات الاشتراك السابقة للعيادة</h3>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-right text-xs">
                        <thead className="bg-slate-50 text-slate-505 border-b border-slate-100">
                          <tr>
                            <th className="p-3 font-bold">رقم المعاملة</th>
                            <th className="p-3 font-bold">تاريخ الاستلام</th>
                            <th className="p-3 font-bold">المبلغ المسدد</th>
                            <th className="p-3 font-bold">طريقة التحويل</th>
                            <th className="p-3 font-bold">الحالة</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                          {selectedTenantPayments.length === 0 ? (
                            <tr>
                              <td colSpan="5" className="p-4 text-center text-slate-400 font-semibold">لم يتم تسجيل أي مدفوعات سابقة لهذه العيادة.</td>
                            </tr>
                          ) : (
                            selectedTenantPayments.map((p) => (
                              <tr key={p.id} className="hover:bg-slate-50/30">
                                <td className="p-3 font-mono font-bold text-slate-500">{p.id}</td>
                                <td className="p-3 font-semibold">{p.date}</td>
                                <td className="p-3 font-bold text-slate-800">{p.amount.toLocaleString('ar-IQ')} د.ع</td>
                                <td className="p-3 font-semibold">{p.method}</td>
                                <td className="p-3">
                                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-100 font-bold text-[10px]">
                                    مكتمل
                                  </span>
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


          {/* -------------------- SECTION 3: BILLING & SUBSCRIPTIONS -------------------- */}
          {activeSection === 'billing' && !selectedTenantId && (
            <div className="space-y-4">
              
              {/* Search and Filters */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-white rounded-2xl border border-slate-150 shadow-sm">
                <div className="relative">
                  <input
                    type="text"
                    value={paymentSearch}
                    onChange={(e) => setPaymentSearch(e.target.value)}
                    placeholder="ابحث برقم المعاملة أو اسم العيادة..."
                    className="w-full pl-3 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 text-sm"
                  />
                  <Search className="absolute right-3.5 top-3.5 w-4 h-4 text-slate-400" />
                </div>

                <div>
                  <select
                    value={paymentMethodFilter}
                    onChange={(e) => setPaymentMethodFilter(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-750 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 text-sm font-semibold"
                  >
                    <option value="all">كل طرق الدفع</option>
                    <option value="زين كاش">زين كاش</option>
                    <option value="تحويل بنكي">تحويل بنكي</option>
                    <option value="نقدي">نقدي مباشر</option>
                  </select>
                </div>

                <div className="flex items-center justify-end text-xs text-slate-400 font-semibold">
                  <span>تم العثور على {filteredPayments.length} معاملة مالية</span>
                </div>
              </div>

              {/* Upcoming renewals alert panel */}
              <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm">
                <h3 className="text-sm font-bold text-slate-800 mb-3">مواعيد تجديد اشتراكات SaaS القريبة</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {tenants
                    .filter(t => t.subscription.renewalDate !== 'lifetime')
                    .map(t => {
                      const today = new Date();
                      const renewal = new Date(t.subscription.renewalDate);
                      const diffTime = renewal - today;
                      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                      return { ...t, diffDays };
                    })
                    .sort((a, b) => a.diffDays - b.diffDays)
                    .slice(0, 3)
                    .map((t) => (
                      <div key={t.tenantId} className="p-4 bg-slate-50 border border-slate-150 rounded-xl flex items-center justify-between text-xs hover:bg-slate-100/50 transition-all">
                        <div className="space-y-1">
                          <span className="font-bold text-slate-800 block">{t.name}</span>
                          <span className="text-slate-400 font-semibold">تاريخ التجديد: {t.subscription.renewalDate}</span>
                        </div>
                        <div className="text-left space-y-1 font-semibold">
                          <span className={`px-2 py-0.5 rounded font-bold block text-center border ${
                            t.diffDays < 0 ? 'bg-red-50 border-red-200 text-red-700' :
                            t.diffDays <= 7 ? 'bg-amber-50 border-amber-200 text-amber-700' :
                            'bg-slate-100 border-slate-200 text-slate-600'
                          }`}>
                            {t.diffDays < 0 ? `متأخر بـ ${Math.abs(t.diffDays)} يوم` :
                             t.diffDays === 0 ? 'اليوم' : `خلال ${t.diffDays} يوم`}
                          </span>
                          <span className="text-[10px] text-slate-450 block font-bold">
                            {(t.subscription.amount).toLocaleString('ar-IQ')} د.ع
                          </span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              {/* Payments History table */}
              <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-sm">
                    <thead className="bg-slate-50 text-slate-550 text-xs border-b border-slate-100">
                      <tr>
                        <th className="p-4 font-bold">معرف المعاملة</th>
                        <th className="p-4 font-bold">تاريخ الدفعة</th>
                        <th className="p-4 font-bold">العيادة / المجمع</th>
                        <th className="p-4 font-bold">القيمة المستلمة</th>
                        <th className="p-4 font-bold">طريقة الدفع المستعملة</th>
                        <th className="p-4 font-bold">حالة العملية</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {filteredPayments.length === 0 ? (
                        <tr>
                          <td colSpan="6" className="p-8 text-center text-slate-400 font-semibold">لا توجد دفعات اشتراك مسجلة.</td>
                        </tr>
                      ) : (
                        filteredPayments.map((p) => (
                          <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="p-4 font-mono text-slate-505 text-xs font-bold">{p.id}</td>
                            <td className="p-4 text-xs font-semibold text-slate-500">{p.date}</td>
                            <td className="p-4 font-bold text-slate-800">{p.tenantName}</td>
                            <td className="p-4 font-extrabold text-purple-600">
                              {p.amount.toLocaleString('ar-IQ')} <span className="text-xs font-semibold">د.ع</span>
                            </td>
                            <td className="p-4 text-xs font-semibold">{p.method}</td>
                            <td className="p-4">
                              <span className="px-2.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-100 font-bold text-xs">
                                ناجحة ومؤكدة
                              </span>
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


          {/* -------------------- SECTION 4: PLATFORM ANALYTICS -------------------- */}
          {activeSection === 'analytics' && (
            <div className="space-y-6">
              
              {/* SaaS Metrics Row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                
                <div className="p-5 bg-white border border-slate-100 rounded-2xl shadow-sm">
                  <span className="text-xs text-slate-450 font-semibold">معدل الاحتفاظ بالعملاء (Retention Rate)</span>
                  <h3 className="text-2xl font-extrabold text-slate-800 mt-1">92.4%</h3>
                  <p className="text-[9px] text-slate-400 font-semibold mt-1">معدل إلغاء تجديد الاشتراكات (Churn): 7.6%</p>
                </div>

                <div className="p-5 bg-white border border-slate-100 rounded-2xl shadow-sm">
                  <span className="text-xs text-slate-450 font-semibold">متوسط عدد الفروع لكل مشترك</span>
                  <h3 className="text-2xl font-extrabold text-slate-800 mt-1">1.8 فرع</h3>
                  <p className="text-[9px] text-slate-400 font-semibold mt-1">مؤشر توسع نشاط العيادات الجغرافي</p>
                </div>

                <div className="p-5 bg-white border border-slate-100 rounded-2xl shadow-sm">
                  <span className="text-xs text-slate-450 font-semibold">متوسط الموظفين لكل عيادة</span>
                  <h3 className="text-2xl font-extrabold text-slate-800 mt-1">6.8 مستخدم</h3>
                  <p className="text-[9px] text-slate-400 font-semibold mt-1">عدد حسابات الأطباء والاستقبال المنشأة</p>
                </div>

              </div>

              {/* Activity charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* Ranking by Activity level */}
                <div className="bg-white border border-slate-100 rounded-2xl p-5 space-y-4 shadow-sm">
                  <h3 className="text-sm font-bold text-slate-800">مقارنة النشاط الإجمالي للعيادات (الحجوزات والمرضى)</h3>
                  
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={tenantActivityData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="name" stroke="#64748b" fontSize={9} />
                        <YAxis stroke="#64748b" fontSize={10} />
                        <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', color: '#1e293b' }} />
                        <Legend />
                        <Bar dataKey="appointments" name="المواعيد لآخر 30 يوم" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="patients" name="إجمالي ملفات المرضى" fill="#10b981" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Growth Rate of Subscribed Clinics */}
                <div className="bg-white border border-slate-100 rounded-2xl p-5 space-y-4 shadow-sm">
                  <h3 className="text-sm font-bold text-slate-800">مخطط تطور وتراكم أعداد المشتركين بالمنصة</h3>
                  
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={monthlyRevenueData}>
                        <defs>
                          <linearGradient id="colorClinicsLight" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.25}/>
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="month" stroke="#64748b" fontSize={11} />
                        <YAxis stroke="#64748b" fontSize={11} />
                        <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', color: '#1e293b' }} />
                        <Area type="monotone" dataKey="clinics" name="العيادات المشتركة" stroke="#10b981" fill="url(#colorClinicsLight)" strokeWidth={2.5} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

              </div>

            </div>
          )}


          {/* -------------------- SECTION 5: TECH SUPPORT -------------------- */}
          {activeSection === 'support' && (
            <div className="space-y-4">
              
              {/* Filters */}
              <div className="flex justify-between items-center p-4 bg-white rounded-2xl border border-slate-150 shadow-sm text-xs font-semibold">
                <div className="flex items-center gap-3">
                  <span className="text-slate-400 font-bold">تصفية التذاكر:</span>
                  <button 
                    onClick={() => setTicketStatusFilter('all')}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                      ticketStatusFilter === 'all' ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-505 hover:bg-slate-50'
                    }`}
                  >
                    الكل ({tickets.length})
                  </button>
                  <button 
                    onClick={() => setTicketStatusFilter('open')}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                      ticketStatusFilter === 'open' ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-505 hover:bg-slate-50'
                    }`}
                  >
                    مفتوح ({tickets.filter(t => t.status === 'open').length})
                  </button>
                  <button 
                    onClick={() => setTicketStatusFilter('in_progress')}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                      ticketStatusFilter === 'in_progress' ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-505 hover:bg-slate-50'
                    }`}
                  >
                    قيد المتابعة ({tickets.filter(t => t.status === 'in_progress').length})
                  </button>
                  <button 
                    onClick={() => setTicketStatusFilter('resolved')}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                      ticketStatusFilter === 'resolved' ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-505 hover:bg-slate-50'
                    }`}
                  >
                    تم الحل ({tickets.filter(t => t.status === 'resolved').length})
                  </button>
                </div>
              </div>

              {/* Tickets Table */}
              <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-sm">
                    <thead className="bg-slate-50 text-slate-550 text-xs border-b border-slate-100">
                      <tr>
                        <th className="p-4 font-bold">المعرف</th>
                        <th className="p-4 font-bold">العيادة الطبية</th>
                        <th className="p-4 font-bold">الموضوع / المشكلة الطارئة</th>
                        <th className="p-4 font-bold">تاريخ الطلب</th>
                        <th className="p-4 font-bold">مستوى الأهمية</th>
                        <th className="p-4 font-bold">حالة التذكرة</th>
                        <th className="p-4 font-bold text-center">الإجراءات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {filteredTickets.length === 0 ? (
                        <tr>
                          <td colSpan="7" className="p-8 text-center text-slate-400 font-semibold">لا توجد طلبات دعم فني في هذا التصنيف.</td>
                        </tr>
                      ) : (
                        filteredTickets.map((tk) => (
                          <tr key={tk.id} className="hover:bg-slate-50/50 transition-colors text-xs">
                            <td className="p-4 font-mono font-bold text-purple-600">{tk.id}</td>
                            <td className="p-4 font-bold text-slate-800">{tk.tenantName}</td>
                            <td className="p-4 text-slate-650 font-semibold">{tk.title}</td>
                            <td className="p-4 text-slate-450 font-semibold">{tk.date}</td>
                            <td className="p-4">
                              <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${
                                tk.priority === 'high' ? 'bg-red-50 text-red-750 border-red-100' :
                                tk.priority === 'medium' ? 'bg-amber-50 text-amber-750 border-amber-100' :
                                'bg-slate-100 text-slate-500'
                              }`}>
                                {tk.priority === 'high' ? 'عاجلة جداً' : tk.priority === 'medium' ? 'متوسطة' : 'عادية'}
                              </span>
                            </td>
                            <td className="p-4">
                              <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${
                                tk.status === 'open' ? 'bg-red-50 text-red-700 border-red-100' :
                                tk.status === 'in_progress' ? 'bg-amber-50 text-amber-700 border-amber-100' :
                                'bg-emerald-50 text-emerald-700 border-emerald-100'
                              }`}>
                                {tk.status === 'open' ? 'مفتوحة' :
                                 tk.status === 'in_progress' ? 'قيد المتابعة' : 'تم الحل'}
                              </span>
                            </td>
                            <td className="p-4 text-center">
                              <div className="flex items-center justify-center gap-1.5 font-bold">
                                {tk.status === 'open' && (
                                  <button
                                    onClick={() => handleProgressTicket(tk.id)}
                                    className="px-2 py-1 bg-amber-600 hover:bg-amber-550 text-white rounded text-[10px] cursor-pointer shadow-sm shadow-amber-100"
                                  >
                                    متابعة الطلب
                                  </button>
                                )}
                                {tk.status !== 'resolved' && (
                                  <button
                                    onClick={() => handleResolveTicket(tk.id)}
                                    className="px-2 py-1 bg-emerald-600 hover:bg-emerald-555 text-white rounded text-[10px] cursor-pointer shadow-sm shadow-emerald-100"
                                  >
                                    حل وإغلاق
                                  </button>
                                )}
                                {tk.status === 'resolved' && (
                                  <span className="text-slate-400 font-semibold">مكتمل ومغلق</span>
                                )}
                              </div>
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


          {/* -------------------- SECTION 6: SETTINGS & BROADCASTS -------------------- */}
          {activeSection === 'settings' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Broadcast Notification Form */}
              <div className="bg-white border border-slate-100 rounded-2xl p-6 space-y-4 shadow-sm">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">إرسال إشعار عام جماعي للعيادات (System Broadcast)</h3>
                  <p className="text-xs text-slate-450 font-semibold mt-1">
                    سيظهر هذا التنبيه في شاشات مدراء العيادات فور إرساله لإعلامهم بالتحديثات أو الصيانة المجدولة.
                  </p>
                </div>

                <form onSubmit={handleBroadcastSubmit} className="space-y-4 text-right text-xs font-semibold">
                  <div>
                    <label className="block font-bold text-slate-650 mb-1.5">عنوان الإشعار</label>
                    <input
                      name="bcTitle"
                      type="text"
                      placeholder="مثال: أعمال صيانة وتحديث مجدول للنظام"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-850 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-650 mb-1.5">مضمون الإعلان بالتفصيل</label>
                    <textarea
                      name="bcContent"
                      rows="4"
                      placeholder="اكتب التنبيه هنا..."
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-850 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
                      required
                    ></textarea>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-purple-600 hover:bg-purple-550 text-white rounded-xl font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm shadow-purple-100"
                  >
                    <Send className="w-4 h-4" />
                    <span>إرسال وبث التنبيه للكل</span>
                  </button>
                </form>
              </div>

              {/* Changelog & History split */}
              <div className="space-y-6">
                
                {/* Broadcast history list */}
                <div className="bg-white border border-slate-100 rounded-2xl p-6 space-y-4 shadow-sm">
                  <h3 className="text-sm font-bold text-slate-800">سجل الإشعارات وبث البيانات السابقة</h3>
                  
                  <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
                    {broadcasts.length === 0 ? (
                      <p className="text-xs text-slate-400 font-semibold">لم يتم بث إعلانات بعد.</p>
                    ) : (
                      broadcasts.map((bc) => (
                        <div key={bc.id} className="p-3 bg-slate-50 border border-slate-150 rounded-xl space-y-1.5">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-bold text-slate-800">{bc.title}</span>
                            <span className="text-[10px] text-slate-400 font-semibold">{bc.date}</span>
                          </div>
                          <p className="text-[10px] text-slate-500 leading-relaxed font-semibold">{bc.content}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Changelog Log */}
                <div className="bg-white border border-slate-100 rounded-2xl p-6 space-y-4 shadow-sm">
                  <h3 className="text-sm font-bold text-slate-800">تحديثات وسجلات تغيير النظام (Changelog)</h3>
                  
                  <div className="space-y-3">
                    {changelog.map((c, idx) => (
                      <div key={idx} className="space-y-1 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 bg-purple-50 text-purple-700 border border-purple-100 rounded text-[9px] font-mono font-bold">{c.version}</span>
                          <span className="font-bold text-slate-800">{c.title}</span>
                          <span className="text-[10px] text-slate-400 font-semibold mr-auto">{c.date}</span>
                        </div>
                        <ul className="list-disc list-inside text-[10px] text-slate-500 space-y-1 pl-4 text-right font-semibold">
                          {c.items.map((item, itemIdx) => (
                            <li key={itemIdx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

            </div>
          )}

        </main>
      </div>


      {/* ==================== ONBOARDING FORM MODAL ==================== */}
      {onboardingOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center p-4 z-50 animate-fade-in">
          <div className="w-full max-w-lg bg-white border border-slate-150 rounded-2xl shadow-2xl p-6 space-y-5 text-right relative">
            
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-md font-bold text-slate-800">تسجيل عيادة طبية بالمنصة (Onboarding)</h3>
              <button 
                onClick={() => setOnboardingOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleOnboardingSubmit} className="space-y-4 text-xs font-semibold">
              
              <div>
                <label className="block text-slate-600 mb-1.5 font-bold">اسم العيادة الطبية / المجمع</label>
                <input
                  name="clinicName"
                  type="text"
                  placeholder="مثال: مجمع الشفاء التخصصي"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-600 mb-1.5 font-bold">اسم الطبيب/المدير المسؤول</label>
                  <input
                    name="ownerName"
                    type="text"
                    placeholder="مثال: د. علي الربيعي"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1.5 font-bold">رقم الهاتف للاتصال</label>
                  <input
                    name="ownerPhone"
                    type="tel"
                    placeholder="مثال: 07701112223"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-600 mb-1.5 font-bold">البريد الإلكتروني للفوترة</label>
                  <input
                    name="ownerEmail"
                    type="email"
                    placeholder="example@clinic.com"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 font-mono text-left"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1.5 font-bold font-sans">تاريخ بدء الاشتراك</label>
                  <input
                    name="startDate"
                    type="date"
                    defaultValue={new Date().toISOString().split('T')[0]}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-600 mb-1.5 font-bold">دورة الفوترة والتكلفة الافتراضية</label>
                <select
                  name="billingCycle"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 text-xs font-semibold"
                >
                  <option value="monthly">باقة شاملة: شهري (150,000 د.ع)</option>
                  <option value="yearly">باقة شاملة: سنوي (1,500,000 د.ع - خصم شهرين)</option>
                </select>
              </div>

              <div className="p-3 bg-purple-50 border border-purple-100 rounded-xl text-purple-700 leading-relaxed font-semibold">
                * ملاحظة: سيقوم النظام بتخصيص مساحة تخزين معزولة وتوليد حساب "مدير عام" أولي لتتمكن العيادة من تهيئة فروعها الخاصة بشكل آمن.
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setOnboardingOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer font-bold"
                >
                  إلغاء الأمر
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-555 text-white rounded-lg font-bold transition-colors cursor-pointer shadow-sm shadow-purple-100"
                >
                  تسجيل وتوليد الحساب
                </button>
              </div>

            </form>
          </div>
        </div>
      )}


      {/* ==================== ONBOARDING SUCCESS SCREEN ==================== */}
      {onboardedTenantInfo && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center p-4 z-50 animate-fade-in">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl p-6 space-y-6 text-right relative">
            
            <div className="text-center space-y-2">
              <div className="inline-flex p-3 bg-emerald-50 text-emerald-600 rounded-full border border-emerald-100 shadow-sm">
                <Check className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">تم تهيئة حساب العيادة بنجاح!</h3>
              <p className="text-xs text-slate-400 font-semibold">
                تم إنشاء قاعدة البيانات المعزولة للعيادة "{onboardedTenantInfo.name}" بنجاح.
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-150 rounded-xl p-4 space-y-3 text-xs font-semibold">
              <div>
                <span className="text-slate-400 block mb-0.5">معرف عزل البيانات (Tenant ID)</span>
                <span className="font-mono text-purple-600 font-bold text-sm block">{onboardedTenantInfo.tenantId}</span>
              </div>

              <div className="border-t border-slate-200 pt-3">
                <span className="text-slate-450 block mb-1">حساب المدير العام الأولي للعيادة (GM Account)</span>
                
                <div className="space-y-1.5 bg-white p-3 rounded-lg border border-slate-150">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">اسم المستخدم:</span>
                    <span className="font-mono text-slate-700 font-bold">{onboardedTenantInfo.username}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">كلمة المرور:</span>
                    <span className="font-mono text-emerald-650 font-bold">{onboardedTenantInfo.password}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="text-xs text-amber-700 bg-amber-50 border border-amber-200 p-3 rounded-xl leading-relaxed font-semibold">
              ⚠️ يرجى نسخ هذه البيانات ومشاركتها مع مسؤول العيادة. لن يتم عرض كلمة المرور هذه مجدداً لأسباب أمنية.
            </div>

            <button
              onClick={() => setOnboardedTenantInfo(null)}
              className="w-full py-2.5 bg-purple-600 hover:bg-purple-555 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm shadow-purple-100"
            >
              فهمت، حفظ وإغلاق
            </button>

          </div>
        </div>
      )}


      {/* ==================== MANUAL PAYMENT MODAL ==================== */}
      {manualPaymentOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-center items-center p-4 z-50 animate-fade-in">
          <div className="w-full max-w-md bg-white border border-slate-150 rounded-2xl shadow-2xl p-6 space-y-5 text-right relative">
            
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-md font-bold text-slate-800">تسجيل دفعة اشتراك مستلمة يدوياً</h3>
              <button 
                onClick={() => setManualPaymentOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleManualPaymentSubmit} className="space-y-4 text-xs font-semibold">
              
              <div>
                <label className="block text-slate-650 mb-1.5 font-bold">حدد العيادة الطبية المشتركة</label>
                <select
                  name="paymentTenantId"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 text-xs"
                  required
                >
                  <option value="">-- اختر العيادة --</option>
                  {tenants.map(t => (
                    <option key={t.tenantId} value={t.tenantId}>
                      {t.name} ({t.tenantId}) - {t.subscription.billingCycle === 'monthly' ? 'شهري' : 
                       t.subscription.billingCycle === 'yearly' ? 'سنوي' : 'مدى الحياة'}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-650 mb-1.5 font-bold">المبلغ المستلم بالدينار العراقي (د.ع)</label>
                <input
                  name="paymentAmount"
                  type="number"
                  placeholder="مثال: 150000"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 font-mono text-left"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-650 mb-1.5 font-bold">طريقة التحويل المستعملة</label>
                  <select
                    name="paymentMethod"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 text-xs"
                  >
                    <option value="زين كاش">زين كاش</option>
                    <option value="تحويل بنكي">تحويل بنكي</option>
                    <option value="نقدي">نقدي مباشر</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-650 mb-1.5 font-bold">تاريخ الاستلام</label>
                  <input
                    name="paymentDate"
                    type="date"
                    defaultValue={new Date().toISOString().split('T')[0]}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 text-xs"
                    required
                  />
                </div>
              </div>

              <div className="p-3 bg-purple-50 border border-purple-100 rounded-xl text-purple-700 leading-relaxed font-semibold">
                * ملاحظة: تسجيل الدفعة سيقوم تلقائياً بتجديد تاريخ انتهاء صلاحية العيادة وإلغاء التعليق إذا كانت معلقة.
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setManualPaymentOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer font-bold"
                >
                  إلغاء الأمر
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-550 text-white rounded-lg font-bold transition-colors cursor-pointer shadow-sm shadow-purple-100"
                >
                  تسجيل دفعة الاشتراك
                </button>
              </div>

            </form>
          </div>
        </div>
      )}


      {/* ==================== TOAST NOTIFICATION CONTAINER ==================== */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none select-none max-w-sm w-full">
        {toasts.map(toast => (
          <div 
            key={toast.id} 
            className={`p-4 rounded-xl shadow-lg border text-xs font-bold flex items-center gap-2.5 pointer-events-auto animate-fade-in translate-x-0 transition-transform ${
              toast.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' :
              toast.type === 'warning' ? 'bg-amber-50 border-amber-200 text-amber-800' :
              toast.type === 'danger' ? 'bg-red-50 border-red-200 text-red-800' :
              'bg-blue-50 border-blue-200 text-blue-800'
            }`}
          >
            <CheckCircle className="w-4.5 h-4.5 shrink-0" />
            <span className="font-sans leading-none">{toast.message}</span>
          </div>
        ))}
      </div>


      {/* ==================== SIMULATED DOWNLOAD PROGRESS TOAST ==================== */}
      {exportingProgress !== null && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-white border border-slate-150 shadow-2xl p-4 rounded-2xl w-80 text-right space-y-3 font-sans animate-fade-in">
          <div className="flex items-center gap-3">
            <ArrowDownToLine className="w-5 h-5 text-purple-650 animate-bounce" />
            <div className="flex-1 min-w-0">
              <span className="text-xs font-bold text-slate-800 block truncate">جاري تصدير وتحميل تقرير البيانات...</span>
              <span className="text-[10px] text-slate-400 font-semibold truncate block">{exportFileName}</span>
            </div>
            <span className="text-xs font-extrabold text-purple-650">{exportingProgress}%</span>
          </div>

          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <div className="bg-purple-600 h-2 transition-all duration-300" style={{ width: `${exportingProgress}%` }}></div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="py-4 border-t border-slate-200 bg-white text-center text-xs text-slate-400 font-semibold select-none">
        <p>لوحة تحكم مزود خدمة نظام شِفاء SaaS الطبي © 2026. عزل بيانات تشغيلية مفعل بنسبة 100%.</p>
      </footer>
    </div>
  );
}
