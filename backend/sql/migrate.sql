-- AYUSHI Migration / Fix Script
-- Run this ONCE in your MySQL client if you already have the database set up
-- It safely adds any missing columns and fixes credentials

USE ayushi_db;

-- Add missing columns (safe - won't fail if columns already exist)
ALTER TABLE Users
  ADD COLUMN IF NOT EXISTS qualification VARCHAR(200) AFTER role,
  ADD COLUMN IF NOT EXISTS specialization VARCHAR(200) AFTER qualification,
  ADD COLUMN IF NOT EXISTS experience_years INT DEFAULT 0 AFTER specialization;

-- Verify all users
UPDATE Users SET is_verified = 1, is_active = 1;

-- Set admin credentials: ayushiayurveda.repo@gmail.com / password123
UPDATE Users SET
  email = 'ayushiayurveda.repo@gmail.com',
  password_hash = '$2a$10$5WQ2VlrLFLTpBvdMo1d.D.dRJpr/fzxlXJelQiAaJqQTOwV7I5Gre',
  is_verified = 1, is_active = 1
WHERE role = 'admin' OR user_id = 1;

-- Set all doctors password to Ayushi@123
UPDATE Users SET
  password_hash = '$2a$10$AS3ip.SN/VxGPcTGQ9MDC.Qg.UnJsm7dle4aWmcSR2n7Yxg9/8Xkq',
  is_verified = 1, is_active = 1
WHERE role = 'doctor';

SELECT user_id, name, email, role, is_verified, is_active FROM Users ORDER BY user_id LIMIT 5;
