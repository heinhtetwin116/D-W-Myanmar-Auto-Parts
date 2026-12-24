import { NextRequest, NextResponse } from "next/server";
import { firebaseAdminAuth } from "@/lib/firebase/admin";
import { ensureERPNextCustomer } from "@/lib/erpnext/customer";
import { readRegistrationToken } from "@/lib/erpnext/registration-token";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const authorization = request.headers.get("authorization");
    const idToken = authorization?.startsWith("Bearer ")
      ? authorization.slice(7)
      : "";
    if (!idToken)
      return NextResponse.json(
        { error: "Authentication is required." },
        { status: 401 },
      );

    const decoded = await firebaseAdminAuth().verifyIdToken(idToken, true);
    if (!decoded.email || decoded.email_verified !== true) {
      return NextResponse.json(
        {
          error:
            "Please verify your email before creating your customer profile.",
        },
        { status: 403 },
      );
    }

    const body = (await request.json()) as { registrationToken?: string };
    if (!body.registrationToken)
      return NextResponse.json(
        { error: "Registration token is missing." },
        { status: 400 },
      );

    const profile = readRegistrationToken(body.registrationToken);
    const result = await ensureERPNextCustomer(
      { uid: decoded.uid, email: decoded.email },
      profile,
    );
    return NextResponse.json(
      { ok: true, ...result },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Firebase-to-ERPNext customer registration failed:", error);
    const message =
      error instanceof Error ? error.message : "Customer registration failed.";
    return NextResponse.json(
      { error: message },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
}
