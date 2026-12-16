-- Migration 005: Asset Disposal Sales Segment with Depreciation Price

ALTER TABLE public."AssetDisposal"
  DROP CONSTRAINT IF EXISTS "AssetDisposal_disposal_method_check";

ALTER TABLE public."AssetDisposal"
  ADD COLUMN IF NOT EXISTS disposal_segment text DEFAULT 'Disposal' CHECK (disposal_segment IN ('Sales', 'Disposal')),
  ADD COLUMN IF NOT EXISTS original_cost_inr numeric(14, 2) DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS depreciation_price_inr numeric(14, 2) DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS buyer_gstin text,
  ADD COLUMN IF NOT EXISTS sale_invoice_no text,
  ADD COLUMN IF NOT EXISTS gst_rate_percent numeric(5, 2) DEFAULT 18.00,
  ADD COLUMN IF NOT EXISTS gst_amount_inr numeric(14, 2) DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS total_sale_invoice_inr numeric(14, 2) DEFAULT 0.00;

ALTER TABLE public."AssetDisposal"
  ADD CONSTRAINT "AssetDisposal_disposal_method_check"
  CHECK (disposal_method IN ('Direct Sale', 'Scrap Sale', 'Auction', 'Buyback', 'Write-Off'));
