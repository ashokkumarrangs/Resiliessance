-- ==============================================================================
-- Missing Tables DDL Migration for Resiliessance
-- Target: Supabase Public Schema
-- Modules: Diet & Nutrition, Biometrics, Tamil Kinship, AI Tracking, Reports
-- ==============================================================================

-- 1. Diet & Nutrition: Targets
CREATE TABLE IF NOT EXISTS diet_targets (
  id TEXT PRIMARY KEY DEFAULT 'default',
  calories NUMERIC(8, 2) NOT NULL DEFAULT 2000,
  protein NUMERIC(8, 2) NOT NULL DEFAULT 130,
  carbs NUMERIC(8, 2) NOT NULL DEFAULT 220,
  fat NUMERIC(8, 2) NOT NULL DEFAULT 65,
  fiber NUMERIC(8, 2) NOT NULL DEFAULT 25,
  water_goal NUMERIC(8, 2) NOT NULL DEFAULT 3000,
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE diet_targets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow anonymous read/write on diet_targets" ON diet_targets;
CREATE POLICY "Allow anonymous read/write on diet_targets"
ON diet_targets FOR ALL USING (true) WITH CHECK (true);

-- 2. Diet & Nutrition: Food Library
CREATE TABLE IF NOT EXISTS diet_food_library (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  serving_size NUMERIC(8, 2) NOT NULL DEFAULT 1,
  serving_unit TEXT NOT NULL DEFAULT 'g',
  calories NUMERIC(8, 2) NOT NULL DEFAULT 0,
  protein NUMERIC(8, 2) NOT NULL DEFAULT 0,
  carbs NUMERIC(8, 2) NOT NULL DEFAULT 0,
  fat NUMERIC(8, 2) NOT NULL DEFAULT 0,
  fiber NUMERIC(8, 2) NOT NULL DEFAULT 0,
  is_preset BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE diet_food_library ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow anonymous read/write on diet_food_library" ON diet_food_library;
CREATE POLICY "Allow anonymous read/write on diet_food_library"
ON diet_food_library FOR ALL USING (true) WITH CHECK (true);

-- 3. Diet & Nutrition: Daily Food & Supplement Logs
CREATE TABLE IF NOT EXISTS diet_logs (
  id TEXT PRIMARY KEY,
  date DATE NOT NULL,
  meal_type TEXT NOT NULL, -- 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'supplement'
  food_name TEXT NOT NULL,
  serving_size NUMERIC(8, 2) NOT NULL DEFAULT 1,
  serving_unit TEXT NOT NULL DEFAULT 'g',
  quantity NUMERIC(8, 2) NOT NULL DEFAULT 1,
  calories NUMERIC(8, 2) NOT NULL DEFAULT 0,
  protein NUMERIC(8, 2) NOT NULL DEFAULT 0,
  carbs NUMERIC(8, 2) NOT NULL DEFAULT 0,
  fat NUMERIC(8, 2) NOT NULL DEFAULT 0,
  fiber NUMERIC(8, 2) NOT NULL DEFAULT 0,
  is_supplement BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE diet_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow anonymous read/write on diet_logs" ON diet_logs;
CREATE POLICY "Allow anonymous read/write on diet_logs"
ON diet_logs FOR ALL USING (true) WITH CHECK (true);
CREATE INDEX IF NOT EXISTS idx_diet_logs_date ON diet_logs(date);

-- 4. Diet & Nutrition: Daily Water Logs
CREATE TABLE IF NOT EXISTS diet_water_logs (
  date DATE PRIMARY KEY,
  amount_ml NUMERIC(8, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE diet_water_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow anonymous read/write on diet_water_logs" ON diet_water_logs;
CREATE POLICY "Allow anonymous read/write on diet_water_logs"
ON diet_water_logs FOR ALL USING (true) WITH CHECK (true);

-- 5. Diet & Nutrition: Custom Meal Combos / Templates
CREATE TABLE IF NOT EXISTS diet_combos (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE diet_combos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow anonymous read/write on diet_combos" ON diet_combos;
CREATE POLICY "Allow anonymous read/write on diet_combos"
ON diet_combos FOR ALL USING (true) WITH CHECK (true);

-- 6. Biometrics: Metric Definitions
CREATE TABLE IF NOT EXISTS biometrics_definitions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  unit TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE biometrics_definitions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow anonymous read/write on biometrics_definitions" ON biometrics_definitions;
CREATE POLICY "Allow anonymous read/write on biometrics_definitions"
ON biometrics_definitions FOR ALL USING (true) WITH CHECK (true);

-- Seed default biometric definitions
INSERT INTO biometrics_definitions (id, name, unit) VALUES
  ('weight', 'Weight', 'kg'),
  ('body_fat', 'Body Fat', '%'),
  ('waist', 'Waist', 'in'),
  ('chest', 'Chest', 'in'),
  ('resting_hr', 'Resting Heart Rate', 'bpm'),
  ('systolic_bp', 'Blood Pressure (Systolic)', 'mmHg')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, unit = EXCLUDED.unit;

-- 7. Biometrics: Logs
CREATE TABLE IF NOT EXISTS biometrics_logs (
  id TEXT PRIMARY KEY,
  date DATE NOT NULL,
  metric_type TEXT NOT NULL REFERENCES biometrics_definitions(id) ON DELETE CASCADE,
  value NUMERIC(8, 2) NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE biometrics_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow anonymous read/write on biometrics_logs" ON biometrics_logs;
CREATE POLICY "Allow anonymous read/write on biometrics_logs"
ON biometrics_logs FOR ALL USING (true) WITH CHECK (true);
CREATE INDEX IF NOT EXISTS idx_biometrics_logs_date ON biometrics_logs(date);

-- 8. Biometrics: Targets
CREATE TABLE IF NOT EXISTS biometrics_targets (
  metric_type TEXT PRIMARY KEY REFERENCES biometrics_definitions(id) ON DELETE CASCADE,
  target_value NUMERIC(8, 2) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE biometrics_targets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow anonymous read/write on biometrics_targets" ON biometrics_targets;
CREATE POLICY "Allow anonymous read/write on biometrics_targets"
ON biometrics_targets FOR ALL USING (true) WITH CHECK (true);

-- 9. Tamil Relationship Master (Heritage)
CREATE TABLE IF NOT EXISTS tamil_relationship_master (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  relationship_term TEXT NOT NULL,
  tamil_script TEXT,
  english_meaning TEXT NOT NULL,
  category TEXT NOT NULL,
  side TEXT NOT NULL,
  relative_gender TEXT NOT NULL,
  speaker_gender TEXT DEFAULT 'any',
  generation_offset INTEGER NOT NULL,
  relative_age_order TEXT DEFAULT 'any',
  is_active BOOLEAN DEFAULT true,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE tamil_relationship_master ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow anonymous read/write on tamil_relationship_master" ON tamil_relationship_master;
CREATE POLICY "Allow anonymous read/write on tamil_relationship_master"
ON tamil_relationship_master FOR ALL USING (true) WITH CHECK (true);

-- 10. AI Model Pricing Catalog
CREATE TABLE IF NOT EXISTS ai_model_pricing (
  model_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  provider TEXT NOT NULL,
  prompt_per_1m NUMERIC(10, 4) NOT NULL DEFAULT 0,
  completion_per_1m NUMERIC(10, 4) NOT NULL DEFAULT 0,
  free_tier_available BOOLEAN DEFAULT false,
  free_rpm INTEGER DEFAULT 0,
  free_rpd INTEGER DEFAULT 0,
  context_window_k INTEGER DEFAULT 1000,
  last_updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE ai_model_pricing ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow anonymous read/write on ai_model_pricing" ON ai_model_pricing;
CREATE POLICY "Allow anonymous read/write on ai_model_pricing"
ON ai_model_pricing FOR ALL USING (true) WITH CHECK (true);

-- 11. AI Token Logs
CREATE TABLE IF NOT EXISTS ai_token_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  model TEXT NOT NULL,
  prompt_tokens INTEGER NOT NULL DEFAULT 0,
  candidates_tokens INTEGER NOT NULL DEFAULT 0,
  total_tokens INTEGER NOT NULL DEFAULT 0,
  duration_ms INTEGER NOT NULL DEFAULT 0,
  action_summary TEXT,
  modules TEXT[],
  status TEXT DEFAULT 'success',
  batch_id UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE ai_token_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow anonymous read/write on ai_token_logs" ON ai_token_logs;
CREATE POLICY "Allow anonymous read/write on ai_token_logs"
ON ai_token_logs FOR ALL USING (true) WITH CHECK (true);
CREATE INDEX IF NOT EXISTS idx_ai_token_logs_date ON ai_token_logs(date);

-- 12. Reports Compatibility View: detailed_monthly_expenses
CREATE OR REPLACE VIEW detailed_monthly_expenses AS
SELECT 
  id,
  date,
  amount,
  type,
  account,
  category,
  subcategory,
  particular,
  vendor,
  place,
  notes,
  tags,
  time,
  created_at
FROM history_expenses;
