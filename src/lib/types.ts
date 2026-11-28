// Tooon API の応答の形（使う項目だけ）。全項目は https://tooon.app/developers を見てください。

export type PartnerOrderStatus = "draft" | "active" | "completed" | "canceled";

export type PartnerOrderSummary = {
  id: string;
  title: string;
  status: PartnerOrderStatus;
  amount: number;
  currency: string;
  isIncludingTax: boolean;
  startDate: string | null;
  endDate: string | null;
};

export type Partner = {
  id: string;
  externalRef: string | null;
  name: string;
  companyName: string | null;
  email: string | null;
  bankAccount: string | null;
  status: string;
  partnerOrders: PartnerOrderSummary[];
  createdAt: string;
  updatedAt: string;
};

export type PartnerOrder = PartnerOrderSummary & {
  partnerId: string;
  externalRef: string | null;
  role: string | null;
  scope: string | null;
  contractTerms: string | null;
};

export type InvoiceRequestStatus =
  | "draft"
  | "sent"
  | "viewed"
  | "editing"
  | "submitted"
  | "needs_revision"
  | "approved"
  | "scheduled_for_payment"
  | "paid"
  | "canceled";

export type InvoiceLine = {
  name: string;
  quantity: number;
  unit: string | null;
  unitPrice: number;
  taxRate: number;
  isWithholdingTax: boolean;
};

export type InvoiceRequest = {
  id: string;
  status: InvoiceRequestStatus;
  externalRef: string | null;
  partnerId: string;
  partnerOrderId: string;
  requestedAmount: number;
  currency: string;
  billingDate: string | null;
  paymentDeadline: string | null;
  revisionReason: string | null;
  lines: InvoiceLine[];
  sentAt: string | null;
  submittedAt: string | null;
  approvedAt: string | null;
  paidAt: string | null;
  canceledAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type List<T> = { data: T[]; nextCursor: string | null };
