import { connection, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getSiteSettings, saveSiteSettings, StoreUnavailableError } from "@/lib/db";

export async function GET(req: NextRequest) {
  await connection();
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  try {
    return Response.json({ settings: await getSiteSettings() }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof StoreUnavailableError) return Response.json({ error: e.message }, { status: 503 });
    throw e;
  }
}

/** PUT { maintenance, maintenanceMessage } → saves and records who changed it. */
export async function PUT(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  const body = (await req.json().catch(() => null)) as { maintenance?: unknown; maintenanceMessage?: unknown } | null;
  if (typeof body?.maintenance !== "boolean") return Response.json({ error: "maintenance must be true or false." }, { status: 400 });
  try {
    const settings = await saveSiteSettings(
      { maintenance: body.maintenance, maintenanceMessage: typeof body.maintenanceMessage === "string" ? body.maintenanceMessage.trim() : null },
      admin.email,
    );
    return Response.json({ settings });
  } catch (e) {
    if (e instanceof StoreUnavailableError) return Response.json({ error: e.message }, { status: 503 });
    throw e;
  }
}
