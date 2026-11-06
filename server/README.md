# Sonali Enterprises ERP - Backend

Node.js (Express + TypeScript) backend for the ERP system.

## Setup Instructions

1. **Install Dependencies**
   Navigate to the `/server` folder and run:
   ```bash
   npm install
   ```

2. **Start the Database**
   Ensure Docker is running, then run from the root of the repo (`f:\Sonali_enterprises`):
   ```bash
   docker-compose up -d
   ```

3. **Configure Environment**
   Create a `.env` file in the `/server` directory:
   ```env
   DATABASE_URL="postgresql://postgres:<database-password>@localhost:5432/sonali_erp?schema=public"
   JWT_SECRET="<random-secret-at-least-32-characters>"
   JWT_REFRESH_SECRET="<different-random-secret-at-least-32-characters>"
   SEED_ADMIN_PASSWORD="<unique-initial-password-at-least-12-characters>"
   PORT=3000
   ```

4. **Run Prisma Migrations**
   ```bash
   npm run prisma:migrate
   ```

5. **Seed the Database**
   ```bash
   npx ts-node prisma/seed.ts
   ```

6. **Start the Server**
   ```bash
   npm run dev
   ```

## Tech Stack
- Express + TypeScript
- Prisma ORM
- Zod for Validation
- PostgreSQL
- Node-Cron for scheduled jobs
