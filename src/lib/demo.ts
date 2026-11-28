import type { TooonClient } from "./tooon";
import type { InvoiceRequest, Partner, PartnerOrder } from "./types";

// 見本データで動かすとき（TOOON_DEMO=1）の、アプリの中だけの小さな置き場。
// Tooon には何も送りません。サーバーを止めると消えます。
// 承認と支払いは本物ではTooonの画面で行うので、見本では「進める」ボタンで代わりに進めます。

type Store = {
  partners: Map<string, Omit<Partner, "partnerOrders">>;
  orders: Map<string, PartnerOrder>;
  requests: Map<string, InvoiceRequest>;
  seq: number;
};

const g = globalThis as unknown as { __tooonDemo?: Store };

const now = () => new Date().toISOString();

function seed(): Store {
  const store: Store = { partners: new Map(), orders: new Map(), requests: new Map(), seq: 0 };
  const p1 = addPartner(store, {
    externalRef: "staff-0142",
    name: "佐藤 みなみ",
    companyName: null,
    email: "minami@example.com",
    bankAccount: "サンプル銀行 本店 普通 0000000",
  });
  const p2 = addPartner(store, {
    externalRef: "staff-0177",
    name: "木村 そうた",
    companyName: "木村映像",
    email: "kimura@example.com",
    bankAccount: null,
  });
  const o1 = addOrder(store, {
    partnerId: p1.id,
    title: "秋のキャンペーン 撮影",
    amount: 180000,
    role: "撮影",
    scope: "撮影2日・データ納品",
    startDate: "2026-11-01",
    endDate: "2026-11-30",
    status: "active",
  });
  addOrder(store, {
    partnerId: p2.id,
    title: "12月 イベント記録映像",
    amount: 240000,
    role: "映像",
    scope: "当日撮影・3分の記録映像",
    startDate: "2026-12-01",
    endDate: "2026-12-20",
    status: "active",
  });
  const r = addRequest(store, {
    partnerOrderId: o1.id,
    billingDate: "2026-11-30",
    paymentDeadline: "2026-12-31",
    lines: [{ name: "撮影", quantity: 2, unit: "日", unitPrice: 90000, taxRate: 10 }],
  });
  r.status = "sent";
  r.sentAt = now();
  return store;
}

const id = (store: Store, prefix: string) => `${prefix}_demo_${(store.seq += 1)}`;

function addPartner(store: Store, input: Parameters<TooonClient["createPartner"]>[0]) {
  const existing = [...store.partners.values()].find(
    (p) => input.externalRef && p.externalRef === input.externalRef,
  );
  if (existing) return existing;
  const partner = {
    id: id(store, "partner"),
    externalRef: input.externalRef ?? null,
    name: input.name,
    companyName: input.companyName ?? null,
    email: input.email ?? null,
    bankAccount: input.bankAccount ?? null,
    status: "active",
    createdAt: now(),
    updatedAt: now(),
  };
  store.partners.set(partner.id, partner);
  return partner;
}

function addOrder(store: Store, input: Parameters<TooonClient["createPartnerOrder"]>[0]) {
  const order: PartnerOrder = {
    id: id(store, "order"),
    externalRef: input.externalRef ?? null,
    partnerId: input.partnerId,
    title: input.title,
    status: input.status ?? "draft",
    amount: input.amount,
    currency: "JPY",
    isIncludingTax: false,
    role: input.role ?? null,
    scope: input.scope ?? null,
    contractTerms: input.contractTerms ?? null,
    startDate: input.startDate ?? null,
    endDate: input.endDate ?? null,
  };
  store.orders.set(order.id, order);
  return order;
}

// 見本の計算。本物では、税・源泉徴収・端数は Tooon が計算します
const roughAmount = (lines: { quantity: number; unitPrice: number; taxRate: number }[]) =>
  lines.reduce((sum, l) => sum + Math.floor(l.quantity * l.unitPrice * (1 + l.taxRate / 100)), 0);

function addRequest(store: Store, input: Parameters<TooonClient["createInvoiceRequest"]>[0]) {
  const order = store.orders.get(input.partnerOrderId);
  if (!order) throw new Error("業務委託契約が見つかりません");
  const existing = [...store.requests.values()].find(
    (r) => input.externalRef && r.externalRef === input.externalRef && r.status !== "canceled",
  );
  if (existing && !["draft", "needs_revision"].includes(existing.status)) {
    throw new Error("送付済みの依頼は置き換えられません");
  }
  const request: InvoiceRequest = {
    id: existing?.id ?? id(store, "request"),
    status: "draft",
    externalRef: input.externalRef ?? null,
    partnerId: order.partnerId,
    partnerOrderId: order.id,
    requestedAmount: roughAmount(input.lines),
    currency: "JPY",
    billingDate: input.billingDate ?? null,
    paymentDeadline: input.paymentDeadline ?? null,
    revisionReason: null,
    lines: input.lines.map((l) => ({
      name: l.name,
      quantity: l.quantity,
      unit: l.unit ?? null,
      unitPrice: l.unitPrice,
      taxRate: l.taxRate,
      isWithholdingTax: l.isWithholdingTax ?? false,
    })),
    sentAt: null,
    submittedAt: null,
    approvedAt: null,
    paidAt: null,
    canceledAt: null,
    createdAt: existing?.createdAt ?? now(),
    updatedAt: now(),
  };
  store.requests.set(request.id, request);
  return request;
}

const store = () => (g.__tooonDemo ??= seed());

const must = <T>(value: T | undefined, what: string): T => {
  if (!value) throw new Error(`${what}が見つかりません`);
  return value;
};

const withOrders = (s: Store, partner: Omit<Partner, "partnerOrders">): Partner => ({
  ...partner,
  partnerOrders: [...s.orders.values()].filter((o) => o.partnerId === partner.id).reverse(),
});

export const demoClient: TooonClient = {
  mode: "demo",
  async listPartners() {
    const s = store();
    return [...s.partners.values()].map((p) => withOrders(s, p));
  },
  async getPartner(partnerId) {
    const s = store();
    return withOrders(s, must(s.partners.get(partnerId), "委託先"));
  },
  async createPartner(input) {
    const s = store();
    return withOrders(s, addPartner(s, input));
  },
  async getPartnerOrder(orderId) {
    return must(store().orders.get(orderId), "業務委託契約");
  },
  async createPartnerOrder(input) {
    return addOrder(store(), input);
  },
  async listInvoiceRequests() {
    return [...store().requests.values()].reverse();
  },
  async getInvoiceRequest(requestId) {
    return must(store().requests.get(requestId), "請求書作成依頼");
  },
  async createInvoiceRequest(input) {
    return addRequest(store(), input);
  },
  async sendInvoiceRequest(requestId) {
    const r = must(store().requests.get(requestId), "請求書作成依頼");
    r.status = "sent";
    r.sentAt = now();
    return r;
  },
  async submitInvoiceRequest(requestId) {
    const r = must(store().requests.get(requestId), "請求書作成依頼");
    if (!["sent", "viewed", "editing", "needs_revision"].includes(r.status)) {
      throw new Error("この依頼は提出できる状態ではありません");
    }
    r.status = "submitted";
    r.submittedAt = now();
    return r;
  },
  async getInvoiceRequestPdf() {
    return null;
  },
};

// 見本だけ: Tooonの画面で行う承認・支払いの代わりに、状態を1つ進める
export function demoAdvance(requestId: string) {
  const r = must(store().requests.get(requestId), "請求書作成依頼");
  const next: Partial<Record<InvoiceRequest["status"], InvoiceRequest["status"]>> = {
    submitted: "approved",
    approved: "scheduled_for_payment",
    scheduled_for_payment: "paid",
  };
  const to = next[r.status];
  if (!to) return r;
  r.status = to;
  if (to === "approved") r.approvedAt = now();
  if (to === "paid") r.paidAt = now();
  r.updatedAt = now();
  return r;
}
