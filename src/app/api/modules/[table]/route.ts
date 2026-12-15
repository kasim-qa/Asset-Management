import { NextRequest, NextResponse } from "next/server";
import { getModuleById } from "@/lib/asset-modules";
import {
  createTableRecord,
  deleteTableRecord,
  listTableRecords,
  updateTableRecord,
} from "@/lib/server-store";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ table: string }> }
) {
  const { table } = await context.params;
  const mod = getModuleById(table);
  if (!mod) {
    return NextResponse.json({ error: "Unknown module table" }, { status: 404 });
  }
  const result = await listTableRecords(mod.id);
  return NextResponse.json({ module: mod.id, ...result });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ table: string }> }
) {
  const { table } = await context.params;
  const mod = getModuleById(table);
  if (!mod) {
    return NextResponse.json({ error: "Unknown module table" }, { status: 404 });
  }
  if (mod.readOnly) {
    return NextResponse.json({ error: "Audit log is read-only" }, { status: 403 });
  }
  const body = await req.json();
  const result = await createTableRecord(mod.id, body);
  return NextResponse.json(result, { status: 201 });
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ table: string }> }
) {
  const { table } = await context.params;
  const mod = getModuleById(table);
  if (!mod) {
    return NextResponse.json({ error: "Unknown module table" }, { status: 404 });
  }
  if (mod.readOnly) {
    return NextResponse.json({ error: "Audit log is read-only" }, { status: 403 });
  }
  const body = await req.json();
  const { id, ...payload } = body;
  if (!id) {
    return NextResponse.json({ error: "Record id is required" }, { status: 400 });
  }
  const result = await updateTableRecord(mod.id, String(id), payload);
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
  const mod = getModuleById(table);
  if (!mod) {
    return NextResponse.json({ error: "Unknown module table" }, { status: 404 });
  }
  if (mod.readOnly) {
    return NextResponse.json({ error: "Audit log is read-only" }, { status: 403 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Query param id is required" }, { status: 400 });
  }
  const result = await deleteTableRecord(mod.id, id);
  if (!result.deleted) {
    return NextResponse.json({ error: "Record not found" }, { status: 404 });
  }
  return NextResponse.json(result);
}
