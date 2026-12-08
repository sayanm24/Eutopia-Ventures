import { revalidateTag } from "next/cache";
import { connection, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { StoreUnavailableError } from "@/lib/db";
import { VISIBILITY_TAG, getVisibilityRecord, saveVisibility } from "@/lib/visibility";
import { sanitizeVisibility } from "@/lib/visibility-schema";

const unavailable = (e: unknown) => {
  if (e instanceof StoreUnavailableError) return Response.json({ error: e.message }, { status: 503 });
  throw e;
};

export async function GET(req: NextRequest) {
  await connection();
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  try {
    return Response.json(await getVisibilityRecord(), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return unavailable(e);
  }
}

/** PUT { visibility } → validates, saves, and expires the public pages' cached visibility. */
export async function PUT(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  const body = (await req.json().catch(() => null)) as { visibility?: unknown } | null;
  const { value, errors } = sanitizeVisibility(body?.visibility);
  if (Object.keys(errors).length) return Response.json({ error: "Some fields need fixing.", fields: errors }, { status: 422 });
  try {
    const saved = await saveVisibility(value, admin.email);
    revalidateTag(VISIBILITY_TAG, { expire: 0 });
    return Response.json(saved, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return unavailable(e);
  }
}
