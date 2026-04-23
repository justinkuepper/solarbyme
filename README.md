# SolarBy.Me

SolarBy.Me connects interested consumers with community solar operators. Using public datasets, consumers can find community solar projects near them. Consumers can also express interest in community solar, enabling developers to see where high levels of interest exist for future projects.

## Stack and why

- **TypeScript + Node (Express 5)** — Picked over NextJS for this project because I wanted the GraphQL and import pieces to be legible without framework boilerplate. NextJS is what I'd reach for on a larger service where the structure pays for itself.
- **Drizzle ORM + `drizzle-kit`** — Picked over Prisma because it reads like SQL (no DSL), infers types directly from the schema, and has no separate query engine process. The trade-off is less batteries-included than Prisma Studio.
- **GraphQL Yoga + Pothos** — Picked Yoga over Apollo because it's smaller and ships with sensible defaults. And chose Pothos over SDL-first because the schema and the TypeScript types come from one place instead of two -- a single source of truth.
- **`exceljs`** — Picked ExcelJS because it's MIT licensed and well maintained.
- **`zod`** — Picked Zod to enforce input shapes for ENVs, XLSX rows, and GraphQL inputs.
- **Postgres** — Picked Postgres because it's a good default for this workload.

## Running locally

**Prerequisites:**

- Node 25.9.0
- Postgres 18, running locally or reachable via `DATABASE_URL`

**Setup:**

```bash
cp .env.example .env       # then fill in DATABASE_URL and PORT
npm install
npm run db:migrate         # apply Drizzle migrations
npm run dev                # starts the API on http://localhost:3000
```

GraphQL endpoint: `http://localhost:3000/graphql`

**Running the importer:**

```bash
npx tsx src/importers/nlrdata.ts path/to/file.xlsx SheetName
```

## Project layout

```
src/
  index.ts           app bootstrap (Express + Yoga)
  env.ts             typed env loader (zod-validated)
  db/
    client.ts        pg Pool + Drizzle instance
    schema.ts        table definitions
    migrations/      drizzle-kit generated SQL
  importers/
    nlrdata.ts       XLSX → rows → DB pipeline
  graphql/
    builder.ts       Pothos schema builder
    schema.ts        composed types + queries
    types/           one file per GraphQL type
drizzle.config.ts    drizzle-kit config
```

## Status

Public dataset is loaded into Postgres and made available via a GraphQL endpoint.
