@echo off
title Maison Decor - deploy to Vercel
cd /d "%~dp0"
echo This uploads the whole folder to Vercel and publishes the website.
echo First time: it asks you to log in (use the browser window that opens).
echo Answer the questions: Set up and deploy = Y, link to existing project = N,
echo project name = maison-decor, directory = ./ , change settings = N
echo.
call npx vercel@latest --prod
echo.
pause
