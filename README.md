# Quickfolio

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app). It uses [Prisma](https://www.prisma.io) + PostgreSQL for the database, [better-auth](https://www.better-auth.com) (with GitHub OAuth) for authentication, and [UploadThing](https://uploadthing.com) for file uploads.

## Getting Started 

### Prerequisites

- Node.js 18+
- [Docker](https://www.docker.com/) (to run PostgreSQL locally)
- A [GitHub OAuth App](https://github.com/settings/developers) (for login)
- An [UploadThing](https://uploadthing.com/dashboard) account/token

### 1. Install dependencies

```bash
npm install
# or
yarn install
# or
pnpm install
# or
bun install
```

### 2. Start PostgreSQL with Docker

A `docker-compose.yml` is included, preconfigured with the credentials expected by `DATABASE_URL` below:

```bash
docker compose up -d
```

To stop it later:

```bash
docker compose down
```

Alternatively, run a plain container without Compose:

```bash
docker run --name quickfolio-postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=randompassword \
  -e POSTGRES_DB=fileupload \
  -p 5432:5432 \
  -d postgres
```

### 3. Configure environment variables

Copy the example env file and fill in the values:

```bash
cp .env.example .env
```

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | Postgres connection string. Matches the Docker container above by default: `postgresql://postgres:randompassword@localhost:5432/fileupload?schema=public` |
| `UPLOADTHING_TOKEN` | API token from your [UploadThing dashboard](https://uploadthing.com/dashboard) |
| `BETTER_AUTH_SECRET` | Random secret used to sign sessions. Generate one with `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | `http://localhost:3000` for local development |
| `NEXT_PUBLIC_BETTER_AUTH_URL` | Same as `BETTER_AUTH_URL`, exposed to the client |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | From a [GitHub OAuth App](https://github.com/settings/developers). Set the callback URL to `http://localhost:3000/api/auth/callback/github` |

### 4. Run database migrations

With the Postgres container running and `.env` configured, apply the Prisma schema:

```bash
npx prisma migrate dev
```

This also generates the Prisma client into `lib/generated/prisma`.

### 5. Run the development server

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

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
