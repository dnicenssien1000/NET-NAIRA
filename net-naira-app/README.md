# NET NAIJA application

The public landing page retains the supplied template and artwork. The participant workspace uses a separate, restrained application layout. All points and events are fictional.

## Run locally

Use Node.js 20.9 or newer and pnpm.

```sh
pnpm install
pnpm dev
```

Open http://localhost:3000. Join from the landing page to create a local demonstration profile. The workspace is at /workspace/overview. The local demonstration stores progress in browser storage and is not a shared account.

For a production build, run `pnpm typecheck` and `pnpm build`. After editing the standalone landing template in ../net-naira-prototype, run `pnpm sync-landing` to refresh the public copy.

## Connect Supabase

1. Create a Supabase project and run `supabase/migrations/001_initial.sql` in its SQL editor on a fresh database.
2. Edit `.env.local` or copy `.env.example` to it if it does not exist. Set `SUPABASE_URL` to the project URL and `SUPABASE_ANON_KEY` to the project's publishable or legacy anon key. Never put a service-role key in this application.
3. Enable email/password authentication. Set the Auth Site URL to your application origin, such as http://localhost:3000 during development. Configure a suitable SMTP provider before a public pilot.
4. In the Confirm signup email template, use the following link:

   `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`

   In the Reset password template, use:

   `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`

5. Restart the app. Create a participant, confirm the email, complete a scenario and verify the activity and report.
6. To grant an administrator access, set the user's **app_metadata.role** to `admin` using the Supabase dashboard or a trusted server-side admin operation. Sign in again to refresh the token. Visit /admin. Never use user-editable metadata for authorisation.

The migration enables row-level security. Participant decisions and point calculations use a database function. Administrator changes to scenario availability are audited by a database trigger. The application uses HTTP-only cookies for sessions. Test the configured authentication, RLS policies, email links and recovery flow in a staging project before launch.

## Local admin preview

Without Supabase, /admin is available only when `ADMIN_PASSWORD` (at least 12 characters) and `ADMIN_SESSION_SECRET` (at least 32 characters) are set in `.env.local`. This preview uses sample research records and a local server file for availability and audit entries. It is intended for development on a single machine. Live admin access uses Supabase roles instead.

This workspace already has randomly generated local-preview credentials in the ignored `.env.local` file. Keep this file private.

## Browser audit

With the server running on port 3000, run `node --env-file=.env.local scripts/audit.mjs` from this directory on Windows with Edge installed. Screenshots and the report are saved under `.data/audit`. Set `EDGE_PATH` if Edge is installed elsewhere.

## Before a public pilot

Review consent wording, retention and deletion procedures with appropriate Nigerian legal and data-protection advisers. Configure HTTPS, production SMTP, monitoring, rate limits at the hosting layer, backups and a tested process for participant data requests. The browser demo and local admin storage are unsuitable for collecting research data. The live connection requires staging verification after project credentials are supplied.

## Design and interaction notes

The application uses a consistent sidebar, restrained surfaces, compact tables, keyboard-accessible activity details and reduced-motion support. The landing page keeps the existing NET NAIJA identity and supplied illustrations. No feature collects bank details or processes real money.

## Google single sign-on and live network

1. Set `SUPABASE_URL`, `SUPABASE_ANON_KEY` (publishable/anon key), and `APP_URL=http://127.0.0.1:3000` in the private `.env.local` file. Set `SSO_PROVIDERS=google`. Never use a service-role key here.
2. Run `001_initial.sql` followed by `002_network.sql` in the Supabase SQL editor. If 001 has already been applied, run only 002.
3. In Google Cloud, create an OAuth web client. Add the Supabase callback URL shown in the Google provider settings as an authorised redirect URI. Enter the Google client ID and secret in the Supabase Google provider settings.
4. In Supabase Auth URL configuration, set the site URL to your APP_URL and allow `http://127.0.0.1:3000/auth/callback`. For production use your exact HTTPS origin and callback URL instead.
5. Restart the app. Sign in with Google, complete the consent form, then test the referral link and opt-in rankings with two verified accounts. Google and Supabase credentials remain in their respective private configuration.
6. Configure the email templates and SMTP as described above if email/password sign-in is also enabled.

The network migration adds private invitation codes, verified registration attribution and opt-in rankings. Recognition has no cash value. The performance ranking currently scores risk recognition and scenario completion out of 55. Additional assessment categories remain unscored. Paid plans are described under Flutterwave payments below.

Micro-interactions respect the system reduced-motion preference. The account count, geometric reveal, progress bar and navigation transitions use short animations.

## Guided walkthroughs

Participant and administrator overviews include contextual, keyboard-accessible walkthroughs. Use the replay button on an overview or the participant Settings and Help links. Local previews remember the status on the device. For connected accounts, apply `supabase/migrations/003_onboarding.sql` after 001 and 002 to store status per user and audience.

The application remains an educational simulation. Points have no cash value. The only payments are optional Standard and Premium learning-access plans (see Flutterwave payments below). It does not manage paid courses, calculate recruitment compensation or execute transfers.

## Free College catalogue

Apply `supabase/migrations/004_education.sql` after migrations 001–003. It creates the course catalogue, ordered lessons, enrolments, progress records and private `education-assets` storage bucket. An authenticated administrator can manage courses at `/admin/college`. Participants can enrol in published free courses at `/workspace/college`.

Uploads accept JPEG, PNG, WebP, PDF and MP4 files up to 20 MB. Storage access is governed by database policies and short-lived signed URLs. Test uploads, enrolment, access denial and lesson completion in a staging Supabase project before use.

Instructor earnings, refunds and transfers are not implemented.

## Deploy on Vercel

1. Import the GitHub repository into Vercel. Select **net-naira-app** as the Root Directory and **Next.js** as the framework. The checked-in landing assets are already included.
2. In Project Settings → Environment Variables, set `SUPABASE_URL` to the project URL and `SUPABASE_ANON_KEY` to the Supabase **publishable** or legacy **anon** key. Never use a secret/service-role key here.
3. Set `APP_URL` to the exact HTTPS production origin, for example `https://your-project.vercel.app`, and `SSO_PROVIDERS=google`. Apply these to Production and separately configure Preview if needed.
4. In Supabase SQL Editor, apply migrations 001, 002, 003 and 004 in order to a fresh project. Apply only migrations not already run. Back up existing data before applying changes.
5. In Supabase Auth URL Configuration, set Site URL to the production origin and add `https://your-project.vercel.app/auth/callback` to the redirect allowlist. Configure Google in Supabase Auth using the Google OAuth client and the Supabase callback URL shown there.
6. Deploy or redeploy after changing environment variables. Test Google sign-in, enrolment, private course assets and administrator permissions in staging before opening access. Grant admin access via trusted `app_metadata.role=admin` in Supabase.

On Vercel, the app returns a setup notice if the database URL or key is missing. Local previews can still run without Supabase. Do not commit `.env.local` or use a service-role key.

## Flutterwave checkout

Standard costs NGN 2,500 and Premium costs NGN 5,000. Landing-page buttons and My Account open hosted Flutterwave checkout for signed-in users. The server verifies the transaction and amount before changing the account tier. Upgrades charge the full listed price.

Apply 006_payments.sql after migrations 001–005. Set FLW_SECRET_KEY, FLW_SECRET_HASH, SUPABASE_SERVICE_ROLE_KEY and APP_URL in the server deployment environment. Keep all keys private. Configure the Flutterwave webhook URL to APP_URL/api/webhooks/flutterwave with the matching secret hash. Test with Flutterwave test keys and a test transaction before enabling live payments.
