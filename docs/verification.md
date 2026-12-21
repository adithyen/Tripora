# Verification record

## Automated coverage

Inventory tests cover actual-versus-planned quantities; partial packing; the eight-packet consumption example; decimal precision; overconsumption rejection; disposal history and undo; lost/lent obligations and recovery; separate outbound/return/home confirmations; borrowed-owner returns; clean duplication; malformed and duplicate-ID backups; preserved checkpoint snapshots; and 1,500 deterministic randomized transitions with invariant checks.

Commands and current results are recorded in the implementation handoff. Native JavaScript export is a compile check, not a signed APK or physical-device test.

Latest automated checks: 21/21 inventory tests, TypeScript and lint pass; Expo Doctor 20/20 checks; npm audit reports no vulnerabilities. Android, iOS and web JavaScript exports succeeded. The Neon development migration was applied and rerun successfully to verify idempotency.

The GitHub credential cannot create Actions workflows. `docs/github-actions-checks.yml` is the ready-to-use workflow template; move it to `.github/workflows/checks.yml` using a credential with workflow permission to enable CI.

## Browser workflow exercised

At a 390 × 844 viewport:

1. Create an IV journey with destination and valid dates.
2. Add five packets of noodles and pack them.
3. Record consumption of four packets.
4. Verify that the automatic return list expects one packet.
5. Pack that packet for return, then separately confirm it at home.
6. Reload and verify saved journey and packing state.

Additional manual release checklist:

- Android and iOS cold-start persistence, airplane mode, process termination during writes.
- Notification permission rejection/grant, background delivery, deep links and time-zone changes.
- Backup file sharing, valid restore, invalid-file rejection, storage exhaustion and interrupted writes.
- Screen reader, large fonts, keyboard, reduced motion, notches and small devices.
- No claims of APK signing, app-store submission, live synchronization or physical-device testing until those tasks have actually run.
