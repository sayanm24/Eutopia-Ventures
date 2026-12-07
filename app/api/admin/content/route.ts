import { revalidateTag } from "next/cache";
import { connection, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { sanitizeEditable } from "@/lib/content-schema";
import { CONTENT_TAG, getEditableContent, resetEditableContent, saveEditableContent } from "@/lib/content";
import { StoreUnavailableError } from "@/lib/db";

const unavailable = (e: unknown) => {
  if (e instanceof StoreUnavailableError) return Response.json({ error: e.message }, { status: 503 });
  throw e;
};

export async function GET(req: NextRequest) {
  await connection();
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  try {
    return Response.json(await getEditableContent(), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return unavailable(e);
  }
}

/** PUT { content } → validates, saves, and expires the public pages' cached content. */
export async function PUT(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  const body = (await req.json().catch(() => null)) as { content?: unknown } | null;
  const { value, errors } = sanitizeEditable(body?.content);
  if (Object.keys(errors).length) return Response.json({ error: "Some fields need fixing.", fields: errors }, { status: 422 });
  try {
    const saved = await saveEditableContent(value, admin.email);
    revalidateTag(CONTENT_TAG, { expire: 0 });
    return Response.json(saved);
  } catch (e) {
    return unavailable(e);
  }
}

/** DELETE → drops all edits; the site goes back to the defaults in content/site.ts. */
export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  try {
    await resetEditableContent();
    revalidateTag(CONTENT_TAG, { expire: 0 });
    return Response.json(await getEditableContent());
  } catch (e) {
    return unavailable(e);
  }
}
