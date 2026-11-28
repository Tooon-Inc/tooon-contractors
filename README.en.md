# tooon-contractors

[日本語](./README.md)

An open-source app for running contractor work end to end: **request → month-end invoice → the contractor reviews and submits → approval and payment status**.
[Tooon](https://tooon.app) keeps the money and the records; this app is only the screens. Fork it and shape it to your own roster and projects.

- Contractor roster and the work you asked for (contracts)
- Month-end invoice requests (Tooon computes tax, withholding and rounding)
- A screen where the contractor checks the lines and submits (Tooon sends no email)
- Approval / payment status (changes made in the Tooon app arrive by webhook)
- Every change carries a reason, kept in Tooon's change log

## Run

Node.js 20.18+.

```sh
git clone https://github.com/Tooon-Inc/tooon-contractors.git
cd tooon-contractors
npm install

npm run demo            # sample data, no Tooon account needed
cp .env.example .env    # set TOOON_API_KEY
npm run dev
```

Scopes: `partners:read` `partners:write` `invoice_requests:read` `invoice_requests:write`. Use a key from a test workspace while trying it out.

## Before you deploy

- **There is no login.** Put the app behind your own auth. `APP_BASIC_AUTH=user:password` adds Basic auth as a stopgap.
- Keep the key on the server; never put it in a `NEXT_PUBLIC_` variable.

UI parts come from [@tooon-inc/ui](https://github.com/Tooon-Inc/tooon-ui). Tooon API calls go through the SDK [@tooon-inc/connect-sdk](https://www.npmjs.com/package/@tooon-inc/connect-sdk) (`src/lib/api.ts`). Every write carries a reason, which Tooon keeps in its change history.

## License

[MIT](./LICENSE) © Tooon Inc.
