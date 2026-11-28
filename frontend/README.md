This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

The AR CLEAN storefront uses system fonts, native scrolling and native FAQ accordions. Homepage and product content are prerendered; admin-managed FAQs revalidate, and catalog availability is checked when checkout starts.

The final artwork sources are `public/pack.png` (product), `public/hero.png` (homepage hero), and `public/logo.png` (brand logo). Run `npm run optimize:images` after replacing a source to refresh responsive WebP files and the favicon. Pages share the product configuration in `app/lib/combo.ts`, the storefront styles in `app/storefront.css`, and a persistent single-product cart. Search and collection routes redirect to `/product`.

Run `npm test`, `npx tsc --noEmit`, and `npm run build` for validation. Live checkout requires the configured backend to be running with a published cleaning combo record priced at ₹299 and available stock. The frontend never substitutes a wellness product or invents a product ID.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

Navigation uses desktop links and a native modal drawer at 1024px and below, with focus management and scroll locking. FAQs use native exclusive details groups. Generated lifestyle originals live in artifacts/use-cases; run npm run optimize:use-cases to refresh their small WebP variants. Generation prompts and provenance are recorded in public/images/use-cases/manifest.json.

## Integrated backend and admin

Storefront, APIs and administration now use one Next.js deployment. See [the setup and route guide](docs/backend.md) and [.env.example](.env.example) for MongoDB, initial admin, email, payment and media configuration. Run `npm run admin:setup`, optionally `npm run admin:seed`, then `npm run dev`. The separate backend process is no longer required.
