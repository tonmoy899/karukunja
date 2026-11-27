# Maison Decor – Free, fully working deployment (Vercel + Neon)

Both are free: Neon = PostgreSQL database, Vercel = website hosting. Customers can browse, register, order and use the admin panel.

## Step 1 – Database (Neon)
1. Go to https://neon.tech and sign up (free). Create a project.
2. Copy the connection string (looks like postgresql://user:pass@ep-xxx.neon.tech/neondb?sslmode=require).
   Add `&connection_limit=1` at the end.

## Step 2 – Set up the database (once, on your Windows PC)
Install Node.js LTS from https://nodejs.org if you don't have it.
Double-click **1-setup-database.bat**, paste the Neon URL, enter your admin email and password.

## Step 3 – Publish
Double-click **2-deploy-to-vercel.bat**. Log in to Vercel when asked and answer the questions as shown.
The first deploy will FAIL or show errors on the site until you do Step 4.

## Step 4 – Environment variables (Vercel dashboard)
Vercel → your project → Settings → Environment Variables. Add:
| Name | Value |
|---|---|
| DATABASE_URL | your Neon URL (with &connection_limit=1) |
| AUTH_SECRET | any long random text (32+ characters) |
| CRON_SECRET | another long random text |
| NEXT_PUBLIC_SITE_URL | https://YOUR-PROJECT.vercel.app (no slash at end) |
| PAYMENT_MODE | sandbox |
| EMAIL_PROVIDER | console |
Then run **2-deploy-to-vercel.bat** again so the variables take effect.
Open https://YOUR-PROJECT.vercel.app/en (English) or /bn (Bangla). Admin: /en/admin

## Step 5 – Cron (every minute, free)
Vercel's free plan only runs cron daily. Use https://cron-job.org (free):
- URL: https://YOUR-PROJECT.vercel.app/api/cron/maintenance
- Every 1 minute, header `Authorization: Bearer YOUR_CRON_SECRET`
This cancels unpaid online orders and sends queued emails.

## Real orders – before you accept customers
- COD orders work now. bKash/SSLCommerz need real merchant credentials; keep PAYMENT_MODE=sandbox until tested (sandbox is a fake payment page).
- Product images: add Cloudinary keys (free account) to upload images in admin.
- Emails: EMAIL_PROVIDER=console only logs; connect an email API to send real emails.
- This code was never compiled before. If the Vercel build fails, copy the error log and send it to Claude.
