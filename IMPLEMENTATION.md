# ChargeSpot implementation and release guide

The UI uses the repository's ChargeGo branding. The original README below its new introduction is a product brief. This guide describes the delivered code.

## Local setup

Use Node 24, npm and a separate Supabase staging project. Run the following in the extracted directory.

```sh
npm ci --ignore-scripts
cp .env.example .env.local
npm run check
npm run dev
```

Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY for account features and local feeds. Directory search works without them. The sample values are local placeholders. The ZIP excludes the uploaded environment and linked project metadata. Never put a service role, payment secret or charger password in a VITE variable.

For an empty Supabase project, apply the four SQL files in supabase/migrations in filename order. The baseline replaces the destructive schema script. It assumes Supabase Auth, Storage, anon and authenticated roles and standard public schema permissions. Set the Auth site URL and allow the reset-password redirect. Register the first user, then assign the admin role from the trusted database console using that user's UUID.

```sql
insert into public.user_roles(user_id,role)
values ('REPLACE_WITH_USER_UUID'::uuid,'admin')
on conflict do nothing;
```

For an existing project, back up data and compare the live schema, policies, grants and triggers with the baseline. Do not replay the baseline over existing tables. Test the later migrations in a staging clone after reconciling any drift. Mark the baseline applied in the migration history only if equivalent. No deployed database was inspected or changed. The upgrade removes self-assigned operator roles for new requests and restricts infrastructure writes to administrators. Review existing grants and previously assigned roles. Move any old documents from host_documents into private application_documents paths under the owner's UUID before associating them. The migration does not copy old files or parse existing free-text documents. Retain the backup for rollback.

## Operational walkthrough

1. In /admin/stations create a station, reopen Edit & manage chargers, add a charging unit and plugs, then publish it. Manual availability expires after 15 minutes. The finder refreshes local data every minute. Visibility, geographic pagination and performance at network scale still need staging tests. The finder pages through active public stations in the viewport. Map points are grouped by zoom.
2. Set VITE_OCM_API_KEY for optional Open Charge Map API updates. It is browser-visible. Use a restricted key or a provider proxy. The bundled OpenStreetMap and Open Charge Map directories work without credentials. External details are read-only for reviews, reports and bookings. Source ratings, prices and status are not invented. The saved plug filter is per browser. Vehicle make/model lookup is not included. Plan stop ranks a single stop by straight-line detour and rating with a range reserve. Verify road distance in Google Maps.
3. Use /build or /partner to submit an application. Drafts can be saved on the final step. Dashboard supports contact edits and submission, not full multi-step draft restoration. The feasibility score uses parking, area, load and traffic. It is separate from the eligibility questionnaire. Admins review in /admin/applications. Approval provisions a role and an unverified organization when absent. Verify it under Organizations after independent checks. Link the organization UUID in the station editor. The dashboard Trips tab shows notifications, saved stations, bookings, session history and verified owner statistics. Settings contains inquiries, support details and the audit feed.
4. Reservations use server-side connector locking. They are for 15–240 minutes, within 30 days, and cancellable before start. They do not command chargers or guarantee exclusive hardware access. Estimated remaining time uses recent completed sessions longer than elapsed charging time, with at least five samples. Repeated weekly fault reports prompt inspection. These are heuristics, not trained forecasting or diagnostic models.
5. The help widget gives local guidance by default. VITE_CHAT_ENABLED=true expects an independently deployed Supabase chat streaming function. The project does not include a hosted AI service.

## Optional integration gateway

Run npm run gateway with server-only environment variables injected by your process manager. The Node server listens on 127.0.0.1 port 8787 by default. Use a TLS reverse proxy for /api/* and WebSocket upgrades on /ocpp/*, with request limits. Configure SUPABASE_URL, SERVICE_ROLE_KEY and APP_URL. Keep the gateway isolated until staging acceptance. Never expose the private environment through the static web server.

- DEVICES is a JSON object keyed by the provisioned charger ID. Each entry needs password, ports mapping connector numbers to database connector UUIDs, rate in INR paise per kWh, optional hourly rates by UTC hour and optional commission percentage. TAGS maps authorized idTags to user UUIDs. Provision charger_devices and set EVSE source_system and charge point identifiers first. Use unique high-entropy credentials from a secret manager.
- OCPP 1.6 JSON supports Basic authentication over WSS, BootNotification, Heartbeat, StatusNotification, Authorize, StartTransaction and StopTransaction. POST /api/command with an admin Supabase bearer token and JSON fields device, port, action and a tag for start. A queued response only confirms dispatch. Hardware acknowledgement tracking, offline replay, meter streaming, charger-side reservation enforcement, 2.0.1 and certification remain open.
- OCPI_LOCATIONS, OCPI_TOKEN and OCPI_MAP enable polling a configured Locations response every minute. Supply the token in the form required after the Token prefix. Map locationId/evseUid to an array of local connector UUIDs. This reads one response and updates known connectors. Full OCPI discovery, pagination, push, roaming authorization, CDRs and settlement remain open.
- Use Stripe test mode first. Set STRIPE_KEY, WEBHOOK_SECRET, PLAN_PRICE for a recurring price, APP_URL and VITE_BILLING=true. Direct checkout.session.completed, charge.refunded and customer.subscription.* events to /api/stripe. The Trips tab pays completed sessions via hosted Checkout and shows invoice links after confirmed payment. Membership gives a 10% rate reduction. POST /api/refund with admin bearer token and JSON id for a full session refund. Before real charges, validate tax, metering, webhook ordering, retries, expired checkout recovery, subscription lifecycle and reconciliation. Commission is reported, not disbursed. No live payment was initiated.
- NOTIFY_URL and NOTIFY_TOKEN enable an optional server-side HTTPS relay for application updates. It receives a user UUID and message with an idempotency key. Configure verified recipients, channel consent, retries and deduplication in your relay. Email, SMS and push delivery require that external service. In-app updates work without it.

## Verification and release boundaries

npm run check runs TypeScript, zero-warning ESLint, Vitest, a simulated WebSocket session with a local REST stub, protocol checks, PGlite SQL tests and a Vite build. The SQL tests substitute auth and storage schemas and skip pgcrypto extension installation. They cover migrations, approval controls, notifications, organization creation, conflicting slots, rebooking, status history, pricing and wait estimates. They cannot validate hosted Storage ACLs, multi-connection contention or external services. CI mirrors the local checks.

Before release, exercise signup, email recovery, user switching, upload and signed-link expiry, moderation, real-provider status changes, authorization, concurrent reservations, payments and refunds in staging. Add abuse prevention for public inquiries and bookings, enforce data retention, test backups, validate charger credentials and run load tests. Do not treat this package as certified for live charging or payment operations.
