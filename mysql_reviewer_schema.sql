-- --------------------------------------------------------
-- Shifa Medical Platform Reviewers Database Schema (MySQL/MariaDB)
-- --------------------------------------------------------

-- 1. Reviewers Table
CREATE TABLE IF NOT EXISTS reviewers (
  id VARCHAR(50) PRIMARY KEY,
  full_name VARCHAR(191) NOT NULL,
  age INT NOT NULL,
  gender VARCHAR(50) NOT NULL, -- 'ذكر' / 'أنثى'
  phone VARCHAR(50) UNIQUE NOT NULL,
  address VARCHAR(255),
  emergency_contact VARCHAR(50),
  blood_type VARCHAR(10), -- 'A+', 'O-', etc.
  branch_id VARCHAR(50),
  category VARCHAR(50) DEFAULT 'جديد', -- 'VIP' / 'دائم' / 'جديد' / 'عادي'
  notes TEXT,
  medical_history JSON NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 2. Visits Table
CREATE TABLE IF NOT EXISTS visits (
  id VARCHAR(50) PRIMARY KEY,
  reviewer_id VARCHAR(50),
  doctor_id VARCHAR(50),
  branch_id VARCHAR(50),
  visit_date DATE NOT NULL,
  diagnosis TEXT,
  treatment TEXT,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (reviewer_id) REFERENCES reviewers(id) ON DELETE CASCADE
);

-- 3. Prescriptions Table
CREATE TABLE IF NOT EXISTS prescriptions (
  id VARCHAR(50) PRIMARY KEY,
  reviewer_id VARCHAR(50),
  doctor_id VARCHAR(50),
  branch_id VARCHAR(50),
  status VARCHAR(50) DEFAULT 'غير مصروفة',
  date DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (reviewer_id) REFERENCES reviewers(id) ON DELETE CASCADE
);

-- 4. Prescription Items Table
CREATE TABLE IF NOT EXISTS prescription_items (
  id VARCHAR(50) PRIMARY KEY,
  prescription_id VARCHAR(50),
  medicine_name VARCHAR(191) NOT NULL,
  dose VARCHAR(100),
  duration VARCHAR(100),
  frequency VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (prescription_id) REFERENCES prescriptions(id) ON DELETE CASCADE
);

-- 5. Lab Requests Table
CREATE TABLE IF NOT EXISTS lab_requests (
  id VARCHAR(50) PRIMARY KEY,
  reviewer_id VARCHAR(50),
  doctor_id VARCHAR(50),
  branch_id VARCHAR(50),
  test_name VARCHAR(191) NOT NULL,
  status VARCHAR(50) DEFAULT 'pending',
  result_text TEXT,
  result_file_url VARCHAR(255),
  requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (reviewer_id) REFERENCES reviewers(id) ON DELETE CASCADE
);

-- 6. Vitals Table
CREATE TABLE IF NOT EXISTS vitals (
  id VARCHAR(50) PRIMARY KEY,
  reviewer_id VARCHAR(50),
  date DATE NOT NULL,
  blood_pressure VARCHAR(50),
  sugar INT,
  pulse INT,
  weight DECIMAL(5,2),
  height DECIMAL(5,2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (reviewer_id) REFERENCES reviewers(id) ON DELETE CASCADE
);

-- 7. Invoices Table
CREATE TABLE IF NOT EXISTS invoices (
  id VARCHAR(50) PRIMARY KEY,
  reviewer_id VARCHAR(50),
  branch_id VARCHAR(50),
  date DATE NOT NULL,
  discount INT DEFAULT 0,
  tax INT DEFAULT 0,
  final_amount INT DEFAULT 0,
  paid_amount INT DEFAULT 0,
  status VARCHAR(50) DEFAULT 'unpaid',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (reviewer_id) REFERENCES reviewers(id) ON DELETE CASCADE
);

-- 8. Invoice Items Table
CREATE TABLE IF NOT EXISTS invoice_items (
  id VARCHAR(50) PRIMARY KEY,
  invoice_id VARCHAR(50),
  service_name VARCHAR(191) NOT NULL,
  price INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
);

-- 9. Payments Table
CREATE TABLE IF NOT EXISTS payments (
  id VARCHAR(50) PRIMARY KEY,
  reviewer_id VARCHAR(50),
  invoice_id VARCHAR(50),
  amount INT NOT NULL,
  method VARCHAR(50),
  paid_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  recorded_by VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (reviewer_id) REFERENCES reviewers(id) ON DELETE CASCADE,
  FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE SET NULL
);
