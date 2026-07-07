-- --------------------------------------------------------
-- Shifa Medical Platform Database Schema (Supabase/PostgreSQL)
-- --------------------------------------------------------

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Branches Table
CREATE TABLE IF NOT EXISTS public.branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR NOT NULL UNIQUE,
  city VARCHAR,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Doctors Table
CREATE TABLE IF NOT EXISTS public.doctors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR NOT NULL,
  specialty VARCHAR NOT NULL,
  branch_id UUID REFERENCES public.branches(id) ON DELETE SET NULL,
  phone VARCHAR,
  email VARCHAR,
  schedule JSONB DEFAULT '{"days": ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس"], "hours": "09:00 - 15:00"}'::jsonb,
  join_date DATE DEFAULT CURRENT_DATE,
  status VARCHAR DEFAULT 'نشط', -- active, suspended
  commission_rate NUMERIC DEFAULT 0, -- percentage
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Users Table (public.users)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY, -- matches auth.users.id
  username VARCHAR UNIQUE NOT NULL,
  email VARCHAR UNIQUE NOT NULL,
  name VARCHAR NOT NULL,
  role VARCHAR NOT NULL, -- admin, doctor, receptionist, pharmacist, lab_tech
  branch_id UUID REFERENCES public.branches(id) ON DELETE SET NULL,
  doctor_id UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
  status VARCHAR DEFAULT 'نشط', -- active, inactive
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Patients Table
CREATE TABLE IF NOT EXISTS public.patients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
  branch VARCHAR, -- e.g. 'بغداد', 'البصرة', 'أربيل'
  name VARCHAR NOT NULL,
  gender VARCHAR NOT NULL, -- ذكر / أنثى
  age INT NOT NULL,
  phone VARCHAR,
  class VARCHAR DEFAULT 'عادي', -- VIP / دائم / جديد / عادي
  balance INT DEFAULT 0,
  blood_group VARCHAR, -- A+, O-, etc.
  address VARCHAR,
  emergency_contact VARCHAR,
  insurance_id VARCHAR,
  notes TEXT,
  chronic_diseases TEXT,
  allergies TEXT,
  past_surgeries TEXT,
  current_meds TEXT,
  family_history TEXT,
  lab_results JSONB DEFAULT '[]'::jsonb,
  vitals JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Appointments Table
CREATE TABLE IF NOT EXISTS public.appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
  patient_id UUID REFERENCES public.patients(id) ON DELETE CASCADE,
  doctor_id UUID REFERENCES public.doctors(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  time VARCHAR NOT NULL, -- "10:30"
  status VARCHAR DEFAULT 'منتظر', -- مؤكد / منتظر / مكتمل / ملغي
  type VARCHAR DEFAULT 'كشفية', -- كشفية / مراجعة
  reason VARCHAR,
  billed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Visits (Medical Records) Table
CREATE TABLE IF NOT EXISTS public.visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
  patient_id UUID REFERENCES public.patients(id) ON DELETE CASCADE,
  doctor_id UUID REFERENCES public.doctors(id) ON DELETE CASCADE,
  appointment_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL,
  diagnosis TEXT,
  treatment TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Prescriptions Table
CREATE TABLE IF NOT EXISTS public.prescriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
  patient_id UUID REFERENCES public.patients(id) ON DELETE CASCADE,
  doctor_id UUID REFERENCES public.doctors(id) ON DELETE CASCADE,
  visit_id UUID REFERENCES public.visits(id) ON DELETE CASCADE,
  medicines JSONB NOT NULL, -- List of objects: [{"name": "Aspirin", "dose": "1x daily", "qty": 1}]
  status VARCHAR DEFAULT 'pending', -- pending / completed
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Lab Requests Table
CREATE TABLE IF NOT EXISTS public.lab_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
  patient_id UUID REFERENCES public.patients(id) ON DELETE CASCADE,
  doctor_id UUID REFERENCES public.doctors(id) ON DELETE CASCADE,
  visit_id UUID REFERENCES public.visits(id) ON DELETE CASCADE,
  test_name VARCHAR NOT NULL,
  result TEXT,
  status VARCHAR DEFAULT 'pending', -- pending / completed
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Inventory Table
CREATE TABLE IF NOT EXISTS public.inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
  name VARCHAR NOT NULL,
  qty INT DEFAULT 0,
  price INT DEFAULT 0,
  expiry_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. Invoices Table
CREATE TABLE IF NOT EXISTS public.invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
  patient_id UUID REFERENCES public.patients(id) ON DELETE CASCADE,
  amount INT DEFAULT 0,
  discount INT DEFAULT 0,
  final_amount INT DEFAULT 0,
  paid_amount INT DEFAULT 0,
  status VARCHAR DEFAULT 'unpaid', -- paid / partially_paid / unpaid
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. Payments Table
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
  patient_id UUID REFERENCES public.patients(id) ON DELETE CASCADE,
  invoice_id UUID REFERENCES public.invoices(id) ON DELETE SET NULL,
  amount INT NOT NULL,
  method VARCHAR NOT NULL, -- نقدي / زين كاش / إلخ
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. Expenses Table
CREATE TABLE IF NOT EXISTS public.expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
  title VARCHAR NOT NULL,
  amount INT NOT NULL,
  date DATE NOT NULL,
  category VARCHAR,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 13. Price List Table
CREATE TABLE IF NOT EXISTS public.price_list (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
  service_name VARCHAR NOT NULL,
  price INT NOT NULL,
  category VARCHAR, -- كشفية / تحليل / أشعة
  created_at TIMESTAMPTZ DEFAULT NOW()
);


-- --------------------------------------------------------
-- Supabase Auth Sync Trigger & Function
-- --------------------------------------------------------

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
  v_username VARCHAR;
  v_name VARCHAR;
  v_role VARCHAR;
  v_branch_id UUID;
  v_doctor_id UUID;
BEGIN
  v_username := COALESCE(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1));
  v_name := COALESCE(new.raw_user_meta_data->>'name', 'مستخدم جديد');
  v_role := COALESCE(new.raw_user_meta_data->>'role', 'receptionist');
  
  IF (new.raw_user_meta_data->>'branch_id') IS NOT NULL AND (new.raw_user_meta_data->>'branch_id') <> '' THEN
    v_branch_id := (new.raw_user_meta_data->>'branch_id')::uuid;
  ELSE
    v_branch_id := NULL;
  END IF;

  IF (new.raw_user_meta_data->>'doctor_id') IS NOT NULL AND (new.raw_user_meta_data->>'doctor_id') <> '' THEN
    v_doctor_id := (new.raw_user_meta_data->>'doctor_id')::uuid;
  ELSE
    v_doctor_id := NULL;
  END IF;

  INSERT INTO public.users (id, username, email, name, role, branch_id, doctor_id, status)
  VALUES (
    new.id,
    v_username,
    new.email,
    v_name,
    v_role,
    v_branch_id,
    v_doctor_id,
    'نشط'
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger execution binding
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- --------------------------------------------------------
-- Populate Initial Default Platform Seed Data
-- --------------------------------------------------------

-- Insert Branches
INSERT INTO public.branches (id, name, city) VALUES
('b1000000-0000-0000-0000-000000000001', 'فرع بغداد الرئيسي', 'بغداد'),
('b1000000-0000-0000-0000-000000000002', 'فرع البصرة التخصصي', 'البصرة'),
('b1000000-0000-0000-0000-000000000003', 'فرع أربيل الطبي', 'أربيل')
ON CONFLICT (name) DO NOTHING;

-- Insert Doctors
INSERT INTO public.doctors (id, name, specialty, branch_id, phone, email, commission_rate, status) VALUES
('d1000000-0000-0000-0000-000000000001', 'د. علي الجبوري', 'طب أسنان عام', 'b1000000-0000-0000-0000-000000000001', '07701112223', 'dr.ali@shifa.com', 15, 'نشط'),
('d1000000-0000-0000-0000-000000000002', 'د. ياسمين الكعبي', 'طب أطفال', 'b1000000-0000-0000-0000-000000000001', '07802223334', 'dr.yas@shifa.com', 20, 'نشط'),
('d1000000-0000-0000-0000-000000000003', 'د. رائد الخالدي', 'التقويم وزراعة الأسنان', 'b1000000-0000-0000-0000-000000000002', '07903334445', 'dr.raed@shifa.com', 18, 'نشط');

-- Insert Initial Price Lists
INSERT INTO public.price_list (branch_id, service_name, price, category) VALUES
('b1000000-0000-0000-0000-000000000001', 'كشفية أسنان عامة', 15000, 'كشفية'),
('b1000000-0000-0000-0000-000000000001', 'تنظيف وتلميع أسنان', 25000, 'إجراء طبي'),
('b1000000-0000-0000-0000-000000000001', 'حشوة تجميلية ضوئية', 40000, 'إجراء طبي'),
('b1000000-0000-0000-0000-000000000002', 'فحص دم كامل CBC', 10000, 'تحليل'),
('b1000000-0000-0000-0000-000000000002', 'أشعة سينية للفك Panorama', 30000, 'أشعة');

-- Enable Realtime for relevant tables in Supabase database
alter publication supabase_realtime add table public.appointments;
alter publication supabase_realtime add table public.prescriptions;
alter publication supabase_realtime add table public.lab_requests;
alter publication supabase_realtime add table public.patients;
alter publication supabase_realtime add table public.payments;
alter publication supabase_realtime add table public.visits;
alter publication supabase_realtime add table public.doctors;
alter publication supabase_realtime add table public.price_list;
alter publication supabase_realtime add table public.inventory;
alter publication supabase_realtime add table public.expenses;
alter publication supabase_realtime add table public.invoices;
