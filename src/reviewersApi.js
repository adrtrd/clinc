import { supabase } from './supabaseClient';
import { toCamelCase, toSnakeCase } from './supabaseService';

export const reviewersApi = {
  // 1. Fetch all reviewers (patients) list
  getReviewers: async () => {
    const { data, error } = await supabase
      .from('reviewers')
      .select('*, branch:branch_id(name)')
      .order('full_name');
      
    if (error) throw error;
    
    // Map branch names for compatibility
    return (data || []).map(item => {
      const camel = toCamelCase(item);
      return {
        ...camel,
        id: item.id,
        name: item.full_name, // Mapping full_name to name for React UI
        branch: item.branch ? item.branch.name : ''
      };
    });
  },

  // 2. Fetch a single reviewer and all associated detailed tables in one aggregated request
  getReviewerById: async (id) => {
    const { data, error } = await supabase
      .from('reviewers')
      .select(`
        *,
        branch:branch_id(name),
        visits (*, doctor:doctor_id(name)),
        prescriptions (*, doctor:doctor_id(name), items:prescription_items(*)),
        lab_requests (*, doctor:doctor_id(name)),
        vitals (*),
        invoices (*, items:invoice_items(*)),
        payments (*)
      `)
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    const camelData = toCamelCase(data);
    
    // Resolve UI compatibility names
    return {
      ...camelData,
      id: data.id,
      name: data.full_name,
      branch: data.branch ? data.branch.name : '',
      
      // Map related tables
      visits: (camelData.visits || []).map(v => ({
        ...v,
        doctorName: v.doctor ? v.doctor.name : 'طبيب مجهول'
      })),
      prescriptions: (camelData.prescriptions || []).map(p => ({
        ...p,
        doctorName: p.doctor ? p.doctor.name : 'طبيب مجهول',
        medications: p.items || [] // Map prescription_items to medications list
      })),
      labRequests: (camelData.labRequests || []).map(l => ({
        ...l,
        doctorName: l.doctor ? l.doctor.name : 'طبيب مجهول'
      })),
      vitals: camelData.vitals || [],
      invoices: (camelData.invoices || []).map(i => ({
        ...i,
        items: i.items || []
      })),
      payments: camelData.payments || []
    };
  },

  // 3. Add reviewer
  addReviewer: async (reviewerData) => {
    const dbData = toSnakeCase({
      fullName: reviewerData.name || reviewerData.fullName,
      age: parseInt(reviewerData.age),
      gender: reviewerData.gender,
      phone: reviewerData.phone,
      address: reviewerData.address,
      emergencyContact: reviewerData.emergencyContact,
      bloodType: reviewerData.bloodType || reviewerData.bloodGroup,
      branchId: reviewerData.branchId,
      category: reviewerData.category,
      notes: reviewerData.notes,
      medicalHistory: reviewerData.medicalHistory || {
        chronic_diseases: reviewerData.chronicDiseases ? reviewerData.chronicDiseases.split('،') : [],
        allergies: reviewerData.allergies ? reviewerData.allergies.split('،') : [],
        past_surgeries: reviewerData.pastSurgeries || 'لا يوجد',
        current_meds: reviewerData.currentMeds || 'لا يوجد',
        family_history: reviewerData.familyHistory || 'لا يوجد'
      }
    });

    const { data, error } = await supabase
      .from('reviewers')
      .insert(dbData)
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('رقم الهاتف هذا مسجل بالفعل لمراجع آخر. يرجى إدخال رقم هاتف فريد.');
      }
      throw error;
    }
    return toCamelCase(data);
  },

  // 4. Update reviewer
  updateReviewer: async (id, reviewerData) => {
    const dbData = toSnakeCase({
      fullName: reviewerData.name || reviewerData.fullName,
      age: parseInt(reviewerData.age),
      gender: reviewerData.gender,
      phone: reviewerData.phone,
      address: reviewerData.address,
      emergencyContact: reviewerData.emergencyContact,
      bloodType: reviewerData.bloodType || reviewerData.bloodGroup,
      branchId: reviewerData.branchId,
      category: reviewerData.category,
      notes: reviewerData.notes,
      medicalHistory: reviewerData.medicalHistory || {
        chronic_diseases: Array.isArray(reviewerData.chronicDiseases) ? reviewerData.chronicDiseases : (reviewerData.chronicDiseases ? reviewerData.chronicDiseases.split('،') : []),
        allergies: Array.isArray(reviewerData.allergies) ? reviewerData.allergies : (reviewerData.allergies ? reviewerData.allergies.split('،') : []),
        past_surgeries: reviewerData.pastSurgeries || 'لا يوجد',
        current_meds: reviewerData.currentMeds || 'لا يوجد',
        family_history: reviewerData.familyHistory || 'لا يوجد'
      }
    });

    const { data, error } = await supabase
      .from('reviewers')
      .update(dbData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('رقم الهاتف هذا مسجل بالفعل لمراجع آخر. يرجى إدخال رقم هاتف فريد.');
      }
      throw error;
    }
    return toCamelCase(data);
  },

  // 5. Delete reviewer
  deleteReviewer: async (id) => {
    const { error } = await supabase
      .from('reviewers')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },

  // 6. Add Visit
  addVisit: async (visitData) => {
    const dbData = toSnakeCase(visitData);
    const { data, error } = await supabase
      .from('visits')
      .insert(dbData)
      .select()
      .single();

    if (error) throw error;
    return toCamelCase(data);
  },

  // 7. Add Prescription with items
  addPrescription: async (prescData, items) => {
    const dbData = toSnakeCase(prescData);
    const { data: presc, error: prescErr } = await supabase
      .from('prescriptions')
      .insert(dbData)
      .select()
      .single();

    if (prescErr) throw prescErr;

    if (items && items.length > 0) {
      const dbItems = items.map(item => toSnakeCase({
        prescriptionId: presc.id,
        medicineName: item.name || item.medicineName,
        dose: item.dose,
        frequency: item.freq || item.frequency,
        duration: item.duration
      }));

      const { error: itemsErr } = await supabase
        .from('prescription_items')
        .insert(dbItems);

      if (itemsErr) throw itemsErr;
    }

    return toCamelCase(presc);
  },

  // 8. Add Vitals record
  addVitals: async (vitalsData) => {
    const dbData = toSnakeCase(vitalsData);
    const { data, error } = await supabase
      .from('vitals')
      .insert(dbData)
      .select()
      .single();

    if (error) throw error;
    return toCamelCase(data);
  },

  // 9. Add Invoice with items
  addInvoice: async (invoiceData, items) => {
    const dbData = toSnakeCase(invoiceData);
    const { data: inv, error: invErr } = await supabase
      .from('invoices')
      .insert(dbData)
      .select()
      .single();

    if (invErr) throw invErr;

    if (items && items.length > 0) {
      const dbItems = items.map(item => toSnakeCase({
        invoiceId: inv.id,
        serviceName: item.name || item.serviceName,
        price: parseInt(item.price)
      }));

      const { error: itemsErr } = await supabase
        .from('invoice_items')
        .insert(dbItems);

      if (itemsErr) throw itemsErr;
    }

    return toCamelCase(inv);
  },

  // 10. Add Payment record
  addPayment: async (paymentData) => {
    const dbData = toSnakeCase(paymentData);
    const { data, error } = await supabase
      .from('payments')
      .insert(dbData)
      .select()
      .single();

    if (error) throw error;
    return toCamelCase(data);
  }
};
