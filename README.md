# Dipesh Malla, portfolio

My portfolio site, with a blog and an admin to manage everything on it.

**Live:** https://dipeshmalla.vercel.app

## What's in it

- Projects, skills and an about page
- A blog with share buttons
- A guestbook and public chat
- An admin at `/admin` for editing content and uploading pictures
- A 3D rickshaw ride through Nepalgunj at `/room`, where each project is a shop and fun projects have a mela

## Built with

- **Frontend:** React, TypeScript, Vite, Tailwind, GSAP (on Vercel)
- **Backend:** Express, Sequelize, PostgreSQL (on Render and Neon)

## Run it locally

You need Node.js 22. Start the backend first:

```bash
cd backend
npm install
cp .env.example .env    # set ADMIN_EMAIL and ADMIN_PASSWORD
npm run db:sync         # creates the tables
npm run db:seed         # adds sample content and your admin login
npm run dev             # http://localhost:4000
```

Without a `DATABASE_URL` it uses a local SQLite file. `db:sync` and `db:seed`
are only for a local database, never the live one.

Then the frontend, in a second terminal:

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev             # http://localhost:3000
```

## Deploy

Pushing to `main` updates the live site. First-time setup is in
[DEPLOYMENT.md](DEPLOYMENT.md).
