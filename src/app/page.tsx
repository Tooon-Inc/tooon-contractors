import { Badge, Body, Button, DataTable, Field, Input, Money, Section, TopBar } from "@tooon-inc/ui";
import Link from "next/link";
import { createPartner } from "@/app/actions";
import { ErrorNotice } from "@/components/error-notice";
import { tooon } from "@/lib/tooon";

export const dynamic = "force-dynamic";

export default async function PartnersPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const partners = await tooon().listPartners();

  return (
    <>
      <TopBar crumbs={[{ label: "委託先" }]} as={Link} />
      <Body>
        <ErrorNotice error={error} />
        <Section title="すべて" meta={`${partners.length}人`}>
          <DataTable
            rows={partners}
            rowKey={(p) => p.id}
            rowHref={(p) => `/partners/${p.id}`}
            as={Link}
            empty="まだ委託先がいません"
            columns={[
              { key: "name", label: "名前", name: true, render: (p) => p.name },
              { key: "company", wide: true, label: "屋号", render: (p) => p.companyName },
              {
                key: "orders",
                wide: true,
                label: "進行中の仕事",
                render: (p) => {
                  const active = p.partnerOrders.filter((o) => o.status === "active");
                  return active.length ? <Badge tone="blue">{active.length}件</Badge> : null;
                },
              },
              {
                key: "amount",
                label: "進行中の契約額",
                align: "right",
                render: (p) => {
                  const sum = p.partnerOrders
                    .filter((o) => o.status === "active")
                    .reduce((total, o) => total + o.amount, 0);
                  return sum ? <Money amount={sum} /> : null;
                },
              },
            ]}
          />
        </Section>

        <Section title="委託先を追加">
          <form action={createPartner} className="t-form">
            <div className="t-row">
              <Field label="名前">
                <Input name="name" required placeholder="佐藤 みなみ" />
              </Field>
              <Field label="屋号・法人名">
                <Input name="companyName" />
              </Field>
            </div>
            <div className="t-row">
              <Field label="メール">
                <Input name="email" type="email" />
              </Field>
              <Field label="自社の名簿のID">
                <Input name="externalRef" placeholder="staff-0142" />
              </Field>
            </div>
            <Field label="振込先">
              <Input name="bankAccount" placeholder="〇〇銀行 〇〇支店 普通 1234567" />
            </Field>
            <div>
              <Button variant="primary" type="submit">
                追加する
              </Button>
            </div>
          </form>
        </Section>
      </Body>
    </>
  );
}
