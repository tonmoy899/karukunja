# Deployment
1. PostgreSQL (Neon/Supabase/RDS). Set `DATABASE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_SITE_URL` (https), `CRON_SECRET`.
2. `npx prisma migrate deploy`, then run `prisma/migrations/extra_constraints.sql` once. `npm run db:seed`. `npm run admin:create`.
3. Deploy (Vercel or `npm run build && npm start` behind HTTPS).
4. **Cron (required):** every minute `GET /api/cron/maintenance` with `Authorization: Bearer $CRON_SECRET`. It sends queued emails and cancels unpaid online orders after the hold window, releasing stock.
5. Email: set `EMAIL_PROVIDER` to an HTTP provider (`EMAIL_API_URL`, `EMAIL_API_KEY`) — default `console` only logs.
6. Cloudinary vars for image upload. Set `PAYMENT_MODE=live` only after gateway credentials are tested; keep `sandbox` otherwise (simulator route is disabled in live).
7. Rotate/never commit `.env`. Back up the database.
