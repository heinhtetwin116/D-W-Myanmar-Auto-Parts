import { NextRequest, NextResponse } from "next/server";
import { firebaseAdminAuth } from "@/lib/firebase/admin";
import { FIREBASE_SESSION_COOKIE } from "@/lib/firebase/sever-auth";

export const runtime = "nodejs";
const SESSION_MAX_AGE_MS = 5 * 24 * 60 * 60 * 1000;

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
    const { idToken } = (await request.json()) as { idToken?: string };
    if (!idToken) {
      return NextResponse.json(
        { error: "ID token is required." },
        { status: 400 },
      );
    }

    const decoded = await firebaseAdminAuth().verifyIdToken(idToken, true);
    if (!decoded.email_verified) {
      return NextResponse.json(
        { error: "Email verification is required." },
        { status: 403 },
      );
    }

    const cookie = await firebaseAdminAuth().createSessionCookie(idToken, {
      expiresIn: SESSION_MAX_AGE_MS,
    });
    const response = NextResponse.json({ ok: true });
    response.cookies.set(FIREBASE_SESSION_COOKIE, cookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE_MS / 1000,
    });
    return response;
  } catch (error) {
    console.error("[auth/session] Session creation failed:", error);
    return NextResponse.json(
      { error: "Could not create a secure login session." },
      { status: 401 },
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(FIREBASE_SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
