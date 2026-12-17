# Zalseef Estates Mbarara

The React site and private management page share a domain. The public navigation has no admin link.

## Run and test

Use Node 24 at the repository root.

```powershell
npm ci --prefix zalsee-estates
npm run dev
npm test
npm run build
```

Open the printed loopback address. Append `/manage` to sign in. In local mode the key is generated in `%LOCALAPPDATA%\ZalseefPreview\owner-key.txt`. The preview saves to that folder, separately from Git and the hosted database. Keep Vite on loopback. Without cloud variables, a static deployment provides a read-only catalogue.

## Hosted management

Use the business email and password at `/manage`. Provision the account with email already confirmed in Supabase Auth. Password hashes stay in `auth.users`. Public signups should stay disabled. Access requires a confirmed Auth user whose ID is in `private.estate_admins`. Set the site's exact management URL in Supabase Authentication URL Configuration. Set `VITE_ZALSEEF_URL` and `VITE_ZALSEEF_PUBLISHABLE_KEY` only for the intended website environment. Never put an admin key in a browser variable. To use live data locally put the two public settings in `zalsee-estates/.env.cloud.local` and run `npm --prefix zalsee-estates run dev:cloud`. Changes in this mode affect the shared database.

- Add new properties as drafts. A public listing needs a photo. Available listings appear in search. Sold and reserved listings keep their detail pages. Archive to hide an entry without deleting it.
- The photo library links to the records using each image. Uploads go to private Storage. Removing a reference keeps the underlying file for recovery. Previously issued image links expire within an hour.
- Enquiries are contact and seller form submissions. Track follow-up in the inbox. Counts measure detail-page loads and clicks on the property WhatsApp button. A click does not establish a completed message or sale.
- The log displays the last 250 changes. Conflicting content saves require a reload. Keep enquiries private and periodically review retention and unused uploads.

## Project layout

- `zalsee-estates/src/admin` contains the dashboard and editors. `src/data` contains validation and the local and Supabase clients.
- `zalsee-estates/public/images` contains the original brand, people and plot assets. The JSON files in `src` are the initial inventory.
- `preview-api.js` and `preview.test.js` implement and test the local service.
- `supabase/migrations` contains the initial schema, access policies, RPCs and private bucket. Apply once to an empty project. From the app folder run `node scripts/seed.mjs <temporary-sql-path>` with server-only SUPABASE_URL and SUPABASE_SECRET, then apply the generated SQL to that project. The importer compresses and deduplicates images and never replaces the existing site row.
- Vercel builds from the repository root using `vercel.json`. Confirm the website project and review its preview before promoting.
