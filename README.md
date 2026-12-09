This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

The catalog starts empty and does not load sample titles or discover content from TMDB. There is currently no upload interface; content must be connected to the catalog source before it can appear in the app.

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

To enable persistent stats, create a Supabase project and run [`supabase/schema.sql`](supabase/schema.sql) in its SQL Editor. Copy `.env.example` to `.env.local`, then set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` from the project settings. Keep the service-role key server-only; never expose it with a `NEXT_PUBLIC_` prefix. Set the same variables in the deployment environment.

Stats remain unavailable until Supabase is configured. The app does not show a fabricated percentage when there is no rating data.

## Ratings & Reviews

Title details include anonymous 1-5 star ratings and reviews. Each browser ID can publish or update one review per title; the ten most recently updated reviews and the title-wide average are shown. Browser IDs are not verified accounts, so reviews should not be treated as verified-person feedback.

The reviews table and RPC functions are included in [`supabase/schema.sql`](supabase/schema.sql). Apply the updated schema to the Supabase project and configure `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` before reviews can be loaded or submitted. Review text is limited to 500 characters.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Content Upload

Open `/admin` to add Movies, Series, Anime, or K-Dramas to `data/shows.json`. Movies are stored as a one-episode title and appear in the Movies row automatically.

Set `ADMIN_UPLOAD_TOKEN` in `.env.local` to protect uploads, then enter the same token in the admin form:

```env
ADMIN_UPLOAD_TOKEN=your-long-random-token
```
