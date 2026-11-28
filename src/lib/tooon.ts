import "server-only";

import { demoClient } from "./demo";
import type {
  InvoiceRequest,
  List,
  Partner,
  PartnerOrder,
} from "./types";

// Tooon API を呼ぶところ。サーバーだけで動き、キーはブラウザーに出ません。
// SDK（@tooon-inc/connect-sdk）を公開したら、ここを SDK に置き換えられます。

export type NewPartner = {
  externalRef?: string;
  name: string;
  companyName?: string | null;
  email?: string | null;
  bankAccount?: string | null;
};

export type NewPartnerOrder = {
  externalRef?: string;
  partnerId: string;
  title: string;
  amount: number;
  role?: string | null;
  scope?: string | null;
  contractTerms?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  status?: "draft" | "active";
};

export type NewLine = {
  name: string;
  quantity: number;
  unit?: string | null;
  unitPrice: number;
  taxRate: number;
  isWithholdingTax?: boolean;
};

export type NewInvoiceRequest = {
  externalRef?: string;
  partnerOrderId: string;
  billingDate?: string | null;
  paymentDeadline?: string | null;
  buyerMessage?: string | null;
  lines: NewLine[];
};

export type TooonClient = {
  mode: "live" | "demo";
  listPartners(): Promise<Partner[]>;
  getPartner(id: string): Promise<Partner>;
  createPartner(input: NewPartner): Promise<Partner>;
  getPartnerOrder(id: string): Promise<PartnerOrder>;
  createPartnerOrder(input: NewPartnerOrder, reason?: string): Promise<PartnerOrder>;
  listInvoiceRequests(): Promise<InvoiceRequest[]>;
  getInvoiceRequest(id: string): Promise<InvoiceRequest>;
  createInvoiceRequest(input: NewInvoiceRequest, reason?: string): Promise<InvoiceRequest>;
  sendInvoiceRequest(id: string): Promise<InvoiceRequest>;
  submitInvoiceRequest(id: string, name: string, reason?: string): Promise<InvoiceRequest>;
  getInvoiceRequestPdf(id: string): Promise<ArrayBuffer | null>;
};

export class TooonApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string | undefined,
    message: string,
    readonly requestId?: string,
  ) {
    super(message);
  }
}

type CallOptions = {
  body?: unknown;
  query?: Record<string, string | undefined>;
  // 同じ操作を送り直しても1回分になる
  idempotencyKey?: string;
  // なぜ変えたか。Tooonの変更の記録に残り、Webhookでも届く
  reason?: string;
  raw?: boolean;
};

const baseUrl = () => (process.env.TOOON_BASE_URL || "https://tooon.app").replace(/\/+$/, "");

async function call<T>(method: "GET" | "POST" | "PATCH", path: string, opts: CallOptions = {}): Promise<T> {
  const key = process.env.TOOON_API_KEY;
  if (!key) {
    throw new TooonApiError(0, "missing_key", "TOOON_API_KEY がありません。.env を見てください（見本データで動かすなら npm run demo）。");
  }
  const url = new URL(`${baseUrl()}/api${path}`);
  for (const [name, value] of Object.entries(opts.query ?? {})) {
    if (value !== undefined) url.searchParams.set(name, value);
  }
  const headers: Record<string, string> = { Authorization: `Bearer ${key}` };
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  if (opts.idempotencyKey) headers["Idempotency-Key"] = opts.idempotencyKey;
  if (opts.reason) headers["Tooon-Change-Reason"] = encodeURIComponent(opts.reason);

  for (let attempt = 0; ; attempt += 1) {
    const res = await fetch(url, {
      method,
      headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      cache: "no-store",
    });
    // 1分に60回まで。429 は Retry-After のぶん待って、2回まで送り直す
    if (res.status === 429 && attempt < 2) {
      const wait = Number(res.headers.get("retry-after") ?? "3");
      await new Promise((resolve) => setTimeout(resolve, wait * 1000));
      continue;
    }
    if (opts.raw && res.ok) return (await res.arrayBuffer()) as T;
    const json = (await res.json().catch(() => null)) as
      | { data?: unknown; nextCursor?: string | null; error?: { code?: string; message?: string; requestId?: string } }
      | null;
    if (!res.ok) {
      throw new TooonApiError(
        res.status,
        json?.error?.code,
        json?.error?.message ?? `Tooon API ${res.status}`,
        json?.error?.requestId,
      );
    }
    return (json && "nextCursor" in json ? { data: json.data, nextCursor: json.nextCursor } : json?.data) as T;
  }
}

async function listAll<T>(path: string): Promise<T[]> {
  const rows: T[] = [];
  let cursor: string | undefined;
  do {
    const page = await call<List<T>>("GET", path, { query: { cursor, limit: "100" } });
    rows.push(...page.data);
    cursor = page.nextCursor ?? undefined;
  } while (cursor);
  return rows;
}

const liveClient: TooonClient = {
  mode: "live",
  listPartners: () => listAll<Partner>("/v1/partners"),
  getPartner: (id) => call("GET", `/v1/partners/${encodeURIComponent(id)}`),
  createPartner: (input) =>
    call("POST", "/v1/partners", {
      body: input,
      idempotencyKey: input.externalRef ? `partner-${input.externalRef}` : undefined,
    }),
  getPartnerOrder: (id) => call("GET", `/v1/partner-orders/${encodeURIComponent(id)}`),
  createPartnerOrder: (input, reason) =>
    call("POST", "/v1/partner-orders", {
      body: input,
      reason,
      idempotencyKey: input.externalRef ? `order-${input.externalRef}` : undefined,
    }),
  listInvoiceRequests: () => listAll<InvoiceRequest>("/v1/partner-invoice-requests"),
  getInvoiceRequest: (id) => call("GET", `/v1/partner-invoice-requests/${encodeURIComponent(id)}`),
  createInvoiceRequest: (input, reason) =>
    call("POST", "/v1/partner-invoice-requests", {
      body: input,
      reason,
    }),
  // delivery: none … Tooonからはメールを送らない。このアプリの画面で委託先に見せる
  sendInvoiceRequest: (id) =>
    call("POST", `/v1/partner-invoice-requests/${encodeURIComponent(id)}/send`, {
      body: { delivery: "none" },
    }),
  submitInvoiceRequest: (id, name, reason) =>
    call("POST", `/v1/partner-invoice-requests/${encodeURIComponent(id)}/submit`, {
      body: { submittedBy: { name } },
      reason,
    }),
  getInvoiceRequestPdf: (id) =>
    call("GET", `/v1/partner-invoice-requests/${encodeURIComponent(id)}/pdf`, { raw: true }),
};

export const tooon = (): TooonClient =>
  process.env.TOOON_DEMO === "1" ? demoClient : liveClient;
