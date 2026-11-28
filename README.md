# tooon-contractors

[English](./README.en.md)

業務委託の **依頼 → 月末の請求 → 委託先の確認と提出 → 承認・支払いの進み具合** までを回す、オープンソースのアプリです。
お金と記録は [Tooon](https://tooon.app) が持ち、このアプリは画面だけを持ちます。自社の名簿や案件管理に合わせて、自由に作り変えてください。

- 委託先の名簿と、頼んだ仕事（業務委託契約）
- 月末の請求書作成依頼（税・源泉徴収・端数は Tooon が計算）
- 委託先が中身を確かめて「この内容で提出」する画面（Tooon からメールは送りません）
- 承認・支払いの進み具合（Tooon の画面で進めたものが Webhook で届く）
- 変えるたびに「なぜ」を送るので、Tooon の変更の記録に経緯が残ります

## 動かす

Node.js 20.18 以降。

```sh
git clone https://github.com/Tooon-Inc/tooon-contractors.git
cd tooon-contractors
npm install

# まずは Tooon につながずに、見本データで動かす
npm run demo            # http://localhost:3000

# Tooon につなぐ
cp .env.example .env    # TOOON_API_KEY を入れる
npm run dev
```

API キーは Tooon の「設定 → API」で作ります。スコープは `partners:read` `partners:write` `invoice_requests:read` `invoice_requests:write`。
本番のワークスペースで試すと本物の委託先や請求ができるので、試すときは試し用のワークスペースのキーを使ってください。

### Webhook（承認・支払いを画面に反映する）

管理者のキー（`webhooks:write`）で送り先を登録し、一度だけ表示される `whsec_…` を `TOOON_WEBHOOK_SECRET` に入れます。

```sh
curl -X POST https://tooon.app/api/v1/webhook-endpoints \
  -H "Authorization: Bearer $TOOON_ADMIN_KEY" -H "Content-Type: application/json" \
  -d '{"url":"https://<このアプリ>/api/webhook","eventTypes":["partner_invoice_request"]}'
```

## 公開するとき

- **このアプリにはログインがありません。** 委託先の確認画面を含め、URL を知っていれば開けます。公開するときは、自社のログインの後ろに置いてください。とりあえずの鍵として `APP_BASIC_AUTH=user:password` を入れると Basic 認証がかかります
- キーはサーバーだけで使います。`NEXT_PUBLIC_` の付いた環境変数に入れないでください
- Vercel などにそのまま置けます（環境変数に `TOOON_API_KEY` と `TOOON_WEBHOOK_SECRET`）

## 中身

```
src/lib/tooon.ts        Tooon API を呼ぶところ（サーバーだけ）
src/lib/demo.ts         見本データ（npm run demo のとき）
src/app/actions.ts      登録・依頼・提出（理由を Tooon に送る）
src/app/api/webhook     Webhook の受け口（署名を確かめる）
```

見た目の部品は [@tooon-inc/ui](https://github.com/Tooon-Inc/tooon-ui) です。
Tooon API は SDK [@tooon-inc/connect-sdk](https://www.npmjs.com/package/@tooon-inc/connect-sdk) で呼んでいます（`src/lib/api.ts`）。書き込みには「なぜ変えたか」を添えていて、Tooon の変更の記録に残ります。

## 今できないこと

- 請求の承認・支払いの実行は、Tooon の画面で人が行います（API にはありません）
- 委託先ごとの絞り込みが API にないため、請求の一覧はすべて読んでからアプリの中で分けています

## コントリビュート

Issue・Pull Request を歓迎します。キーや本物の取引先・個人の情報は書かないでください。

## License

[MIT](./LICENSE) © Tooon Inc.
