CREATE DATABASE IF NOT EXISTS smartcrm;
USE smartcrm;
 
-- =========================================================
-- USERS
-- =========================================================
 SELECT * FROM users;
 DELETE FROM users where user_id = 3;
 SHOW TABLES;
 SELECT * FROM leads;
 SELECT COUNT(*) AS total_leads FROM leads;
 -- 1. Users
SELECT * FROM users;
SELECT user_id, email, full_name, status FROM users WHERE email = 'sarish@genintel.com';
-- 2. Leads
SELECT * FROM leads;

SELECT * FROM log_communications;
SELECT * FROM demo_schedules;
DESCRIBE leads;

-- First, check the current ENUM values
SHOW COLUMNS FROM leads LIKE 'lead_status';

-- Update the ENUM to include 'DISQUALIFIED'
ALTER TABLE leads 
MODIFY COLUMN lead_status ENUM(
    'NEW',
    'CONTACTED', 
    'QUALIFIED',
    'DEMO_SCHEDULED',
    'DEMO_DONE',
    'PROPOSAL_SENT',
    'NEGOTIATION',
    'WON',
    'LOST',
    'NOT_INTERESTED',
    'FUTURE_FOLLOW_UP',
    'DISQUALIFIED'
) DEFAULT 'NEW';

ALTER TABLE log_communications 
MODIFY COLUMN next_action ENUM(
    'CALL_BACK',
    'SCHEDULE_DEMO',
    'SEND_PROPOSAL',
    'SEND_QUOTATION',
    'SEND_BROCHURE',
    'SEND_VIDEO',
    'TROUBLESHOOTING_CALL',
    'NOT_INTERESTED'
) DEFAULT 'CALL_BACK';

-- If you want to also add 'DISQUALIFIED_REASON' column to track why it was disqualified
ALTER TABLE leads 
ADD COLUMN disqualified_reason TEXT NULL AFTER lost_reason,
ADD COLUMN disqualified_at TIMESTAMP NULL AFTER disqualified_reason;
----'lead_status', 'enum(\'NEW\',\'CONTACTED\',\'QUALIFIED\',\'DEMO_SCHEDULED\',\'DEMO_DONE\',\'PROPOSAL_SENT\',\'NEGOTIATION\',\'WON\',\'LOST\',\'NOT_INTERESTED\',\'FUTURE_FOLLOW_UP\')', 'NO', 'MUL', 'NEW', ''

-- 3. Lead Sources (lookup table)
SELECT * FROM lead_sources;
-- 4. Products
SELECT * FROM products;
-- 5. Lead Communications
SELECT * FROM lead_communications;
-- 6. Lead Tasks
SELECT * FROM lead_tasks;
-- 7. Demo Schedules
SELECT * FROM demo_schedules;
-- 8. Proposals
SELECT * FROM proposals;
-- 9. Deals
SELECT * FROM deals;
-- 10. Customers
SELECT * FROM customers;
-- 11. Attachments
SELECT * FROM attachments;
-- 12. Activity Logs
SELECT * FROM activity_logs;
 
CREATE TABLE users (
    user_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    mobile VARCHAR(20),
    password_hash VARCHAR(255) NOT NULL,
 
    role ENUM(
        'ADMIN',
        'SALES_MANAGER',
        'SALES_EXECUTIVE',
        'MARKETING',
        'SUPPORT'
    ) NOT NULL DEFAULT 'SALES_EXECUTIVE',
 
    status ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
 
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
 
-- =========================================================
-- LEAD SOURCES
-- =========================================================
 
CREATE TABLE lead_sources (
    source_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    source_name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    is_active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
 
INSERT INTO lead_sources (source_name) VALUES
('Website'),
('WhatsApp'),
('LinkedIn'),
('Cold Calling'),
('Email Campaign'),
('Reference'),
('Expo/Event'),
('Partner'),
('Manual Entry');
 
-- =========================================================
-- PRODUCTS
-- =========================================================
 
CREATE TABLE products (
    product_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    product_name VARCHAR(150) NOT NULL UNIQUE,
    product_code VARCHAR(50) NOT NULL UNIQUE,
    description TEXT,
    is_active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
 
INSERT INTO products (product_name, product_code) VALUES
('SolarNova PM', 'SOLARNOVA_PM'),
('SolarNova OM', 'SOLARNOVA_OM'),
('SolarNova Design', 'SOLARNOVA_DESIGN'),
('SolarNova Billing', 'SOLARNOVA_BILLING'),
('SolarNova Full Suite', 'SOLARNOVA_SUITE');
 
-- =========================================================
-- LEADS
-- =========================================================
 
CREATE TABLE leads (
    lead_id BIGINT AUTO_INCREMENT PRIMARY KEY,
 
    company_name VARCHAR(255) NOT NULL,
    contact_person VARCHAR(150),
    designation VARCHAR(100),
 
    mobile VARCHAR(20),
    alternate_mobile VARCHAR(20),
 
    email VARCHAR(255),
    website VARCHAR(255),
 
    customer_type ENUM(
        'EPC',
        'SOLAR_DEVELOPER',
        'O_AND_M_COMPANY',
        'C_AND_I_CUSTOMER',
        'RESIDENTIAL_INSTALLER',
        'CONSULTANT',
        'MANUFACTURER',
        'GOVERNMENT',
        'OTHER'
    ) DEFAULT 'EPC',
 
    city VARCHAR(100),
    state VARCHAR(100),
    country VARCHAR(100) DEFAULT 'India',
    pincode VARCHAR(15),
    address TEXT,
 
    source_id BIGINT,
    product_id BIGINT,
 
    lead_status ENUM(
        'NEW',
        'CONTACTED',
        'QUALIFIED',
        'DEMO_SCHEDULED',
        'DEMO_DONE',
        'PROPOSAL_SENT',
        'NEGOTIATION',
        'WON',
        'LOST',
        'NOT_INTERESTED',
        'FUTURE_FOLLOW_UP'
    ) NOT NULL DEFAULT 'NEW',
 
    lead_priority ENUM(
        'LOW',
        'MEDIUM',
        'HIGH',
        'HOT'
    ) DEFAULT 'MEDIUM',
 
    lead_score INT DEFAULT 0,
 
    estimated_deal_value DECIMAL(12,2) DEFAULT 0.00,
 
    expected_closure_date DATE,
 
    pain_points TEXT,
    current_tools_used VARCHAR(255),
    monthly_project_volume VARCHAR(100),
    installed_capacity_handled VARCHAR(100),
    requirement_notes TEXT,
 
    assigned_to BIGINT,
    created_by BIGINT,
 
    last_contacted_at DATETIME,
    next_followup_date DATETIME,
 
    lost_reason VARCHAR(255),
 
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 
    CONSTRAINT fk_leads_source
        FOREIGN KEY (source_id)
        REFERENCES lead_sources(source_id)
        ON DELETE SET NULL,
 
    CONSTRAINT fk_leads_product
        FOREIGN KEY (product_id)
        REFERENCES products(product_id)
        ON DELETE SET NULL,
 
    CONSTRAINT fk_leads_assigned_to
        FOREIGN KEY (assigned_to)
        REFERENCES users(user_id)
        ON DELETE SET NULL,
 
    CONSTRAINT fk_leads_created_by
        FOREIGN KEY (created_by)
        REFERENCES users(user_id)
        ON DELETE SET NULL
);
 
-- =========================================================
-- LEAD COMMUNICATIONS
-- =========================================================
 
CREATE TABLE lead_communications (
    communication_id BIGINT AUTO_INCREMENT PRIMARY KEY,
 
    lead_id BIGINT NOT NULL,
 
    communication_type ENUM(
        'CALL',
        'EMAIL',
        'WHATSAPP',
        'MEETING',
        'DEMO',
        'SMS',
        'OTHER'
    ) NOT NULL,
 
    communication_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 
    notes TEXT NOT NULL,
 
    outcome ENUM(
        'CONNECTED',
        'NOT_CONNECTED',
        'INTERESTED',
        'NOT_INTERESTED',
        'CALL_BACK',
        'DEMO_REQUESTED',
        'PROPOSAL_REQUESTED',
        'FOLLOW_UP_REQUIRED',
        'CLOSED'
    ) DEFAULT 'FOLLOW_UP_REQUIRED',
 
    next_action VARCHAR(255),
    next_followup_date DATETIME,
 
    created_by BIGINT,
 
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 
    CONSTRAINT fk_comm_lead
        FOREIGN KEY (lead_id)
        REFERENCES leads(lead_id)
        ON DELETE CASCADE,
 
    CONSTRAINT fk_comm_user
        FOREIGN KEY (created_by)
        REFERENCES users(user_id)
        ON DELETE SET NULL
);
 
-- =========================================================
-- LEAD TASKS
-- =========================================================
 
CREATE TABLE lead_tasks (
    task_id BIGINT AUTO_INCREMENT PRIMARY KEY,
 
    lead_id BIGINT NOT NULL,
 
    task_title VARCHAR(255) NOT NULL,
 
    task_type ENUM(
        'CALL',
        'EMAIL',
        'WHATSAPP',
        'SEND_BROCHURE',
        'SCHEDULE_DEMO',
        'SEND_PROPOSAL',
        'FOLLOW_UP_PAYMENT',
        'TECHNICAL_DISCUSSION',
        'MANAGEMENT_MEETING',
        'OTHER'
    ) NOT NULL DEFAULT 'CALL',
 
    task_description TEXT,
 
    due_date DATETIME NOT NULL,
 
    priority ENUM(
        'LOW',
        'MEDIUM',
        'HIGH',
        'URGENT'
    ) DEFAULT 'MEDIUM',
 
    status ENUM(
        'PENDING',
        'IN_PROGRESS',
        'COMPLETED',
        'CANCELLED',
        'OVERDUE'
    ) DEFAULT 'PENDING',
 
    assigned_to BIGINT,
    created_by BIGINT,
 
    completed_at DATETIME,
 
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 
    CONSTRAINT fk_task_lead
        FOREIGN KEY (lead_id)
        REFERENCES leads(lead_id)
        ON DELETE CASCADE,
 
    CONSTRAINT fk_task_assigned_to
        FOREIGN KEY (assigned_to)
        REFERENCES users(user_id)
        ON DELETE SET NULL,
 
    CONSTRAINT fk_task_created_by
        FOREIGN KEY (created_by)
        REFERENCES users(user_id)
        ON DELETE SET NULL
);
 
-- =========================================================
-- DEMO SCHEDULES
-- =========================================================
 
CREATE TABLE demo_schedules (
    demo_id BIGINT AUTO_INCREMENT PRIMARY KEY,
 
    lead_id BIGINT NOT NULL,
 
    demo_title VARCHAR(255) DEFAULT 'SolarNova Product Demo',
 
    demo_product_id BIGINT,
 
    demo_date DATE NOT NULL,
    demo_start_time TIME NOT NULL,
    demo_end_time TIME,
 
    demo_mode ENUM(
        'ONLINE',
        'OFFLINE',
        'PHONE'
    ) DEFAULT 'ONLINE',
 
    meeting_link VARCHAR(500),
    location VARCHAR(255),
 
    demo_status ENUM(
        'SCHEDULED',
        'COMPLETED',
        'RESCHEDULED',
        'CANCELLED',
        'NO_SHOW'
    ) DEFAULT 'SCHEDULED',
 
    demo_given_by BIGINT,
 
    demo_feedback TEXT,
    next_step TEXT,
 
    created_by BIGINT,
 
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 
    CONSTRAINT fk_demo_lead
        FOREIGN KEY (lead_id)
        REFERENCES leads(lead_id)
        ON DELETE CASCADE,
 
    CONSTRAINT fk_demo_product
        FOREIGN KEY (demo_product_id)
        REFERENCES products(product_id)
        ON DELETE SET NULL,
 
    CONSTRAINT fk_demo_given_by
        FOREIGN KEY (demo_given_by)
        REFERENCES users(user_id)
        ON DELETE SET NULL,
 
    CONSTRAINT fk_demo_created_by
        FOREIGN KEY (created_by)
        REFERENCES users(user_id)
        ON DELETE SET NULL
);
 
-- =========================================================
-- PROPOSALS
-- =========================================================
 
CREATE TABLE proposals (
    proposal_id BIGINT AUTO_INCREMENT PRIMARY KEY,
 
    lead_id BIGINT NOT NULL,
    product_id BIGINT,
 
    proposal_number VARCHAR(100) NOT NULL UNIQUE,
    proposal_title VARCHAR(255),
 
    proposal_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    discount_amount DECIMAL(12,2) DEFAULT 0.00,
    tax_amount DECIMAL(12,2) DEFAULT 0.00,
    final_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
 
    currency VARCHAR(10) DEFAULT 'INR',
 
    proposal_status ENUM(
        'DRAFT',
        'SENT',
        'VIEWED',
        'ACCEPTED',
        'REJECTED',
        'REVISED',
        'EXPIRED'
    ) DEFAULT 'DRAFT',
 
    valid_from DATE,
    valid_till DATE,
 
    proposal_file_path VARCHAR(500),
 
    remarks TEXT,
 
    sent_at DATETIME,
    accepted_at DATETIME,
    rejected_at DATETIME,
 
    created_by BIGINT,
 
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 
    CONSTRAINT fk_proposal_lead
        FOREIGN KEY (lead_id)
        REFERENCES leads(lead_id)
        ON DELETE CASCADE,
 
    CONSTRAINT fk_proposal_product
        FOREIGN KEY (product_id)
        REFERENCES products(product_id)
        ON DELETE SET NULL,
 
    CONSTRAINT fk_proposal_created_by
        FOREIGN KEY (created_by)
        REFERENCES users(user_id)
        ON DELETE SET NULL
);
 
-- =========================================================
-- DEALS
-- =========================================================
 
CREATE TABLE deals (
    deal_id BIGINT AUTO_INCREMENT PRIMARY KEY,
 
    lead_id BIGINT NOT NULL,
 
    deal_name VARCHAR(255) NOT NULL,
 
    product_id BIGINT,
 
    deal_value DECIMAL(12,2) NOT NULL DEFAULT 0.00,
 
    probability_percent INT DEFAULT 0,
 
    stage ENUM(
        'QUALIFICATION',
        'DEMO',
        'PROPOSAL',
        'NEGOTIATION',
        'CLOSED_WON',
        'CLOSED_LOST'
    ) DEFAULT 'QUALIFICATION',
 
    expected_close_date DATE,
    actual_close_date DATE,
 
    deal_status ENUM(
        'OPEN',
        'WON',
        'LOST'
    ) DEFAULT 'OPEN',
 
    lost_reason VARCHAR(255),
 
    assigned_to BIGINT,
    created_by BIGINT,
 
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 
    CONSTRAINT fk_deal_lead
        FOREIGN KEY (lead_id)
        REFERENCES leads(lead_id)
        ON DELETE CASCADE,
 
    CONSTRAINT fk_deal_product
        FOREIGN KEY (product_id)
        REFERENCES products(product_id)
        ON DELETE SET NULL,
 
    CONSTRAINT fk_deal_assigned_to
        FOREIGN KEY (assigned_to)
        
        
        ---------------------------------------------------------
        CREATE DATABASE IF NOT EXISTS smartcrm;
USE smartcrm;
 
-- =========================================================
-- USERS
-- =========================================================
 
CREATE TABLE users (
    user_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    mobile VARCHAR(20),
    password_hash VARCHAR(255) NOT NULL,
 
    role ENUM(
        'ADMIN',
        'SALES_MANAGER',
        'SALES_EXECUTIVE',
        'MARKETING',
        'SUPPORT'
    ) NOT NULL DEFAULT 'SALES_EXECUTIVE',
 
    status ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
 
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
 
-- =========================================================
-- LEAD SOURCES
-- =========================================================
 
CREATE TABLE lead_sources (
    source_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    source_name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    is_active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
 
INSERT INTO lead_sources (source_name) VALUES
('Website'),
('WhatsApp'),
('LinkedIn'),
('Cold Calling'),
('Email Campaign'),
('Reference'),
('Expo/Event'),
('Partner'),
('Manual Entry');
 
-- =========================================================
-- PRODUCTS
-- =========================================================
 
CREATE TABLE products (
    product_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    product_name VARCHAR(150) NOT NULL UNIQUE,
    product_code VARCHAR(50) NOT NULL UNIQUE,
    description TEXT,
    is_active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
 
INSERT INTO products (product_name, product_code) VALUES
('SolarNova PM', 'SOLARNOVA_PM'),
('SolarNova OM', 'SOLARNOVA_OM'),
('SolarNova Design', 'SOLARNOVA_DESIGN'),
('SolarNova Billing', 'SOLARNOVA_BILLING'),
('SolarNova Full Suite', 'SOLARNOVA_SUITE');
 
-- =========================================================
-- LEADS
-- =========================================================
 
CREATE TABLE leads (
    lead_id BIGINT AUTO_INCREMENT PRIMARY KEY,
 
    company_name VARCHAR(255) NOT NULL,
    contact_person VARCHAR(150),
    designation VARCHAR(100),
 
    mobile VARCHAR(20),
    alternate_mobile VARCHAR(20),
 
    email VARCHAR(255),
    website VARCHAR(255),
 
    customer_type ENUM(
        'EPC',
        'SOLAR_DEVELOPER',
        'O_AND_M_COMPANY',
        'C_AND_I_CUSTOMER',
        'RESIDENTIAL_INSTALLER',
        'CONSULTANT',
        'MANUFACTURER',
        'GOVERNMENT',
        'OTHER'
    ) DEFAULT 'EPC',
 
    city VARCHAR(100),
    state VARCHAR(100),
    country VARCHAR(100) DEFAULT 'India',
    pincode VARCHAR(15),
    address TEXT,
 
    source_id BIGINT,
    product_id BIGINT,
 
    lead_status ENUM(
        'NEW',
        'CONTACTED',
        'QUALIFIED',
        'DEMO_SCHEDULED',
        'DEMO_DONE',
        'PROPOSAL_SENT',
        'NEGOTIATION',
        'WON',
        'LOST',
        'NOT_INTERESTED',
        'FUTURE_FOLLOW_UP'
    ) NOT NULL DEFAULT 'NEW',
 
    lead_priority ENUM(
        'LOW',
        'MEDIUM',
        'HIGH',
        'HOT'
    ) DEFAULT 'MEDIUM',
 
    lead_score INT DEFAULT 0,
 
    estimated_deal_value DECIMAL(12,2) DEFAULT 0.00,
 
    expected_closure_date DATE,
 
    pain_points TEXT,
    current_tools_used VARCHAR(255),
    monthly_project_volume VARCHAR(100),
    installed_capacity_handled VARCHAR(100),
    requirement_notes TEXT,
 
    assigned_to BIGINT,
    created_by BIGINT,
 
    last_contacted_at DATETIME,
    next_followup_date DATETIME,
 
    lost_reason VARCHAR(255),
 
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 
    CONSTRAINT fk_leads_source
        FOREIGN KEY (source_id)
        REFERENCES lead_sources(source_id)
        ON DELETE SET NULL,
 
    CONSTRAINT fk_leads_product
        FOREIGN KEY (product_id)
        REFERENCES products(product_id)
        ON DELETE SET NULL,
 
    CONSTRAINT fk_leads_assigned_to
        FOREIGN KEY (assigned_to)
        REFERENCES users(user_id)
        ON DELETE SET NULL,
 
    CONSTRAINT fk_leads_created_by
        FOREIGN KEY (created_by)
        REFERENCES users(user_id)
        ON DELETE SET NULL
);
 
-- =========================================================
-- LEAD COMMUNICATIONS
-- =========================================================
 
CREATE TABLE lead_communications (
    communication_id BIGINT AUTO_INCREMENT PRIMARY KEY,
 
    lead_id BIGINT NOT NULL,
 
    communication_type ENUM(
        'CALL',
        'EMAIL',
        'WHATSAPP',
        'MEETING',
        'DEMO',
        'SMS',
        'OTHER'
    ) NOT NULL,
 
    communication_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 
    notes TEXT NOT NULL,
 
    outcome ENUM(
        'CONNECTED',
        'NOT_CONNECTED',
        'INTERESTED',
        'NOT_INTERESTED',
        'CALL_BACK',
        'DEMO_REQUESTED',
        'PROPOSAL_REQUESTED',
        'FOLLOW_UP_REQUIRED',
        'CLOSED'
    ) DEFAULT 'FOLLOW_UP_REQUIRED',
 
    next_action VARCHAR(255),
    next_followup_date DATETIME,
 
    created_by BIGINT,
 
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 
    CONSTRAINT fk_comm_lead
        FOREIGN KEY (lead_id)
        REFERENCES leads(lead_id)
        ON DELETE CASCADE,
 
    CONSTRAINT fk_comm_user
        FOREIGN KEY (created_by)
        REFERENCES users(user_id)
        ON DELETE SET NULL
);
 
-- =========================================================
-- LEAD TASKS
-- =========================================================
 
CREATE TABLE lead_tasks (
    task_id BIGINT AUTO_INCREMENT PRIMARY KEY,
 
    lead_id BIGINT NOT NULL,
 
    task_title VARCHAR(255) NOT NULL,
 
    task_type ENUM(
        'CALL',
        'EMAIL',
        'WHATSAPP',
        'SEND_BROCHURE',
        'SCHEDULE_DEMO',
        'SEND_PROPOSAL',
        'FOLLOW_UP_PAYMENT',
        'TECHNICAL_DISCUSSION',
        'MANAGEMENT_MEETING',
        'OTHER'
    ) NOT NULL DEFAULT 'CALL',
 
    task_description TEXT,
 
    due_date DATETIME NOT NULL,
 
    priority ENUM(
        'LOW',
        'MEDIUM',
        'HIGH',
        'URGENT'
    ) DEFAULT 'MEDIUM',
 
    status ENUM(
        'PENDING',
        'IN_PROGRESS',
        'COMPLETED',
        'CANCELLED',
        'OVERDUE'
    ) DEFAULT 'PENDING',
 
    assigned_to BIGINT,
    created_by BIGINT,
 
    completed_at DATETIME,
 
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 
    CONSTRAINT fk_task_lead
        FOREIGN KEY (lead_id)
        REFERENCES leads(lead_id)
        ON DELETE CASCADE,
 
    CONSTRAINT fk_task_assigned_to
        FOREIGN KEY (assigned_to)
        REFERENCES users(user_id)
        ON DELETE SET NULL,
 
    CONSTRAINT fk_task_created_by
        FOREIGN KEY (created_by)
        REFERENCES users(user_id)
        ON DELETE SET NULL
);
 
-- =========================================================
-- DEMO SCHEDULES
-- =========================================================
 
CREATE TABLE demo_schedules (
    demo_id BIGINT AUTO_INCREMENT PRIMARY KEY,
 
    lead_id BIGINT NOT NULL,
 
    demo_title VARCHAR(255) DEFAULT 'SolarNova Product Demo',
 
    demo_product_id BIGINT,
 
    demo_date DATE NOT NULL,
    demo_start_time TIME NOT NULL,
    demo_end_time TIME,
 
    demo_mode ENUM(
        'ONLINE',
        'OFFLINE',
        'PHONE'
    ) DEFAULT 'ONLINE',
 
    meeting_link VARCHAR(500),
    location VARCHAR(255),
 
    demo_status ENUM(
        'SCHEDULED',
        'COMPLETED',
        'RESCHEDULED',
        'CANCELLED',
        'NO_SHOW'
    ) DEFAULT 'SCHEDULED',
 
    demo_given_by BIGINT,
 
    demo_feedback TEXT,
    next_step TEXT,
 
    created_by BIGINT,
 
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 
    CONSTRAINT fk_demo_lead
        FOREIGN KEY (lead_id)
        REFERENCES leads(lead_id)
        ON DELETE CASCADE,
 
    CONSTRAINT fk_demo_product
        FOREIGN KEY (demo_product_id)
        REFERENCES products(product_id)
        ON DELETE SET NULL,
 
    CONSTRAINT fk_demo_given_by
        FOREIGN KEY (demo_given_by)
        REFERENCES users(user_id)
        ON DELETE SET NULL,
 
    CONSTRAINT fk_demo_created_by
        FOREIGN KEY (created_by)
        REFERENCES users(user_id)
        ON DELETE SET NULL
);
 
-- =========================================================
-- PROPOSALS
-- =========================================================
 
CREATE TABLE proposals (
    proposal_id BIGINT AUTO_INCREMENT PRIMARY KEY,
 
    lead_id BIGINT NOT NULL,
    product_id BIGINT,
 
    proposal_number VARCHAR(100) NOT NULL UNIQUE,
    proposal_title VARCHAR(255),
 
    proposal_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    discount_amount DECIMAL(12,2) DEFAULT 0.00,
    tax_amount DECIMAL(12,2) DEFAULT 0.00,
    final_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
 
    currency VARCHAR(10) DEFAULT 'INR',
 
    proposal_status ENUM(
        'DRAFT',
        'SENT',
        'VIEWED',
        'ACCEPTED',
        'REJECTED',
        'REVISED',
        'EXPIRED'
    ) DEFAULT 'DRAFT',
 
    valid_from DATE,
    valid_till DATE,
 
    proposal_file_path VARCHAR(500),
 
    remarks TEXT,
 
    sent_at DATETIME,
    accepted_at DATETIME,
    rejected_at DATETIME,
 
    created_by BIGINT,
 
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 
    CONSTRAINT fk_proposal_lead
        FOREIGN KEY (lead_id)
        REFERENCES leads(lead_id)
        ON DELETE CASCADE,
 
    CONSTRAINT fk_proposal_product
        FOREIGN KEY (product_id)
        REFERENCES products(product_id)
        ON DELETE SET NULL,
 
    CONSTRAINT fk_proposal_created_by
        FOREIGN KEY (created_by)
        REFERENCES users(user_id)
        ON DELETE SET NULL
);
 
-- =========================================================
-- DEALS
-- =========================================================
 
CREATE TABLE deals (
    deal_id BIGINT AUTO_INCREMENT PRIMARY KEY,
 
    lead_id BIGINT NOT NULL,
 
    deal_name VARCHAR(255) NOT NULL,
 
    product_id BIGINT,
 
    deal_value DECIMAL(12,2) NOT NULL DEFAULT 0.00,
 
    probability_percent INT DEFAULT 0,
 
    stage ENUM(
        'QUALIFICATION',
        'DEMO',
        'PROPOSAL',
        'NEGOTIATION',
        'CLOSED_WON',
        'CLOSED_LOST'
    ) DEFAULT 'QUALIFICATION',
 
    expected_close_date DATE,
    actual_close_date DATE,
 
    deal_status ENUM(
        'OPEN',
        'WON',
        'LOST'
    ) DEFAULT 'OPEN',
 
    lost_reason VARCHAR(255),
 
    assigned_to BIGINT,
    created_by BIGINT,
 
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 
    CONSTRAINT fk_deal_lead
        FOREIGN KEY (lead_id)
        REFERENCES leads(lead_id)
        ON DELETE CASCADE,
 
    CONSTRAINT fk_deal_product
        FOREIGN KEY (product_id)
        REFERENCES products(product_id)
        ON DELETE SET NULL,
 
    CONSTRAINT fk_deal_assigned_to
        FOREIGN KEY (assigned_to)
        REFERENCES users(user_id)
        ON DELETE SET NULL,
 
    CONSTRAINT fk_deal_created_by
        FOREIGN KEY (created_by)
        REFERENCES users(user_id)
        ON DELETE SET NULL
);
 
-- =========================================================
-- CUSTOMERS
-- =========================================================
 
CREATE TABLE customers (
    customer_id BIGINT AUTO_INCREMENT PRIMARY KEY,
 
    lead_id BIGINT UNIQUE,
 
    company_name VARCHAR(255) NOT NULL,
    contact_person VARCHAR(150),
 
    email VARCHAR(255),
    mobile VARCHAR(20),
 
    customer_type ENUM(
        'EPC',
        'SOLAR_DEVELOPER',
        'O_AND_M_COMPANY',
        'C_AND_I_CUSTOMER',
        'RESIDENTIAL_INSTALLER',
        'CONSULTANT',
        'MANUFACTURER',
        'GOVERNMENT',
        'OTHER'
    ) DEFAULT 'EPC',
 
    city VARCHAR(100),
    state VARCHAR(100),
    country VARCHAR(100) DEFAULT 'India',
 
    address TEXT,
 
    gst_no VARCHAR(20),
    pan_no VARCHAR(20),
 
    subscription_plan ENUM(
        'FREE_TRIAL',
        'STANDARD',
        'PRO',
        'ENTERPRISE',
        'CUSTOM'
    ) DEFAULT 'FREE_TRIAL',
 
    subscription_status ENUM(
        'TRIAL',
        'ACTIVE',
        'EXPIRED',
        'CANCELLED',
        'SUSPENDED'
    ) DEFAULT 'TRIAL',
 
    onboarding_status ENUM(
        'NOT_STARTED',
        'IN_PROGRESS',
        'COMPLETED',
        'ON_HOLD'
    ) DEFAULT 'NOT_STARTED',
 
    converted_by BIGINT,
    converted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
 
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 
    CONSTRAINT fk_customer_lead
        FOREIGN KEY (lead_id)
        REFERENCES leads(lead_id)
        ON DELETE SET NULL,
 
    CONSTRAINT fk_customer_converted_by
        FOREIGN KEY (converted_by)
        REFERENCES users(user_id)
        ON DELETE SET NULL
);
 
-- =========================================================
-- ATTACHMENTS
-- =========================================================
 
CREATE TABLE attachments (
    attachment_id BIGINT AUTO_INCREMENT PRIMARY KEY,
 
    entity_type ENUM(
        'LEAD',
        'COMMUNICATION',
        'DEMO',
        'PROPOSAL',
        'DEAL',
        'CUSTOMER'
    ) NOT NULL,
 
    entity_id BIGINT NOT NULL,
 
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
 
    file_type VARCHAR(100),
    file_size BIGINT,
 
    uploaded_by BIGINT,
 
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 
    CONSTRAINT fk_attachment_user
        FOREIGN KEY (uploaded_by)
        REFERENCES users(user_id)
        ON DELETE SET NULL
);
 
-- =========================================================
-- ACTIVITY LOGS
-- =========================================================
 
CREATE TABLE activity_logs (
    activity_id BIGINT AUTO_INCREMENT PRIMARY KEY,
 
    entity_type ENUM(
        'LEAD',
        'TASK',
        'COMMUNICATION',
        'DEMO',
        'PROPOSAL',
        'DEAL',
        'CUSTOMER',
        'USER'
    ) NOT NULL,
 
    entity_id BIGINT NOT NULL,
 
    activity_type ENUM(
        'CREATE',
        'UPDATE',
        'DELETE',
        'STATUS_CHANGE',
        'ASSIGN',
        'COMMENT',
        'UPLOAD',
        'LOGIN'
    ) NOT NULL,
 
    old_value TEXT,
    new_value TEXT,
 
    remarks TEXT,
 
    performed_by BIGINT,
 
    performed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 
    CONSTRAINT fk_activity_user
        FOREIGN KEY (performed_by)
        REFERENCES users(user_id)
        ON DELETE SET NULL
);
 
-- =========================================================
-- INDEXES
-- =========================================================
 
CREATE INDEX idx_leads_status
ON leads(lead_status);
 
CREATE INDEX idx_leads_assigned_to
ON leads(assigned_to);
 
CREATE INDEX idx_leads_source
ON leads(source_id);
 
CREATE INDEX idx_leads_product
ON leads(product_id);
 
CREATE INDEX idx_leads_next_followup
ON leads(next_followup_date);
 
CREATE INDEX idx_leads_created_at
ON leads(created_at);
 
CREATE INDEX idx_tasks_due_date
ON lead_tasks(due_date);
 
CREATE INDEX idx_tasks_status
ON lead_tasks(status);
 
CREATE INDEX idx_tasks_assigned_to
ON lead_tasks(assigned_to);
 
CREATE INDEX idx_comm_lead_id
ON lead_communications(lead_id);
 
CREATE INDEX idx_comm_date
ON lead_communications(communication_date);
 
CREATE INDEX idx_demo_date
ON demo_schedules(demo_date);
 
CREATE INDEX idx_demo_status
ON demo_schedules(demo_status);
 
CREATE INDEX idx_deals_stage
ON deals(stage);
 
CREATE INDEX idx_deals_status
ON deals(deal_status);
 
CREATE INDEX idx_deals_expected_close_date
ON deals(expected_close_date);
 
CREATE INDEX idx_proposals_status
ON proposals(proposal_status);


SET SQL_SAFE_UPDATES = 0;
DELETE FROM leads 
WHERE lead_id IN (
    SELECT * FROM (
        SELECT l1.lead_id
        FROM leads l1
        INNER JOIN leads l2 
        ON 
            l1.company_name = l2.company_name
            AND l1.contact_person = l2.contact_person
            AND (l1.mobile = l2.mobile OR (l1.mobile IS NULL AND l2.mobile IS NULL))
            AND (l1.email = l2.email OR (l1.email IS NULL AND l2.email IS NULL))
            AND l1.lead_id > l2.lead_id
    ) AS tmp
);
SET SQL_SAFE_UPDATES = 1;
show tables;
DESCRIBE log_communications;