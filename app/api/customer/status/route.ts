import { NextRequest, NextResponse } from "next/server";
import { firebaseAdminAuth } from "@/lib/firebase/admin";
import { findERPNextCustomerByFirebaseUid } from "@/lib/erpnext/customer";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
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
    const customer = await findERPNextCustomerByFirebaseUid(decoded.uid);
    return NextResponse.json(
      { hasCustomer: Boolean(customer), customerId: customer?.name ?? null },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Could not verify customer account." },
      { status: 401 },
    );
  }
}
