import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { ASSET_MODULES } from "./asset-modules";
import { INITIAL_SEED_DATA, RecordRow } from "./seed-data";
import { getSupabaseClient } from "./supabase";

const LOCAL_STORE_DIR = path.join(process.cwd(), ".local-data");
const LOCAL_STORE_FILE = path.join(LOCAL_STORE_DIR, "store.json");

function readLocalStore(): Record<string, RecordRow[]> {
  try {
    if (!fs.existsSync(LOCAL_STORE_FILE)) {
      fs.mkdirSync(LOCAL_STORE_DIR, { recursive: true });
      fs.writeFileSync(LOCAL_STORE_FILE, JSON.stringify(INITIAL_SEED_DATA, null, 2), "utf8");
      return structuredClone(INITIAL_SEED_DATA);
    }
    const raw = fs.readFileSync(LOCAL_STORE_FILE, "utf8");
    const parsed = JSON.parse(raw) as Record<string, RecordRow[]>;
    let updated = false;
    for (const [key, seedRows] of Object.entries(INITIAL_SEED_DATA)) {
      if (!parsed[key] || parsed[key].length === 0) {
        parsed[key] = structuredClone(seedRows);
        updated = true;
      }
    }
    // Backfill newly added fields onto existing seeded IDs
    for (const tbl of [
      "AssetMaster",
      "AssetCategory",
      "AssetDepreciation",
      "DepreciationSchedule",
      "AssetAcquisition",
      "AssetDisposal",
    ]) {
      if (Array.isArray(parsed[tbl]) && Array.isArray(INITIAL_SEED_DATA[tbl])) {
        parsed[tbl] = parsed[tbl].map((row) => {
          const seedMatch = INITIAL_SEED_DATA[tbl].find(
            (s) => s.id === row.id || s.asset_tag === row.asset_tag
          );
          if (!seedMatch) return row;
          return { ...seedMatch, ...row };
        });
      }
    }
    // Also append new seeded rows (like Intangible categories/assets & EmployeeMaster) if missing by id
    for (const tbl of ["AssetCategory", "AssetMaster", "AssetDepreciation", "DepreciationSchedule", "EmployeeMaster"]) {
      if (Array.isArray(parsed[tbl]) && Array.isArray(INITIAL_SEED_DATA[tbl])) {
        const existingIds = new Set(parsed[tbl].map((r) => String(r.id)));
        for (const seedRow of INITIAL_SEED_DATA[tbl]) {
          if (!existingIds.has(String(seedRow.id))) {
            parsed[tbl].push(structuredClone(seedRow));
            updated = true;
          }
        }
      }
    }
    if (updated) {
      fs.writeFileSync(LOCAL_STORE_FILE, JSON.stringify(parsed, null, 2), "utf8");
    }
    return parsed;
  } catch {
    return structuredClone(INITIAL_SEED_DATA);
  }
}

function writeLocalStore(data: Record<string, RecordRow[]>) {
  fs.mkdirSync(LOCAL_STORE_DIR, { recursive: true });
  fs.writeFileSync(LOCAL_STORE_FILE, JSON.stringify(data, null, 2), "utf8");
}

function appendLocalAuditLog(
  store: Record<string, RecordRow[]>,
  tableName: string,
  recordRef: string,
  action: "CREATE" | "UPDATE" | "DELETE" | "APPROVE",
  summary: string
) {
  const logs = store.AssetAuditLog ?? [];
  const nextNum = 9001 + logs.length;
  const now = new Date().toISOString().replace("T", " ").slice(0, 19);
  logs.unshift({
    id: `alog-${crypto.randomUUID().slice(0, 8)}`,
    log_no: `LOG-${nextNum}`,
    table_name: tableName,
    record_ref: recordRef,
    action,
    actor_name: "Admin User",
    summary,
    created_at: now,
  });
  store.AssetAuditLog = logs;
}

export async function listTableRecords(tableName: string): Promise<{
  rows: RecordRow[];
  source: "supabase" | "local";
}> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from(tableName)
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && data) {
      return { rows: data as RecordRow[], source: "supabase" };
    }
  }
  const store = readLocalStore();
  return { rows: store[tableName] ?? [], source: "local" };
}

export async function createTableRecord(
  tableName: string,
  payload: RecordRow
): Promise<{ row: RecordRow; source: "supabase" | "local" }> {
  const mod = ASSET_MODULES.find((m) => m.id === tableName);
  const supabase = getSupabaseClient();

  if (supabase) {
    const { data, error } = await supabase.from(tableName).insert(payload).select().single();
    if (!error && data) {
      const refVal = String(data[mod?.codeField ?? "id"] ?? data.id);
      await supabase.from("AssetAuditLog").insert({
        log_no: `LOG-${Date.now().toString().slice(-6)}`,
        table_name: tableName,
        record_ref: refVal,
        action: "CREATE",
        actor_name: "Admin User",
        summary: `Created record ${refVal} in ${tableName}`,
      });
      return { row: data as RecordRow, source: "supabase" };
    }
  }

  const store = readLocalStore();
  const list = store[tableName] ?? [];
  const row: RecordRow = {
    id: `${tableName.toLowerCase().slice(0, 4)}-${crypto.randomUUID().slice(0, 8)}`,
    ...payload,
  };
  list.unshift(row);
  store[tableName] = list;

  const refVal = String(row[mod?.codeField ?? "id"] ?? row.id);
  if (tableName !== "AssetAuditLog") {
    appendLocalAuditLog(store, tableName, refVal, "CREATE", `Created ${refVal} in ${tableName}`);
  }
  writeLocalStore(store);
  return { row, source: "local" };
}

export async function updateTableRecord(
  tableName: string,
  id: string,
  payload: RecordRow
): Promise<{ row: RecordRow | null; source: "supabase" | "local" }> {
  const mod = ASSET_MODULES.find((m) => m.id === tableName);
  const supabase = getSupabaseClient();

  if (supabase) {
    const { data, error } = await supabase
      .from(tableName)
      .update(payload)
      .eq("id", id)
      .select()
      .single();
    if (!error && data) {
      const refVal = String(data[mod?.codeField ?? "id"] ?? id);
      await supabase.from("AssetAuditLog").insert({
        log_no: `LOG-${Date.now().toString().slice(-6)}`,
        table_name: tableName,
        record_ref: refVal,
        action: "UPDATE",
        actor_name: "Admin User",
        summary: `Updated record ${refVal} in ${tableName}`,
      });
      return { row: data as RecordRow, source: "supabase" };
    }
  }

  const store = readLocalStore();
  const list = store[tableName] ?? [];
  const idx = list.findIndex((r) => String(r.id) === id);
  if (idx === -1) return { row: null, source: "local" };
  list[idx] = { ...list[idx], ...payload, id };
  store[tableName] = list;

  const refVal = String(list[idx][mod?.codeField ?? "id"] ?? id);
  if (tableName !== "AssetAuditLog") {
    appendLocalAuditLog(store, tableName, refVal, "UPDATE", `Updated ${refVal} in ${tableName}`);
  }
  writeLocalStore(store);
  return { row: list[idx], source: "local" };
}

export async function deleteTableRecord(
  tableName: string,
  id: string
): Promise<{ deleted: boolean; source: "supabase" | "local" }> {
  const mod = ASSET_MODULES.find((m) => m.id === tableName);
  const supabase = getSupabaseClient();

  if (supabase) {
    const { error } = await supabase.from(tableName).delete().eq("id", id);
    if (!error) {
      await supabase.from("AssetAuditLog").insert({
        log_no: `LOG-${Date.now().toString().slice(-6)}`,
        table_name: tableName,
        record_ref: id,
        action: "DELETE",
        actor_name: "Admin User",
        summary: `Deleted record ${id} from ${tableName}`,
      });
      return { deleted: true, source: "supabase" };
    }
  }

  const store = readLocalStore();
  const list = store[tableName] ?? [];
  const existing = list.find((r) => String(r.id) === id);
  if (!existing) return { deleted: false, source: "local" };
  store[tableName] = list.filter((r) => String(r.id) !== id);

  const refVal = String(existing[mod?.codeField ?? "id"] ?? id);
  if (tableName !== "AssetAuditLog") {
    appendLocalAuditLog(store, tableName, refVal, "DELETE", `Deleted ${refVal} from ${tableName}`);
  }
  writeLocalStore(store);
  return { deleted: true, source: "local" };
}

export async function getDashboardSummary() {
  const store = readLocalStore();
  const supabase = getSupabaseClient();

  const metrics: Record<string, { count: number; totalAmount: number }> = {};

  for (const mod of ASSET_MODULES) {
    let rows = store[mod.id] ?? [];
    if (supabase) {
      const { data, error } = await supabase.from(mod.id).select("*");
      if (!error && data) {
        rows = data as RecordRow[];
      }
    }
    const totalAmount =
      mod.metricMode === "currency" && mod.metricField
        ? rows.reduce((sum, r) => sum + Number(r[mod.metricField!] ?? 0), 0)
        : 0;
    metrics[mod.id] = { count: rows.length, totalAmount };
  }

  return {
    source: supabase ? "supabase" : "local",
    metrics,
  };
}
