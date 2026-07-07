import express from 'express';
import mysql from 'mysql2/promise';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' })); // Support large JSON payloads for clinic data

// --- CONFIGURATION ---
const PORT = process.env.PORT || 5000;

// Database Connection Config
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'u373534319_clinc',
  password: process.env.DB_PASSWORD || 'clinc7976A',
  database: process.env.DB_NAME || 'u373534319_clinc',
  connectTimeout: 5000
};

let db = null;
let useFallback = false;

// Fallback In-Memory Data Store (Used if MySQL connection fails)
const fallbackStore = {
  tenants: [],
  tenant_storage: {},
  payments: [],
  tickets: [],
  broadcasts: [],
  activities: []
};

// Initialize In-Memory mock data if fallback is triggered
const initFallbackData = () => {
  console.log("⚠️ Fallback Mode Triggered: Loading default mock datasets into server memory.");
  
  // Seed basic initial tenants
  fallbackStore.tenants = [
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
        billingCycle: "monthly",
        status: "active",
        paymentStatus: "paid",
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
        renewalDate: "2026-06-30",
        billingCycle: "monthly",
        status: "suspended",
        paymentStatus: "late",
        amount: 150000
      }
    }
  ];

  fallbackStore.payments = [
    { id: "TX1001", tenantId: "T101", tenantName: "مستشفى الحياة التخصصي", date: "2026-06-28", amount: 150000, method: "زين كاش", status: "completed" },
    { id: "TX1002", tenantId: "T102", tenantName: "مركز النخبة لطب الأسنان", date: "2025-10-15", amount: 1500000, method: "تحويل بنكي", status: "completed" }
  ];

  fallbackStore.tickets = [
    { id: "TK201", tenantId: "T101", tenantName: "مستشفى الحياة التخصصي", title: "بطء في تحميل شارت الأرباح في فرع بغداد", priority: "medium", status: "open", date: "2026-07-02" }
  ];

  fallbackStore.broadcasts = [
    { id: "BC301", title: "صيانة مجدولة للمنصة", content: "تنبيه لكافة المستخدمين: صيانة دورية مجدولة لخوادم النظام يوم الجمعة القادم.", date: "2026-06-29" }
  ];

  fallbackStore.activities = [
    { id: 1, text: "تسجيل دخول مجمع الشفاء الطبي بنجاح", time: "منذ دقيقتين", type: "info" }
  ];
};

// Try connecting to MySQL Database
async function connectDb() {
  try {
    db = await mysql.createConnection(dbConfig);
    console.log(`✅ Successfully connected to MySQL database: ${dbConfig.database} on ${dbConfig.host}`);
    useFallback = false;
  } catch (err) {
    console.error(`❌ MySQL connection failed: ${err.message}`);
    useFallback = true;
    initFallbackData();
  }
}
connectDb();


// --- REST API ENDPOINTS ---

// 1. Auth Endpoint (Login)
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  
  if (username === 'admin' && password === 'admin123') {
    return res.json({ success: true, role: 'super_admin' });
  }

  // Tenant/Clinic login check
  const tenantIdUpper = username.replace('gm_', '').toUpperCase();
  
  if (useFallback) {
    const tenant = fallbackStore.tenants.find(t => t.tenantId === tenantIdUpper && t.password === password);
    if (tenant) {
      if (tenant.subscription.status === 'suspended') {
        return res.status(403).json({ success: false, message: 'حساب العيادة معلق حالياً بسبب متأخرات الدفع. يرجى التواصل مع الدعم الفني.' });
      }
      return res.json({ success: true, role: 'tenant', tenantId: tenant.tenantId, tenant });
    }
  } else {
    try {
      const [rows] = await db.execute(
        'SELECT * FROM tenants WHERE tenant_id = ? AND password = ?',
        [tenantIdUpper, password]
      );
      if (rows.length > 0) {
        const tenant = rows[0];
        if (tenant.subscription_status === 'suspended') {
          return res.status(433).json({ success: false, message: 'حساب العيادة معلق حالياً بسبب متأخرات الدفع. يرجى التواصل مع الدعم الفني.' });
        }
        
        // Map SQL structure to frontend tenant format
        const formattedTenant = {
          tenantId: tenant.tenant_id,
          name: tenant.name,
          owner: { name: tenant.owner_name, phone: tenant.owner_phone, email: tenant.owner_email },
          branchesLimit: tenant.branches_limit,
          usersLimit: tenant.users_limit,
          subscription: {
            billingCycle: tenant.subscription_cycle,
            status: tenant.subscription_status,
            renewalDate: tenant.subscription_renewal,
            amount: tenant.subscription_amount
          }
        };
        return res.json({ success: true, role: 'tenant', tenantId: tenant.tenant_id, tenant: formattedTenant });
      }
    } catch (e) {
      return res.status(500).json({ success: false, message: e.message });
    }
  }

  res.status(401).json({ success: false, message: 'خطأ في اسم المستخدم أو رمز المرور الخاص بالحساب.' });
});

// Map storage keys to database tables and sync logic
const STORAGE_KEYS = {
  patients: 'مراجعين:كل_البيانات',
  appointments: 'مواعيد:كل_البيانات',
  prescriptions: 'وصفات:كل_البيانات',
  records: 'سجلات:كل_البيانات',
  invoices: 'فواتير:كل_البيانات',
  payments: 'مدفوعات:كل_البيانات',
  expenses: 'مصاريف:كل_البيانات',
  inventory: 'مخزن:كل_البيانات',
  services: 'خدمات:كل_البيانات',
  users: 'مخدمين:كل_البيانات', // Wait, check if users key has typos: 'مستخدمين:كل_البيانات'
  users_correct: 'مستخدمين:كل_البيانات',
  doctors: 'أطباء:كل_البيانات'
};

// Helper: Ensure branch exists and return branch_id
async function resolveBranchId(tenantId, branchName) {
  if (!branchName || branchName === 'الكل') return null;
  
  try {
    const [rows] = await db.execute(
      'SELECT id FROM branches WHERE tenant_id = ? AND name = ?',
      [tenantId, branchName]
    );
    if (rows.length > 0) {
      return rows[0].id;
    }
    
    // Generate simple ID
    const branchId = 'b_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
    await db.execute(
      'INSERT INTO branches (tenant_id, id, name, city) VALUES (?, ?, ?, ?)',
      [tenantId, branchId, branchName, branchName]
    );
    return branchId;
  } catch (err) {
    console.error('Error resolving branch ID:', err);
    return null;
  }
}

// Sync function: Maps frontend array to database table rows
async function syncStorageToSql(tenantId, key, items) {
  if (!Array.isArray(items)) return;

  try {
    if (key === STORAGE_KEYS.doctors) {
      const [rows] = await db.execute('SELECT id FROM doctors WHERE tenant_id = ?', [tenantId]);
      const dbIds = rows.map(r => r.id);
      const incomingIds = items.map(x => x.id);
      
      const toDelete = dbIds.filter(id => !incomingIds.includes(id));
      if (toDelete.length > 0) {
        for (const id of toDelete) {
          await db.execute('DELETE FROM doctors WHERE tenant_id = ? AND id = ?', [tenantId, id]);
        }
      }
      
      for (const doc of items) {
        const branchId = await resolveBranchId(tenantId, doc.branch);
        await db.execute(
          `INSERT INTO doctors 
            (tenant_id, id, name, specialty, branch_id, phone, email, schedule, status, commission_rate)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE 
            name = ?, specialty = ?, branch_id = ?, phone = ?, email = ?, schedule = ?, status = ?, commission_rate = ?`,
          [
            tenantId, doc.id, doc.name, doc.specialty || '', branchId, doc.phone || '', doc.email || '', JSON.stringify({ days: doc.workingDays || [] }), doc.status || 'نشط', doc.shareRate || 0,
            doc.name, doc.specialty || '', branchId, doc.phone || '', doc.email || '', JSON.stringify({ days: doc.workingDays || [] }), doc.status || 'نشط', doc.shareRate || 0
          ]
        );
      }
    } 
    else if (key === STORAGE_KEYS.patients) {
      const [rows] = await db.execute('SELECT id FROM patients WHERE tenant_id = ?', [tenantId]);
      const dbIds = rows.map(r => r.id);
      const incomingIds = items.map(x => x.id);
      
      const toDelete = dbIds.filter(id => !incomingIds.includes(id));
      if (toDelete.length > 0) {
        for (const id of toDelete) {
          await db.execute('DELETE FROM patients WHERE tenant_id = ? AND id = ?', [tenantId, id]);
        }
      }
      
      for (const p of items) {
        const branchId = await resolveBranchId(tenantId, p.branch);
        await db.execute(
          `INSERT INTO patients 
            (tenant_id, id, branch_id, branch, name, gender, age, phone, class, balance, blood_group, address, emergency_contact, insurance_id, notes, chronic_diseases, allergies, past_surgeries, current_meds, family_history, lab_results, vitals)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE 
            branch_id = ?, branch = ?, name = ?, gender = ?, age = ?, phone = ?, class = ?, balance = ?, blood_group = ?, address = ?, emergency_contact = ?, insurance_id = ?, notes = ?, chronic_diseases = ?, allergies = ?, past_surgeries = ?, current_meds = ?, family_history = ?, lab_results = ?, vitals = ?`,
          [
            tenantId, p.id, branchId, p.branch || '', p.name, p.gender || '', p.age || 0, p.phone || '', p.class || 'عادي', p.balance || 0, p.bloodGroup || '', p.address || '', p.emergencyContact || '', p.insuranceId || '', p.notes || '', p.chronicDiseases || '', p.allergies || '', p.pastSurgeries || '', p.currentMeds || '', p.familyHistory || '', JSON.stringify(p.labResults || []), JSON.stringify(p.vitals || []),
            branchId, p.branch || '', p.name, p.gender || '', p.age || 0, p.phone || '', p.class || 'عادي', p.balance || 0, p.bloodGroup || '', p.address || '', p.emergencyContact || '', p.insuranceId || '', p.notes || '', p.chronicDiseases || '', p.allergies || '', p.pastSurgeries || '', p.currentMeds || '', p.familyHistory || '', JSON.stringify(p.labResults || []), JSON.stringify(p.vitals || [])
          ]
        );
      }
    }
    else if (key === STORAGE_KEYS.appointments) {
      const [rows] = await db.execute('SELECT id FROM appointments WHERE tenant_id = ?', [tenantId]);
      const dbIds = rows.map(r => r.id);
      const incomingIds = items.map(x => x.id);
      
      const toDelete = dbIds.filter(id => !incomingIds.includes(id));
      if (toDelete.length > 0) {
        for (const id of toDelete) {
          await db.execute('DELETE FROM appointments WHERE tenant_id = ? AND id = ?', [tenantId, id]);
        }
      }
      
      for (const a of items) {
        const branchId = await resolveBranchId(tenantId, a.branch);
        await db.execute(
          `INSERT INTO appointments 
            (tenant_id, id, branch_id, patient_id, doctor_id, date, time, status, type, reason, billed)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE 
            branch_id = ?, patient_id = ?, doctor_id = ?, date = ?, time = ?, status = ?, type = ?, reason = ?, billed = ?`,
          [
            tenantId, a.id, branchId, a.patientId, a.doctorId, a.date, a.time, a.status || 'منتظر', a.type || 'كشفية', a.reason || '', a.billed ? 1 : 0,
            branchId, a.patientId, a.doctorId, a.date, a.time, a.status || 'منتظر', a.type || 'كشفية', a.reason || '', a.billed ? 1 : 0
          ]
        );
      }
    }
    else if (key === STORAGE_KEYS.records) {
      const [rows] = await db.execute('SELECT id FROM visits WHERE tenant_id = ?', [tenantId]);
      const dbIds = rows.map(r => r.id);
      const incomingIds = items.map(x => x.id);
      
      const toDelete = dbIds.filter(id => !incomingIds.includes(id));
      if (toDelete.length > 0) {
        for (const id of toDelete) {
          await db.execute('DELETE FROM visits WHERE tenant_id = ? AND id = ?', [tenantId, id]);
        }
      }
      
      for (const v of items) {
        const branchId = await resolveBranchId(tenantId, v.branch);
        await db.execute(
          `INSERT INTO visits 
            (tenant_id, id, branch_id, patient_id, doctor_id, appointment_id, diagnosis, notes, vitals, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE 
            branch_id = ?, patient_id = ?, doctor_id = ?, appointment_id = ?, diagnosis = ?, notes = ?, vitals = ?, created_at = ?`,
          [
            tenantId, v.id, branchId, v.patientId, v.doctorId, v.appointmentId || null, v.diagnosis || '', v.notes || '', JSON.stringify(v.vitals || {}), v.date || new Date().toISOString().split('T')[0],
            branchId, v.patientId, v.doctorId, v.appointmentId || null, v.diagnosis || '', v.notes || '', JSON.stringify(v.vitals || {}), v.date || new Date().toISOString().split('T')[0]
          ]
        );
      }
    }
    else if (key === STORAGE_KEYS.prescriptions) {
      const [rows] = await db.execute('SELECT id FROM prescriptions WHERE tenant_id = ?', [tenantId]);
      const dbIds = rows.map(r => r.id);
      const incomingIds = items.map(x => x.id);
      
      const toDelete = dbIds.filter(id => !incomingIds.includes(id));
      if (toDelete.length > 0) {
        for (const id of toDelete) {
          await db.execute('DELETE FROM prescriptions WHERE tenant_id = ? AND id = ?', [tenantId, id]);
        }
      }
      
      for (const p of items) {
        const branchId = await resolveBranchId(tenantId, p.branch);
        await db.execute(
          `INSERT INTO prescriptions 
            (tenant_id, id, branch_id, patient_id, doctor_id, medicines, status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE 
            branch_id = ?, patient_id = ?, doctor_id = ?, medicines = ?, status = ?, created_at = ?`,
          [
            tenantId, p.id, branchId, p.patientId, p.doctorId, JSON.stringify(p.medications || []), p.status || 'pending', p.date || new Date().toISOString().split('T')[0],
            branchId, p.patientId, p.doctorId, JSON.stringify(p.medications || []), p.status || 'pending', p.date || new Date().toISOString().split('T')[0]
          ]
        );
      }
    }
    else if (key === STORAGE_KEYS.inventory) {
      const [rows] = await db.execute('SELECT id FROM inventory WHERE tenant_id = ?', [tenantId]);
      const dbIds = rows.map(r => r.id);
      const incomingIds = items.map(x => x.id);
      
      const toDelete = dbIds.filter(id => !incomingIds.includes(id));
      if (toDelete.length > 0) {
        for (const id of toDelete) {
          await db.execute('DELETE FROM inventory WHERE tenant_id = ? AND id = ?', [tenantId, id]);
        }
      }
      
      for (const i of items) {
        const branchId = await resolveBranchId(tenantId, i.branch);
        await db.execute(
          `INSERT INTO inventory 
            (tenant_id, id, branch_id, name, qty, min_qty, price, expiry_date)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE 
            branch_id = ?, name = ?, qty = ?, min_qty = ?, price = ?, expiry_date = ?`,
          [
            tenantId, i.id, branchId, i.name, i.quantity || 0, i.minQuantity || 0, i.price || 0, i.expiryDate || null,
            branchId, i.name, i.quantity || 0, i.minQuantity || 0, i.price || 0, i.expiryDate || null
          ]
        );
      }
    }
    else if (key === STORAGE_KEYS.invoices) {
      const [rows] = await db.execute('SELECT id FROM invoices WHERE tenant_id = ?', [tenantId]);
      const dbIds = rows.map(r => r.id);
      const incomingIds = items.map(x => x.id);
      
      const toDelete = dbIds.filter(id => !incomingIds.includes(id));
      if (toDelete.length > 0) {
        for (const id of toDelete) {
          await db.execute('DELETE FROM invoices WHERE tenant_id = ? AND id = ?', [tenantId, id]);
        }
      }
      
      for (const inv of items) {
        const branchId = await resolveBranchId(tenantId, inv.branch);
        await db.execute(
          `INSERT INTO invoices 
            (tenant_id, id, branch_id, patient_id, doctor_id, amount, discount, tax, final_amount, paid_amount, status, items, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE 
            branch_id = ?, patient_id = ?, doctor_id = ?, amount = ?, discount = ?, tax = ?, final_amount = ?, paid_amount = ?, status = ?, items = ?, created_at = ?`,
          [
            tenantId, inv.id, branchId, inv.patientId, inv.doctorId || null, inv.total || 0, inv.discount || 0, inv.tax || 0, inv.net || 0, inv.paidAmount || 0, inv.status || 'unpaid', JSON.stringify(inv.items || []), inv.date || new Date().toISOString().split('T')[0],
            branchId, inv.patientId, inv.doctorId || null, inv.total || 0, inv.discount || 0, inv.tax || 0, inv.net || 0, inv.paidAmount || 0, inv.status || 'unpaid', JSON.stringify(inv.items || []), inv.date || new Date().toISOString().split('T')[0]
          ]
        );
      }
    }
    else if (key === STORAGE_KEYS.payments) {
      const [rows] = await db.execute('SELECT id FROM payments WHERE tenant_id = ?', [tenantId]);
      const dbIds = rows.map(r => r.id);
      const incomingIds = items.map(x => x.id);
      
      const toDelete = dbIds.filter(id => !incomingIds.includes(id));
      if (toDelete.length > 0) {
        for (const id of toDelete) {
          await db.execute('DELETE FROM payments WHERE tenant_id = ? AND id = ?', [tenantId, id]);
        }
      }
      
      for (const pay of items) {
        const branchId = await resolveBranchId(tenantId, pay.branch);
        let patientId = null;
        if (pay.invoiceId) {
          const [invRows] = await db.execute('SELECT patient_id FROM invoices WHERE tenant_id = ? AND id = ?', [tenantId, pay.invoiceId]);
          if (invRows.length > 0) patientId = invRows[0].patient_id;
        }
        
        await db.execute(
          `INSERT INTO payments 
            (tenant_id, id, branch_id, patient_id, invoice_id, amount, method, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE 
            branch_id = ?, patient_id = ?, invoice_id = ?, amount = ?, method = ?, created_at = ?`,
          [
            tenantId, pay.id, branchId, patientId, pay.invoiceId || null, pay.amount || 0, pay.method || '', pay.date || new Date().toISOString().split('T')[0],
            branchId, patientId, pay.invoiceId || null, pay.amount || 0, pay.method || '', pay.date || new Date().toISOString().split('T')[0]
          ]
        );
      }
    }
    else if (key === STORAGE_KEYS.expenses) {
      const [rows] = await db.execute('SELECT id FROM expenses WHERE tenant_id = ?', [tenantId]);
      const dbIds = rows.map(r => r.id);
      const incomingIds = items.map(x => x.id);
      
      const toDelete = dbIds.filter(id => !incomingIds.includes(id));
      if (toDelete.length > 0) {
        for (const id of toDelete) {
          await db.execute('DELETE FROM expenses WHERE tenant_id = ? AND id = ?', [tenantId, id]);
        }
      }
      
      for (const e of items) {
        const branchId = await resolveBranchId(tenantId, e.branch);
        await db.execute(
          `INSERT INTO expenses 
            (tenant_id, id, branch_id, title, amount, date, category)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE 
            branch_id = ?, title = ?, amount = ?, date = ?, category = ?`,
          [
            tenantId, e.id, branchId, e.name || '', e.amount || 0, e.date || new Date().toISOString().split('T')[0], e.category || '',
            branchId, e.name || '', e.amount || 0, e.date || new Date().toISOString().split('T')[0], e.category || ''
          ]
        );
      }
    }
    else if (key === STORAGE_KEYS.services) {
      const [rows] = await db.execute('SELECT id FROM price_list WHERE tenant_id = ?', [tenantId]);
      const dbIds = rows.map(r => r.id);
      const incomingIds = items.map(x => x.id);
      
      const toDelete = dbIds.filter(id => !incomingIds.includes(id));
      if (toDelete.length > 0) {
        for (const id of toDelete) {
          await db.execute('DELETE FROM price_list WHERE tenant_id = ? AND id = ?', [tenantId, id]);
        }
      }
      
      for (const s of items) {
        const branchId = await resolveBranchId(tenantId, s.branch);
        await db.execute(
          `INSERT INTO price_list 
            (tenant_id, id, branch_id, service_name, price, category)
           VALUES (?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE 
            branch_id = ?, service_name = ?, price = ?, category = ?`,
          [
            tenantId, s.id, branchId, s.name || '', s.price || 0, s.category || '',
            branchId, s.name || '', s.price || 0, s.category || ''
          ]
        );
      }
    }
    else if (key === STORAGE_KEYS.users || key === STORAGE_KEYS.users_correct) {
      const [rows] = await db.execute('SELECT id FROM users WHERE tenant_id = ?', [tenantId]);
      const dbIds = rows.map(r => r.id);
      const incomingIds = items.map(x => x.id);
      
      const toDelete = dbIds.filter(id => !incomingIds.includes(id));
      if (toDelete.length > 0) {
        for (const id of toDelete) {
          await db.execute('DELETE FROM users WHERE tenant_id = ? AND id = ?', [tenantId, id]);
        }
      }
      
      for (const u of items) {
        const branchId = await resolveBranchId(tenantId, u.branch);
        await db.execute(
          `INSERT INTO users 
            (tenant_id, id, username, email, name, role, branch_id, doctor_id, status, password, permissions, audit_trail)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE 
            username = ?, email = ?, name = ?, role = ?, branch_id = ?, doctor_id = ?, status = ?, password = ?, permissions = ?, audit_trail = ?`,
          [
            tenantId, u.id, u.username, u.email || (u.username + '@shifa.com'), u.name, u.role, branchId, u.doctorId || null, u.status || 'نشط', u.password || '123', JSON.stringify(u.permissions || {}), JSON.stringify(u.auditTrail || []),
            u.username, u.email || (u.username + '@shifa.com'), u.name, u.role, branchId, u.doctorId || null, u.status || 'نشط', u.password || '123', JSON.stringify(u.permissions || {}), JSON.stringify(u.auditTrail || [])
          ]
        );
      }
    }
  } catch (err) {
    console.error(`Error syncing key ${key} to SQL tables:`, err);
  }
}

// Load function: Queries database tables and maps rows back to frontend format
async function getStorageFromSql(tenantId, key) {
  try {
    if (key === STORAGE_KEYS.doctors) {
      const [rows] = await db.execute(
        `SELECT d.*, b.name as branch_name 
         FROM doctors d 
         LEFT JOIN branches b ON d.tenant_id = b.tenant_id AND d.branch_id = b.id 
         WHERE d.tenant_id = ?`,
        [tenantId]
      );
      return rows.map(r => ({
        id: r.id,
        name: r.name,
        specialty: r.specialty,
        phone: r.phone,
        email: r.email,
        workingDays: r.schedule ? (JSON.parse(r.schedule).days || []) : [],
        status: r.status,
        shareRate: Number(r.commission_rate || 0),
        branch: r.branch_name || 'الكل'
      }));
    }
    else if (key === STORAGE_KEYS.patients) {
      const [rows] = await db.execute(
        `SELECT p.*, b.name as branch_name 
         FROM patients p 
         LEFT JOIN branches b ON p.tenant_id = b.tenant_id AND p.branch_id = b.id 
         WHERE p.tenant_id = ?`,
        [tenantId]
      );
      return rows.map(r => ({
        id: r.id,
        name: r.name,
        gender: r.gender,
        age: r.age,
        phone: r.phone,
        class: r.class,
        balance: r.balance,
        bloodGroup: r.blood_group,
        address: r.address,
        emergencyContact: r.emergency_contact,
        insuranceId: r.insurance_id,
        notes: r.notes,
        chronicDiseases: r.chronic_diseases,
        allergies: r.allergies,
        pastSurgeries: r.past_surgeries,
        currentMeds: r.current_meds,
        familyHistory: r.family_history,
        labResults: r.lab_results ? JSON.parse(r.lab_results) : [],
        vitals: r.vitals ? JSON.parse(r.vitals) : [],
        branch: r.branch_name || r.branch || 'الكل'
      }));
    }
    else if (key === STORAGE_KEYS.appointments) {
      const [rows] = await db.execute(
        `SELECT a.*, b.name as branch_name 
         FROM appointments a 
         LEFT JOIN branches b ON a.tenant_id = b.tenant_id AND a.branch_id = b.id 
         WHERE a.tenant_id = ?`,
        [tenantId]
      );
      return rows.map(r => ({
        id: r.id,
        patientId: r.patient_id,
        doctorId: r.doctor_id,
        date: r.date ? (r.date instanceof Date ? r.date.toISOString().split('T')[0] : r.date) : '',
        time: r.time,
        status: r.status,
        type: r.type,
        reason: r.reason,
        billed: Boolean(r.billed),
        branch: r.branch_name || 'الكل'
      }));
    }
    else if (key === STORAGE_KEYS.records) {
      const [rows] = await db.execute(
        `SELECT v.*, b.name as branch_name 
         FROM visits v 
         LEFT JOIN branches b ON v.tenant_id = b.tenant_id AND v.branch_id = b.id 
         WHERE v.tenant_id = ?`,
        [tenantId]
      );
      return rows.map(r => ({
        id: r.id,
        patientId: r.patient_id,
        doctorId: r.doctor_id,
        appointmentId: r.appointment_id,
        diagnosis: r.diagnosis,
        notes: r.notes,
        vitals: r.vitals ? JSON.parse(r.vitals) : {},
        branch: r.branch_name || 'الكل',
        date: r.created_at ? (r.created_at instanceof Date ? r.created_at.toISOString().split('T')[0] : r.created_at) : ''
      }));
    }
    else if (key === STORAGE_KEYS.prescriptions) {
      const [rows] = await db.execute(
        `SELECT p.*, b.name as branch_name 
         FROM prescriptions p 
         LEFT JOIN branches b ON p.tenant_id = b.tenant_id AND p.branch_id = b.id 
         WHERE p.tenant_id = ?`,
        [tenantId]
      );
      return rows.map(r => ({
        id: r.id,
        patientId: r.patient_id,
        doctorId: r.doctor_id,
        medications: r.medicines ? JSON.parse(r.medicines) : [],
        status: r.status,
        notes: '',
        branch: r.branch_name || 'الكل',
        date: r.created_at ? (r.created_at instanceof Date ? r.created_at.toISOString().split('T')[0] : r.created_at) : ''
      }));
    }
    else if (key === STORAGE_KEYS.inventory) {
      const [rows] = await db.execute(
        `SELECT i.*, b.name as branch_name 
         FROM inventory i 
         LEFT JOIN branches b ON i.tenant_id = b.tenant_id AND i.branch_id = b.id 
         WHERE i.tenant_id = ?`,
        [tenantId]
      );
      return rows.map(r => ({
        id: r.id,
        name: r.name,
        quantity: r.qty,
        minQuantity: r.min_qty,
        price: r.price,
        expiryDate: r.expiry_date ? (r.expiry_date instanceof Date ? r.expiry_date.toISOString().split('T')[0] : r.expiry_date) : null,
        branch: r.branch_name || 'الكل'
      }));
    }
    else if (key === STORAGE_KEYS.invoices) {
      const [rows] = await db.execute(
        `SELECT inv.*, b.name as branch_name 
         FROM invoices inv 
         LEFT JOIN branches b ON inv.tenant_id = b.tenant_id AND inv.branch_id = b.id 
         WHERE inv.tenant_id = ?`,
        [tenantId]
      );
      return rows.map(r => ({
        id: r.id,
        patientId: r.patient_id,
        doctorId: r.doctor_id,
        total: r.amount,
        discount: r.discount,
        tax: r.tax,
        net: r.final_amount,
        paidAmount: r.paid_amount,
        status: r.status,
        items: r.items ? JSON.parse(r.items) : [],
        branch: r.branch_name || 'الكل',
        date: r.created_at ? (r.created_at instanceof Date ? r.created_at.toISOString().split('T')[0] : r.created_at) : ''
      }));
    }
    else if (key === STORAGE_KEYS.payments) {
      const [rows] = await db.execute(
        `SELECT p.*, b.name as branch_name 
         FROM payments p 
         LEFT JOIN branches b ON p.tenant_id = b.tenant_id AND p.branch_id = b.id 
         WHERE p.tenant_id = ?`,
        [tenantId]
      );
      return rows.map(r => ({
        id: r.id,
        invoiceId: r.invoice_id,
        amount: r.amount,
        method: r.method,
        branch: r.branch_name || 'الكل',
        date: r.created_at ? (r.created_at instanceof Date ? r.created_at.toISOString().split('T')[0] : r.created_at) : ''
      }));
    }
    else if (key === STORAGE_KEYS.expenses) {
      const [rows] = await db.execute(
        `SELECT e.*, b.name as branch_name 
         FROM expenses e 
         LEFT JOIN branches b ON e.tenant_id = b.tenant_id AND e.branch_id = b.id 
         WHERE e.tenant_id = ?`,
        [tenantId]
      );
      return rows.map(r => ({
        id: r.id,
        name: r.title,
        amount: r.amount,
        date: r.date ? (r.date instanceof Date ? r.date.toISOString().split('T')[0] : r.date) : '',
        category: r.category,
        branch: r.branch_name || 'الكل'
      }));
    }
    else if (key === STORAGE_KEYS.services) {
      const [rows] = await db.execute(
        `SELECT s.*, b.name as branch_name 
         FROM price_list s 
         LEFT JOIN branches b ON s.tenant_id = b.tenant_id AND s.branch_id = b.id 
         WHERE s.tenant_id = ?`,
        [tenantId]
      );
      return rows.map(r => ({
        id: r.id,
        name: r.service_name,
        price: r.price,
        category: r.category,
        branch: r.branch_name || 'الكل'
      }));
    }
    else if (key === STORAGE_KEYS.users || key === STORAGE_KEYS.users_correct) {
      const [rows] = await db.execute(
        `SELECT u.*, b.name as branch_name 
         FROM users u 
         LEFT JOIN branches b ON u.tenant_id = b.tenant_id AND u.branch_id = b.id 
         WHERE u.tenant_id = ?`,
        [tenantId]
      );
      return rows.map(r => ({
        id: r.id,
        username: r.username,
        email: r.email,
        name: r.name,
        role: r.role,
        doctorId: r.doctor_id,
        status: r.status,
        password: r.password,
        permissions: r.permissions ? JSON.parse(r.permissions) : {},
        auditTrail: r.audit_trail ? JSON.parse(r.audit_trail) : [],
        branch: r.branch_name || 'الكل'
      }));
    }
  } catch (err) {
    console.error(`Error loading key ${key} from SQL:`, err);
  }
  return null;
}

// 2. Tenant Storage (GET Key-Value)
app.get('/api/storage/:tenantId/:key', async (req, res) => {
  const { tenantId, key } = req.params;
  
  if (useFallback) {
    const val = fallbackStore.tenant_storage[`${tenantId}_${key}`];
    return res.json({ value: val ? JSON.parse(val) : null });
  } else {
    try {
      // First try to load from individual SQL table mapping
      const sqlValue = await getStorageFromSql(tenantId, key);
      if (sqlValue !== null && sqlValue.length > 0) {
        return res.json({ value: sqlValue });
      }
      
      // Fallback to tenant_storage key-value lookup
      const [rows] = await db.execute(
        'SELECT storage_value FROM tenant_storage WHERE tenant_id = ? AND storage_key = ?',
        [tenantId, key]
      );
      if (rows.length > 0) {
        return res.json({ value: JSON.parse(rows[0].storage_value) });
      }
      return res.json({ value: null });
    } catch (e) {
      return res.status(500).json({ value: null, error: e.message });
    }
  }
});

// 3. Tenant Storage (SET Key-Value)
app.post('/api/storage/set', async (req, res) => {
  const { tenantId, key, value } = req.body;
  const valString = JSON.stringify(value);

  if (useFallback) {
    fallbackStore.tenant_storage[`${tenantId}_${key}`] = valString;
    
    // Update counters dynamically inside tenant for listing views
    if (key.includes('مراجعين:كل_البيانات')) {
      const t = fallbackStore.tenants.find(x => x.tenantId === tenantId);
      if (t) t.patientsCount = Array.isArray(value) ? value.length : 0;
    }
    if (key.includes('مواعيد:كل_البيانات')) {
      const t = fallbackStore.tenants.find(x => x.tenantId === tenantId);
      if (t) t.appointments30Days = Array.isArray(value) ? value.filter(a => a.status !== 'canceled').length : 0;
    }

    return res.json({ success: true });
  } else {
    try {
      // 1. Save JSON representation in key-value store for backup / metadata
      await db.execute(
        'INSERT INTO tenant_storage (tenant_id, storage_key, storage_value) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE storage_value = ?',
        [tenantId, key, valString, valString]
      );
      
      // 2. Parse and sync the array to structured SQL tables
      await syncStorageToSql(tenantId, key, value);

      return res.json({ success: true });
    } catch (e) {
      return res.status(500).json({ success: false, error: e.message });
    }
  }
});

// 4. Get Platform Tenants (Used by Super Admin)
app.get('/api/tenants', async (req, res) => {
  if (useFallback) {
    return res.json(fallbackStore.tenants);
  } else {
    try {
      const [rows] = await db.execute('SELECT * FROM tenants');
      
      // Map to frontend objects
      const mapped = rows.map(t => ({
        tenantId: t.tenant_id,
        name: t.name,
        password: t.password,
        owner: { name: t.owner_name, phone: t.owner_phone, email: t.owner_email },
        branchesCount: 1, // Mock aggregated count for details page
        usersCount: 1,
        patientsCount: 0,
        appointments30Days: 0,
        branchesLimit: t.branches_limit,
        usersLimit: t.users_limit,
        subscription: {
          startDate: t.created_at ? t.created_at.toISOString().split('T')[0] : '',
          renewalDate: t.subscription_renewal,
          billingCycle: t.subscription_cycle,
          status: t.subscription_status,
          paymentStatus: t.subscription_status === 'active' ? 'paid' : (t.subscription_status === 'suspended' ? 'late' : 'paid'),
          amount: t.subscription_amount
        }
      }));

      // Fetch dynamic stats from SQL tables directly
      for (let t of mapped) {
        // Patients Count
        const [patCount] = await db.execute(
          'SELECT COUNT(*) as count FROM patients WHERE tenant_id = ?',
          [t.tenantId]
        );
        t.patientsCount = patCount[0].count;

        // Appointments Count
        const [apptCount] = await db.execute(
          'SELECT COUNT(*) as count FROM appointments WHERE tenant_id = ?',
          [t.tenantId]
        );
        t.appointments30Days = apptCount[0].count;

        // Branches Count
        const [branchCount] = await db.execute(
          'SELECT COUNT(*) as count FROM branches WHERE tenant_id = ?',
          [t.tenantId]
        );
        t.branchesCount = branchCount[0].count;

        // Users Count
        const [userCount] = await db.execute(
          'SELECT COUNT(*) as count FROM users WHERE tenant_id = ?',
          [t.tenantId]
        );
        t.usersCount = userCount[0].count;
      }

      return res.json(mapped);
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  }
});

// 5. Save/Register Tenant
app.post('/api/tenants/save', async (req, res) => {
  const { tenantId, name, owner, password, branchesLimit, usersLimit, subscription } = req.body;
  
  if (useFallback) {
    const idx = fallbackStore.tenants.findIndex(t => t.tenantId === tenantId);
    const newT = {
      tenantId, name, owner, password,
      branchesLimit: branchesLimit || 3,
      usersLimit: usersLimit || 10,
      branchesCount: 1, usersCount: 1, patientsCount: 0, appointments30Days: 0,
      subscription
    };
    if (idx >= 0) {
      fallbackStore.tenants[idx] = newT;
    } else {
      fallbackStore.tenants.push(newT);
    }
    return res.json({ success: true });
  } else {
    try {
      await db.execute(
        `INSERT INTO tenants 
          (tenant_id, name, owner_name, owner_phone, owner_email, password, branches_limit, users_limit, subscription_cycle, subscription_status, subscription_renewal, subscription_amount)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE 
          name = ?, owner_name = ?, owner_phone = ?, owner_email = ?, password = ?, branches_limit = ?, users_limit = ?, subscription_cycle = ?, subscription_status = ?, subscription_renewal = ?, subscription_amount = ?`,
        [
          tenantId, name, owner.name, owner.phone, owner.email, password, branchesLimit, usersLimit, subscription.billingCycle, subscription.status, subscription.renewalDate, subscription.amount,
          name, owner.name, owner.phone, owner.email, password, branchesLimit, usersLimit, subscription.billingCycle, subscription.status, subscription.renewalDate, subscription.amount
        ]
      );
      return res.json({ success: true });
    } catch (e) {
      return res.status(500).json({ success: false, error: e.message });
    }
  }
});

// 6. Support Tickets
app.get('/api/tickets', async (req, res) => {
  if (useFallback) {
    return res.json(fallbackStore.tickets);
  } else {
    try {
      const [rows] = await db.execute('SELECT * FROM platform_tickets');
      const mapped = rows.map(r => ({
        id: r.id,
        tenantId: r.tenant_id,
        tenantName: r.tenant_name,
        title: r.title,
        priority: r.priority,
        status: r.status,
        date: r.date
      }));
      return res.json(mapped);
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  }
});

app.post('/api/tickets/save', async (req, res) => {
  const { id, tenantId, tenantName, title, priority, status, date } = req.body;
  if (useFallback) {
    const idx = fallbackStore.tickets.findIndex(t => t.id === id);
    const newTk = { id, tenantId, tenantName, title, priority, status, date };
    if (idx >= 0) fallbackStore.tickets[idx] = newTk;
    else fallbackStore.tickets.push(newTk);
    return res.json({ success: true });
  } else {
    try {
      await db.execute(
        `INSERT INTO platform_tickets (id, tenant_id, tenant_name, title, priority, status, date)
         VALUES (?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE status = ?, priority = ?`,
        [id, tenantId, tenantName, title, priority, status, date, status, priority]
      );
      return res.json({ success: true });
    } catch (e) {
      return res.status(500).json({ success: false, error: e.message });
    }
  }
});

// 7. Platform Payments (Billing Logs)
app.get('/api/payments', async (req, res) => {
  if (useFallback) {
    return res.json(fallbackStore.payments);
  } else {
    try {
      const [rows] = await db.execute('SELECT * FROM platform_payments');
      const mapped = rows.map(r => ({
        id: r.id,
        tenantId: r.tenant_id,
        tenantName: r.tenant_name,
        date: r.date,
        amount: r.amount,
        method: r.method,
        status: r.status
      }));
      return res.json(mapped);
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  }
});

app.post('/api/payments/save', async (req, res) => {
  const { id, tenantId, tenantName, date, amount, method, status } = req.body;
  if (useFallback) {
    fallbackStore.payments.unshift({ id, tenantId, tenantName, date, amount, method, status });
    return res.json({ success: true });
  } else {
    try {
      await db.execute(
        'INSERT INTO platform_payments (id, tenant_id, tenant_name, date, amount, method, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [id, tenantId, tenantName, date, amount, method, status || 'completed']
      );
      return res.json({ success: true });
    } catch (e) {
      return res.status(500).json({ success: false, error: e.message });
    }
  }
});

// 8. Platform Broadcasts
app.get('/api/broadcasts', async (req, res) => {
  if (useFallback) {
    return res.json(fallbackStore.broadcasts);
  } else {
    try {
      const [rows] = await db.execute('SELECT * FROM platform_broadcasts ORDER BY date DESC');
      return res.json(rows);
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  }
});

app.post('/api/broadcasts/save', async (req, res) => {
  const { id, title, content, date } = req.body;
  if (useFallback) {
    fallbackStore.broadcasts.unshift({ id, title, content, date });
    return res.json({ success: true });
  } else {
    try {
      await db.execute(
        'INSERT INTO platform_broadcasts (id, title, content, date) VALUES (?, ?, ?, ?)',
        [id, title, content, date]
      );
      return res.json({ success: true });
    } catch (e) {
      return res.status(500).json({ success: false, error: e.message });
    }
  }
});

// 9. Platform Activity Logs
app.get('/api/activities', async (req, res) => {
  if (useFallback) {
    return res.json(fallbackStore.activities);
  } else {
    try {
      const [rows] = await db.execute('SELECT * FROM platform_activities ORDER BY id DESC LIMIT 20');
      return res.json(rows);
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  }
});

app.post('/api/activities/save', async (req, res) => {
  const { text, time, type } = req.body;
  if (useFallback) {
    fallbackStore.activities.unshift({ id: Date.now(), text, time, type });
    return res.json({ success: true });
  } else {
    try {
      await db.execute(
        'INSERT INTO platform_activities (text, time, type) VALUES (?, ?, ?)',
        [text, time, type]
      );
      return res.json({ success: true });
    } catch (e) {
      return res.status(500).json({ success: false, error: e.message });
    }
  }
});


// --- SERVING STATIC COMPILED REACT PAGES ---
const distPath = path.join(__dirname, 'dist');

// Serve static assets from /dist/assets or relative subfolders
app.use(express.static(distPath));

// Route mapping for entry points
app.get('/super-admin.html', (req, res) => {
  res.sendFile(path.join(distPath, 'super-admin.html'));
});

app.get('/super-admin', (req, res) => {
  res.sendFile(path.join(distPath, 'super-admin.html'));
});

// Catch-all for main React routing (Clinic application)
app.get('/{*splat}', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});


// Start server process
app.listen(PORT, () => {
  console.log(`🚀 Fullstack Node.js server running on: http://localhost:${PORT}`);
});
