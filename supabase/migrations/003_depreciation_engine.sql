-- Migration 003: Enhanced Depreciation Engine (SLM, WDV, Unit of Production + Sales & Scrap Value)

ALTER TABLE public."AssetDepreciation"
  DROP CONSTRAINT IF EXISTS "AssetDepreciation_method_check";

ALTER TABLE public."AssetDepreciation"
  ADD COLUMN IF NOT EXISTS depreciation_rule text DEFAULT 'Companies Act 2013 (Schedule II)',
  ADD COLUMN IF NOT EXISTS rate_percent numeric(6, 2) DEFAULT 18.10,
  ADD COLUMN IF NOT EXISTS useful_life_years integer DEFAULT 15,
  ADD COLUMN IF NOT EXISTS capitalized_cost_inr numeric(14, 2) DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS scrap_value_inr numeric(14, 2) DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS sales_value_inr numeric(14, 2) DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS total_units numeric(14, 2) DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS units_produced numeric(14, 2) DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS convention text DEFAULT 'Pro-Rata Daily',
  ADD COLUMN IF NOT EXISTS accumulated_dep_inr numeric(14, 2) DEFAULT 0.00;

ALTER TABLE public."AssetDepreciation"
  ADD CONSTRAINT "AssetDepreciation_method_check"
  CHECK (method IN ('SLM', 'WDV', 'Unit of Production'));

ALTER TABLE public."DepreciationSchedule"
  DROP CONSTRAINT IF EXISTS "DepreciationSchedule_method_check";

ALTER TABLE public."DepreciationSchedule"
  ADD COLUMN IF NOT EXISTS scrap_value_inr numeric(14, 2) DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS sales_value_inr numeric(14, 2) DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS accumulated_dep_inr numeric(14, 2) DEFAULT 0.00;

ALTER TABLE public."DepreciationSchedule"
  ADD CONSTRAINT "DepreciationSchedule_method_check"
  CHECK (method IN ('SLM', 'WDV', 'Unit of Production'));
