import { NextRequest, NextResponse } from "next/server";
import { getModuleById } from "@/lib/asset-modules";
import {
  createTableRecord,
  deleteTableRecord,
  listTableRecords,
  updateTableRecord,
} from "@/lib/server-store";

const INTERNAL_SUBTABLES = new Map<string, { codeField: string; readOnly?: boolean }>([
  ["AssetPurchaseRequest", { codeField: "pr_no" }],
  ["AssetPurchaseOrder", { codeField: "po_no" }],
  ["AssetGoodsReceipt", { codeField: "grn_no" }],
  ["AssetPurchaseInvoice", { codeField: "invoice_no" }],
  ["AssetVendorPayment", { codeField: "payment_no" }],
]);

function resolveTableTarget(table: string) {
  const mod = getModuleById(table);
  if (mod) return { id: mod.id, readOnly: Boolean(mod.readOnly) };
  for (const [k, v] of INTERNAL_SUBTABLES.entries()) {
    if (k.toLowerCase() === table.toLowerCase()) {
      return { id: k, readOnly: Boolean(v.readOnly) };
    }
  }
  return null;
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ table: string }> }
) {
  const { table } = await context.params;
  const target = resolveTableTarget(table);
  if (!target) {
    return NextResponse.json({ error: "Unknown module table" }, { status: 404 });
  }
  const result = await listTableRecords(target.id);
  return NextResponse.json({ module: target.id, ...result });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ table: string }> }
) {
  const { table } = await context.params;
  const target = resolveTableTarget(table);
  if (!target) {
    return NextResponse.json({ error: "Unknown module table" }, { status: 404 });
  }
  if (target.readOnly) {
    return NextResponse.json({ error: "Audit log is read-only" }, { status: 403 });
  }
  const body = await req.json();
  const result = await createTableRecord(target.id, body);
  return NextResponse.json(result, { status: 201 });
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ table: string }> }
) {
  const { table } = await context.params;
  const target = resolveTableTarget(table);
  if (!target) {
    return NextResponse.json({ error: "Unknown module table" }, { status: 404 });
  }
  if (target.readOnly) {
    return NextResponse.json({ error: "Audit log is read-only" }, { status: 403 });
  }
  const body = await req.json();
  const { id, ...payload } = body;
  if (!id) {
    return NextResponse.json({ error: "Record id is required" }, { status: 400 });
  }
  const result = await updateTableRecord(target.id, String(id), payload);
  if (!result.row) {
    return NextResponse.json({ error: "Record not found" }, { status: 404 });
  }
  return NextResponse.json(result);
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ table: string }> }
) {
  const { table } = await context.params;
  const target = resolveTableTarget(table);
  if (!target) {
    return NextResponse.json({ error: "Unknown module table" }, { status: 404 });
  }
  if (target.readOnly) {
    return NextResponse.json({ error: "Audit log is read-only" }, { status: 403 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Query param id is required" }, { status: 400 });
  }
  const result = await deleteTableRecord(target.id, id);
  if (!result.deleted) {
    return NextResponse.json({ error: "Record not found" }, { status: 404 });
  }
  return NextResponse.json(result);
}
