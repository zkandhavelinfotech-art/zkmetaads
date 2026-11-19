-- ==============================================================================
-- ZK MetaAds Engine Database Schema (PostgreSQL) - v0.6.0 Multi-Tenant
-- Complete Publishable SQL Schema with Seed Data
-- Compatible with PostgreSQL 12, 13, 14, 15, 16, 17+
-- ==============================================================================

-- 1. Multi-Tenant Workspaces (Tenants)
CREATE TABLE IF NOT EXISTS tenants (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    code VARCHAR(50) UNIQUE NOT NULL,
    contact_person VARCHAR(100),
    email VARCHAR(150),
    phone VARCHAR(20),
    plan VARCHAR(50) DEFAULT 'Growth Pro',
    status VARCHAR(30) DEFAULT 'ACTIVE',
    monthly_budget NUMERIC(12, 2) DEFAULT 15000.00,
    whatsapp_provider VARCHAR(30) DEFAULT 'aisensy',
    aisensy_status VARCHAR(50) DEFAULT 'CONNECTED_LIVE',
    aisensy_api_key TEXT,
    aisensy_project_id VARCHAR(100),
    aisensy_project_api_key VARCHAR(100),
    aisensy_waba_id VARCHAR(100),
    aisensy_phone_number_id VARCHAR(100),
    zkwa_status VARCHAR(50) DEFAULT 'READY_TO_CONNECT',
    zkwa_api_url VARCHAR(255) DEFAULT 'http://localhost:3002',
    zkwa_api_key TEXT,
    zkwa_waba_id VARCHAR(100),
    zkwa_phone_number_id VARCHAR(100),
    meta_status VARCHAR(50) DEFAULT 'READY_TO_CONNECT',
    meta_access_token TEXT,
    meta_ad_account_id VARCHAR(100),
    meta_page_id VARCHAR(100),
    whatsapp_number VARCHAR(20),
    zoom_secret_token VARCHAR(255),
    zoom_meeting_url VARCHAR(500),
    upi_id VARCHAR(100),
    upi_payee_name VARCHAR(150),
    razorpay_secret VARCHAR(255),
    auto_segment_webinar BOOLEAN DEFAULT TRUE,
    custom_domain VARCHAR(255),
    cname_verified BOOLEAN DEFAULT FALSE,
    brand_logo_url VARCHAR(500),
    brand_primary_color VARCHAR(20) DEFAULT '#059669',
    brand_company_name VARCHAR(150),
    brand_tagline VARCHAR(255),
    client_type VARCHAR(50) DEFAULT 'META_ADS_WHATSAPP',
    facebook_page VARCHAR(255),
    facebook_page_id VARCHAR(100),
    instagram_handle VARCHAR(100),
    instagram_actor_id VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2. Unified Admin & SaaS Users
CREATE TABLE IF NOT EXISTS admin_users (
    id SERIAL PRIMARY KEY,
    tenant_id VARCHAR(50) NULL REFERENCES tenants(id) ON DELETE CASCADE,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    role VARCHAR(30) NOT NULL DEFAULT 'CLIENT_ADMIN',
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    last_login_at TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 3. Inbound & Ad-Attributed Leads
CREATE TABLE IF NOT EXISTS leads (
    id SERIAL PRIMARY KEY,
    tenant_id VARCHAR(50) NOT NULL DEFAULT 'rta' REFERENCES tenants(id) ON DELETE CASCADE,
    phone_number VARCHAR(20) NOT NULL,
    full_name VARCHAR(100),
    email VARCHAR(150),
    education_level VARCHAR(100),
    graduation_year VARCHAR(10),
    career_status VARCHAR(100),
    years_experience INT,
    interested_career VARCHAR(100),
    stream VARCHAR(20),
    status VARCHAR(30) NOT NULL DEFAULT 'NEW',
    lead_source VARCHAR(50) DEFAULT 'META_CTWA',
    source_campaign VARCHAR(150),
    source_adset VARCHAR(150),
    source_ad_id VARCHAR(50),
    source_url VARCHAR(500),
    ctwa_clid VARCHAR(255),
    opted_out BOOLEAN NOT NULL DEFAULT FALSE,
    needs_human BOOLEAN NOT NULL DEFAULT FALSE,
    last_inbound_at TIMESTAMPTZ NULL,
    lms_user_id VARCHAR(100) NULL,
    lms_course_progress INT DEFAULT 0,
    lms_last_activity_at TIMESTAMPTZ NULL,
    lms_completed_at TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_tenant_phone UNIQUE (tenant_id, phone_number)
);
CREATE INDEX IF NOT EXISTS idx_leads_tenant_status ON leads (tenant_id, stream, status);

-- 4. Lead Segmentation Tags
CREATE TABLE IF NOT EXISTS lead_tags (
    id SERIAL PRIMARY KEY,
    lead_id INT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    tag VARCHAR(50) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_lead_tag UNIQUE (lead_id, tag)
);

-- 5. Webinar Sessions & Room Links
CREATE TABLE IF NOT EXISTS webinar_sessions (
    id SERIAL PRIMARY KEY,
    tenant_id VARCHAR(50) NOT NULL DEFAULT 'rta' REFERENCES tenants(id) ON DELETE CASCADE,
    stream VARCHAR(20) NOT NULL,
    title VARCHAR(150),
    scheduled_at TIMESTAMPTZ NOT NULL,
    join_link VARCHAR(500),
    replay_link VARCHAR(500),
    status VARCHAR(20) NOT NULL DEFAULT 'SCHEDULED',
    segmented_at TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_tenant_stream_time UNIQUE (tenant_id, stream, scheduled_at)
);
CREATE INDEX IF NOT EXISTS idx_sessions_upcoming ON webinar_sessions (tenant_id, stream, status, scheduled_at);

-- 6. Webinar Registrations & Attendance Status
CREATE TABLE IF NOT EXISTS webinar_registrations (
    id SERIAL PRIMARY KEY,
    tenant_id VARCHAR(50) NOT NULL DEFAULT 'rta' REFERENCES tenants(id) ON DELETE CASCADE,
    lead_id INT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    session_id INT NOT NULL REFERENCES webinar_sessions(id) ON DELETE CASCADE,
    attendance_status VARCHAR(20) NOT NULL DEFAULT 'REGISTERED',
    registered_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    attended_at TIMESTAMPTZ NULL,
    CONSTRAINT uq_lead_session UNIQUE (lead_id, session_id)
);
CREATE INDEX IF NOT EXISTS idx_registrations_tenant ON webinar_registrations (tenant_id);

-- 7. Scheduled WhatsApp Dispatch Queue
CREATE TABLE IF NOT EXISTS scheduled_messages (
    id SERIAL PRIMARY KEY,
    tenant_id VARCHAR(50) NOT NULL DEFAULT 'rta' REFERENCES tenants(id) ON DELETE CASCADE,
    lead_id INT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    session_id INT NULL REFERENCES webinar_sessions(id) ON DELETE SET NULL,
    workflow_code VARCHAR(10) NOT NULL,
    campaign_key VARCHAR(50) NOT NULL,
    campaign_name VARCHAR(100) NOT NULL,
    scheduled_for TIMESTAMPTZ NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    attempts INT NOT NULL DEFAULT 0,
    dedupe_key VARCHAR(150) UNIQUE,
    template_params TEXT,
    response_payload TEXT,
    last_error TEXT,
    sent_at TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_messages_due ON scheduled_messages (status, scheduled_for);
CREATE INDEX IF NOT EXISTS idx_messages_tenant ON scheduled_messages (tenant_id);

-- 8. Inbound WhatsApp Messages & Webhook Payloads
CREATE TABLE IF NOT EXISTS inbound_messages (
    id SERIAL PRIMARY KEY,
    tenant_id VARCHAR(50) NOT NULL DEFAULT 'rta' REFERENCES tenants(id) ON DELETE CASCADE,
    message_id VARCHAR(150) UNIQUE,
    lead_id INT NULL REFERENCES leads(id) ON DELETE CASCADE,
    phone_number VARCHAR(20),
    body TEXT,
    intent VARCHAR(30),
    received_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_inbound_tenant ON inbound_messages (tenant_id);

-- 9. Direct UPI & Gateway Course Enrollments
CREATE TABLE IF NOT EXISTS enrollments (
    id SERIAL PRIMARY KEY,
    tenant_id VARCHAR(50) NOT NULL DEFAULT 'rta' REFERENCES tenants(id) ON DELETE CASCADE,
    lead_id INT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    course_name VARCHAR(150),
    amount NUMERIC(10, 2),
    payment_ref VARCHAR(100) UNIQUE,
    status VARCHAR(20) NOT NULL DEFAULT 'PAID',
    enrolled_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_enrollments_tenant ON enrollments (tenant_id);

-- 10. Funnel Workflow Event Log
CREATE TABLE IF NOT EXISTS lead_events (
    id SERIAL PRIMARY KEY,
    tenant_id VARCHAR(50) NOT NULL DEFAULT 'rta' REFERENCES tenants(id) ON DELETE CASCADE,
    lead_id INT NULL REFERENCES leads(id) ON DELETE CASCADE,
    workflow_code VARCHAR(10),
    event_type VARCHAR(50) NOT NULL,
    details TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_events_lead ON lead_events (lead_id, created_at);
CREATE INDEX IF NOT EXISTS idx_events_tenant ON lead_events (tenant_id);

-- 11. Student LMS Progression Tracking
CREATE TABLE IF NOT EXISTS lms_progress_events (
    id SERIAL PRIMARY KEY,
    tenant_id VARCHAR(50) NOT NULL DEFAULT 'rta' REFERENCES tenants(id) ON DELETE CASCADE,
    lead_id INT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    event_type VARCHAR(50) NOT NULL,
    module_name VARCHAR(150),
    progress_percent INT DEFAULT 0,
    details TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_lms_lead ON lms_progress_events (lead_id);
CREATE INDEX IF NOT EXISTS idx_lms_tenant ON lms_progress_events (tenant_id);

-- 12. Engine Runtime & Custom Gateway Settings
CREATE TABLE IF NOT EXISTS app_settings (
    setting_key VARCHAR(100) PRIMARY KEY,
    setting_value TEXT NOT NULL,
    updated_at TIMESTAMPTZ NULL
);

-- ==============================================================================
-- Default Seed Data (Idempotent: Safe to run on fresh or existing databases)
-- Default Password for admin users is: Admin@123456
-- ==============================================================================

-- Seed Tenants
INSERT INTO tenants (
    id, name, code, client_type, contact_person, email, phone, plan, status, monthly_budget,
    facebook_page, facebook_page_id, instagram_handle, instagram_actor_id,
    whatsapp_provider, aisensy_status, zkwa_status, zkwa_api_url,
    whatsapp_number, upi_id, upi_payee_name, zoom_meeting_url, created_at, updated_at
) VALUES 
('rta', 'Recruitment Training Academy', 'rta', 'META_ADS_WHATSAPP', 'Director of Growth', 'admin@rta.academy', '+917795783535', 'Enterprise (Growth)', 'ACTIVE', 45000.00, 'Recruitment Training Academy', '109283746592019', '@rta_academy', '178414000000000', 'aisensy', 'CONNECTED_LIVE', 'READY_TO_CONNECT', 'http://localhost:3002', '917795783535', 'recruitmenttrainingacademy@icici', 'Recruitment Training Academy', 'https://us02web.zoom.us/j/89441202818', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('smeram', 'Smeram Retail & E-Commerce', 'smeram', 'META_ADS_ONLY', 'Suresh Menon', 'admin@smeram.com', '+919741234567', 'Meta Ads Direct Pro', 'ACTIVE', 35000.00, 'Smeram Official Fashion & Retail', '108492019482910', '@smeram_store', '178414059281729', 'none', 'NOT_REQUIRED', 'NOT_REQUIRED', 'http://localhost:3002', '', 'smeram@icici', 'Smeram Retail Store', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('talenthire', 'TalentHire Global Solutions', 'talenthire', 'META_ADS_WHATSAPP', 'Aditi Sharma', 'aditi@talenthire.io', '+919811223344', 'Growth Pro', 'ACTIVE', 25000.00, 'TalentHire Global', '104829104928172', '@talenthire_jobs', '', 'zkwaconnect', 'READY_TO_CONNECT', 'CONNECTED_LIVE', 'http://localhost:3002', '919811223344', 'talenthire@icici', 'TalentHire Global', 'https://us02web.zoom.us/j/89441202818', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET 
    name = EXCLUDED.name,
    client_type = EXCLUDED.client_type,
    facebook_page = EXCLUDED.facebook_page,
    facebook_page_id = EXCLUDED.facebook_page_id,
    instagram_handle = EXCLUDED.instagram_handle,
    instagram_actor_id = EXCLUDED.instagram_actor_id,
    whatsapp_provider = EXCLUDED.whatsapp_provider,
    updated_at = CURRENT_TIMESTAMP;

-- Seed Default Admin Users (Password: Admin@123456)
INSERT INTO admin_users (
    id, tenant_id, email, password_hash, full_name, role, status, created_at, updated_at
) VALUES 
(1, NULL, 'superadmin@zkengine.io', 'c0ffeec0ffeec0ffeec0ffeec0ffee12:9fd46f7e2276a1e200e41d4b706b0287a6a1b722d006aa1d3dbccf8c6b3d826f326757f27fe54d307a7e4d9d375ed0808db9ece3a6c0878cd13e8c9203949d60', 'SaaS Super Admin', 'SUPERADMIN', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(2, 'rta', 'admin@rta.academy', 'c0ffeec0ffeec0ffeec0ffeec0ffee12:9fd46f7e2276a1e200e41d4b706b0287a6a1b722d006aa1d3dbccf8c6b3d826f326757f27fe54d307a7e4d9d375ed0808db9ece3a6c0878cd13e8c9203949d60', 'RTA Administrator', 'CLIENT_ADMIN', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(3, 'talenthire', 'admin@talenthire.io', 'c0ffeec0ffeec0ffeec0ffeec0ffee12:9fd46f7e2276a1e200e41d4b706b0287a6a1b722d006aa1d3dbccf8c6b3d826f326757f27fe54d307a7e4d9d375ed0808db9ece3a6c0878cd13e8c9203949d60', 'TalentHire Administrator', 'CLIENT_ADMIN', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(4, 'smeram', 'admin@smeram.com', 'c0ffeec0ffeec0ffeec0ffeec0ffee12:9fd46f7e2276a1e200e41d4b706b0287a6a1b722d006aa1d3dbccf8c6b3d826f326757f27fe54d307a7e4d9d375ed0808db9ece3a6c0878cd13e8c9203949d60', 'Smeram Store Admin', 'CLIENT_ADMIN', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (email) DO UPDATE SET 
    full_name = EXCLUDED.full_name,
    role = EXCLUDED.role,
    tenant_id = EXCLUDED.tenant_id,
    updated_at = CURRENT_TIMESTAMP;

-- Synchronize sequence
SELECT setval(pg_get_serial_sequence('admin_users', 'id'), COALESCE((SELECT MAX(id) FROM admin_users), 1));
