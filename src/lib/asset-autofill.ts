import type { RecordRow } from "@/lib/seed-data";

export function buildAutoFillFromAsset360(
  moduleId: string,
  assetMaster: RecordRow,
  connected: Record<string, RecordRow[]>
): Record<string, string> {
  const am = (connected.AssetMaster?.[0] ?? assetMaster ?? {}) as RecordRow;
  const fin = (connected.AssetFinancial?.[0] ?? {}) as RecordRow;
  const acc = (connected.AssetAccounting?.[0] ?? {}) as RecordRow;
  const loc = (connected.AssetLocationHistory?.[0] ?? {}) as RecordRow;
  const wrn = (connected.AssetWarranty?.[0] ?? {}) as RecordRow;
  const ins = (connected.AssetInsurance?.[0] ?? {}) as RecordRow;
  const mnt = (connected.AssetMaintenance?.[0] ?? {}) as RecordRow;
  const doc = (connected.AssetDocuments?.[0] ?? {}) as RecordRow;

  const out: Record<string, string> = {};
  const setIf = (k: string, v: unknown) => {
    if (v !== undefined && v !== null && String(v).trim() !== "") {
      out[k] = String(v);
    }
  };

  setIf("asset_tag", am.asset_tag);
  setIf("asset_name", am.asset_name);

  switch (moduleId) {
    case "AssetLocationHistory":
      setIf("company", loc.company ?? "NEXORA ASSET ONE PVT LTD");
      setIf("branch", loc.branch ?? acc.branch);
      setIf("building", loc.building);
      setIf("floor", loc.floor);
      setIf("room", loc.room);
      setIf("department", loc.department ?? am.assigned_department);
      setIf("warehouse", loc.warehouse);
      setIf("bin_location", loc.bin_location);
      setIf("gps_coordinates", loc.gps_coordinates);
      break;

    case "AssetAssignment":
      setIf("employee_id", am.employee_id);
      setIf("employee_name", am.employee_name ?? am.custodian);
      setIf("department", am.assigned_department ?? loc.department);
      setIf("assigned_date", am.assigned_date);
      break;

    case "AssetTransfer":
      setIf("from_location", am.location_code);
      break;

    case "AssetFinancial": {
      const cost = Number(fin.purchase_cost_inr ?? am.purchase_value_inr ?? 0);
      const cap = Number(fin.capitalized_cost_inr ?? cost);
      const book = Number(fin.net_book_value_inr ?? am.current_book_value_inr ?? cap);
      const accum = Number(fin.accumulated_depreciation_inr ?? Math.max(0, cap - book));
      const salvage = Number(fin.salvage_value_inr ?? Math.round(cap * 0.05));
      setIf("purchase_cost_inr", cost);
      setIf("capitalized_cost_inr", cap);
      setIf("additional_cost_inr", fin.additional_cost_inr ?? 0);
      setIf("salvage_value_inr", salvage);
      setIf("useful_life_years", fin.useful_life_years ?? 15);
      setIf("depreciation_area", fin.depreciation_area ?? "Companies Act (Book)");
      setIf("depreciation_method", fin.depreciation_method ?? "WDV");
      setIf("accumulated_depreciation_inr", accum);
      setIf("net_book_value_inr", book);
      setIf("dep_start_date", fin.dep_start_date ?? am.capitalization_date);
      setIf("frequency", fin.frequency ?? "Monthly");
      setIf("convention", fin.convention ?? "Pro-Rata Daily");
      setIf("fiscal_year", fin.fiscal_year ?? "FY 2026-27");
      break;
    }

    case "AssetAccounting":
      setIf("asset_gl_account", acc.asset_gl_account);
      setIf("accumulated_dep_account", acc.accumulated_dep_account);
      setIf("depreciation_expense_account", acc.depreciation_expense_account);
      setIf("disposal_account", acc.disposal_account);
      setIf("cost_center", acc.cost_center);
      setIf("profit_center", acc.profit_center);
      setIf("branch", acc.branch ?? loc.branch);
      break;

    case "AssetWarranty":
      setIf("warranty_provider", wrn.warranty_provider ?? am.manufacturer);
      setIf("warranty_start_date", wrn.warranty_start_date ?? am.capitalization_date);
      setIf("warranty_end_date", wrn.warranty_end_date);
      setIf("warranty_period", wrn.warranty_period ?? "12 Months");
      setIf("warranty_document", wrn.warranty_document);
      setIf("service_contact", wrn.service_contact);
      break;

    case "AssetMaintenance":
      setIf("maintenance_type", mnt.maintenance_type ?? "Preventive");
      setIf("service_interval", mnt.service_interval ?? "Every 90 Days");
      setIf("last_service_date", mnt.last_service_date);
      setIf("scheduled_date", mnt.scheduled_date);
      setIf("technician_vendor", mnt.technician_vendor ?? am.manufacturer);
      setIf("cost_inr", mnt.cost_inr ?? 0);
      break;

    case "MaintenanceWorkOrder":
      setIf("assigned_to", am.custodian ?? am.responsible_person ?? am.employee_name);
      setIf("estimated_cost_inr", mnt.cost_inr ?? 0);
      break;

    case "AssetVerification": {
      setIf("location_code", am.location_code);
      setIf("verified_by", am.custodian ?? "Internal Audit");
      const cond = String(am.asset_condition ?? "Good");
      if (["Good", "Needs Repair", "Damaged", "Missing"].includes(cond)) {
        setIf("physical_condition", cond);
      } else {
        setIf("physical_condition", "Good");
      }
      break;
    }

    case "AssetDocuments":
      setIf("document_title", doc.document_title ?? `${am.asset_name} Document`);
      setIf("file_ref", doc.file_ref);
      break;

    case "AssetInsurance":
      setIf("insurer_name", ins.insurer_name);
      setIf("coverage_type", ins.coverage_type ?? "Machinery Breakdown & Fire");
      setIf("sum_insured_inr", ins.sum_insured_inr ?? am.purchase_value_inr);
      setIf("premium_inr", ins.premium_inr ?? 0);
      setIf("start_date", ins.start_date);
      setIf("expiry_date", ins.expiry_date);
      setIf("insurance_documents", ins.insurance_documents);
      break;

    case "AssetApproval":
      setIf("requested_by", am.custodian ?? am.employee_name ?? "Admin User");
      setIf("approver_name", am.responsible_person ?? am.approved_by ?? "Plant Head");
      setIf("amount_inr", am.purchase_value_inr ?? 0);
      break;
  }

  return out;
}
