-- --------------------------------------------------------
-- Shifa Medical Platform Row Level Security (RLS) Policies
-- --------------------------------------------------------

-- Enable RLS on all tables
ALTER TABLE public.reviewers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescription_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vitals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;


-- --------------------------------------------------------
-- Helper Function: Check User Role
-- --------------------------------------------------------

CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS VARCHAR AS $$
  SELECT role FROM public.users WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.get_current_user_branch()
RETURNS UUID AS $$
  SELECT branch_id FROM public.users WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.get_current_user_doctor_id()
RETURNS UUID AS $$
  SELECT doctor_id FROM public.users WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER;


-- --------------------------------------------------------
-- 1. Reviewers Table Policies
-- --------------------------------------------------------

-- Manager / Super Admin has full access
CREATE POLICY manager_all_reviewers ON public.reviewers
  FOR ALL TO authenticated
  USING (public.get_current_user_role() = 'super_admin' OR public.get_current_user_role() = 'branch_admin');

-- Receptionist can view reviewers in their branch
CREATE POLICY receptionist_view_reviewers ON public.reviewers
  FOR SELECT TO authenticated
  USING (
    public.get_current_user_role() = 'receptionist' 
    AND branch_id = public.get_current_user_branch()
  );

-- Receptionist can insert/update reviewers in their branch
CREATE POLICY receptionist_write_reviewers ON public.reviewers
  FOR ALL TO authenticated
  USING (
    public.get_current_user_role() = 'receptionist' 
    AND (branch_id = public.get_current_user_branch() OR branch_id IS NULL)
  );

-- Doctor can view reviewers who have appointments with them
CREATE POLICY doctor_view_reviewers ON public.reviewers
  FOR SELECT TO authenticated
  USING (
    public.get_current_user_role() = 'doctor'
    AND EXISTS (
      SELECT 1 FROM public.appointments
      WHERE appointments.patient_id = reviewers.id
        AND appointments.doctor_id = public.get_current_user_doctor_id()
    )
  );


-- --------------------------------------------------------
-- 2. Visits Table Policies
-- --------------------------------------------------------

-- Manager has full access
CREATE POLICY manager_all_visits ON public.visits
  FOR ALL TO authenticated
  USING (public.get_current_user_role() = 'super_admin' OR public.get_current_user_role() = 'branch_admin');

-- Doctor can read/write visits for their patients
CREATE POLICY doctor_all_visits ON public.visits
  FOR ALL TO authenticated
  USING (
    public.get_current_user_role() = 'doctor'
    AND doctor_id = public.get_current_user_doctor_id()
  );

-- Receptionist has NO access to visits (BLOCKED by default since no policy matches)


-- --------------------------------------------------------
-- 3. Prescriptions Table Policies
-- --------------------------------------------------------

-- Manager has full access
CREATE POLICY manager_all_prescriptions ON public.prescriptions
  FOR ALL TO authenticated
  USING (public.get_current_user_role() = 'super_admin' OR public.get_current_user_role() = 'branch_admin');

-- Doctor can read/write prescriptions they issued
CREATE POLICY doctor_all_prescriptions ON public.prescriptions
  FOR ALL TO authenticated
  USING (
    public.get_current_user_role() = 'doctor'
    AND doctor_id = public.get_current_user_doctor_id()
  );

-- Pharmacist (role: pharmacy) can read and update status of prescriptions in their branch
CREATE POLICY pharmacist_all_prescriptions ON public.prescriptions
  FOR ALL TO authenticated
  USING (
    public.get_current_user_role() = 'pharmacy'
    AND branch_id = public.get_current_user_branch()
  );


-- --------------------------------------------------------
-- 4. Prescription Items Table Policies
-- --------------------------------------------------------

-- Inherit permissions from parent prescriptions table
CREATE POLICY manager_all_items ON public.prescription_items
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.prescriptions
      WHERE prescriptions.id = prescription_items.prescription_id
        AND (public.get_current_user_role() = 'super_admin' OR public.get_current_user_role() = 'branch_admin')
    )
  );

CREATE POLICY doctor_all_items ON public.prescription_items
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.prescriptions
      WHERE prescriptions.id = prescription_items.prescription_id
        AND public.get_current_user_role() = 'doctor'
        AND prescriptions.doctor_id = public.get_current_user_doctor_id()
    )
  );

CREATE POLICY pharmacist_view_items ON public.prescription_items
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.prescriptions
      WHERE prescriptions.id = prescription_items.prescription_id
        AND public.get_current_user_role() = 'pharmacy'
        AND prescriptions.branch_id = public.get_current_user_branch()
    )
  );


-- --------------------------------------------------------
-- 5. Lab Requests Table Policies
-- --------------------------------------------------------

-- Manager has full access
CREATE POLICY manager_all_lab ON public.lab_requests
  FOR ALL TO authenticated
  USING (public.get_current_user_role() = 'super_admin' OR public.get_current_user_role() = 'branch_admin');

-- Doctor can read/write lab requests they requested
CREATE POLICY doctor_all_lab ON public.lab_requests
  FOR ALL TO authenticated
  USING (
    public.get_current_user_role() = 'doctor'
    AND doctor_id = public.get_current_user_doctor_id()
  );

-- Lab Tech (role: laboratory) can read and update status/results of lab requests in their branch
CREATE POLICY lab_tech_all_lab ON public.lab_requests
  FOR ALL TO authenticated
  USING (
    public.get_current_user_role() = 'laboratory'
    AND branch_id = public.get_current_user_branch()
  );


-- --------------------------------------------------------
-- 6. Vitals Table Policies
-- --------------------------------------------------------

-- Manager has full access
CREATE POLICY manager_all_vitals ON public.vitals
  FOR ALL TO authenticated
  USING (public.get_current_user_role() = 'super_admin' OR public.get_current_user_role() = 'branch_admin');

-- Doctor can read/write vitals for their patients
CREATE POLICY doctor_all_vitals ON public.vitals
  FOR ALL TO authenticated
  USING (
    public.get_current_user_role() = 'doctor'
    AND EXISTS (
      SELECT 1 FROM public.appointments
      WHERE appointments.patient_id = vitals.reviewer_id
        AND appointments.doctor_id = public.get_current_user_doctor_id()
    )
  );


-- --------------------------------------------------------
-- 7. Invoices Table Policies
-- --------------------------------------------------------

-- Manager has full access
CREATE POLICY manager_all_invoices ON public.invoices
  FOR ALL TO authenticated
  USING (public.get_current_user_role() = 'super_admin' OR public.get_current_user_role() = 'branch_admin');

-- Receptionist can read/write invoices in their branch
CREATE POLICY receptionist_all_invoices ON public.invoices
  FOR ALL TO authenticated
  USING (
    public.get_current_user_role() = 'receptionist'
    AND branch_id = public.get_current_user_branch()
  );

-- Doctor can view invoices for their patients
CREATE POLICY doctor_view_invoices ON public.invoices
  FOR SELECT TO authenticated
  USING (
    public.get_current_user_role() = 'doctor'
    AND EXISTS (
      SELECT 1 FROM public.appointments
      WHERE appointments.patient_id = invoices.reviewer_id
        AND appointments.doctor_id = public.get_current_user_doctor_id()
    )
  );


-- --------------------------------------------------------
-- 8. Invoice Items Table Policies
-- --------------------------------------------------------

-- Inherit permissions from parent invoices table
CREATE POLICY manager_all_invoice_items ON public.invoice_items
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.invoices
      WHERE invoices.id = invoice_items.invoice_id
        AND (public.get_current_user_role() = 'super_admin' OR public.get_current_user_role() = 'branch_admin')
    )
  );

CREATE POLICY receptionist_all_invoice_items ON public.invoice_items
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.invoices
      WHERE invoices.id = invoice_items.invoice_id
        AND public.get_current_user_role() = 'receptionist'
        AND invoices.branch_id = public.get_current_user_branch()
    )
  );


-- --------------------------------------------------------
-- 9. Payments Table Policies
-- --------------------------------------------------------

-- Manager has full access
CREATE POLICY manager_all_payments ON public.payments
  FOR ALL TO authenticated
  USING (public.get_current_user_role() = 'super_admin' OR public.get_current_user_role() = 'branch_admin');

-- Receptionist can read/write payments in their branch
CREATE POLICY receptionist_all_payments ON public.payments
  FOR ALL TO authenticated
  USING (
    public.get_current_user_role() = 'receptionist'
    AND (
      invoice_id IS NULL OR EXISTS (
        SELECT 1 FROM public.invoices
        WHERE invoices.id = payments.invoice_id
          AND invoices.branch_id = public.get_current_user_branch()
      )
    )
  );
