-- Nexora Asset Management (India Industrial Edition)
-- Complete PostgreSQL / Supabase Schema for all 16 Asset Management Tables

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Helper trigger function to maintain updated_at timestamps
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 1. AssetCategory - Asset classification
CREATE TABLE IF NOT EXISTS public."AssetCategory" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_code text NOT NULL UNIQUE,
  category_name text NOT NULL,
  hsn_sac_code text NOT NULL,
  depreciation_method text NOT NULL CHECK (depreciation_method IN ('SLM', 'WDV')),
  companies_act_rate numeric(5, 2) NOT NULL DEFAULT 10.00,
  income_tax_rate numeric(5, 2) NOT NULL DEFAULT 15.00,
  useful_life_years integer NOT NULL DEFAULT 10,
  status text NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive')),
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. AssetLocation - Asset locations
CREATE TABLE IF NOT EXISTS public."AssetLocation" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  location_code text NOT NULL UNIQUE,
  plant_name text NOT NULL,
  city text NOT NULL,
  state text NOT NULL,
  gstin text,
  building_bay text NOT NULL,
  custodian_name text NOT NULL,
  status text NOT NULL DEFAULT 'Operational' CHECK (status IN ('Operational', 'Under Maintenance', 'Closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. AssetMaster - Main asset information
CREATE TABLE IF NOT EXISTS public."AssetMaster" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_tag text NOT NULL UNIQUE,
  asset_name text NOT NULL,
  category_code text NOT NULL,
  location_code text NOT NULL,
  serial_number text,
  manufacturer text,
  model_no text,
  purchase_value_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  current_book_value_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  capitalization_date date NOT NULL,
  status text NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'In Maintenance', 'Idle', 'Disposed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4. AssetAssignment - Employee assignment
CREATE TABLE IF NOT EXISTS public."AssetAssignment" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_no text NOT NULL UNIQUE,
  asset_tag text NOT NULL,
  asset_name text NOT NULL,
  employee_id text NOT NULL,
  employee_name text NOT NULL,
  department text NOT NULL,
  assigned_date date NOT NULL,
  expected_return_date date,
  status text NOT NULL DEFAULT 'Assigned' CHECK (status IN ('Assigned', 'Returned', 'Overdue')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 5. AssetTransfer - Asset transfer history
CREATE TABLE IF NOT EXISTS public."AssetTransfer" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transfer_no text NOT NULL UNIQUE,
  asset_tag text NOT NULL,
  asset_name text NOT NULL,
  from_location text NOT NULL,
  to_location text NOT NULL,
  transfer_date date NOT NULL,
  reason text NOT NULL,
  eway_bill_no text,
  status text NOT NULL DEFAULT 'Completed' CHECK (status IN ('Pending', 'In Transit', 'Completed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 6. AssetAcquisition - Purchase and capitalization
CREATE TABLE IF NOT EXISTS public."AssetAcquisition" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  acquisition_no text NOT NULL UNIQUE,
  asset_tag text NOT NULL,
  asset_name text NOT NULL,
  vendor_name text NOT NULL,
  vendor_gstin text,
  po_number text NOT NULL,
  invoice_number text NOT NULL,
  base_cost_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  gst_amount_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  capitalized_cost_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  acquisition_date date NOT NULL,
  status text NOT NULL DEFAULT 'Capitalized' CHECK (status IN ('Draft', 'Pending Capitalization', 'Capitalized')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 7. AssetDepreciation - Depreciation transactions
CREATE TABLE IF NOT EXISTS public."AssetDepreciation" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  depreciation_no text NOT NULL UNIQUE,
  asset_tag text NOT NULL,
  asset_name text NOT NULL,
  fiscal_year text NOT NULL,
  period_month text NOT NULL,
  method text NOT NULL CHECK (method IN ('SLM', 'WDV')),
  opening_wdv_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  depreciation_amount_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  closing_wdv_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  status text NOT NULL DEFAULT 'Posted' CHECK (status IN ('Calculated', 'Posted', 'Reversed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 8. DepreciationSchedule - Future depreciation schedule
CREATE TABLE IF NOT EXISTS public."DepreciationSchedule" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  schedule_no text NOT NULL UNIQUE,
  asset_tag text NOT NULL,
  asset_name text NOT NULL,
  fiscal_year text NOT NULL,
  method text NOT NULL CHECK (method IN ('SLM', 'WDV')),
  rate_percent numeric(5, 2) NOT NULL,
  projected_opening_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  projected_depreciation_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  projected_closing_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  status text NOT NULL DEFAULT 'Scheduled' CHECK (status IN ('Scheduled', 'Executed', 'Revised')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 9. AssetMaintenance - Maintenance records
CREATE TABLE IF NOT EXISTS public."AssetMaintenance" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  maintenance_no text NOT NULL UNIQUE,
  asset_tag text NOT NULL,
  asset_name text NOT NULL,
  maintenance_type text NOT NULL CHECK (maintenance_type IN ('Preventive', 'Breakdown', 'Calibration', 'AMC Visit')),
  scheduled_date date NOT NULL,
  completed_date date,
  cost_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  technician_vendor text NOT NULL,
  status text NOT NULL DEFAULT 'Scheduled' CHECK (status IN ('Scheduled', 'In Progress', 'Completed', 'Overdue')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 10. MaintenanceWorkOrder - Repair work orders
CREATE TABLE IF NOT EXISTS public."MaintenanceWorkOrder" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  work_order_no text NOT NULL UNIQUE,
  asset_tag text NOT NULL,
  asset_name text NOT NULL,
  priority text NOT NULL CHECK (priority IN ('Critical', 'High', 'Medium', 'Low')),
  issue_summary text NOT NULL,
  assigned_to text NOT NULL,
  estimated_cost_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  target_date date NOT NULL,
  status text NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'In Progress', 'Awaiting Spares', 'Closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 11. AssetVerification - Physical verification
CREATE TABLE IF NOT EXISTS public."AssetVerification" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  verification_no text NOT NULL UNIQUE,
  asset_tag text NOT NULL,
  asset_name text NOT NULL,
  location_code text NOT NULL,
  audit_cycle text NOT NULL,
  verified_by text NOT NULL,
  verification_date date NOT NULL,
  physical_condition text NOT NULL CHECK (physical_condition IN ('Good', 'Needs Repair', 'Damaged', 'Missing')),
  status text NOT NULL DEFAULT 'Verified' CHECK (status IN ('Verified', 'Discrepancy', 'Pending')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 12. AssetDisposal - Disposal transactions
CREATE TABLE IF NOT EXISTS public."AssetDisposal" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  disposal_no text NOT NULL UNIQUE,
  asset_tag text NOT NULL,
  asset_name text NOT NULL,
  disposal_method text NOT NULL CHECK (disposal_method IN ('Scrap Sale', 'Auction', 'Buyback', 'Write-Off')),
  buyer_name text,
  disposal_date date NOT NULL,
  book_value_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  sale_proceeds_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  gain_loss_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  status text NOT NULL DEFAULT 'Completed' CHECK (status IN ('Pending Approval', 'Approved', 'Completed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 13. AssetDocuments - Invoice, warranty and documents
CREATE TABLE IF NOT EXISTS public."AssetDocuments" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_no text NOT NULL UNIQUE,
  asset_tag text NOT NULL,
  asset_name text NOT NULL,
  document_type text NOT NULL CHECK (document_type IN ('Tax Invoice', 'Warranty Card', 'AMC Contract', 'Calibration Cert', 'Manual')),
  document_title text NOT NULL,
  issue_date date NOT NULL,
  expiry_date date,
  file_ref text NOT NULL,
  status text NOT NULL DEFAULT 'Valid' CHECK (status IN ('Valid', 'Expiring Soon', 'Expired')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 14. AssetInsurance - Insurance information
CREATE TABLE IF NOT EXISTS public."AssetInsurance" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  policy_no text NOT NULL UNIQUE,
  asset_tag text NOT NULL,
  asset_name text NOT NULL,
  insurer_name text NOT NULL,
  coverage_type text NOT NULL,
  sum_insured_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  premium_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  start_date date NOT NULL,
  expiry_date date NOT NULL,
  status text NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Renewal Due', 'Expired')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 15. AssetApproval - Approval workflow
CREATE TABLE IF NOT EXISTS public."AssetApproval" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  approval_no text NOT NULL UNIQUE,
  request_type text NOT NULL CHECK (request_type IN ('Acquisition', 'Transfer', 'Disposal', 'Work Order', 'Write-Off')),
  reference_no text NOT NULL,
  asset_tag text NOT NULL,
  requested_by text NOT NULL,
  approver_name text NOT NULL,
  amount_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  requested_date date NOT NULL,
  status text NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 16. AssetAuditLog - Change history
CREATE TABLE IF NOT EXISTS public."AssetAuditLog" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  log_no text NOT NULL UNIQUE,
  table_name text NOT NULL,
  record_ref text NOT NULL,
  action text NOT NULL CHECK (action IN ('CREATE', 'UPDATE', 'DELETE', 'APPROVE', 'LOGIN')),
  actor_name text NOT NULL,
  summary text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes for query performance
CREATE INDEX IF NOT EXISTS idx_asset_master_status ON public."AssetMaster" (status);
CREATE INDEX IF NOT EXISTS idx_asset_master_category ON public."AssetMaster" (category_code);
CREATE INDEX IF NOT EXISTS idx_asset_master_location ON public."AssetMaster" (location_code);
CREATE INDEX IF NOT EXISTS idx_asset_assignment_tag ON public."AssetAssignment" (asset_tag);
CREATE INDEX IF NOT EXISTS idx_asset_transfer_tag ON public."AssetTransfer" (asset_tag);
CREATE INDEX IF NOT EXISTS idx_asset_acquisition_tag ON public."AssetAcquisition" (asset_tag);
CREATE INDEX IF NOT EXISTS idx_asset_depreciation_fy ON public."AssetDepreciation" (fiscal_year, asset_tag);
CREATE INDEX IF NOT EXISTS idx_dep_schedule_fy ON public."DepreciationSchedule" (fiscal_year, asset_tag);
CREATE INDEX IF NOT EXISTS idx_asset_maintenance_status ON public."AssetMaintenance" (status, scheduled_date);
CREATE INDEX IF NOT EXISTS idx_work_order_status ON public."MaintenanceWorkOrder" (status, priority);
CREATE INDEX IF NOT EXISTS idx_asset_verification_cycle ON public."AssetVerification" (audit_cycle, status);
CREATE INDEX IF NOT EXISTS idx_asset_disposal_date ON public."AssetDisposal" (disposal_date);
CREATE INDEX IF NOT EXISTS idx_asset_documents_tag ON public."AssetDocuments" (asset_tag, document_type);
CREATE INDEX IF NOT EXISTS idx_asset_insurance_expiry ON public."AssetInsurance" (expiry_date, status);
CREATE INDEX IF NOT EXISTS idx_asset_approval_status ON public."AssetApproval" (status, requested_date);
CREATE INDEX IF NOT EXISTS idx_asset_audit_created ON public."AssetAuditLog" (created_at DESC);

-- Enable Row Level Security (RLS) on all tables
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'AssetCategory', 'AssetLocation', 'AssetMaster', 'AssetAssignment',
    'AssetTransfer', 'AssetAcquisition', 'AssetDepreciation', 'DepreciationSchedule',
    'AssetMaintenance', 'MaintenanceWorkOrder', 'AssetVerification', 'AssetDisposal',
    'AssetDocuments', 'AssetInsurance', 'AssetApproval', 'AssetAuditLog'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format(
      'CREATE POLICY "authenticated_full_access_%s" ON public.%I FOR ALL TO authenticated USING (true) WITH CHECK (true);',
      lower(tbl), tbl
    );
  END LOOP;
END $$;
