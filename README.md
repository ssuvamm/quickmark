# QuickMark

QuickMark is a minimal attendance tracking application built with Next.js, Convex, Tailwind CSS, and shadcn UI components.

## Features

- Team attendance tracking
- History view with day/week/month modes
- Shadcn-style calendar date picker
- Export attendance records to CSV
- Convex backend for sync and realtime data

## Project structure

- `src/app` - Next.js app routes and layout
- `src/components` - UI components including `HistoryView`
- `src/components/ui` - shadcn UI components (button, calendar, popover, etc.)
- `convex` - Convex backend functions, schema, and generated types

## Prerequisites

- Node.js 20+ (recommended)
- npm
- Convex CLI installed globally or via `npx`

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create or update `.env.local` with Convex settings:

```env
NEXT_PUBLIC_CONVEX_URL=https://<your-convex-deployment>.convex.cloud
CONVEX_DEPLOYMENT=prod:<your-deployment-slug>
CONVEX_DEPLOY_KEY=<your-deploy-key>
NEXT_PUBLIC_CONVEX_SITE_URL=https://<your-convex-site>.convex.site
```

3. Start the app in development:

```bash
npm run dev
```

This runs both the frontend and Convex backend in parallel using `npm-run-all`.

## Available scripts

- `npm run dev` - Start the frontend and backend in development mode
- `npm run dev:frontend` - Start the Next.js frontend only
- `npm run dev:backend` - Start the Convex backend only
- `npm run convex` - Start Convex backend only
- `npm run build` - Build the Next.js app for production
- `npm run start` - Start the production server after build
- `npm run lint` - Run ESLint

## Deployment

1. Build the app:

```bash
npm run build
```

2. Start the production server:

```bash
npm run start
```

3. Deploy Convex backend:

```bash
npx convex deploy
```

If you need to deploy Convex to a specific production deployment, ensure `CONVEX_DEPLOY_KEY` and `CONVEX_DEPLOYMENT` are set in `.env.local` or in a custom env file.

## Notes

- This project uses `npm` and `package-lock.json`.
- `bun.lock` and `Caddyfile` are not required for the current setup and can be removed.
- The history page includes a calendar date picker and row-based weekly view to keep the interface readable.
