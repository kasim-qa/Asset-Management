-- Migration 002: Enterprise 18-Section Asset Master & Connected Sub-Modules
-- Adds AssetFinancial, AssetAccounting, AssetLocationHistory, AssetWarranty
-- and enriches AssetMaster, AssetInsurance, AssetMaintenance, AssetDocuments

-- Expand AssetMaster with enterprise 18-section attributes
ALTER TABLE public."AssetMaster"
  ADD COLUMN IF NOT EXISTS asset_code text,
  ADD COLUMN IF NOT EXISTS asset_description text,
  ADD COLUMN IF NOT EXISTS asset_type text DEFAULT 'Tangible Fixed Asset',
  ADD COLUMN IF NOT EXISTS subcategory text,
  ADD COLUMN IF NOT EXISTS barcode text,
  ADD COLUMN IF NOT EXISTS qr_code text,
  ADD COLUMN IF NOT EXISTS product_number text,
  ADD COLUMN IF NOT EXISTS batch_number text,
  ADD COLUMN IF NOT EXISTS imei text,
  ADD COLUMN IF NOT EXISTS registration_number text,
  ADD COLUMN IF NOT EXISTS unique_id_number text,
  ADD COLUMN IF NOT EXISTS purchase_date date,
  ADD COLUMN IF NOT EXISTS vendor_name text,
  ADD COLUMN IF NOT EXISTS supplier_invoice text,
  ADD COLUMN IF NOT EXISTS po_number text,
  ADD COLUMN IF NOT EXISTS goods_receipt text,
  ADD COLUMN IF NOT EXISTS acquisition_method text DEFAULT 'Direct Purchase',
  ADD COLUMN IF NOT EXISTS asset_condition text DEFAULT 'Excellent',
  ADD COLUMN IF NOT EXISTS size text,
  ADD COLUMN IF NOT EXISTS weight text,
  ADD COLUMN IF NOT EXISTS color text,
  ADD COLUMN IF NOT EXISTS dimensions text,
  ADD COLUMN IF NOT EXISTS technical_specs text,
  ADD COLUMN IF NOT EXISTS capacity text,
  ADD COLUMN IF NOT EXISTS power_rating text,
  ADD COLUMN IF NOT EXISTS employee_id text,
  ADD COLUMN IF NOT EXISTS employee_name text,
  ADD COLUMN IF NOT EXISTS assigned_department text,
  ADD COLUMN IF NOT EXISTS assigned_date date,
  ADD COLUMN IF NOT EXISTS custodian text,
  ADD COLUMN IF NOT EXISTS responsible_person text,
  ADD COLUMN IF NOT EXISTS handover_details text,
  ADD COLUMN IF NOT EXISTS project_code text,
  ADD COLUMN IF NOT EXISTS project_name text,
  ADD COLUMN IF NOT EXISTS project_location text,
  ADD COLUMN IF NOT EXISTS project_allocation text,
  ADD COLUMN IF NOT EXISTS capital_project_ref text,
  ADD COLUMN IF NOT EXISTS asset_license text,
  ADD COLUMN IF NOT EXISTS registration_certificate text,
  ADD COLUMN IF NOT EXISTS safety_certificate text,
  ADD COLUMN IF NOT EXISTS compliance_date date,
  ADD COLUMN IF NOT EXISTS inspection_date date,
  ADD COLUMN IF NOT EXISTS regulatory_documents text,
  ADD COLUMN IF NOT EXISTS ownership_type text DEFAULT 'Owned',
  ADD COLUMN IF NOT EXISTS ownership_start_date date,
  ADD COLUMN IF NOT EXISTS creation_date date DEFAULT CURRENT_DATE,
  ADD COLUMN IF NOT EXISTS activation_date date,
  ADD COLUMN IF NOT EXISTS last_transfer_date date,
  ADD COLUMN IF NOT EXISTS last_verification_date date,
  ADD COLUMN IF NOT EXISTS retirement_date date,
  ADD COLUMN IF NOT EXISTS disposal_date date,
  ADD COLUMN IF NOT EXISTS lifecycle_status text DEFAULT 'In Service',
  ADD COLUMN IF NOT EXISTS created_by text DEFAULT 'Admin User',
  ADD COLUMN IF NOT EXISTS modified_by text DEFAULT 'Admin User',
  ADD COLUMN IF NOT EXISTS approved_by text,
  ADD COLUMN IF NOT EXISTS approval_status text DEFAULT 'Approved',
  ADD COLUMN IF NOT EXISTS audit_reference text;

-- 17. AssetFinancial - Financial information & depreciation configuration
CREATE TABLE IF NOT EXISTS public."AssetFinancial" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  financial_no text NOT NULL UNIQUE,
  asset_tag text NOT NULL,
  asset_name text NOT NULL,
  purchase_cost_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  capitalized_cost_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  additional_cost_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  salvage_value_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  useful_life_years integer NOT NULL DEFAULT 10,
  depreciation_area text NOT NULL DEFAULT 'Companies Act (Book)',
  depreciation_method text NOT NULL CHECK (depreciation_method IN ('SLM', 'WDV')),
  accumulated_depreciation_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  net_book_value_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  dep_start_date date NOT NULL,
  frequency text NOT NULL DEFAULT 'Monthly',
  convention text NOT NULL DEFAULT 'Pro-Rata Daily',
  fiscal_year text NOT NULL DEFAULT 'FY 2026-27',
  status text NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Fully Depreciated', 'Suspended')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 18. AssetAccounting - GL mapping & cost/profit center
CREATE TABLE IF NOT EXISTS public."AssetAccounting" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  accounting_no text NOT NULL UNIQUE,
  asset_tag text NOT NULL,
  asset_name text NOT NULL,
  asset_gl_account text NOT NULL,
  accumulated_dep_account text NOT NULL,
  depreciation_expense_account text NOT NULL,
  disposal_account text NOT NULL,
  cost_center text NOT NULL,
  profit_center text NOT NULL,
  branch text NOT NULL,
  status text NOT NULL DEFAULT 'Mapped' CHECK (status IN ('Mapped', 'Pending Review', 'Inactive')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 19. AssetLocationHistory - Detailed plant/floor/warehouse/GPS location history
CREATE TABLE IF NOT EXISTS public."AssetLocationHistory" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  history_no text NOT NULL UNIQUE,
  asset_tag text NOT NULL,
  asset_name text NOT NULL,
  company text NOT NULL DEFAULT 'NEXORA ASSET ONE PVT LTD',
  branch text NOT NULL,
  building text NOT NULL,
  floor text NOT NULL,
  room text,
  department text NOT NULL,
  warehouse text,
  bin_location text,
  gps_coordinates text,
  effective_date date NOT NULL,
  status text NOT NULL DEFAULT 'Current' CHECK (status IN ('Current', 'Previous', 'In Transit')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 20. AssetWarranty - Warranty records
CREATE TABLE IF NOT EXISTS public."AssetWarranty" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  warranty_no text NOT NULL UNIQUE,
  asset_tag text NOT NULL,
  asset_name text NOT NULL,
  warranty_provider text NOT NULL,
  warranty_start_date date NOT NULL,
  warranty_end_date date NOT NULL,
  warranty_period text NOT NULL,
  warranty_document text,
  service_contact text NOT NULL,
  status text NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Expiring Soon', 'Expired')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enrich existing AssetMaintenance, AssetInsurance, AssetDocuments for complete 18-section alignment
ALTER TABLE public."AssetMaintenance"
  ADD COLUMN IF NOT EXISTS service_interval text,
  ADD COLUMN IF NOT EXISTS last_service_date date;

ALTER TABLE public."AssetInsurance"
  ADD COLUMN IF NOT EXISTS insurance_documents text;

-- Indexes for fast connected lookups by asset_tag
CREATE INDEX IF NOT EXISTS idx_asset_financial_tag ON public."AssetFinancial" (asset_tag);
CREATE INDEX IF NOT EXISTS idx_asset_accounting_tag ON public."AssetAccounting" (asset_tag);
CREATE INDEX IF NOT EXISTS idx_asset_lochist_tag ON public."AssetLocationHistory" (asset_tag, effective_date DESC);
CREATE INDEX IF NOT EXISTS idx_asset_warranty_tag ON public."AssetWarranty" (asset_tag, warranty_end_date);

-- Enable RLS on the 4 new tables
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'AssetFinancial', 'AssetAccounting', 'AssetLocationHistory', 'AssetWarranty'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format(
      'CREATE POLICY "authenticated_full_access_%s" ON public.%I FOR ALL TO authenticated USING (true) WITH CHECK (true);',
      lower(tbl), tbl
    );
  END LOOP;
END $$;
