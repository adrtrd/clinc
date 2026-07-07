-- --------------------------------------------------------
-- Shifa SaaS Database Schema
-- MySQL Schema for Multi-Tenant Medical Platform
-- --------------------------------------------------------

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
  subscription_cycle VARCHAR(50) DEFAULT 'monthly', -- monthly, yearly, lifetime
  subscription_status VARCHAR(50) DEFAULT 'trial',  -- active, suspended, trial
  subscription_renewal VARCHAR(50) DEFAULT 'lifetime', -- date or 'lifetime'
  subscription_amount INT DEFAULT 150000,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Tenant Storage Table (Client-side JSON state mapper with absolute tenant isolation)
CREATE TABLE IF NOT EXISTS tenant_storage (
  tenant_id VARCHAR(50) NOT NULL,
  storage_key VARCHAR(255) NOT NULL,
  storage_value LONGTEXT NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (tenant_id, storage_key),
  FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Platform Payments (Billing Logs) Table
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

-- 4. Platform Tickets (Tech Support Queue) Table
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

-- 5. Platform Broadcasts (Announcements) Table
CREATE TABLE IF NOT EXISTS platform_broadcasts (
  id VARCHAR(50) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  date VARCHAR(50) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Platform Activities (Logs Feed) Table
CREATE TABLE IF NOT EXISTS platform_activities (
  id INT AUTO_INCREMENT PRIMARY KEY,
  text TEXT NOT NULL,
  time VARCHAR(100) NOT NULL,
  type VARCHAR(50) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Populate Initial Default Platform Seed Data
-- --------------------------------------------------------

-- Insert Default Tenants
INSERT INTO tenants (tenant_id, name, owner_name, owner_phone, owner_email, password, branches_limit, users_limit, subscription_cycle, subscription_status, subscription_renewal, subscription_amount) VALUES
('T101', 'مستشفى الحياة التخصصي', 'د. خالد الشمري', '07709998881', 'k.shammari@shifa.com', 'life1234', 5, 20, 'monthly', 'active', '2026-07-28', 150000),
('T102', 'مركز النخبة لطب الأسنان', 'د. سارة القحطاني', '07808887772', 's.qahtani@shifa.com', 'dental88', 3, 12, 'yearly', 'active', '2027-10-15', 1500000),
('T103', 'عيادات الأمل للأطفال', 'د. محمد العتيبي', '07907776663', 'm.otaibi@shifa.com', 'kids5555', 2, 8, 'monthly', 'suspended', '2026-06-30', 150000),
('T104', 'مجمع الشفاء الطبي', 'د. أمل المطيري', '07506665554', 'a.mutairi@shifa.com', 'heal9999', 4, 15, 'monthly', 'active', '2026-07-08', 150000),
('T105', 'عيادة ابن رشد للعيون', 'د. علي الفياض', '07702223334', 'a.fayadh@shifa.com', 'eyes2026', 2, 5, 'monthly', 'trial', '2026-07-20', 0),
('T106', 'مركز بغداد للعلاج الطبيعي', 'أ. جعفر الهاشمي', '07812345678', 'j.hashimi@shifa.com', 'physio26', 1, 5, 'monthly', 'trial', '2026-07-10', 150000);

-- Insert Default Platform Payments
INSERT INTO platform_payments (id, tenant_id, tenant_name, date, amount, method, status) VALUES
('TX1001', 'T101', 'مستشفى الحياة التخصصي', '2026-06-28', 150000, 'زين كاش', 'completed'),
('TX1002', 'T102', 'مركز النخبة لطب الأسنان', '2025-10-15', 1500000, 'تحويل بنكي', 'completed'),
('TX1003', 'T104', 'مجمع الشفاء الطبي', '2026-06-08', 150000, 'زين كاش', 'completed'),
('TX1004', 'T101', 'مستشفى الحياة التخصصي', '2026-05-28', 150000, 'نقدي', 'completed'),
('TX1005', 'T103', 'عيادات الأمل للأطفال', '2026-05-01', 150000, 'تحويل بنكي', 'completed');

-- Insert Default Support Tickets
INSERT INTO platform_tickets (id, tenant_id, tenant_name, title, priority, status, date) VALUES
('TK201', 'T101', 'مستشفى الحياة التخصصي', 'بطء في تحميل شارت الأرباح في فرع بغداد', 'medium', 'open', '2026-07-02'),
('TK202', 'T103', 'عيادات الأمل للأطفال', 'استفسار بخصوص تجديد الاشتراك المعلق', 'high', 'in_progress', '2026-07-01'),
('TK203', 'T104', 'مجمع الشفاء الطبي', 'طلب إضافة حقل مخصص لملف التأمين الصحي', 'low', 'resolved', '2026-06-25');

-- Insert Default System Announcements
INSERT INTO platform_broadcasts (id, title, content, date) VALUES
('BC301', 'صيانة مجدولة للمنصة', 'تنبيه لكافة المستخدمين: سيتم إجراء صيانة دورية مجدولة لخوادم النظام يوم الجمعة القادم من الساعة 2 صباحاً وحتى 4 صباحاً بتوقيت بغداد.', '2026-06-29'),
('BC302', 'إطلاق الميزات الجديدة', 'يسرنا إبلاغكم بإضافة ميزة دمج الملفات الطبية المكررة للمراجعين وتسهيل الفوترة الجزئية لتبسيط العمل بالعيادة.', '2026-06-20');

-- Insert Default Platform Logs
INSERT INTO platform_activities (text, time, type) VALUES
('تسجيل دخول مجمع الشفاء الطبي بنجاح', 'منذ دقيقتين', 'info'),
('استلام دفعة اشتراك شهري 150,000 د.ع من مستشفى الحياة التخصصي', 'منذ 15 دقيقة', 'success'),
('فتح تذكرة دعم فني جديدة من مركز النخبة لطب الأسنان', 'منذ ساعة', 'warning'),
('تعليق حساب عيادات الأمل للأطفال تلقائياً لتأخر السداد', 'منذ يومين', 'danger');
