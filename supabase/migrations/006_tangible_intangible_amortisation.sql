-- Migration 006: Tangible & Intangible Asset Categories + Combined Depreciation & Amortisation

ALTER TABLE public."AssetCategory"
  ADD COLUMN IF NOT EXISTS asset_nature text NOT NULL DEFAULT 'Tangible' CHECK (asset_nature IN ('Tangible', 'Intangible')),
  ADD COLUMN IF NOT EXISTS charge_type text NOT NULL DEFAULT 'Depreciation' CHECK (charge_type IN ('Depreciation', 'Amortisation')),
  ADD COLUMN IF NOT EXISTS accounting_standard text DEFAULT 'Ind AS 16 / Schedule II',
  ADD COLUMN IF NOT EXISTS residual_scrap_percent numeric(5, 2) NOT NULL DEFAULT 5.00,
  ADD COLUMN IF NOT EXISTS gl_account_hint text;

ALTER TABLE public."AssetDepreciation"
  ADD COLUMN IF NOT EXISTS asset_nature text NOT NULL DEFAULT 'Tangible' CHECK (asset_nature IN ('Tangible', 'Intangible')),
  ADD COLUMN IF NOT EXISTS charge_type text NOT NULL DEFAULT 'Depreciation' CHECK (charge_type IN ('Depreciation', 'Amortisation'));

ALTER TABLE public."DepreciationSchedule"
  ADD COLUMN IF NOT EXISTS asset_nature text NOT NULL DEFAULT 'Tangible' CHECK (asset_nature IN ('Tangible', 'Intangible')),
  ADD COLUMN IF NOT EXISTS charge_type text NOT NULL DEFAULT 'Depreciation' CHECK (charge_type IN ('Depreciation', 'Amortisation'));

CREATE INDEX IF NOT EXISTS idx_asset_category_nature ON public."AssetCategory" (asset_nature, status);
CREATE INDEX IF NOT EXISTS idx_asset_dep_nature ON public."AssetDepreciation" (asset_nature, charge_type);
