-- ============================================================
-- 001_initial_schema.sql
-- Creates programs, universities, and heartbeat tables.
-- ============================================================

-- --------------------------------------------------------
-- PROGRAMS
-- One row per academic program.
-- pricing[] is stored as JSONB to avoid schema explosion.
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS programs (
  id                  BIGSERIAL PRIMARY KEY,
  program_id          INTEGER UNIQUE NOT NULL,
  title               TEXT,
  qualification       TEXT,
  academic_unit       TEXT,
  instruction_language TEXT,
  study_period        TEXT,
  institution_id      INTEGER,
  institution         TEXT,
  official_website    TEXT,
  country             TEXT,
  city                TEXT,
  campus_name         TEXT,
  location            TEXT,
  currency_code       TEXT,
  deposit_amount      TEXT,
  deposit_info        TEXT,
  foundation_fee      TEXT,
  foundation_info     TEXT,
  remarks             TEXT,
  pricing             JSONB DEFAULT '[]'::jsonb,
  created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for filter/search performance
CREATE INDEX IF NOT EXISTS idx_programs_institution_id   ON programs (institution_id);
CREATE INDEX IF NOT EXISTS idx_programs_country          ON programs (country);
CREATE INDEX IF NOT EXISTS idx_programs_city             ON programs (city);
CREATE INDEX IF NOT EXISTS idx_programs_qualification    ON programs (qualification);
CREATE INDEX IF NOT EXISTS idx_programs_instruction_lang ON programs (instruction_language);
CREATE INDEX IF NOT EXISTS idx_programs_academic_unit    ON programs (academic_unit);
CREATE INDEX IF NOT EXISTS idx_programs_title            ON programs USING gin (to_tsvector('simple', coalesce(title, '')));
CREATE INDEX IF NOT EXISTS idx_programs_institution_text ON programs USING gin (to_tsvector('simple', coalesce(institution, '')));

-- --------------------------------------------------------
-- UNIVERSITIES
-- One row per university.
-- additional_fields is stored as JSONB.
-- HTML fields are stored as-is for safe rendering in UI.
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS universities (
  id                   BIGSERIAL PRIMARY KEY,
  university_id        INTEGER UNIQUE NOT NULL,
  name                 TEXT,
  website              TEXT,
  important_dates      TEXT,
  exam_dates           TEXT,
  exam_score           TEXT,
  required_documents   TEXT,
  deposit              TEXT,
  brothers_discount    TEXT,
  cash_discount        TEXT,
  installment_payment  TEXT,
  preparatory_year     TEXT,
  country_id           INTEGER,
  country              TEXT,
  city_id              INTEGER,
  city                 TEXT,
  additional_fields    JSONB DEFAULT '[]'::jsonb,
  created_at           TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_universities_country ON universities (country);
CREATE INDEX IF NOT EXISTS idx_universities_city    ON universities (city);

-- --------------------------------------------------------
-- HEARTBEAT
-- Simple table for GitHub Actions to ping.
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS heartbeat (
  id          BIGSERIAL PRIMARY KEY,
  last_ping   TIMESTAMPTZ DEFAULT NOW()
);

-- Seed one row so the update is always an UPDATE not an INSERT
INSERT INTO heartbeat (last_ping)
SELECT NOW()
WHERE NOT EXISTS (SELECT 1 FROM heartbeat);
