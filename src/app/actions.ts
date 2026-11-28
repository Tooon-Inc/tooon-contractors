"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { demoAdvance } from "@/lib/demo";
import { tooon, TooonApiError, type NewLine } from "@/lib/tooon";

const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" && value.trim() ? value.trim() : null;
};
const num = (form: FormData, name: string) => {
  const value = text(form, name);
  return value === null ? null : Number(value.replace(/[,，円]/g, ""));
};

const fail = (back: string, error: unknown): never => {
  const message =
    error instanceof TooonApiError || error instanceof Error ? error.message : "うまくいきませんでした";
  redirect(`${back}?error=${encodeURIComponent(message)}`);
};

// 委託先を登録する。externalRef に自社の名簿のIDを入れると、何度送っても1件のまま
export async function createPartner(form: FormData) {
  const name = text(form, "name");
  if (!name) fail("/", new Error("名前を入れてください"));
  let id = "";
  try {
    const partner = await tooon().createPartner({
      name: name!,
      externalRef: text(form, "externalRef") ?? undefined,
      companyName: text(form, "companyName"),
      email: text(form, "email"),
      bankAccount: text(form, "bankAccount"),
    });
    id = partner.id;
  } catch (error) {
    fail("/", error);
  }
  revalidatePath("/");
  redirect(`/partners/${id}`);
}

// 頼む仕事を業務委託契約にする。理由は Tooon の変更の記録に残る
export async function createOrder(partnerId: string, form: FormData) {
  const back = `/partners/${partnerId}`;
  const title = text(form, "title");
  const amount = num(form, "amount");
  if (!title || !amount || amount <= 0) fail(back, new Error("仕事の名前と金額を入れてください"));
  try {
    await tooon().createPartnerOrder(
      {
        partnerId,
        title: title!,
        amount: Math.round(amount!),
        role: text(form, "role"),
        scope: text(form, "scope"),
        startDate: text(form, "startDate"),
        endDate: text(form, "endDate"),
        status: "active",
      },
      text(form, "reason") ?? `${title}を依頼`,
    );
  } catch (error) {
    fail(back, error);
  }
  revalidatePath(back);
  redirect(back);
}

// 月末の請求書作成依頼をつくって、このアプリの確認画面で見せられるようにする（Tooonからメールは送らない）
export async function closeMonth(orderId: string, form: FormData) {
  const back = `/orders/${orderId}/close`;
  const lines: NewLine[] = [];
  for (let i = 0; i < 5; i += 1) {
    const name = text(form, `line${i}.name`);
    const quantity = num(form, `line${i}.quantity`);
    const unitPrice = num(form, `line${i}.unitPrice`);
    if (!name && !quantity && !unitPrice) continue;
    if (!name || !quantity || !unitPrice) fail(back, new Error(`${i + 1}行目の明細に足りない項目があります`));
    lines.push({
      name: name!,
      quantity: quantity!,
      unit: text(form, `line${i}.unit`),
      unitPrice: Math.round(unitPrice!),
      taxRate: num(form, `line${i}.taxRate`) ?? 10,
      isWithholdingTax: form.get(`line${i}.withholding`) === "on",
    });
  }
  if (lines.length === 0) fail(back, new Error("明細を1行以上入れてください"));
  const billingDate = text(form, "billingDate");
  let id = "";
  try {
    const client = tooon();
    const request = await client.createInvoiceRequest(
      {
        // 同じ契約・同じ月なら1件。下書きのあいだは置き換わる
        externalRef: `${orderId}-${(billingDate ?? "").slice(0, 7)}`,
        partnerOrderId: orderId,
        billingDate,
        paymentDeadline: text(form, "paymentDeadline"),
        buyerMessage: text(form, "buyerMessage"),
        lines,
      },
      text(form, "reason") ?? undefined,
    );
    await client.sendInvoiceRequest(request.id);
    id = request.id;
  } catch (error) {
    fail(back, error);
  }
  revalidatePath("/requests");
  redirect(`/requests/${id}`);
}

// 委託先本人が中身を確かめて「この内容で提出」を押したとき。提出すると Tooon に支払予定ができる
export async function submitRequest(requestId: string, form: FormData) {
  const back = `/requests/${requestId}`;
  const name = text(form, "submittedBy");
  if (!name || form.get("agree") !== "on") fail(back, new Error("名前を入れて、内容を確かめたことにチェックしてください"));
  try {
    await tooon().submitInvoiceRequest(requestId, name!, "本人がアプリで内容を確認して提出");
  } catch (error) {
    fail(back, error);
  }
  revalidatePath(back);
  redirect(back);
}

// 見本だけ: 本物では Tooon の画面で行う承認・支払いを、ここで1つ進める
export async function demoStep(requestId: string) {
  if (process.env.TOOON_DEMO !== "1") return;
  demoAdvance(requestId);
  revalidatePath(`/requests/${requestId}`);
}
