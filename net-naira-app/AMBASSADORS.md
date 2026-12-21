# Ambassador portal

Apply migrations 001 through 005 in order in Supabase. Existing deployments that have already applied 001–004 need only 005. Back up the database before applying migrations. The application requires the existing Supabase URL and anonymous key, and APP_URL set to the public HTTPS application origin.

An administrator signs in with a Supabase Auth account whose trusted app_metadata.role is admin. Open Administration → Ambassador management to create an invitation and campaign. Share the displayed invitation link with the ambassador. They must sign up or sign in using the invited email and confirm it. The workspace links the confirmed account to the invitation and opens the ambassador portal. Administrators activate campaigns by setting their status to Active once the campaign is ready. A campaign must be within its dates to accept registrations.

Share the campaign URL shown in the portal. The registration route stores the code in a secure, HTTP-only cookie. Enrolment claims it after email confirmation and profile creation. The cookie lasts seven days and must be present in the browser used to enrol. Each participant can have one attribution across the ambassador and participant referral systems.

Verified registrations require a confirmed email and completed profile. Activated participants have completed at least one scenario. Account distribution reflects the current simulation tier. The existing database does not provide verified purchase records, so the portal does not label tier counts as purchases. Connect a verified payment ledger before reporting paid subscriptions separately. Campaign verification requirements are recorded as instructions; the current automated verification uses confirmed email and profile completion.

Compensation is a fixed agreement recorded when the campaign is created. Administrators record deliverables and verification, approve the record, then record the payment date when payment has occurred. The system does not transfer funds.

## Verification

Use an administrator, two ambassador accounts and a new participant in a test Supabase project. Confirm invitation acceptance, campaign link attribution, duplicate rejection, scenario activation, CSV export and payment approval. Attempt to query another ambassador's records with each ambassador's access token and verify that RLS returns no rows. Verify that ordinary participants cannot call administrator RPCs. Check that participant referral links continue to work and cannot claim a participant already attributed to an ambassador.
