-- Multi-tenant approval gate, rejection tracking, and email-OTP platform console tables
BEGIN;

-- 1. Track approval, rejection, and suspension on company
ALTER TABLE company
  ADD COLUMN IF NOT EXISTS license_status VARCHAR(30) NOT NULL DEFAULT 'APPROVED',
  ADD COLUMN IF NOT EXISTS rejection_reason TEXT,
  ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP,
  ADD COLUMN IF NOT EXISTS rejected_at TIMESTAMP,
  ADD COLUMN IF NOT EXISTS suspended_at TIMESTAMP;

-- 2. Track rejection reason on users (for rejected sign-ups or rejected admin assignments)
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

-- 3. Authorized platform approvers (your & your PM's emails)
CREATE TABLE IF NOT EXISTS platform_approver (
  approver_id SERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  full_name VARCHAR(150),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- 4. One-time verification codes (OTP) for hidden platform console login
CREATE TABLE IF NOT EXISTS platform_otp_code (
  otp_id SERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL,
  code_hash VARCHAR(255) NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  used_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_platform_otp_email_expires
  ON platform_otp_code(email, expires_at);

-- Seed authorized approver emails (replace/add your real emails before running)
INSERT INTO platform_approver (email, full_name, is_active)
VALUES ('admin-owner@example.com', 'Platform Owner', TRUE)
ON CONFLICT (email) DO NOTHING;

COMMIT;