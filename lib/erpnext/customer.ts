import "server-only";
import { createERPNextClient } from "@/lib/erpnext/client";
import type { RegistrationProfile } from "@/lib/erpnext/registration-token";

type FirebaseIdentity = { uid: string; email?: string };
type ERPNextCustomer = {
  name: string;
  customer_primary_contact?: string;
  customer_primary_address?: string;
};

function requiredEnv(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

export async function ensureERPNextCustomer(
  user: FirebaseIdentity,
  profile: RegistrationProfile,
) {
  if (!user.uid || !user.email)
    throw new Error("Firebase account is missing UID or email.");
  if (user.email.toLowerCase() !== profile.email.toLowerCase())
    throw new Error(
      "Registration email does not match the authenticated account.",
    );

  const territory = requiredEnv("ERPNEXT_DEFAULT_TERRITORY");
  const uidField =
    process.env.ERPNEXT_CUSTOMER_FIREBASE_UID_FIELD?.trim() ||
    "custom_firebase_uid";
  const erpnext = createERPNextClient();

  const existing = await erpnext.listDocuments<ERPNextCustomer>("Customer", {
    fields: [
      "name",
      "customer_primary_contact",
      "customer_primary_address",
      uidField,
    ],
    filters: [[uidField, "=", user.uid]],
    limitPageLength: 1,
  });

  let customer = existing[0];
  const created = !customer;
  if (!customer) {
    customer = await erpnext.createDocument<ERPNextCustomer>("Customer", {
      customer_name: profile.customer_name,
      customer_type: "Individual",
      customer_group: "Individual",
      territory,
      [uidField]: user.uid,
    });
  }

  if (!customer.customer_primary_contact) {
    await erpnext.createDocument("Contact", {
      first_name: profile.first_name,
      last_name: profile.last_name,
      is_primary_contact: 1,
      email_ids: [{ email_id: profile.email, is_primary: 1 }],
      phone_nos: [
        { phone: profile.phone, is_primary_phone: 1, is_primary_mobile_no: 1 },
      ],
      links: [{ link_doctype: "Customer", link_name: customer.name }],
    });
  }

  if (!customer.customer_primary_address) {
    await erpnext.createDocument("Address", {
      address_title: profile.customer_name,
      address_type: "Billing",
      address_line1: profile.address_line1,
      ...(profile.address_line2
        ? { address_line2: profile.address_line2 }
        : {}),
      ...(profile.pincode ? { pincode: profile.pincode } : {}),
      city: profile.city,
      ...(profile.state ? { state: profile.state } : {}),
      country: profile.country,
      is_primary_address: 1,
      links: [{ link_doctype: "Customer", link_name: customer.name }],
    });
  }

  return { customerId: customer.name, created };
}

export async function findERPNextCustomerByFirebaseUid(uid: string) {
  const uidField =
    process.env.ERPNEXT_CUSTOMER_FIREBASE_UID_FIELD?.trim() ||
    "custom_firebase_uid";
  const rows = await createERPNextClient().listDocuments<ERPNextCustomer>(
    "Customer",
    {
      fields: ["name", uidField],
      filters: [[uidField, "=", uid]],
      limitPageLength: 1,
    },
  );
  return rows[0] ?? null;
}
