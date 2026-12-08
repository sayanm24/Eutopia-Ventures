import type { NextRequest } from "next/server";
import { isMaintenanceOn, saveJoinRequest } from "@/lib/db";
import { sendJoinEmail } from "@/lib/email";
import { firebaseAdminConfigured } from "@/lib/firebase/admin";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { parseJoin } from "@/lib/validate";

/** POST /api/join → someone wants to join the team. Succeeds if it was stored or emailed (ideally both). */
export async function POST(req: NextRequest) {
  if (!rateLimit(`join:${clientIp(req)}`, 5, 10 * 60_000)) {
    return Response.json({ error: "Too many messages. Please try again in a few minutes." }, { status: 429 });
  }
  const body = await req.json().catch(() => null);
  // Honeypot: real people never fill the hidden "website" field. Pretend success.
  if (body && typeof body.website === "string" && body.website.trim()) return Response.json({ ok: true }, { status: 201 });

  const parsed = parseJoin(body);
  if (!parsed.ok) return Response.json({ error: "Please check the form.", fields: parsed.errors }, { status: 422 });
  if (firebaseAdminConfigured && (await isMaintenanceOn())) {
    return Response.json({ error: "The site is in maintenance." }, { status: 503 });
  }

  const [stored, emailed] = await Promise.all([
    firebaseAdminConfigured
      ? saveJoinRequest(parsed.data).then(
          () => true,
          () => false, // already logged by the store
        )
      : false,
    sendJoinEmail(parsed.data).then((r) => r.sent),
  ]);
  if (!stored && !emailed) return Response.json({ error: "The form isn’t available right now." }, { status: 503 });
  return Response.json({ ok: true }, { status: 201 });
}
