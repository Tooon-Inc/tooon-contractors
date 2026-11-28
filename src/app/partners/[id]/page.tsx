import { Badge, Body, Button, ButtonLink, DataTable, Field, Input, Money, Props, Section, Textarea, TopBar } from "@tooon-inc/ui";
import Link from "next/link";
import { createOrder } from "@/app/actions";
import { ErrorNotice } from "@/components/error-notice";
import { day, ORDER_STATUS, REQUEST_STATUS } from "@/lib/format";
import { tooon } from "@/lib/tooon";

export const dynamic = "force-dynamic";

export default async function PartnerPage(props: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await props.params;
  const { error } = await props.searchParams;
  const client = tooon();
  const [partner, requests] = await Promise.all([client.getPartner(id), client.listInvoiceRequests()]);
  const mine = requests.filter((r) => r.partnerId === partner.id);
  const orderTitle = new Map(partner.partnerOrders.map((o) => [o.id, o.title]));

  return (
    <>
      <TopBar crumbs={[{ label: "委託先", href: "/" }, { label: partner.name }]} as={Link} />
      <Body>
        <ErrorNotice error={error} />
        <Section title={partner.name}>
          <Props
            items={[
              ["屋号", partner.companyName],
              ["メール", partner.email],
              ["振込先", partner.bankAccount],
              ["自社のID", partner.externalRef],
            ]}
          />
        </Section>

        <Section title="仕事" meta={`${partner.partnerOrders.length}件`}>
          <DataTable
            rows={partner.partnerOrders}
            rowKey={(o) => o.id}
            empty="まだ頼んだ仕事がありません"
            columns={[
              { key: "title", label: "仕事", name: true, render: (o) => o.title },
              { key: "status", label: "状態", render: (o) => <Badge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</Badge> },
              { key: "period", wide: true, label: "期間", render: (o) => [day(o.startDate), day(o.endDate)].filter(Boolean).join(" 〜 ") || null },
              { key: "amount", label: "契約額", align: "right", render: (o) => <Money amount={o.amount} /> },
              {
                key: "close",
                label: "",
                align: "right",
                render: (o) =>
                  o.status === "active" || o.status === "draft" ? (
                    <ButtonLink href={`/orders/${o.id}/close`} as={Link} variant="ghost">
                      請求をつくる
                    </ButtonLink>
                  ) : null,
              },
            ]}
          />
        </Section>

        <Section title="請求" meta={`${mine.length}件`}>
          <DataTable
            rows={mine}
            rowKey={(r) => r.id}
            rowHref={(r) => `/requests/${r.id}`}
            as={Link}
            empty="まだ請求がありません"
            columns={[
              { key: "title", label: "仕事", name: true, render: (r) => orderTitle.get(r.partnerOrderId) ?? "業務委託" },
              { key: "status", label: "状態", render: (r) => <Badge tone={REQUEST_STATUS[r.status].tone}>{REQUEST_STATUS[r.status].label}</Badge> },
              { key: "date", wide: true, label: "請求日", render: (r) => day(r.billingDate) },
              { key: "amount", label: "請求額", align: "right", render: (r) => <Money amount={r.requestedAmount} /> },
            ]}
          />
        </Section>

        <Section title="仕事を頼む">
          <form action={createOrder.bind(null, partner.id)} className="t-form">
            <div className="t-row">
              <Field label="仕事の名前">
                <Input name="title" required placeholder="秋のキャンペーン 撮影" />
              </Field>
              <Field label="契約額（税抜）">
                <Input name="amount" inputMode="numeric" required placeholder="180000" />
              </Field>
            </div>
            <div className="t-row">
              <Field label="役割">
                <Input name="role" placeholder="撮影" />
              </Field>
              <Field label="開始日">
                <Input name="startDate" type="date" />
              </Field>
              <Field label="終了日">
                <Input name="endDate" type="date" />
              </Field>
            </div>
            <Field label="頼む範囲">
              <Textarea name="scope" placeholder="撮影2日・データ納品" />
            </Field>
            <Field label="理由">
              <Input name="reason" placeholder="11月の撮影を依頼" />
            </Field>
            <div>
              <Button variant="primary" type="submit">
                頼む
              </Button>
            </div>
          </form>
        </Section>
      </Body>
    </>
  );
}
