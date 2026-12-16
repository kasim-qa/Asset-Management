-- Migration 004: Enterprise Asset Acquisition (Recognition, Registration, Capitalization, Valuation)
-- & Connected Procurement Pipeline (PR -> PO -> GRN -> Purchase Invoice -> Vendor Payment)

ALTER TABLE public."AssetAcquisition"
  ADD COLUMN IF NOT EXISTS pr_no text,
  ADD COLUMN IF NOT EXISTS grn_no text,
  ADD COLUMN IF NOT EXISTS payment_no text,
  ADD COLUMN IF NOT EXISTS recognition_status text DEFAULT 'Recognized',
  ADD COLUMN IF NOT EXISTS recognition_standard text DEFAULT 'Ind AS 16 / AS 10',
  ADD COLUMN IF NOT EXISTS recognition_date date,
  ADD COLUMN IF NOT EXISTS registration_status text DEFAULT 'Registered',
  ADD COLUMN IF NOT EXISTS asset_category text DEFAULT 'CAT-MCH',
  ADD COLUMN IF NOT EXISTS location_code text DEFAULT 'LOC-PUN-01',
  ADD COLUMN IF NOT EXISTS freight_install_inr numeric(14, 2) DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS itc_gst_credit_inr numeric(14, 2) DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS put_to_use_date date,
  ADD COLUMN IF NOT EXISTS valuation_method text DEFAULT 'Historical Cost',
  ADD COLUMN IF NOT EXISTS fair_market_value_inr numeric(14, 2) DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS salvage_value_inr numeric(14, 2) DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS impairment_loss_inr numeric(14, 2) DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS valuer_name text,
  ADD COLUMN IF NOT EXISTS valuation_date date;

CREATE TABLE IF NOT EXISTS public."AssetPurchaseRequest" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pr_no text NOT NULL UNIQUE,
  acquisition_no text,
  requested_by text NOT NULL,
  department text NOT NULL,
  asset_description text NOT NULL,
  category_code text NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  estimated_cost_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  justification text,
  priority text NOT NULL DEFAULT 'High' CHECK (priority IN ('Critical', 'High', 'Medium', 'Low')),
  pr_date date NOT NULL,
  status text NOT NULL DEFAULT 'Approved' CHECK (status IN ('Draft', 'Pending Approval', 'Approved', 'Converted to PO', 'Rejected')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public."AssetPurchaseOrder" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  po_no text NOT NULL UNIQUE,
  pr_no text,
  acquisition_no text,
  vendor_name text NOT NULL,
  vendor_gstin text,
  delivery_location text NOT NULL,
  po_date date NOT NULL,
  expected_delivery_date date NOT NULL,
  po_amount_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  status text NOT NULL DEFAULT 'Issued' CHECK (status IN ('Draft', 'Issued', 'Partially Received', 'Received', 'Closed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public."AssetGoodsReceipt" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grn_no text NOT NULL UNIQUE,
  po_no text NOT NULL,
  acquisition_no text,
  received_date date NOT NULL,
  received_by text NOT NULL,
  warehouse_location text NOT NULL,
  quantity_received integer NOT NULL DEFAULT 1,
  serial_batch_no text,
  condition_check text NOT NULL DEFAULT 'Passed QC' CHECK (condition_check IN ('Passed QC', 'Minor Defect', 'Rejected')),
  status text NOT NULL DEFAULT 'Verified' CHECK (status IN ('Pending QC', 'Verified', 'Invoiced')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public."AssetPurchaseInvoice" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_no text NOT NULL UNIQUE,
  grn_no text NOT NULL,
  po_no text NOT NULL,
  acquisition_no text,
  vendor_name text NOT NULL,
  vendor_gstin text,
  invoice_date date NOT NULL,
  base_amount_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  gst_rate_percent numeric(5, 2) NOT NULL DEFAULT 18.00,
  gst_amount_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  itc_eligible text NOT NULL DEFAULT 'Yes' CHECK (itc_eligible IN ('Yes', 'No', 'Partial')),
  total_invoice_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  status text NOT NULL DEFAULT 'Posted' CHECK (status IN ('Draft', 'Verified', 'Posted', 'Paid')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public."AssetVendorPayment" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_no text NOT NULL UNIQUE,
  invoice_no text NOT NULL,
  acquisition_no text,
  vendor_name text NOT NULL,
  payment_date date NOT NULL,
  payment_mode text NOT NULL DEFAULT 'NEFT' CHECK (payment_mode IN ('NEFT', 'RTGS', 'Cheque', 'Letter of Credit', 'UPI Corporate')),
  utr_reference text,
  gross_amount_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  tds_deducted_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  net_paid_inr numeric(14, 2) NOT NULL DEFAULT 0.00,
  status text NOT NULL DEFAULT 'Paid' CHECK (status IN ('Scheduled', 'Processing', 'Paid', 'On Hold')),
  created_at timestamptz NOT NULL DEFAULT now()
);

DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'AssetPurchaseRequest', 'AssetPurchaseOrder', 'AssetGoodsReceipt',
    'AssetPurchaseInvoice', 'AssetVendorPayment'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format(
      'CREATE POLICY "authenticated_full_access_%s" ON public.%I FOR ALL TO authenticated USING (true) WITH CHECK (true);',
      lower(tbl), tbl
    );
  END LOOP;
END $$;
