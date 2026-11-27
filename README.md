# JNC International Trading — Website Starter

A responsive company website and lightweight B2B trading portal built with Next.js, Tailwind CSS, and Supabase.

## Included
- Public homepage, About, Products, Services, Contact
- Searchable product catalogue and product inquiry form
- Admin sign-in (Supabase Auth)
- Admin dashboard with product, inquiry, and quotation views
- Product create/edit/delete and stock status
- Inquiry status updates
- Quotation creation and PDF download
- Supabase SQL schema, indexes, and row-level security policies

> Important: This is a starter implementation. Company profile, actual products, contact details, logo, certifications, and business claims are placeholders and must be verified with JNC before publication.

## 1. Install
```bash
npm install
cp .env.example .env.local
```
On Windows PowerShell:
```powershell
Copy-Item .env.example .env.local
```

## 2. Set up Supabase
1. Create a Supabase project.
2. Open **SQL Editor** and run `supabase/schema.sql`.
3. In **Authentication → Users**, create the administrator user.
4. Copy the Project URL and anon/public key into `.env.local`.
5. Keep the Supabase service-role key private. This project does not need it in the browser.

## 3. Run
```bash
npm run dev
```
Open http://localhost:3000. Sign in at `/admin/login` using the Supabase user you created.

## 4. Deploy
Push to GitHub, import the repository in Vercel, add the same environment variables, and deploy.

## Suggested launch checklist
- Replace sample company copy and contact details with verified information.
- Upload approved product photos and confirm product categories.
- Add your actual company logo and legal business information.
- Test admin login, inquiry submission, and PDF quotations.
- Review Supabase RLS policies and privacy requirements before production.
