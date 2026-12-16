import { NextRequest, NextResponse } from "next/server";
import { CONNECTED_ASSET_MASTER_MODULES } from "@/lib/asset-modules";
import { listTableRecords } from "@/lib/server-store";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ tag: string }> }
) {
  const { tag } = await context.params;
  const decodedTag = decodeURIComponent(tag).toLowerCase();

  const connected: Record<string, unknown[]> = {};
  await Promise.all(
    CONNECTED_ASSET_MASTER_MODULES.map(async (modId) => {
      const { rows } = await listTableRecords(modId);
      connected[modId] = rows.filter(
        (r) => String(r.asset_tag ?? "").toLowerCase() === decodedTag
      );
    })
  );

  return NextResponse.json({ asset_tag: tag, connected });
}
