# Tripora

An offline-first Android and iOS travel checklist app, built with Expo / React Native and TypeScript. Pack from home, record acquisitions on the road, and verify what comes home. A responsive web preview uses the same UI and inventory engine.

## Run

Use Node 22 LTS or later.

```sh
npm ci
cd mobile
npm ci
npm start
```

Scan the QR code with a compatible Expo client or use a development build. `npm run web` opens the browser preview. `npm run android` starts the app in an Android emulator when one is installed. Native notifications and SQLite need device testing; a browser preview cannot verify those integrations.

## Implemented in this release

- Create, edit, duplicate, archive, and complete journeys; IV tours, vacations, holidays, and other travel types.
- Three linked views over one inventory: home packing, acquisitions, and automatic return verification.
- Separate outbound, return-packing, and home-arrival confirmations; partial quantities supported.
- Fixed-precision quantities (up to three decimals), custom units, categories, owners, essential and last-minute flags.
- Consume, discard, gift, leave behind, lend, retrieve, lose, recover, and return to owner. Undo the latest inventory action. Fully resolved items move to history rather than vanishing.
- Missing and lent inventory stays unresolved. Borrowed items prevent completion until resolved.
- Search, filters, bag assignments and compartments, estimated luggage weights and limits.
- Independent checkpoint snapshots, frozen on completion.
- Before/after tasks, purchase totals by currency, trip budgets, and local scheduled notifications on mobile.
- Reusable item library, six built-in templates, custom templates saved from journeys, template preview and duplicate detection.
- JSON backup/export and validated restore, with explicit replacement confirmation.
- Light/dark/system themes, haptic preference, and screen-reader labels.
- Native SQLite transactional persistence. Browser preview uses localStorage. Neither requires a server connection.

## Current phase boundary

This is a functional first release of the core mobile workflow, **not the entire master specification**. Account login, cross-device synchronization, collaboration, attachment storage, biometric protection, split quantities across multiple bags, independent shopping/expense records, notification snoozing, CSV import/export, and advanced recommendations remain follow-up work. The browser build is a local-data preview, not a synchronized phase-two release.

The Neon project and a versioned migration are prepared on the `dev-mobile` branch. The app does **not** connect directly to Postgres or upload local data. The backend foundation has no public API or authentication flow yet. See [phase-two design](docs/phase-two.md) and [verification](docs/verification.md).

## Checks

```sh
npm run check
npm test
cd mobile
npx expo-doctor
npm run build:web
npx expo export --platform android --platform ios --max-workers 2 --output-dir native-export
```

## Android APK

```sh
cd mobile
npx eas-cli@latest login
npx eas-cli@latest build:configure
npx eas-cli@latest build --platform android --profile preview
```

`preview` produces an installable APK. `production` produces a store build. EAS account access and signing credentials are necessary; iOS distribution also requires Apple credentials. The repository does not contain signing secrets.

## Neon PostgreSQL

The requested Neon backend is separate from the offline mobile data store. Development project: `steep-bar-59383116`, region `aws-ap-southeast-1`, branch `dev-mobile`.

```sh
neon login
neon link --project-id steep-bar-59383116 --branch dev-mobile --no-config -y
npm run db:migrate
```

Migration uses `DATABASE_URL_UNPOOLED` from the gitignored `.env.local`. It takes an advisory lock, applies migrations in a transaction, and verifies migration checksums on subsequent runs. The schema is namespaced with `tripora_` and does not modify unrelated tables. Do not promote it to an existing production database without reviewing the diff and the phase-two auth design.

## Web preview deployment

Set Vercel's root directory to `mobile`, build command to `npm run build:web`, and output directory to `dist`; `mobile/vercel.json` includes SPA routes. This deployment needs no database credentials. Do not set `DATABASE_URL` as an `EXPO_PUBLIC_` variable.

## Data semantics

`src/domain/model.ts` owns the quantity rules. Quantities use integer thousandths. Every source item is kept distinct; five home packets and three purchased packets retain separate histories. Return obligation is actual acquired quantity minus consumed/disposed quantities, while lost/lent quantities remain unresolved. Confirmed return quantities must be unconfirmed before consumption or loss can be recorded. Editing source/quantity/unit after actions requires undoing those actions first.

The current persistence adapter serializes versioned JSON in one SQLite row in an exclusive transaction. This keeps the release simple and atomic, but is intended for personal-sized inventories. `local_changes` tracks local revision timestamps; it is **not** a synchronization outbox. Phase two must introduce durable operation payloads and authenticated synchronization before claiming cloud support.

Backups contain readable personal notes. Store them privately. Restoring on another device clears notification schedule references, requiring reminders to be scheduled again. Permanent item deletion also removes its purchase entry; soft removal preserves it. Completed checkpoint snapshots keep their original item names and quantities.
