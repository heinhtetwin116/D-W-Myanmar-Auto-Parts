import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

export type RegistrationProfile = {
  customer_name: string;
  customer_type: "Individual";
  customer_group: "Individual";
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  address_line1: string;
  address_line2: string;
  pincode: string;
  city: string;
  state: string;
  country: string;
};

type TokenPayload = {
  profile: RegistrationProfile;
  expiresAt: number;
  version: 1;
};
const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

function getKey(): Buffer {
  const value = process.env.REGISTRATION_TOKEN_KEY?.trim();
  if (!value || !/^[a-fA-F0-9]{64}$/.test(value)) {
    throw new Error(
      "REGISTRATION_TOKEN_KEY must be a 64-character hex string (32 bytes).",
    );
  }
  return Buffer.from(value, "hex");
}

export function validateRegistrationProfile(
  input: unknown,
): RegistrationProfile {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new Error("Invalid registration data.");
  const data = input as Record<string, unknown>;
  const string = (key: string) =>
    typeof data[key] === "string" ? data[key].trim() : "";
  // Public registration always uses safe ERPNext defaults. Admins can reclassify later.
  const profile: RegistrationProfile = {
    customer_name: string("customer_name"),
    customer_type: "Individual",
    customer_group: "Individual",
    first_name: string("first_name"),
    last_name: string("last_name"),
    email: string("email").toLowerCase(),
    phone: string("phone"),
    address_line1: string("address_line1"),
    address_line2: string("address_line2"),
    pincode: string("pincode"),
    city: string("city"),
    state: string("state"),
    country: string("country"),
  };
  const required = [
    "customer_name",
    "first_name",
    "last_name",
    "email",
    "phone",
    "address_line1",
    "city",
    "country",
  ] as const;
  if (required.some((key) => !profile[key]))
    throw new Error("Please complete all required customer details.");
  if (
    profile.customer_name.length > 140 ||
    profile.email.length > 254 ||
    profile.phone.length > 30
  )
    throw new Error("One or more registration fields are too long.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email))
    throw new Error("Enter a valid email address.");
  return profile;
}

export function createRegistrationToken(profile: RegistrationProfile): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getKey(), iv);
  const payload: TokenPayload = {
    profile,
    expiresAt: Date.now() + TOKEN_TTL_MS,
    version: 1,
  };
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(payload), "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return [iv, tag, encrypted]
    .map((part) => part.toString("base64url"))
    .join(".");
}

export function readRegistrationToken(token: string): RegistrationProfile {
  if (typeof token !== "string" || token.length > 12000)
    throw new Error("Invalid or expired registration link.");
  const [ivText, tagText, encryptedText, extra] = token.split(".");
  if (!ivText || !tagText || !encryptedText || extra)
    throw new Error("Invalid registration token.");
  try {
    const decipher = createDecipheriv(
      "aes-256-gcm",
      getKey(),
      Buffer.from(ivText, "base64url"),
    );
    decipher.setAuthTag(Buffer.from(tagText, "base64url"));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(encryptedText, "base64url")),
      decipher.final(),
    ]).toString("utf8");
    const payload = JSON.parse(decrypted) as TokenPayload;
    if (
      payload.version !== 1 ||
      !Number.isFinite(payload.expiresAt) ||
      payload.expiresAt < Date.now()
    )
      throw new Error("expired");
    return validateRegistrationProfile(payload.profile);
  } catch {
    throw new Error(
      "Registration details could not be verified. Please register again.",
    );
  }
}
