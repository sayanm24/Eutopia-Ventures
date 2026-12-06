import { connection, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getAvailability, saveAvailability, StoreUnavailableError } from "@/lib/db";
import type { Availability } from "@/lib/types";

export async function GET(req: NextRequest) {
  await connection();
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  try {
    return Response.json({ availability: await getAvailability() }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof StoreUnavailableError) return Response.json({ error: e.message }, { status: 503 });
    throw e;
  }
}

/** PUT { availability } → sanitised and saved (bad ranges, dates and non-Meet links are dropped). */
export async function PUT(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  const body = (await req.json().catch(() => null)) as { availability?: Availability } | null;
  if (!body?.availability || typeof body.availability !== "object") return Response.json({ error: "Missing availability." }, { status: 400 });
  try {
    return Response.json({ availability: await saveAvailability(body.availability) });
  } catch (e) {
    if (e instanceof StoreUnavailableError) return Response.json({ error: e.message }, { status: 503 });
    throw e;
  }
}
