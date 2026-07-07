import { supabase } from './supabaseClient';

// Helper: Convert snake_case object/array keys to camelCase
export const toCamelCase = (obj) => {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(toCamelCase);
  const n = {};
  for (let k in obj) {
    // Preserve JSON fields that should not have their internal structure modified
    if (k === 'vitals' || k === 'lab_results' || k === 'medicines' || k === 'schedule') {
      const camelKey = k.replace(/_([a-z])/g, (m, p) => p.toUpperCase());
      n[camelKey] = obj[k];
      continue;
    }
    const camel = k.replace(/_([a-z])/g, (m, p) => p.toUpperCase());
    n[camel] = toCamelCase(obj[k]);
  }
  return n;
};

// Helper: Convert camelCase object keys to snake_case for PostgreSQL
export const toSnakeCase = (obj) => {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(toSnakeCase);
  const n = {};
  for (let k in obj) {
    if (k === 'vitals' || k === 'labResults' || k === 'medicines' || k === 'schedule') {
      const snakeKey = k.replace(/[A-Z]/g, (m) => "_" + m.toLowerCase());
      n[snakeKey] = obj[k];
      continue;
    }
    const snake = k.replace(/[A-Z]/g, (m) => "_" + m.toLowerCase());
    n[snake] = toSnakeCase(obj[k]);
  }
  return n;
};

// --- AUTHENTICATION SERVICES ---

export const authService = {
  // Sign in using either username or email
  signIn: async (usernameOrEmail, password) => {
    let email = usernameOrEmail.trim();
    
    // If not email format, fetch email from public.users table matching the username
    if (!email.includes('@')) {
      const { data, error } = await supabase
        .from('users')
        .select('email')
        .eq('username', email)
        .maybeSingle();
        
      if (error) throw new Error('تعذر التحقق من اسم المستخدم: ' + error.message);
      if (!data) throw new Error('اسم المستخدم هذا غير مسجل لدينا في النظام.');
      email = data.email;
    }

    // Authenticate with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password
    });
    if (authError) throw authError;

    // Get user details from public.users
    const { data: profile, error: profileError } = await supabase
      .from('users')
      .select('*, branch_id(name)')
      .eq('id', authData.user.id)
      .single();

    if (profileError) throw profileError;
    if (profile.status === 'معطّل') {
      await supabase.auth.signOut();
      throw new Error('هذا الحساب معطّل حالياً. يرجى مراجعة إدارة المجمع.');
    }

    // Format the profile for frontend
    return {
      id: profile.id,
      username: profile.username,
      email: profile.email,
      name: profile.name,
      role: profile.role,
      branchId: profile.branch_id,
      branch: profile.branch_id ? (typeof profile.branch_id === 'object' ? profile.branch_id.name : 'الكل') : 'الكل',
      doctorId: profile.doctor_id,
      status: profile.status
    };
  },

  // Sign out user
  signOut: async () => {
    await supabase.auth.signOut();
  },

  // Check current session
  getCurrentUser: async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return null;

    const { data: profile } = await supabase
      .from('users')
      .select('*, branch_id(name)')
      .eq('id', session.user.id)
      .maybeSingle();

    if (!profile || profile.status === 'معطّل') return null;

    return {
      id: profile.id,
      username: profile.username,
      email: profile.email,
      name: profile.name,
      role: profile.role,
      branchId: profile.branch_id,
      branch: profile.branch_id ? (typeof profile.branch_id === 'object' ? profile.branch_id.name : 'الكل') : 'الكل',
      doctorId: profile.doctor_id,
      status: profile.status
    };
  }
};

// --- CLINIC DATABASE SERVICES ---

export const dbService = {
  // 1. Branches
  getBranches: async () => {
    const { data } = await supabase.from('branches').select('*');
    return toCamelCase(data || []);
  },

  // 2. Doctors
  getDoctors: async () => {
    const { data, error } = await supabase
      .from('doctors')
      .select('*, branch_id(name)')
      .order('name');
    if (error) throw error;
    
    // Map branch names for compatibility
    return (data || []).map(d => {
      const camel = toCamelCase(d);
      return {
        ...camel,
        branch: d.branch_id ? (typeof d.branch_id === 'object' ? d.branch_id.name : '') : ''
      };
    });
  },

  saveDoctor: async (doctorData) => {
    const dbData = toSnakeCase(doctorData);
    delete dbData.branch; // Read-only join column
    
    const { data, error } = await supabase
      .from('doctors')
      .upsert(dbData)
      .select()
      .single();
    if (error) throw error;
    return toCamelCase(data);
  },

  deleteDoctor: async (id) => {
    // Check conflicts before delete
    const { count: apptCount } = await supabase
      .from('appointments')
      .select('*', { count: 'exact', head: true })
      .eq('doctor_id', id)
      .gte('date', new Date().toISOString().split('T')[0]);

    if (apptCount > 0) {
      throw new Error(`تعذر حذف الطبيب لوجود (${apptCount}) مواعيد مستقبلية مرتبطة به. يرجى تعليق حسابه بدلاً من الحذف.`);
    }

    const { error } = await supabase.from('doctors').delete().eq('id', id);
    if (error) throw error;
  },

  // 3. Patients
  getPatients: async () => {
    const { data, error } = await supabase
      .from('patients')
      .select('*, branch_id(name)');
    if (error) throw error;
    
    return (data || []).map(p => {
      const camel = toCamelCase(p);
      return {
        ...camel,
        branch: p.branch_id ? (typeof p.branch_id === 'object' ? p.branch_id.name : '') : ''
      };
    });
  },

  savePatient: async (patientData) => {
    const dbData = toSnakeCase(patientData);
    delete dbData.branch; // Join field
    
    const { data, error } = await supabase
      .from('patients')
      .upsert(dbData)
      .select()
      .single();
    if (error) throw error;
    return toCamelCase(data);
  },

  deletePatient: async (id) => {
    const { error } = await supabase.from('patients').delete().eq('id', id);
    if (error) throw error;
  },

  // 4. Appointments
  getAppointments: async () => {
    const { data, error } = await supabase
      .from('appointments')
      .select('*, branch_id(name), patient_id(name, phone), doctor_id(name)');
    if (error) throw error;

    return (data || []).map(a => {
      const camel = toCamelCase(a);
      return {
        ...camel,
        branch: a.branch_id ? (typeof a.branch_id === 'object' ? a.branch_id.name : '') : '',
        patientName: a.patient_id ? a.patient_id.name : '',
        patientPhone: a.patient_id ? a.patient_id.phone : '',
        doctorName: a.doctor_id ? a.doctor_id.name : ''
      };
    });
  },

  saveAppointment: async (apptData) => {
    const dbData = toSnakeCase(apptData);
    delete dbData.branch;
    
    const { data, error } = await supabase
      .from('appointments')
      .upsert(dbData)
      .select()
      .single();
    if (error) throw error;
    return toCamelCase(data);
  },

  updateAppointmentStatus: async (id, status) => {
    const { error } = await supabase
      .from('appointments')
      .update({ status })
      .eq('id', id);
    if (error) throw error;
  },

  // 5. Visits / Medical Records
  getVisits: async () => {
    const { data, error } = await supabase
      .from('visits')
      .select('*, branch_id(name), patient_id(name), doctor_id(name)');
    if (error) throw error;

    return (data || []).map(v => {
      const camel = toCamelCase(v);
      return {
        ...camel,
        branch: v.branch_id ? (typeof v.branch_id === 'object' ? v.branch_id.name : '') : '',
        patientName: v.patient_id ? v.patient_id.name : '',
        doctorName: v.doctor_id ? v.doctor_id.name : ''
      };
    });
  },

  saveVisit: async (visitData) => {
    const dbData = toSnakeCase(visitData);
    const { data, error } = await supabase
      .from('visits')
      .upsert(dbData)
      .select()
      .single();
    if (error) throw error;
    return toCamelCase(data);
  },

  // 6. Prescriptions
  getPrescriptions: async () => {
    const { data, error } = await supabase
      .from('prescriptions')
      .select('*, branch_id(name), patient_id(name, age, gender), doctor_id(name)');
    if (error) throw error;

    return (data || []).map(p => {
      const camel = toCamelCase(p);
      return {
        ...camel,
        branch: p.branch_id ? (typeof p.branch_id === 'object' ? p.branch_id.name : '') : '',
        patientName: p.patient_id ? p.patient_id.name : '',
        patientAge: p.patient_id ? p.patient_id.age : '',
        patientGender: p.patient_id ? p.patient_id.gender : '',
        doctorName: p.doctor_id ? p.doctor_id.name : '',
        medications: camel.medicines || [] // Maps medicines to medications for React UI
      };
    });
  },

  savePrescription: async (prescData) => {
    const dataCopy = { ...prescData };
    if (dataCopy.medications) {
      dataCopy.medicines = dataCopy.medications;
      delete dataCopy.medications;
    }
    const dbData = toSnakeCase(dataCopy);
    delete dbData.branch;
    
    const { data, error } = await supabase
      .from('prescriptions')
      .upsert(dbData)
      .select()
      .single();
    if (error) throw error;
    return toCamelCase(data);
  },

  updatePrescriptionStatus: async (id, status) => {
    const { error } = await supabase
      .from('prescriptions')
      .update({ status })
      .eq('id', id);
    if (error) throw error;
  },

  // 7. Lab Requests
  getLabRequests: async () => {
    const { data, error } = await supabase
      .from('lab_requests')
      .select('*, branch_id(name), patient_id(name, age, gender), doctor_id(name)');
    if (error) throw error;

    return (data || []).map(l => {
      const camel = toCamelCase(l);
      return {
        ...camel,
        branch: l.branch_id ? (typeof l.branch_id === 'object' ? l.branch_id.name : '') : '',
        patientName: l.patient_id ? l.patient_id.name : '',
        patientAge: l.patient_id ? l.patient_id.age : '',
        patientGender: l.patient_id ? l.patient_id.gender : '',
        doctorName: l.doctor_id ? l.doctor_id.name : ''
      };
    });
  },

  saveLabRequest: async (labData) => {
    const dbData = toSnakeCase(labData);
    const { data, error } = await supabase
      .from('lab_requests')
      .upsert(dbData)
      .select()
      .single();
    if (error) throw error;
    return toCamelCase(data);
  },

  // 8. Inventory
  getInventory: async () => {
    const { data, error } = await supabase
      .from('inventory')
      .select('*, branch_id(name)');
    if (error) throw error;

    return (data || []).map(i => {
      const camel = toCamelCase(i);
      return {
        ...camel,
        branch: i.branch_id ? (typeof i.branch_id === 'object' ? i.branch_id.name : '') : ''
      };
    });
  },

  saveInventoryItem: async (itemData) => {
    const dbData = toSnakeCase(itemData);
    delete dbData.branch;
    const { data, error } = await supabase
      .from('inventory')
      .upsert(dbData)
      .select()
      .single();
    if (error) throw error;
    return toCamelCase(data);
  },

  // 9. Invoices
  getInvoices: async () => {
    const { data, error } = await supabase
      .from('invoices')
      .select('*, branch_id(name), patient_id(name)');
    if (error) throw error;

    return (data || []).map(i => {
      const camel = toCamelCase(i);
      return {
        ...camel,
        branch: i.branch_id ? (typeof i.branch_id === 'object' ? i.branch_id.name : '') : '',
        patientName: i.patient_id ? i.patient_id.name : ''
      };
    });
  },

  saveInvoice: async (invoiceData) => {
    const dbData = toSnakeCase(invoiceData);
    const { data, error } = await supabase
      .from('invoices')
      .upsert(dbData)
      .select()
      .single();
    if (error) throw error;
    return toCamelCase(data);
  },

  // 10. Payments
  getPayments: async () => {
    const { data, error } = await supabase
      .from('payments')
      .select('*, branch_id(name), patient_id(name)');
    if (error) throw error;

    return (data || []).map(p => {
      const camel = toCamelCase(p);
      return {
        ...camel,
        branch: p.branch_id ? (typeof p.branch_id === 'object' ? p.branch_id.name : '') : '',
        patientName: p.patient_id ? p.patient_id.name : ''
      };
    });
  },

  savePayment: async (paymentData) => {
    const dbData = toSnakeCase(paymentData);
    
    // Perform payment insert
    const { data, error } = await supabase
      .from('payments')
      .insert(dbData)
      .select()
      .single();
    if (error) throw error;
    
    // Fetch current patient balance
    const { data: patient } = await supabase.from('patients').select('balance').eq('id', paymentData.patientId).single();
    if (patient) {
      const newBalance = Math.max(0, patient.balance - paymentData.amount);
      await supabase.from('patients').update({ balance: newBalance }).eq('id', paymentData.patientId);
    }

    return toCamelCase(data);
  },

  // 11. Expenses
  getExpenses: async () => {
    const { data, error } = await supabase
      .from('expenses')
      .select('*, branch_id(name)');
    if (error) throw error;

    return (data || []).map(e => {
      const camel = toCamelCase(e);
      return {
        ...camel,
        branch: e.branch_id ? (typeof e.branch_id === 'object' ? e.branch_id.name : '') : ''
      };
    });
  },

  saveExpense: async (expenseData) => {
    const dbData = toSnakeCase(expenseData);
    delete dbData.branch;
    const { data, error } = await supabase
      .from('expenses')
      .upsert(dbData)
      .select()
      .single();
    if (error) throw error;
    return toCamelCase(data);
  },

  // 12. Price List / Services
  getPriceList: async () => {
    const { data, error } = await supabase
      .from('price_list')
      .select('*, branch_id(name)');
    if (error) throw error;

    return (data || []).map(s => {
      const camel = toCamelCase(s);
      return {
        ...camel,
        branch: s.branch_id ? (typeof s.branch_id === 'object' ? s.branch_id.name : '') : ''
      };
    });
  },

  saveService: async (serviceData) => {
    const dbData = toSnakeCase(serviceData);
    delete dbData.branch;
    const { data, error } = await supabase
      .from('price_list')
      .upsert(dbData)
      .select()
      .single();
    if (error) throw error;
    return toCamelCase(data);
  },

  // 13. Users Management (Super Admin controls)
  getUsers: async () => {
    const { data, error } = await supabase
      .from('users')
      .select('*, branch_id(name), doctor_id(name)');
    if (error) throw error;

    return (data || []).map(u => {
      const camel = toCamelCase(u);
      return {
        ...camel,
        branch: u.branch_id ? (typeof u.branch_id === 'object' ? u.branch_id.name : '') : '',
        doctorName: u.doctor_id ? u.doctor_id.name : ''
      };
    });
  },

  saveUser: async (userData) => {
    const dbData = toSnakeCase(userData);
    delete dbData.branch;
    const { data, error } = await supabase
      .from('users')
      .upsert(dbData)
      .select()
      .single();
    if (error) throw error;
    return toCamelCase(data);
  }
};
