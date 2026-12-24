import { NextRequest, NextResponse } from "next/server";
import {
  createRegistrationToken,
  validateRegistrationProfile,
} from "@/lib/erpnext/registration-token";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  const requestHost = request.headers.get("host");
  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    .trim();

  if (origin) {
    try {
      const originUrl = new URL(origin);
      const requestProtocol =
        forwardedProto ?? new URL(request.url).protocol.replace(":", "");

      if (
        !requestHost ||
        originUrl.host !== requestHost ||
        originUrl.protocol !== `${requestProtocol}:`
      ) {
        return NextResponse.json(
          { error: "Invalid request origin." },
          { status: 403 },
        );
      }
    } catch {
      return NextResponse.json(
        { error: "Invalid request origin." },
        { status: 403 },
      );
    }
  }

  try {
    const profile = validateRegistrationProfile(await request.json());
    return NextResponse.json(
      { token: createRegistrationToken(profile) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Invalid registration details.";
    return NextResponse.json(
      { error: message },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
}
