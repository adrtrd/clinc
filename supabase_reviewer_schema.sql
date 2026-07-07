-- --------------------------------------------------------
-- Shifa Medical Platform Reviewers Database Schema (Supabase/PostgreSQL)
-- --------------------------------------------------------

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Trigger function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = NOW();
   RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. Reviewers Table
CREATE TABLE IF NOT EXISTS public.reviewers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name VARCHAR NOT NULL,
  age INT NOT NULL,
  gender VARCHAR NOT NULL, -- 'ذكر' / 'أنثى'
  phone VARCHAR UNIQUE NOT NULL,
  address VARCHAR,
  emergency_contact VARCHAR,
  blood_type VARCHAR, -- 'A+', 'O-', etc.
  branch_id UUID REFERENCES public.branches(id) ON DELETE SET NULL,
  category VARCHAR DEFAULT 'جديد', -- 'VIP' / 'دائم' / 'جديد' / 'عادي'
  notes TEXT,
  medical_history JSONB DEFAULT '{"chronic_diseases": [], "allergies": [], "past_surgeries": "لا يوجد", "current_meds": "لا يوجد", "family_history": "لا يوجد"}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER set_reviewers_updated_at
BEFORE UPDATE ON public.reviewers
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- 2. Visits (Medical Records) Table
CREATE TABLE IF NOT EXISTS public.visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reviewer_id UUID REFERENCES public.reviewers(id) ON DELETE CASCADE,
  doctor_id UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
  branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
  visit_date DATE NOT NULL DEFAULT CURRENT_DATE,
  diagnosis TEXT,
  treatment TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER set_visits_updated_at
BEFORE UPDATE ON public.visits
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- 3. Prescriptions Table
CREATE TABLE IF NOT EXISTS public.prescriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reviewer_id UUID REFERENCES public.reviewers(id) ON DELETE CASCADE,
  doctor_id UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
  branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
  status VARCHAR DEFAULT 'غير مصروفة', -- 'غير مصروفة' / 'مصروفة'
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER set_prescriptions_updated_at
BEFORE UPDATE ON public.prescriptions
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- 4. Prescription Items Table
CREATE TABLE IF NOT EXISTS public.prescription_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prescription_id UUID REFERENCES public.prescriptions(id) ON DELETE CASCADE,
  medicine_name VARCHAR NOT NULL,
  dose VARCHAR,
  duration VARCHAR,
  frequency VARCHAR,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER set_prescription_items_updated_at
BEFORE UPDATE ON public.prescription_items
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- 5. Lab Requests Table
CREATE TABLE IF NOT EXISTS public.lab_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reviewer_id UUID REFERENCES public.reviewers(id) ON DELETE CASCADE,
  doctor_id UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
  branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
  test_name VARCHAR NOT NULL,
  status VARCHAR DEFAULT 'pending', -- 'pending' / 'completed'
  result_text TEXT,
  result_file_url VARCHAR,
  requested_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER set_lab_requests_updated_at
BEFORE UPDATE ON public.lab_requests
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- 6. Vitals Table
CREATE TABLE IF NOT EXISTS public.vitals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reviewer_id UUID REFERENCES public.reviewers(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  blood_pressure VARCHAR, -- e.g. "120/80"
  sugar INT,
  pulse INT,
  weight NUMERIC,
  height NUMERIC,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER set_vitals_updated_at
BEFORE UPDATE ON public.vitals
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- 7. Invoices Table
CREATE TABLE IF NOT EXISTS public.invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reviewer_id UUID REFERENCES public.reviewers(id) ON DELETE CASCADE,
  branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  discount INT DEFAULT 0,
  tax INT DEFAULT 0,
  final_amount INT DEFAULT 0,
  paid_amount INT DEFAULT 0,
  status VARCHAR DEFAULT 'unpaid', -- 'paid' / 'partially_paid' / 'unpaid'
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER set_invoices_updated_at
BEFORE UPDATE ON public.invoices
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- 8. Invoice Items Table
CREATE TABLE IF NOT EXISTS public.invoice_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID REFERENCES public.invoices(id) ON DELETE CASCADE,
  service_name VARCHAR NOT NULL,
  price INT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER set_invoice_items_updated_at
BEFORE UPDATE ON public.invoice_items
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- 9. Payments Table
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reviewer_id UUID REFERENCES public.reviewers(id) ON DELETE CASCADE,
  invoice_id UUID REFERENCES public.invoices(id) ON DELETE SET NULL,
  amount INT NOT NULL,
  method VARCHAR NOT NULL,
  paid_at TIMESTAMPTZ DEFAULT NOW(),
  recorded_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER set_payments_updated_at
BEFORE UPDATE ON public.payments
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- Enable Realtime in Supabase
alter publication supabase_realtime add table public.reviewers;
alter publication supabase_realtime add table public.visits;
alter publication supabase_realtime add table public.prescriptions;
alter publication supabase_realtime add table public.prescription_items;
alter publication supabase_realtime add table public.lab_requests;
alter publication supabase_realtime add table public.vitals;
alter publication supabase_realtime add table public.invoices;
alter publication supabase_realtime add table public.invoice_items;
alter publication supabase_realtime add table public.payments;
