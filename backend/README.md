# Mobile-Adda Backend

REST API for the Mobile-Adda mobile shop and service centre app. Built with Node.js, Express, Prisma, and PostgreSQL.

## Setup

```bash
npm install
cp .env.example .env
npx prisma generate
npx prisma migrate dev
npm run dev
```

## Scripts

- `npm run dev` — start server with nodemon
- `npm start` — start server in production mode
- `npm run build` — generate Prisma client
- `npm run prisma:migrate` — run database migrations
- `npm run prisma:studio` — open Prisma Studio
