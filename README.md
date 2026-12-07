# Narayani Home Foods – hosting with cloud data (use on any device)

Files:
- public/index.html  – the app (the updated HTML)
- worker.js          – small server that stores your data in a Cloudflare D1 database
- wrangler.toml      – settings (you only edit the database_id line)

## 0. FIRST: save your existing data
Open your OLD address in the browser where you entered data -> Backup & Restore -> Export full JSON backup.
Keep that file. Never skip this step.

## 1. Create the database (Cloudflare dashboard, free, no card)
Storage & Databases -> D1 SQL Database -> Create database -> name: nhf.
Copy its Database ID and paste it into wrangler.toml (database_id = "...").

## 2. Put the 3 items in your GitHub repo
Repo root:   worker.js, wrangler.toml
Folder public/:  index.html   (rename nothing; it must be called index.html)

## 3. Deploy
Workers & Pages -> your worker "narayani-system" -> Settings -> Builds -> Connect to the GitHub repo
(or create a new Worker from the repo). Every GitHub change then deploys automatically.
(Alternative on your computer: npm i -g wrangler, wrangler login, wrangler deploy)

## 4. Set the password
Worker -> Settings -> Variables and Secrets -> Add -> type Secret, name APP_PASSWORD, value = a strong password -> Deploy.

## 5. First open
Open https://narayani-system.narayanihomefoods.workers.dev, enter the password.
- Empty cloud + data already in this browser -> it is uploaded automatically.
- Otherwise use Backup & Restore -> Restore from JSON backup with the file from step 0.
On every other phone/computer: open the same link, enter the same password. Data syncs automatically.
