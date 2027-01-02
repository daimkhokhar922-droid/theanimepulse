# Google Search Console — final deployment steps

The app contains the SEO code and generates these routes after deployment:

- `https://theanimepulse.vercel.app/robots.txt`
- `https://theanimepulse.vercel.app/sitemap.xml`

The current canonical fallback is `https://theanimepulse.vercel.app`. If the production site uses a different primary domain, update `NEXT_PUBLIC_SITE_URL` in Vercel before deploying. Use one canonical HTTPS origin only; do not use a Vercel Preview URL.

## 1. Run local checks

```bash
npm ci
npm run seo:check
npm run lint
npm run build
```

`seo:check` validates catalog IDs/slugs, title metadata and canonical support, indexability rules, sitemap source, and stream URL quality. It does not replace the production build or a live Google crawl.

## 2. Deploy the app

Push the complete project to the connected GitHub branch and let Vercel deploy it. Wait for the deployment to finish, then open `/robots.txt` and `/sitemap.xml` on the production hostname. Both must return successfully without a login wall or redirect to a Preview URL.

## 3. Verify ownership in Google Search Console

Open [Google Search Console](https://search.google.com/search-console) and add the exact production site.

- If you own a custom domain and can edit its DNS, add a **Domain property** and publish the TXT record Google gives you at your DNS provider. Keep the record after verification.
- If you are using the `*.vercel.app` address and cannot edit its DNS, add a **URL-prefix property** for the full HTTPS URL and use a verification method Google offers for that property. For HTML meta-tag verification, the Google token supplied for this project is prefilled in `.env.example`. Also add the same value as `GOOGLE_SITE_VERIFICATION` in Vercel Environment Variables, then redeploy. The `.env.example` file is a reference template and does not automatically configure Vercel. Do not invent a token or use another person's token.

The app already reads `GOOGLE_SITE_VERIFICATION` and emits the verification meta tag when the variable is set. DNS verification does not require this variable.

## 4. Submit the sitemap

After the property is verified and the live sitemap opens successfully:

1. Select the matching production property in Search Console.
2. Open **Sitemaps**.
3. Enter `sitemap.xml` and submit it.
4. Check the report for a successful fetch and any discovered-URL errors.
5. Use **URL Inspection** on the homepage and several `/title/...` pages. Request indexing where appropriate.

The app sitemap includes public catalog detail pages and watch pages only when at least one episode stream has a valid HTTP/HTTPS URL. Account, search, My List, analytics, admin, and settings areas are marked noindex.

## 5. Keep monitoring

Review Page Indexing, Search results / Performance, and Core Web Vitals in Search Console. Fix crawl errors and improve title-specific pages with genuine, accurate, useful information. Publish or promote only content you are authorized to distribute.

> Google Search Console ownership verification and sitemap submission are account-side actions. They cannot be completed by editing a ZIP; the site owner must perform them in their Google account. Submission and indexing requests do not guarantee indexing or ranking.

Official Google instructions:

- [Verify site ownership](https://support.google.com/webmasters/answer/9008080)
- [Submit and manage sitemaps](https://support.google.com/webmasters/answer/7451001)
