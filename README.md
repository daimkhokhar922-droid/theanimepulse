This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

The catalog is stored locally in `data/shows.json`. Add and manage titles from the `/admin` upload page.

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

## Viewer Like Stats

The “liked by viewers” percentage uses anonymous, per-browser viewer IDs. A viewer is counted as liking a title after actually playing at least 90% of an episode; the percentage is completed viewers divided by unique viewers who started an episode for that title. These IDs are not verified accounts: clearing browser storage or using another device creates another viewer, so the percentage is an estimate rather than a unique-person count.

To enable persistent stats, create a Supabase project and run [`supabase/schema.sql`](supabase/schema.sql) in its SQL Editor. Copy `.env.example` to `.env.local`, then set `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` from the project settings. Keep both keys server-only; never expose them with a `NEXT_PUBLIC_` prefix. Set the same variables in the deployment environment.

Stats remain unavailable until Supabase is configured. The app does not show a fabricated percentage when there is no rating data.

## Ratings & Reviews

Title details include anonymous 1-5 star ratings and reviews. Each browser ID can publish or update one review per title; the ten most recently updated reviews and the title-wide average are shown. Browser IDs are not verified accounts, so reviews should not be treated as verified-person feedback.

The reviews table and RPC functions are included in [`supabase/schema.sql`](supabase/schema.sql). Apply the updated schema to the Supabase project and configure `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` before reviews can be loaded or submitted. Review text is limited to 500 characters.

## User Accounts

Account creation and sign-in use Supabase Auth. Enable the Email provider in the Supabase dashboard, set the project's Site URL and allowed redirect URLs for the deployed app, then configure `SUPABASE_URL` and `SUPABASE_ANON_KEY` in `.env.local` and the deployment environment. The app keeps Supabase access and refresh tokens in server-set, HttpOnly cookies. When email confirmation is enabled, users must confirm their address before signing in. The account feature manages identity; My List and watch progress remain stored in the current browser.

## Title Scores

Each title has a static `score` string in `data/shows.json`, for example `"score": "8.9/10"`. Scores are displayed from the local catalog; the site does not request ratings from an external ratings API. Use `N/A` when a score is unavailable.

## Google SEO and Search Console

The project includes page-specific title metadata, catalog detail-page metadata, canonical URLs, structured data (including title breadcrumbs), an Open Graph image, `robots.txt`, and a sitemap containing public title pages and watch pages with valid HTTP/HTTPS stream URLs.

Run the static SEO/catalog checks with:

```bash
npm run seo:check
```

For the deployment, verification, and sitemap-submission steps, follow [`SEO-SEARCH-CONSOLE-SETUP.md`](SEO-SEARCH-CONSOLE-SETUP.md).

Before deploying, set `NEXT_PUBLIC_SITE_URL` in Vercel to the one exact production hostname you want Google to index (for example, your verified custom domain). The fallback is `https://theanimepulse.vercel.app`. Keep this value consistent with the domain configured in Vercel; do not use a Preview deployment URL.

To connect Google Search Console:

1. Add the production domain/property in [Google Search Console](https://search.google.com/search-console). A Domain property verified by DNS is generally suitable for the whole domain.
2. If using URL-prefix HTML meta verification, add the token from Google as `GOOGLE_SITE_VERIFICATION` in Vercel Environment Variables. DNS verification does not need this variable.
3. Deploy the site, open `https://YOUR-PRODUCTION-DOMAIN/sitemap.xml`, and confirm it loads.
4. In Search Console, open **Sitemaps** and submit `sitemap.xml`.
5. Use **URL Inspection** for the homepage and several `/title/...` pages to check crawlability and request indexing where appropriate.
6. Monitor **Page indexing**, **Core Web Vitals**, and **Search results / Performance** reports. Fix any reported errors and improve pages with impressions but low click-through rates.

Submitting a sitemap or requesting indexing does not guarantee indexing or a particular ranking. Search visibility also depends on useful, original, accurate page content, a good user experience, and whether the site complies with Google's policies. Add genuinely helpful, title-specific information and publish only content you have the right to make available.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Content Upload

Open `/admin` to add Movies, Series, Anime, or K-Dramas to `data/shows.json`. Enter a score such as `8.9/10` or leave it blank to store `N/A`. Movies are stored as a one-episode title and appear in the Movies row automatically.

Set `ADMIN_UPLOAD_TOKEN` in `.env.local` to protect uploads, then enter the same token in the admin form:

```env
ADMIN_UPLOAD_TOKEN=your-long-random-token
```
