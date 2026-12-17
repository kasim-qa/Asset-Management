import { NextRequest, NextResponse } from "next/server";
import { listTableRecords } from "@/lib/server-store";
import type { RecordRow } from "@/lib/seed-data";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ empId: string }> }
) {
  const { empId } = await context.params;
  const decodedId = decodeURIComponent(empId).trim();
  const idLower = decodedId.toLowerCase();

  const [
    empRes,
    asnRes,
    astRes,
    trfRes,
    locHistRes,
    mwoRes,
    mntRes,
    verRes,
    aprRes,
    prRes,
    grnRes,
    logRes,
  ] = await Promise.all([
    listTableRecords("EmployeeMaster"),
    listTableRecords("AssetAssignment"),
    listTableRecords("AssetMaster"),
    listTableRecords("AssetTransfer"),
    listTableRecords("AssetLocationHistory"),
    listTableRecords("MaintenanceWorkOrder"),
    listTableRecords("AssetMaintenance"),
    listTableRecords("AssetVerification"),
    listTableRecords("AssetApproval"),
    listTableRecords("AssetPurchaseRequest"),
    listTableRecords("AssetGoodsReceipt"),
    listTableRecords("AssetAuditLog"),
  ]);

  const employee =
    empRes.rows.find(
      (e) => String(e.employee_id ?? "").toLowerCase() === idLower
    ) ?? null;

  const empNameLower = String(employee?.employee_name ?? "").toLowerCase();
  const matchesPerson = (val: unknown) => {
    const s = String(val ?? "").toLowerCase();
    if (!s) return false;
    return (
      s === idLower ||
      s.includes(idLower) ||
      (empNameLower.length > 0 && s.includes(empNameLower))
    );
  };

  const assignments = asnRes.rows.filter(
    (r) =>
      String(r.employee_id ?? "").toLowerCase() === idLower ||
      matchesPerson(r.employee_name)
  );

  const masterAssets = astRes.rows.filter(
    (r) =>
      String(r.employee_id ?? "").toLowerCase() === idLower ||
      matchesPerson(r.employee_name) ||
      matchesPerson(r.custodian) ||
      matchesPerson(r.responsible_person)
  );

  const linkedTagSet = new Set<string>();
  for (const r of assignments) {
    if (r.asset_tag) linkedTagSet.add(String(r.asset_tag).toLowerCase());
  }
  for (const r of masterAssets) {
    if (r.asset_tag) linkedTagSet.add(String(r.asset_tag).toLowerCase());
  }

  const matchesTag = (row: RecordRow) =>
    row.asset_tag
      ? linkedTagSet.has(String(row.asset_tag).toLowerCase())
      : false;

  const transfers = trfRes.rows.filter(
    (r) =>
      matchesTag(r) ||
      String(r.from_location ?? "").toLowerCase() ===
        String(employee?.location_code ?? "").toLowerCase() ||
      String(r.to_location ?? "").toLowerCase() ===
        String(employee?.location_code ?? "").toLowerCase()
  );

  const locationHistory = locHistRes.rows.filter((r) => matchesTag(r));

  const workOrders = mwoRes.rows.filter(
    (r) => matchesPerson(r.assigned_to) || matchesTag(r)
  );

  const maintenance = mntRes.rows.filter((r) => matchesTag(r));

  const verifications = verRes.rows.filter(
    (r) => matchesPerson(r.verified_by) || matchesTag(r)
  );

  const approvals = aprRes.rows.filter(
    (r) =>
      matchesPerson(r.requested_by) ||
      matchesPerson(r.approver_name) ||
      matchesTag(r)
  );

  const purchaseRequests = prRes.rows.filter((r) =>
    matchesPerson(r.requested_by)
  );

  const goodsReceipts = grnRes.rows.filter((r) =>
    matchesPerson(r.received_by)
  );

  const auditLogs = logRes.rows.filter(
    (r) =>
      matchesPerson(r.actor_name) ||
      matchesPerson(r.summary) ||
      matchesPerson(r.record_ref)
  );

  return NextResponse.json({
    employee,
    linkedAssetTags: Array.from(linkedTagSet),
    tabs: {
      assignments,
      masterAssets,
      transfers,
      locationHistory,
      workOrders,
      maintenance,
      verifications,
      approvals,
      purchaseRequests,
      goodsReceipts,
      auditLogs,
    },
  });
}
