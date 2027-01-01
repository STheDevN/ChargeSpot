> **Worldwide finder** — See [coverage, attribution, configuration and updates](DIRECTORY.md).

> **Updated implementation** — Start with [setup, verification and integration limits](IMPLEMENTATION.md). The following document is the original product brief.

# EV Charging Station Finder & Partner Onboarding Platform

A full project README for building an EV charging station finder, locator, booking, and landowner onboarding platform from scratch. The platform serves two sides: EV drivers who want to find and use chargers, and property owners such as highway hotels, landowners, petrol pumps, and commercial spaces that want to launch charging stations on their own land.

## Project Overview
This product is a two-sided EV infrastructure platform. On the demand side, it helps EV users discover nearby charging stations, see charger details, availability, compatible connector types, route suggestions, and reservations. On the supply side, it helps hosts apply to establish new charging stations by submitting land, utility, business, and site-readiness details for review.

The goal is to create a scalable web platform that starts as a finder and locator MVP, then expands into partner acquisition, charger-network integrations, booking, payments, analytics, and roaming support. Core user-value areas commonly include station discovery, geolocation, station detail pages, real-time status, slot booking, ratings, and admin management.

## Problem Statement
EV drivers often face uncertainty about where to charge, whether a station is available, which connector is supported, and whether a stop fits their route. At the same time, landowners and roadside businesses may want to enter EV charging but lack a structured digital workflow for feasibility capture, onboarding, and operations setup.

This project solves both problems in one product:
- **Driver web app** for station finding and charging journey planning.
- **Host onboarding flow** for new station setup inquiries from landowners, highway hotels, petrol pumps, restaurants, malls, and fleets.
- **Operator/admin panel** for approving sites, managing listings, and tracking station performance.

## Product Vision
Build a platform similar in spirit to a charging discovery app, but with an additional B2B growth engine for charger-host acquisition. The long-term vision is to become a marketplace and infrastructure-enablement layer connecting EV users, site hosts, charger operators, and network integrations through open charging standards and interoperable software.

## Target Users
1. **EV drivers**
   - Need nearby charging stations.
   - Want live availability, pricing, and connector compatibility.
   - Need route planning and optional slot booking.
2. **Landowners and host partners**
   - Own roadside land, hotel property, petrol pumps, commercial lots, or parking space.
   - Want to apply to set up EV charging on their land.
   - Need a simple onboarding workflow and feasibility guidance.
3. **Charging operators/admins**
   - Need to verify sites, manage station listings, and monitor usage.
   - Need integrations with charger-management systems and interoperability protocols.

## MVP Scope
Start with a lean MVP instead of building everything at once. The MVP should focus on verified station discovery and a basic host onboarding workflow.

**MVP for drivers:**
- User sign up and login.
- Current location access and map-based search.
- Nearby station list and station detail page.
- Charger type, speed, connector, and compatibility display.
- Availability status.
- Navigation handoff to Google Maps.
- Ratings and issue reporting.

**MVP for landowners:**
- “List your property” / “Start a charging station here” form.
- Property type, land size, road access, city, state, parking slots, power availability.
- Photos, electricity connection details, and contact information.
- Simple lead scoring and admin review queue.

**MVP for admins:**
- Admin login.
- View and approve host applications.
- Add and edit charging stations.
- Moderate station reports and reviews.
- Track basic KPIs.

## Future Versions
After MVP validation, the platform can add:
- Slot booking and reservation.
- Payment gateway and pay-per-charge flows.
- Subscription plans for frequent users.
- Partner dashboards for landowners and operators.
- AI-assisted station recommendations and Queue prediction.
- Lead feasibility score for host sites.
- Roaming and interoperability with external networks using OCPI.
- Charger communication with backend systems using OCPP.

## Suggested Tech Stack
**Frontend:**
- **Responsive Web App (Drivers, Landowners, Admins):** React.js with Vite, TypeScript, Tailwind CSS, and shadcn-ui. 

**Backend:**
- **API:** Node.js, FastAPI, or Django.
- **Database:** PostgreSQL with PostGIS for geo-queries.
- **Cache:** Redis.
- **File storage:** S3-compatible object storage.
- **Auth:** JWT or OAuth-based authentication (e.g., Supabase).

**Integrations:**
- Maps and location: Google Maps Platform, Mapbox, or Leaflet.
- Notifications: Email and SMS/WhatsApp integrations.

## Database Design
Core entities:
- `users`, `roles`, `user_profiles`
- `stations`, `chargers`, `connector_types`
- `station_images`, `station_reviews`, `station_reports`
- `reservations`, `charging_sessions`
- `host_applications`, `host_application_documents`, `host_status_history`

## Key Business Metrics
**Demand metrics:** Monthly active users, Search-to-navigation conversion, Station detail page open rate, Reservation conversion rate, Repeat usage rate.
**Supply metrics:** Number of host applications, Approval rate, Site-visit rate, Partner activation rate, Average time from application to approval, Cost per acquired host.

## Development Tips
- Keep booking optional in MVP.
- Treat host onboarding as a lead-generation system before turning it into a full operations product.
- Build admin tools early, because operational control matters as much as the user app.
