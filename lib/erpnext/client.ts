import "server-only";

type ListParams = {
  fields?: string[];
  filters?: unknown[];
  orFilters?: unknown[];
  orderBy?: string;
  limitPageLength?: number;
};

type ERPNextListResponse<T> = { data?: T[] };
type ERPNextDocumentResponse<T> = { data: T };

export class ERPNextClient {
  private readonly baseUrl: string;
  private readonly authorization: string;

  constructor(baseUrl: string, apiKey: string, apiSecret: string) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.authorization = `token ${apiKey}:${apiSecret}`;
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetch(new URL(path, this.baseUrl), {
      ...init,
      headers: {
        Authorization: this.authorization,
        Accept: "application/json",
        ...(init?.headers ?? {}),
      },
      cache: "no-store",
    });

    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`ERPNext request failed (${response.status}): ${detail}`);
    }
    return response.json() as Promise<T>;
  }

  async listDocuments<T>(
    doctype: string,
    params: ListParams = {},
  ): Promise<T[]> {
    const url = new URL(
      `/api/resource/${encodeURIComponent(doctype)}`,
      this.baseUrl,
    );

    if (params.fields)
      url.searchParams.set("fields", JSON.stringify(params.fields));
    if (params.filters)
      url.searchParams.set("filters", JSON.stringify(params.filters));
    if (params.orFilters)
      url.searchParams.set("or_filters", JSON.stringify(params.orFilters));
    if (params.orderBy) url.searchParams.set("order_by", params.orderBy);
    if (params.limitPageLength !== undefined) {
      url.searchParams.set("limit_page_length", String(params.limitPageLength));
    }

    const result = await this.request<ERPNextListResponse<T>>(
      `${url.pathname}${url.search}`,
    );
    return result.data ?? [];
  }

  async getDocument<T>(doctype: string, name: string): Promise<T> {
    const path = `/api/resource/${encodeURIComponent(doctype)}/${encodeURIComponent(name)}`;
    const result = await this.request<ERPNextDocumentResponse<T>>(path);
    return result.data;
  }

  async createDocument<T = { name: string }>(
    doctype: string,
    payload: Record<string, unknown>,
  ): Promise<T> {
    const result = await this.request<ERPNextDocumentResponse<T>>(
      `/api/resource/${encodeURIComponent(doctype)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
    );
    return result.data;
  }
}

export function createERPNextClient() {
  const { ERPNEXT_BASE_URL, ERPNEXT_API_KEY, ERPNEXT_API_SECRET } = process.env;
  if (!ERPNEXT_BASE_URL || !ERPNEXT_API_KEY || !ERPNEXT_API_SECRET) {
    throw new Error(
      "Missing ERPNEXT_BASE_URL, ERPNEXT_API_KEY or ERPNEXT_API_SECRET.",
    );
  }
  return new ERPNextClient(
    ERPNEXT_BASE_URL,
    ERPNEXT_API_KEY,
    ERPNEXT_API_SECRET,
  );
}
