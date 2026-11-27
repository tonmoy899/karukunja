@echo off
title Maison Decor - one-time database setup
cd /d "%~dp0"
echo ==================================================
echo  ONE-TIME DATABASE SETUP (run only once)
echo  Needs: Node.js installed, and a Neon database URL
echo ==================================================
echo.
set /p DATABASE_URL=Paste your Neon DATABASE_URL and press Enter: 
set /p ADMIN_EMAIL=Admin email: 
set /p ADMIN_PASSWORD=Admin password (min 12 characters, avoid the %% character): 
echo.
echo [1/5] Installing packages (a few minutes)...
call npm install || goto :fail
echo [2/5] Creating database tables...
call npx prisma db push || goto :fail
echo [3/5] Applying safety constraints...
call npx prisma db execute --file prisma/migrations/extra_constraints.sql --schema prisma/schema.prisma || goto :fail
echo [4/5] Adding sample categories, products and coupon...
call npm run db:seed || goto :fail
echo [5/5] Creating admin account...
call npm run admin:create || goto :fail
echo.
echo DONE. Database is ready. Now run 2-deploy-to-vercel.bat
pause
exit /b 0
:fail
echo.
echo ERROR - setup stopped. Read the message above and send it to Claude.
pause
exit /b 1
