# System Design — Healthcare Appointment Platform
> 800 words

## Architecture Overview

The platform is a three-tier web application: a React frontend with three role-based portals, a Node.js REST API handling core logic, and a PostgreSQL database as the single source of truth. Background jobs run on BullMQ backed by Redis. The primary design challenges are slot conflict prevention, leave management, notification reliability, and LLM failure graceful degradation.

## Double-Booking Prevention

The most critical constraint is that two patients must never book the same slot. A naive read-then-write approach fails under concurrent load: both requests read `status = 'available'`, both proceed, and both write a booking. The solution is PostgreSQL's `SELECT ... FOR UPDATE` inside an explicit transaction. When the first transaction acquires the row lock, all concurrent transactions queue behind it. The first transaction updates the slot to `'booked'` and commits; subsequent transactions then read the updated status and receive an "unavailable" error. This eliminates the race condition at the database level without requiring application-level distributed locks.

## Slot Hold Mechanism

Between the moment a patient selects a slot and confirms after filling the symptom form, the slot must be held to prevent another patient from taking it. The `slots` table carries a `status` column with values `available`, `held`, `booked`, and `cancelled`, plus a `held_until` timestamp. When a patient selects a slot, it transitions to `held` for 10 minutes. A BullMQ cron job runs every 60 seconds and releases all holds past their expiry by resetting them to `available`. This provides a fair user experience while preventing indefinitely locked slots.

## Doctor Leave Conflict Handling

When an admin marks a leave date, the system first queries all confirmed appointments on that date for that doctor. For each affected appointment: the status is updated to `cancelled`, a cancellation email is queued, and the associated Google Calendar event is deleted. Only after all conflicts are resolved is the leave record written. This ordering ensures no orphaned notifications and no patient-visible bookings for a leave period. Email dispatch is queued (not synchronous) so a temporary mail provider outage does not block the leave operation from completing.

## Notification Failure Handling

Notification dispatch is fully decoupled from the booking transaction. After a successful database commit, booking details are added to a BullMQ email queue and a Calendar queue separately. Each job is configured with three retry attempts using exponential backoff. Every dispatch attempt is logged to a `notification_log` table with its status (`pending`, `sent`, `failed`) and attempt count. This means: a failing mail provider does not roll back a valid booking; transient failures self-heal through retries; persistent failures are auditable.

## LLM Integration and Failure Handling

The pre-visit summary is generated after the patient submits the symptom form and before the slot is confirmed. If the LLM API call fails, the system stores a structured fallback summary with urgency `Medium` and three generic clinical questions, with a `generated: false` flag. The doctor's portal displays the fallback with a visible indicator. Post-visit summaries follow the same pattern — if generation fails, the doctor's raw notes are shown directly to the patient. The appointment system never breaks due to an external AI dependency.

## Database Design Choices

The `slots` table is pre-generated per doctor schedule rather than derived at query time, allowing `FOR UPDATE` locks to work cleanly. Prescriptions are stored as JSONB arrays — structured enough to drive medication reminders but flexible enough to accommodate variable drug lists. The `notification_log` table acts as an audit trail and retry source, separating operational state from business state.

## Security

JWT tokens carry the user's role. Every protected route passes through a role-guard middleware that validates before reaching the controller. Google OAuth refresh tokens are stored per user and used only for that user's Calendar operations.
