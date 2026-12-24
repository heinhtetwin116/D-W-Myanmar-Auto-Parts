import { NextRequest, NextResponse } from "next/server";
import { getFirebaseSession } from "@/lib/firebase/sever-auth";
import { ensureERPNextCustomer } from "@/lib/erpnext/customer";
import { readRegistrationToken } from "@/lib/erpnext/registration-token";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Firebase-authenticated customer sync.
 * The Firebase session cookie is verified on the server; the client cannot
 * choose another user's UID or email.
 */
export async function POST(request: NextRequest) {
  const identity = await getFirebaseSession();

  if (!identity?.uid || !identity.email) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const token =
      body && typeof body.registrationToken === "string"
        ? body.registrationToken
        : "";

    if (!token) {
      return NextResponse.json(
        { error: "Registration details are required." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }

    const profile = readRegistrationToken(token);
    const result = await ensureERPNextCustomer(
      { uid: identity.uid, email: identity.email },
      profile,
    );

    return NextResponse.json(
      { ok: true, ...result },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("ERPNext customer sync failed:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Customer profile setup failed.",
      },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
