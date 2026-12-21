# Phase two: synchronized web and mobile

## Shared foundation

Keep `mobile/src/domain` as the authoritative inventory engine. Expo Router supports Android, iOS, and the browser without a second implementation of packing rules. The cloud API will use the same validation and transitions. SQLite remains the mobile source of offline state.

## Authentication and ownership

Use Neon Auth with a server API, and the supported native auth flow after validating its SDK compatibility. Store native session credentials in SecureStore, use secure cookies on web, and enforce journey ownership/membership on every route. Never trust a client-supplied user ID. The existing foundation's RLS has no permissive policies; non-owner roles cannot read it. Do not use the database owner credentials from a browser or mobile app.

## Synchronization contract to implement

1. Persist every semantic command in the same SQLite transaction as its local state change: UUID operation ID, device ID, journey ID, expected revision, item ID, action and quantity.
2. POST a bounded batch over HTTPS to an authenticated API. Authorize first, then lock the journey row and check the expected revision.
3. Apply commands with the shared engine. Store the operation ID and resulting revision transactionally. A retry returns the prior result rather than applying quantities twice.
4. Reject revision mismatches with HTTP 409 and return enough current state for an explicit conflict review. Never merge simultaneous consumption by blindly overwriting quantities.
5. Fetch updates by cursor; persist the new cursor and acknowledged operations atomically. Track deletions as tombstones until every relevant device has observed them.
6. Resume on foreground/network recovery and support manual retry. Mobile background execution is best-effort.

Namespaced foundation tables include users, versioned journeys, memberships, and idempotent inventory events. Normalize item/event/allocation tables as query requirements become concrete. The existing JSON payload is a versioned migration boundary, not a promise of last-write-wins synchronization.

## Release gates

- Two-device offline conflicts, lost acknowledgements, retries, deletion-versus-edit and backup restore conflicts.
- Cross-user isolation, membership changes, expired sessions and revoked access.
- Encrypted network transport, request limits, server validation and rate limiting.
- Opt-in private attachments with authorization and local caching.
- Mobile/browser parity, migration compatibility, accessibility and physical-device tests.

Advanced features: receipt OCR, weather suggestions, QR luggage labels, optional location reminders and widgets. None should block core offline packing.
