SET FOREIGN_KEY_CHECKS = 0;

-- Drop existing tables to prevent conflicts during import
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS invoices;
DROP TABLE IF EXISTS inventory;
DROP TABLE IF EXISTS lab_requests;
DROP TABLE IF EXISTS prescriptions;
DROP TABLE IF EXISTS visits;
DROP TABLE IF EXISTS appointments;
DROP TABLE IF EXISTS patients;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS doctors;
DROP TABLE IF EXISTS price_list;
DROP TABLE IF EXISTS expenses;
DROP TABLE IF EXISTS branches;
DROP TABLE IF EXISTS platform_activities;
DROP TABLE IF EXISTS platform_broadcasts;
DROP TABLE IF EXISTS platform_tickets;
DROP TABLE IF EXISTS platform_payments;
DROP TABLE IF EXISTS tenant_storage;
DROP TABLE IF EXISTS tenants;

SET FOREIGN_KEY_CHECKS = 1;

-- 1. Tenants (Clinics) Table
CREATE TABLE IF NOT EXISTS tenants (
  tenant_id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  owner_name VARCHAR(255) NOT NULL,
  owner_phone VARCHAR(255) NOT NULL,
  owner_email VARCHAR(255) NOT NULL,
  password VARCHAR(255) NOT NULL DEFAULT '123456',
  branches_limit INT DEFAULT 3,
  users_limit INT DEFAULT 10,
  subscription_cycle VARCHAR(50) DEFAULT 'monthly',
  subscription_status VARCHAR(50) DEFAULT 'trial',
  subscription_renewal VARCHAR(50) DEFAULT 'lifetime',
  subscription_amount INT DEFAULT 150000,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Tenant Storage Table
CREATE TABLE IF NOT EXISTS tenant_storage (
  tenant_id VARCHAR(50) NOT NULL,
  storage_key VARCHAR(255) NOT NULL,
  storage_value LONGTEXT NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (tenant_id, storage_key),
  FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Platform Payments (Billing Logs)
CREATE TABLE IF NOT EXISTS platform_payments (
  id VARCHAR(50) PRIMARY KEY,
  tenant_id VARCHAR(50) NOT NULL,
  tenant_name VARCHAR(255) NOT NULL,
  date VARCHAR(50) NOT NULL,
  amount INT NOT NULL,
  method VARCHAR(100) NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'completed',
  FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Platform Tickets
CREATE TABLE IF NOT EXISTS platform_tickets (
  id VARCHAR(50) PRIMARY KEY,
  tenant_id VARCHAR(50) NOT NULL,
  tenant_name VARCHAR(255) NOT NULL,
  title VARCHAR(255) NOT NULL,
  priority VARCHAR(50) NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'open',
  date VARCHAR(50) NOT NULL,
  FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Platform Broadcasts
CREATE TABLE IF NOT EXISTS platform_broadcasts (
  id VARCHAR(50) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  date VARCHAR(50) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Platform Activities
CREATE TABLE IF NOT EXISTS platform_activities (
  id INT AUTO_INCREMENT PRIMARY KEY,
  text TEXT NOT NULL,
  time VARCHAR(100) NOT NULL,
  type VARCHAR(50) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Branches Table
CREATE TABLE IF NOT EXISTS branches (
  id VARCHAR(50) PRIMARY KEY,
  tenant_id VARCHAR(50) NOT NULL,
  name VARCHAR(255) NOT NULL,
  city VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_tenant_branch_name (tenant_id, name),
  FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Doctors Table
CREATE TABLE IF NOT EXISTS doctors (
  id VARCHAR(50) PRIMARY KEY,
  tenant_id VARCHAR(50) NOT NULL,
  name VARCHAR(255) NOT NULL,
  specialty VARCHAR(255) NOT NULL,
  branch_id VARCHAR(50),
  phone VARCHAR(50),
  email VARCHAR(255),
  schedule JSON,
  join_date DATE,
  status VARCHAR(50) DEFAULT 'نشط',
  commission_rate NUMERIC DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Users Table
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(50) PRIMARY KEY,
  tenant_id VARCHAR(50) NOT NULL,
  username VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL,
  branch_id VARCHAR(50),
  doctor_id VARCHAR(50),
  status VARCHAR(50) DEFAULT 'نشط',
  password VARCHAR(255) NOT NULL DEFAULT '123',
  permissions JSON,
  audit_trail JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_tenant_username (tenant_id, username),
  FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL,
  FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Patients Table
CREATE TABLE IF NOT EXISTS patients (
  id VARCHAR(50) PRIMARY KEY,
  tenant_id VARCHAR(50) NOT NULL,
  branch_id VARCHAR(50),
  branch VARCHAR(255),
  name VARCHAR(255) NOT NULL,
  gender VARCHAR(50) NOT NULL,
  age INT NOT NULL,
  phone VARCHAR(50),
  class VARCHAR(50) DEFAULT 'عادي',
  balance INT DEFAULT 0,
  blood_group VARCHAR(50),
  address VARCHAR(255),
  emergency_contact VARCHAR(255),
  insurance_id VARCHAR(255),
  notes TEXT,
  chronic_diseases TEXT,
  allergies TEXT,
  past_surgeries TEXT,
  current_meds TEXT,
  family_history TEXT,
  lab_results JSON,
  vitals JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Appointments Table
CREATE TABLE IF NOT EXISTS appointments (
  id VARCHAR(50) PRIMARY KEY,
  tenant_id VARCHAR(50) NOT NULL,
  branch_id VARCHAR(50),
  patient_id VARCHAR(50),
  doctor_id VARCHAR(50),
  date DATE NOT NULL,
  time VARCHAR(50) NOT NULL,
  status VARCHAR(50) DEFAULT 'منتظر',
  type VARCHAR(50) DEFAULT 'كشفية',
  reason VARCHAR(255),
  billed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
  FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Visits Table
CREATE TABLE IF NOT EXISTS visits (
  id VARCHAR(50) PRIMARY KEY,
  tenant_id VARCHAR(50) NOT NULL,
  branch_id VARCHAR(50),
  patient_id VARCHAR(50),
  doctor_id VARCHAR(50),
  appointment_id VARCHAR(50),
  diagnosis TEXT,
  treatment TEXT,
  notes TEXT,
  vitals JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
  FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE,
  FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. Prescriptions Table
CREATE TABLE IF NOT EXISTS prescriptions (
  id VARCHAR(50) PRIMARY KEY,
  tenant_id VARCHAR(50) NOT NULL,
  branch_id VARCHAR(50),
  patient_id VARCHAR(50),
  doctor_id VARCHAR(50),
  visit_id VARCHAR(50),
  medicines JSON NOT NULL,
  status VARCHAR(50) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
  FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE,
  FOREIGN KEY (visit_id) REFERENCES visits(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. Lab Requests Table
CREATE TABLE IF NOT EXISTS lab_requests (
  id VARCHAR(50) PRIMARY KEY,
  tenant_id VARCHAR(50) NOT NULL,
  branch_id VARCHAR(50),
  patient_id VARCHAR(50),
  doctor_id VARCHAR(50),
  visit_id VARCHAR(50),
  test_name VARCHAR(255) NOT NULL,
  result TEXT,
  status VARCHAR(50) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
  FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE,
  FOREIGN KEY (visit_id) REFERENCES visits(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. Inventory Table
CREATE TABLE IF NOT EXISTS inventory (
  id VARCHAR(50) PRIMARY KEY,
  tenant_id VARCHAR(50) NOT NULL,
  branch_id VARCHAR(50),
  name VARCHAR(255) NOT NULL,
  qty INT DEFAULT 0,
  min_qty INT DEFAULT 0,
  price INT DEFAULT 0,
  expiry_date DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 16. Invoices Table
CREATE TABLE IF NOT EXISTS invoices (
  id VARCHAR(50) PRIMARY KEY,
  tenant_id VARCHAR(50) NOT NULL,
  branch_id VARCHAR(50),
  patient_id VARCHAR(50),
  doctor_id VARCHAR(50),
  amount INT DEFAULT 0,
  discount INT DEFAULT 0,
  tax INT DEFAULT 0,
  final_amount INT DEFAULT 0,
  paid_amount INT DEFAULT 0,
  status VARCHAR(50) DEFAULT 'unpaid',
  items JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
  FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 17. Payments Table
CREATE TABLE IF NOT EXISTS payments (
  id VARCHAR(50) PRIMARY KEY,
  tenant_id VARCHAR(50) NOT NULL,
  branch_id VARCHAR(50),
  patient_id VARCHAR(50),
  invoice_id VARCHAR(50),
  amount INT NOT NULL,
  method VARCHAR(100) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
  FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 18. Expenses Table
CREATE TABLE IF NOT EXISTS expenses (
  id VARCHAR(50) PRIMARY KEY,
  tenant_id VARCHAR(50) NOT NULL,
  branch_id VARCHAR(50),
  title VARCHAR(255) NOT NULL,
  amount INT NOT NULL,
  date DATE NOT NULL,
  category VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 19. Price List Table
CREATE TABLE IF NOT EXISTS price_list (
  id VARCHAR(50) PRIMARY KEY,
  tenant_id VARCHAR(50) NOT NULL,
  branch_id VARCHAR(50),
  service_name VARCHAR(255) NOT NULL,
  price INT NOT NULL,
  category VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- --------------------------------------------------------
-- Populate Initial Default Platform Seed Data
-- --------------------------------------------------------

-- Insert Default Tenants
INSERT INTO tenants (tenant_id, name, owner_name, owner_phone, owner_email, password, branches_limit, users_limit, subscription_cycle, subscription_status, subscription_renewal, subscription_amount) VALUES
('T101', 'مستشفى الحياة التخصصي', 'د. خالد الشمري', '07709998881', 'k.shammari@shifa.com', 'life1234', 5, 20, 'monthly', 'active', '2026-07-28', 150000),
('T102', 'مركز النخبة لطب الأسنان', 'د. سارة القحطاني', '07808887772', 's.qahtani@shifa.com', 'dental88', 3, 12, 'yearly', 'active', '2027-10-15', 1500000),
('T103', 'عيادات الأمل للأطفال', 'د. محمد العتيبي', '07907776663', 'm.otaibi@shifa.com', 'kids5555', 2, 8, 'monthly', 'suspended', '2026-06-30', 150000),
('T104', 'مجمع الشفاء الطبي', 'د. أمل المطيري', '07506665554', 'a.mutairi@shifa.com', 'heal9999', 4, 15, 'monthly', 'active', '2026-07-08', 150000)
ON DUPLICATE KEY UPDATE name=name;

-- Insert Branches (for tenant T101)
INSERT INTO branches (tenant_id, id, name, city) VALUES
('T101', 'b1000000-0000-0000-0000-000000000001', 'فرع بغداد الرئيسي', 'بغداد'),
('T101', 'b1000000-0000-0000-0000-000000000002', 'فرع البصرة التخصصي', 'البصرة'),
('T101', 'b1000000-0000-0000-0000-000000000003', 'فرع أربيل الطبي', 'أربيل')
ON DUPLICATE KEY UPDATE name=name;

-- Insert Doctors (for tenant T101)
INSERT INTO doctors (tenant_id, id, name, specialty, branch_id, phone, email, commission_rate, status) VALUES
('T101', 'd1000000-0000-0000-0000-000000000001', 'د. علي الجبوري', 'طب أسنان عام', 'b1000000-0000-0000-0000-000000000001', '07701112223', 'dr.ali@shifa.com', 15, 'نشط'),
('T101', 'd1000000-0000-0000-0000-000000000002', 'د. ياسمين الكعبي', 'طب أطفال', 'b1000000-0000-0000-0000-000000000001', '07802223334', 'dr.yas@shifa.com', 20, 'نشط'),
('T101', 'd1000000-0000-0000-0000-000000000003', 'د. رائد الخالدي', 'التقويم وزراعة الأسنان', 'b1000000-0000-0000-0000-000000000002', '07903334445', 'dr.raed@shifa.com', 18, 'نشط')
ON DUPLICATE KEY UPDATE name=name;

-- Insert Default Support Tickets
INSERT INTO platform_tickets (id, tenant_id, tenant_name, title, priority, status, date) VALUES
('TK201', 'T101', 'مستشفى الحياة التخصصي', 'بطء في تحميل شارت الأرباح في فرع بغداد', 'medium', 'open', '2026-07-02'),
('TK202', 'T103', 'عيادات الأمل للأطفال', 'استفسار بخصوص تجديد الاشتراك المعلق', 'high', 'in_progress', '2026-07-01')
ON DUPLICATE KEY UPDATE status=status;

-- Insert Default System Announcements
INSERT INTO platform_broadcasts (id, title, content, date) VALUES
('BC301', 'صيانة مجدولة للمنصة', 'تنبيه لكافة المستخدمين: سيتم إجراء صيانة دورية مجدولة لخوادم النظام يوم الجمعة القادم.', '2026-06-29')
ON DUPLICATE KEY UPDATE title=title;

-- Insert Default Platform Logs
INSERT INTO platform_activities (text, time, type) VALUES
('تسجيل دخول مجمع الشفاء الطبي بنجاح', 'منذ دقيقتين', 'info'),
('استلام دفعة اشتراك شهري 150,000 د.ع من مستشفى الحياة التخصصي', 'منذ 15 دقيقة', 'success');
