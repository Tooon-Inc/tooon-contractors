import { Body, Button, Field, Input, Money, Props, Section, TopBar } from "@tooon-inc/ui";
import Link from "next/link";
import { closeMonth } from "@/app/actions";
import { ErrorNotice } from "@/components/error-notice";
import { monthEnd, nextMonthEnd } from "@/lib/format";
import { tooon } from "@/lib/tooon";

export const dynamic = "force-dynamic";

export default async function CloseMonthPage(props: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await props.params;
  const { error } = await props.searchParams;
  const client = tooon();
  const order = await client.getPartnerOrder(id);
  const partner = await client.getPartner(order.partnerId);

  return (
    <>
      <TopBar
        crumbs={[
          { label: "委託先", href: "/" },
          { label: partner.name, href: `/partners/${partner.id}` },
          { label: `${order.title}の請求` },
        ]}
        as={Link}
      />
      <Body>
        <ErrorNotice error={error} />
        <Section title={order.title}>
          <Props
            items={[
              ["契約額", <Money key="a" amount={order.amount} />],
              ["役割", order.role],
              ["範囲", order.scope],
            ]}
          />
        </Section>
        <Section title="明細">
          <form action={closeMonth.bind(null, order.id)} className="t-form" style={{ maxWidth: 820 }}>
            {[0, 1, 2, 3, 4].map((i) => (
              <div className="t-row" key={i} style={{ gridTemplateColumns: "2fr 0.8fr 0.7fr 1fr 0.6fr auto", alignItems: "end" }}>
                <Field label={i === 0 ? "品目" : ""}>
                  <Input name={`line${i}.name`} defaultValue={i === 0 ? order.role ?? order.title : undefined} />
                </Field>
                <Field label={i === 0 ? "数量" : ""}>
                  <Input name={`line${i}.quantity`} inputMode="decimal" defaultValue={i === 0 ? "1" : undefined} />
                </Field>
                <Field label={i === 0 ? "単位" : ""}>
                  <Input name={`line${i}.unit`} placeholder="日" />
                </Field>
                <Field label={i === 0 ? "単価（税抜）" : ""}>
                  <Input name={`line${i}.unitPrice`} inputMode="numeric" defaultValue={i === 0 ? String(order.amount) : undefined} />
                </Field>
                <Field label={i === 0 ? "税率" : ""}>
                  <Input name={`line${i}.taxRate`} inputMode="numeric" defaultValue="10" />
                </Field>
                <label className="t-muted" style={{ display: "flex", gap: 4, height: 32, alignItems: "center", whiteSpace: "nowrap" }}>
                  <input type="checkbox" name={`line${i}.withholding`} /> 源泉
                </label>
              </div>
            ))}
            <div className="t-row">
              <Field label="請求日">
                <Input name="billingDate" type="date" defaultValue={monthEnd()} />
              </Field>
              <Field label="支払い期限">
                <Input name="paymentDeadline" type="date" defaultValue={nextMonthEnd()} />
              </Field>
            </div>
            <Field label="委託先へのひとこと">
              <Input name="buyerMessage" placeholder="今月もありがとうございました" />
            </Field>
            <Field label="理由">
              <Input name="reason" placeholder="撮影2日分" />
            </Field>
            <div>
              <Button variant="primary" type="submit">
                委託先に確認してもらう
              </Button>
            </div>
          </form>
        </Section>
      </Body>
    </>
  );
}
