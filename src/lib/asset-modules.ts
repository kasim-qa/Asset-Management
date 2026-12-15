export type ModuleGroup =
  | "Core Registry"
  | "Lifecycle & Finance"
  | "Maintenance & Audit"
  | "Compliance & Governance";

export type FieldType = "text" | "number" | "currency" | "date" | "select";

export interface ModuleField {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: string[];
  placeholder?: string;
  showInTable?: boolean;
}

export interface AssetModuleConfig {
  id: string; // Exact table name
  purpose: string;
  group: ModuleGroup;
  iconName:
    | "Boxes"
    | "Tags"
    | "MapPin"
    | "UserCheck"
    | "ArrowLeftRight"
    | "ShoppingBag"
    | "TrendingDown"
    | "CalendarClock"
    | "Wrench"
    | "ClipboardList"
    | "ScanCheck"
    | "ArchiveX"
    | "FileText"
    | "ShieldCheck"
    | "CheckCircle2"
    | "History";
  tintBg: string;
  tintText: string;
  accentHex: string;
  metricMode: "count" | "currency";
  metricField?: string;
  metricLabel: string;
  subLabel: string;
  readOnly?: boolean;
  codePrefix: string;
  codeField: string;
  fields: ModuleField[];
}

export const ASSET_MODULES: AssetModuleConfig[] = [
  {
    id: "AssetMaster",
    purpose: "Main asset information",
    group: "Core Registry",
    iconName: "Boxes",
    tintBg: "bg-rose-100",
    tintText: "text-rose-800",
    accentHex: "#9f1239",
    metricMode: "currency",
    metricField: "current_book_value_inr",
    metricLabel: "Book Value",
    subLabel: "Active industrial assets",
    codePrefix: "AST",
    codeField: "asset_tag",
    fields: [
      { key: "asset_tag", label: "Asset Tag", type: "text", required: true, placeholder: "AST-PUN-001", showInTable: true },
      { key: "asset_name", label: "Asset Name", type: "text", required: true, placeholder: "CNC Vertical Machining Center", showInTable: true },
      { key: "category_code", label: "Category", type: "text", required: true, placeholder: "CAT-MCH", showInTable: true },
      { key: "location_code", label: "Location", type: "text", required: true, placeholder: "LOC-PUN-01", showInTable: true },
      { key: "serial_number", label: "Serial No.", type: "text", placeholder: "SN-2026-8841" },
      { key: "manufacturer", label: "Manufacturer", type: "text", placeholder: "Bharat Fritz Werner (BFW)" },
      { key: "purchase_value_inr", label: "Purchase Value (₹)", type: "currency", required: true, showInTable: true },
      { key: "current_book_value_inr", label: "Book Value (₹)", type: "currency", required: true, showInTable: true },
      { key: "capitalization_date", label: "Capitalization Date", type: "date", required: true },
      { key: "status", label: "Status", type: "select", options: ["Active", "In Maintenance", "Idle", "Disposed"], required: true, showInTable: true },
    ],
  },
  {
    id: "AssetCategory",
    purpose: "Asset classification",
    group: "Core Registry",
    iconName: "Tags",
    tintBg: "bg-amber-100",
    tintText: "text-amber-700",
    accentHex: "#b45309",
    metricMode: "count",
    metricLabel: "Categories",
    subLabel: "HSN & Companies Act classes",
    codePrefix: "CAT",
    codeField: "category_code",
    fields: [
      { key: "category_code", label: "Category Code", type: "text", required: true, placeholder: "CAT-MCH", showInTable: true },
      { key: "category_name", label: "Category Name", type: "text", required: true, placeholder: "Plant & Heavy Machinery", showInTable: true },
      { key: "hsn_sac_code", label: "HSN / SAC Code", type: "text", required: true, placeholder: "8457", showInTable: true },
      { key: "depreciation_method", label: "Dep. Method", type: "select", options: ["SLM", "WDV"], required: true, showInTable: true },
      { key: "companies_act_rate", label: "Companies Act %", type: "number", required: true, showInTable: true },
      { key: "income_tax_rate", label: "IT Act Rate %", type: "number", required: true, showInTable: true },
      { key: "useful_life_years", label: "Useful Life (Yrs)", type: "number", required: true },
      { key: "status", label: "Status", type: "select", options: ["Active", "Inactive"], required: true, showInTable: true },
    ],
  },
  {
    id: "AssetLocation",
    purpose: "Asset locations",
    group: "Core Registry",
    iconName: "MapPin",
    tintBg: "bg-sky-100",
    tintText: "text-sky-700",
    accentHex: "#0369a1",
    metricMode: "count",
    metricLabel: "Locations",
    subLabel: "Plants, bays & warehouses",
    codePrefix: "LOC",
    codeField: "location_code",
    fields: [
      { key: "location_code", label: "Location Code", type: "text", required: true, placeholder: "LOC-PUN-01", showInTable: true },
      { key: "plant_name", label: "Plant / Unit Name", type: "text", required: true, placeholder: "Chakan Manufacturing Unit I", showInTable: true },
      { key: "city", label: "City", type: "text", required: true, placeholder: "Pune", showInTable: true },
      { key: "state", label: "State", type: "text", required: true, placeholder: "Maharashtra", showInTable: true },
      { key: "gstin", label: "Plant GSTIN", type: "text", placeholder: "27AABCT1234F1Z5" },
      { key: "building_bay", label: "Building / Bay", type: "text", required: true, placeholder: "Shop Floor Bay A", showInTable: true },
      { key: "custodian_name", label: "Custodian", type: "text", required: true, placeholder: "Rajesh Kulkarni", showInTable: true },
      { key: "status", label: "Status", type: "select", options: ["Operational", "Under Maintenance", "Closed"], required: true, showInTable: true },
    ],
  },
  {
    id: "AssetAssignment",
    purpose: "Employee assignment",
    group: "Core Registry",
    iconName: "UserCheck",
    tintBg: "bg-emerald-100",
    tintText: "text-emerald-700",
    accentHex: "#047857",
    metricMode: "count",
    metricLabel: "Assignments",
    subLabel: "Custody by employee & dept",
    codePrefix: "ASN",
    codeField: "assignment_no",
    fields: [
      { key: "assignment_no", label: "Assignment No.", type: "text", required: true, showInTable: true },
      { key: "asset_tag", label: "Asset Tag", type: "text", required: true, showInTable: true },
      { key: "asset_name", label: "Asset Name", type: "text", required: true, showInTable: true },
      { key: "employee_id", label: "Employee ID", type: "text", required: true, showInTable: true },
      { key: "employee_name", label: "Employee Name", type: "text", required: true, showInTable: true },
      { key: "department", label: "Department", type: "text", required: true, showInTable: true },
      { key: "assigned_date", label: "Assigned Date", type: "date", required: true },
      { key: "status", label: "Status", type: "select", options: ["Assigned", "Returned", "Overdue"], required: true, showInTable: true },
    ],
  },
  {
    id: "AssetTransfer",
    purpose: "Asset transfer history",
    group: "Core Registry",
    iconName: "ArrowLeftRight",
    tintBg: "bg-indigo-100",
    tintText: "text-indigo-700",
    accentHex: "#4338ca",
    metricMode: "count",
    metricLabel: "Transfers",
    subLabel: "Inter-plant & bay movements",
    codePrefix: "TRF",
    codeField: "transfer_no",
    fields: [
      { key: "transfer_no", label: "Transfer No.", type: "text", required: true, showInTable: true },
      { key: "asset_tag", label: "Asset Tag", type: "text", required: true, showInTable: true },
      { key: "asset_name", label: "Asset Name", type: "text", required: true, showInTable: true },
      { key: "from_location", label: "From Location", type: "text", required: true, showInTable: true },
      { key: "to_location", label: "To Location", type: "text", required: true, showInTable: true },
      { key: "transfer_date", label: "Transfer Date", type: "date", required: true, showInTable: true },
      { key: "eway_bill_no", label: "E-Way Bill No.", type: "text", placeholder: "EWB-2710094512" },
      { key: "reason", label: "Reason", type: "text", required: true },
      { key: "status", label: "Status", type: "select", options: ["Pending", "In Transit", "Completed"], required: true, showInTable: true },
    ],
  },
  {
    id: "AssetAcquisition",
    purpose: "Purchase and capitalization",
    group: "Lifecycle & Finance",
    iconName: "ShoppingBag",
    tintBg: "bg-teal-100",
    tintText: "text-teal-700",
    accentHex: "#0f766e",
    metricMode: "currency",
    metricField: "capitalized_cost_inr",
    metricLabel: "Capitalized Value",
    subLabel: "POs, GST & capitalization",
    codePrefix: "ACQ",
    codeField: "acquisition_no",
    fields: [
      { key: "acquisition_no", label: "Acquisition No.", type: "text", required: true, showInTable: true },
      { key: "asset_tag", label: "Asset Tag", type: "text", required: true, showInTable: true },
      { key: "asset_name", label: "Asset Name", type: "text", required: true, showInTable: true },
      { key: "vendor_name", label: "Vendor Name", type: "text", required: true, showInTable: true },
      { key: "vendor_gstin", label: "Vendor GSTIN", type: "text", placeholder: "27AAACA1234A1Z9" },
      { key: "po_number", label: "PO Number", type: "text", required: true },
      { key: "invoice_number", label: "Invoice No.", type: "text", required: true, showInTable: true },
      { key: "base_cost_inr", label: "Base Cost (₹)", type: "currency", required: true },
      { key: "gst_amount_inr", label: "GST Amount (₹)", type: "currency", required: true },
      { key: "capitalized_cost_inr", label: "Capitalized Cost (₹)", type: "currency", required: true, showInTable: true },
      { key: "acquisition_date", label: "Acquisition Date", type: "date", required: true },
      { key: "status", label: "Status", type: "select", options: ["Draft", "Pending Capitalization", "Capitalized"], required: true, showInTable: true },
    ],
  },
  {
    id: "AssetDepreciation",
    purpose: "Depreciation transactions",
    group: "Lifecycle & Finance",
    iconName: "TrendingDown",
    tintBg: "bg-orange-100",
    tintText: "text-orange-700",
    accentHex: "#c2410c",
    metricMode: "currency",
    metricField: "depreciation_amount_inr",
    metricLabel: "Posted Depreciation",
    subLabel: "FY 2026-27 posted entries",
    codePrefix: "DEP",
    codeField: "depreciation_no",
    fields: [
      { key: "depreciation_no", label: "Dep. Txn No.", type: "text", required: true, showInTable: true },
      { key: "asset_tag", label: "Asset Tag", type: "text", required: true, showInTable: true },
      { key: "asset_name", label: "Asset Name", type: "text", required: true, showInTable: true },
      { key: "fiscal_year", label: "Fiscal Year", type: "text", required: true, placeholder: "FY 2026-27", showInTable: true },
      { key: "period_month", label: "Period", type: "text", required: true, placeholder: "Dec 2026", showInTable: true },
      { key: "method", label: "Method", type: "select", options: ["SLM", "WDV"], required: true, showInTable: true },
      { key: "opening_wdv_inr", label: "Opening WDV (₹)", type: "currency", required: true },
      { key: "depreciation_amount_inr", label: "Depreciation (₹)", type: "currency", required: true, showInTable: true },
      { key: "closing_wdv_inr", label: "Closing WDV (₹)", type: "currency", required: true, showInTable: true },
      { key: "status", label: "Status", type: "select", options: ["Calculated", "Posted", "Reversed"], required: true, showInTable: true },
    ],
  },
  {
    id: "DepreciationSchedule",
    purpose: "Future depreciation schedule",
    group: "Lifecycle & Finance",
    iconName: "CalendarClock",
    tintBg: "bg-purple-100",
    tintText: "text-purple-700",
    accentHex: "#7e22ce",
    metricMode: "currency",
    metricField: "projected_depreciation_inr",
    metricLabel: "Projected Dep.",
    subLabel: "Upcoming FY forecasts",
    codePrefix: "DSC",
    codeField: "schedule_no",
    fields: [
      { key: "schedule_no", label: "Schedule No.", type: "text", required: true, showInTable: true },
      { key: "asset_tag", label: "Asset Tag", type: "text", required: true, showInTable: true },
      { key: "asset_name", label: "Asset Name", type: "text", required: true, showInTable: true },
      { key: "fiscal_year", label: "Fiscal Year", type: "text", required: true, showInTable: true },
      { key: "method", label: "Method", type: "select", options: ["SLM", "WDV"], required: true, showInTable: true },
      { key: "rate_percent", label: "Rate %", type: "number", required: true, showInTable: true },
      { key: "projected_opening_inr", label: "Proj. Opening (₹)", type: "currency", required: true },
      { key: "projected_depreciation_inr", label: "Proj. Dep. (₹)", type: "currency", required: true, showInTable: true },
      { key: "projected_closing_inr", label: "Proj. Closing (₹)", type: "currency", required: true },
      { key: "status", label: "Status", type: "select", options: ["Scheduled", "Executed", "Revised"], required: true, showInTable: true },
    ],
  },
  {
    id: "AssetMaintenance",
    purpose: "Maintenance records",
    group: "Maintenance & Audit",
    iconName: "Wrench",
    tintBg: "bg-blue-100",
    tintText: "text-blue-700",
    accentHex: "#1d4ed8",
    metricMode: "currency",
    metricField: "cost_inr",
    metricLabel: "Maintenance Spend",
    subLabel: "Preventive, AMC & calibration",
    codePrefix: "MNT",
    codeField: "maintenance_no",
    fields: [
      { key: "maintenance_no", label: "Maint. No.", type: "text", required: true, showInTable: true },
      { key: "asset_tag", label: "Asset Tag", type: "text", required: true, showInTable: true },
      { key: "asset_name", label: "Asset Name", type: "text", required: true, showInTable: true },
      { key: "maintenance_type", label: "Type", type: "select", options: ["Preventive", "Breakdown", "Calibration", "AMC Visit"], required: true, showInTable: true },
      { key: "scheduled_date", label: "Scheduled Date", type: "date", required: true, showInTable: true },
      { key: "technician_vendor", label: "Technician / Vendor", type: "text", required: true, showInTable: true },
      { key: "cost_inr", label: "Cost (₹)", type: "currency", required: true, showInTable: true },
      { key: "status", label: "Status", type: "select", options: ["Scheduled", "In Progress", "Completed", "Overdue"], required: true, showInTable: true },
    ],
  },
  {
    id: "MaintenanceWorkOrder",
    purpose: "Repair work orders",
    group: "Maintenance & Audit",
    iconName: "ClipboardList",
    tintBg: "bg-red-100",
    tintText: "text-red-700",
    accentHex: "#b91c1c",
    metricMode: "count",
    metricLabel: "Work Orders",
    subLabel: "Open & active repair tickets",
    codePrefix: "MWO",
    codeField: "work_order_no",
    fields: [
      { key: "work_order_no", label: "Work Order No.", type: "text", required: true, showInTable: true },
      { key: "asset_tag", label: "Asset Tag", type: "text", required: true, showInTable: true },
      { key: "asset_name", label: "Asset Name", type: "text", required: true, showInTable: true },
      { key: "priority", label: "Priority", type: "select", options: ["Critical", "High", "Medium", "Low"], required: true, showInTable: true },
      { key: "issue_summary", label: "Issue Summary", type: "text", required: true, showInTable: true },
      { key: "assigned_to", label: "Assigned To", type: "text", required: true, showInTable: true },
      { key: "estimated_cost_inr", label: "Est. Cost (₹)", type: "currency", required: true, showInTable: true },
      { key: "target_date", label: "Target Date", type: "date", required: true },
      { key: "status", label: "Status", type: "select", options: ["Open", "In Progress", "Awaiting Spares", "Closed"], required: true, showInTable: true },
    ],
  },
  {
    id: "AssetVerification",
    purpose: "Physical verification",
    group: "Maintenance & Audit",
    iconName: "ScanCheck",
    tintBg: "bg-cyan-100",
    tintText: "text-cyan-700",
    accentHex: "#0e7490",
    metricMode: "count",
    metricLabel: "Verifications",
    subLabel: "QR/barcode floor audit checks",
    codePrefix: "VER",
    codeField: "verification_no",
    fields: [
      { key: "verification_no", label: "Verification No.", type: "text", required: true, showInTable: true },
      { key: "asset_tag", label: "Asset Tag", type: "text", required: true, showInTable: true },
      { key: "asset_name", label: "Asset Name", type: "text", required: true, showInTable: true },
      { key: "location_code", label: "Location", type: "text", required: true, showInTable: true },
      { key: "audit_cycle", label: "Audit Cycle", type: "text", required: true, placeholder: "Q3 FY26-27", showInTable: true },
      { key: "verified_by", label: "Verified By", type: "text", required: true, showInTable: true },
      { key: "verification_date", label: "Audit Date", type: "date", required: true },
      { key: "physical_condition", label: "Condition", type: "select", options: ["Good", "Needs Repair", "Damaged", "Missing"], required: true, showInTable: true },
      { key: "status", label: "Status", type: "select", options: ["Verified", "Discrepancy", "Pending"], required: true, showInTable: true },
    ],
  },
  {
    id: "AssetDisposal",
    purpose: "Disposal transactions",
    group: "Maintenance & Audit",
    iconName: "ArchiveX",
    tintBg: "bg-slate-200",
    tintText: "text-slate-700",
    accentHex: "#475569",
    metricMode: "currency",
    metricField: "sale_proceeds_inr",
    metricLabel: "Disposal Proceeds",
    subLabel: "Scrap, auction & write-offs",
    codePrefix: "DSP",
    codeField: "disposal_no",
    fields: [
      { key: "disposal_no", label: "Disposal No.", type: "text", required: true, showInTable: true },
      { key: "asset_tag", label: "Asset Tag", type: "text", required: true, showInTable: true },
      { key: "asset_name", label: "Asset Name", type: "text", required: true, showInTable: true },
      { key: "disposal_method", label: "Method", type: "select", options: ["Scrap Sale", "Auction", "Buyback", "Write-Off"], required: true, showInTable: true },
      { key: "buyer_name", label: "Buyer / Agency", type: "text", showInTable: true },
      { key: "disposal_date", label: "Disposal Date", type: "date", required: true },
      { key: "book_value_inr", label: "Book Value (₹)", type: "currency", required: true },
      { key: "sale_proceeds_inr", label: "Proceeds (₹)", type: "currency", required: true, showInTable: true },
      { key: "gain_loss_inr", label: "Gain / Loss (₹)", type: "currency", required: true, showInTable: true },
      { key: "status", label: "Status", type: "select", options: ["Pending Approval", "Approved", "Completed"], required: true, showInTable: true },
    ],
  },
  {
    id: "AssetDocuments",
    purpose: "Invoice, warranty and documents",
    group: "Compliance & Governance",
    iconName: "FileText",
    tintBg: "bg-emerald-100",
    tintText: "text-emerald-800",
    accentHex: "#065f46",
    metricMode: "count",
    metricLabel: "Documents",
    subLabel: "GST invoices, warranties & certs",
    codePrefix: "DOC",
    codeField: "document_no",
    fields: [
      { key: "document_no", label: "Document No.", type: "text", required: true, showInTable: true },
      { key: "asset_tag", label: "Asset Tag", type: "text", required: true, showInTable: true },
      { key: "asset_name", label: "Asset Name", type: "text", required: true, showInTable: true },
      { key: "document_type", label: "Doc Type", type: "select", options: ["Tax Invoice", "Warranty Card", "AMC Contract", "Calibration Cert", "Manual"], required: true, showInTable: true },
      { key: "document_title", label: "Title", type: "text", required: true, showInTable: true },
      { key: "issue_date", label: "Issue Date", type: "date", required: true },
      { key: "expiry_date", label: "Expiry Date", type: "date", showInTable: true },
      { key: "file_ref", label: "File Ref", type: "text", required: true, placeholder: "inv_cnc_001.pdf" },
      { key: "status", label: "Status", type: "select", options: ["Valid", "Expiring Soon", "Expired"], required: true, showInTable: true },
    ],
  },
  {
    id: "AssetInsurance",
    purpose: "Insurance information",
    group: "Compliance & Governance",
    iconName: "ShieldCheck",
    tintBg: "bg-lime-100",
    tintText: "text-lime-800",
    accentHex: "#3f6212",
    metricMode: "currency",
    metricField: "sum_insured_inr",
    metricLabel: "Sum Insured",
    subLabel: "Industrial fire & machinery policies",
    codePrefix: "INS",
    codeField: "policy_no",
    fields: [
      { key: "policy_no", label: "Policy No.", type: "text", required: true, showInTable: true },
      { key: "asset_tag", label: "Asset Tag", type: "text", required: true, showInTable: true },
      { key: "asset_name", label: "Asset Name", type: "text", required: true, showInTable: true },
      { key: "insurer_name", label: "Insurer", type: "text", required: true, showInTable: true },
      { key: "coverage_type", label: "Coverage Type", type: "text", required: true, showInTable: true },
      { key: "sum_insured_inr", label: "Sum Insured (₹)", type: "currency", required: true, showInTable: true },
      { key: "premium_inr", label: "Annual Premium (₹)", type: "currency", required: true },
      { key: "start_date", label: "Start Date", type: "date", required: true },
      { key: "expiry_date", label: "Expiry Date", type: "date", required: true, showInTable: true },
      { key: "status", label: "Status", type: "select", options: ["Active", "Renewal Due", "Expired"], required: true, showInTable: true },
    ],
  },
  {
    id: "AssetApproval",
    purpose: "Approval workflow",
    group: "Compliance & Governance",
    iconName: "CheckCircle2",
    tintBg: "bg-yellow-100",
    tintText: "text-yellow-800",
    accentHex: "#a16207",
    metricMode: "count",
    metricLabel: "Approvals",
    subLabel: "CapEx, transfer & disposal sign-offs",
    codePrefix: "APR",
    codeField: "approval_no",
    fields: [
      { key: "approval_no", label: "Approval No.", type: "text", required: true, showInTable: true },
      { key: "request_type", label: "Request Type", type: "select", options: ["Acquisition", "Transfer", "Disposal", "Work Order", "Write-Off"], required: true, showInTable: true },
      { key: "reference_no", label: "Reference No.", type: "text", required: true, showInTable: true },
      { key: "asset_tag", label: "Asset Tag", type: "text", required: true, showInTable: true },
      { key: "requested_by", label: "Requested By", type: "text", required: true, showInTable: true },
      { key: "approver_name", label: "Approver", type: "text", required: true, showInTable: true },
      { key: "amount_inr", label: "Amount (₹)", type: "currency", required: true, showInTable: true },
      { key: "requested_date", label: "Requested Date", type: "date", required: true },
      { key: "status", label: "Status", type: "select", options: ["Pending", "Approved", "Rejected"], required: true, showInTable: true },
    ],
  },
  {
    id: "AssetAuditLog",
    purpose: "Change history",
    group: "Compliance & Governance",
    iconName: "History",
    tintBg: "bg-fuchsia-100",
    tintText: "text-fuchsia-800",
    accentHex: "#86198f",
    metricMode: "count",
    metricLabel: "Audit Events",
    subLabel: "Immutable trail of all changes",
    readOnly: true,
    codePrefix: "LOG",
    codeField: "log_no",
    fields: [
      { key: "log_no", label: "Log No.", type: "text", required: true, showInTable: true },
      { key: "table_name", label: "Table Name", type: "text", required: true, showInTable: true },
      { key: "record_ref", label: "Record Ref", type: "text", required: true, showInTable: true },
      { key: "action", label: "Action", type: "select", options: ["CREATE", "UPDATE", "DELETE", "APPROVE", "LOGIN"], required: true, showInTable: true },
      { key: "actor_name", label: "Actor", type: "text", required: true, showInTable: true },
      { key: "summary", label: "Change Summary", type: "text", required: true, showInTable: true },
      { key: "created_at", label: "Timestamp", type: "text", showInTable: true },
    ],
  },
];

export function getModuleById(id: string): AssetModuleConfig | undefined {
  return ASSET_MODULES.find((m) => m.id.toLowerCase() === id.toLowerCase());
}

export function getModuleDisplayName(id: string): string {
  return id.replace(/([a-z])([A-Z])/g, "$1 $2");
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount || 0);
}
