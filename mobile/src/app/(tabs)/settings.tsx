import React, { useState } from "react";
import { Platform } from "react-native";
import { useStore } from "../../data/store";
import { AppState } from "../../domain/model";
import { chooseBackup, exportBackup } from "../../data/backup";
import {
  Button,
  Card,
  Chips,
  ErrorText,
  Icon,
  Row,
  Screen,
  Sheet,
  Toggle,
  Txt,
} from "../../components/ui";
export default function Settings() {
  const { state, update } = useStore();
  const [error, setError] = useState(""),
    [pending, setPending] = useState<AppState | null>(null),
    [message, setMessage] = useState("");
  async function run(fn: () => Promise<void>) {
    try {
      setError("");
      await fn();
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <Screen title="Make yourself at home." subtitle="PREFERENCES">
      <Card>
        <Row>
          <Icon name="color-palette-outline" />
          <Txt size={19} bold>
            Appearance
          </Txt>
        </Row>
        <Chips
          values={["system", "light", "dark"] as const}
          value={state.settings.theme}
          onChange={(theme) =>
            run(() =>
              update((s) => ({ ...s, settings: { ...s.settings, theme } })),
            )
          }
        />
        <Toggle
          label="Haptic feedback"
          value={state.settings.haptics}
          onChange={(haptics) =>
            run(() =>
              update((s) => ({ ...s, settings: { ...s.settings, haptics } })),
            )
          }
        />
      </Card>
      <Card>
        <Row>
          <Icon name="shield-checkmark-outline" />
          <Txt size={19} bold>
            Your journeys, yours to keep
          </Txt>
        </Row>
        <Txt muted>
          Everything is saved on this device. No account is needed to pack,
          explore, or return home.
        </Txt>
        <Txt size={13} muted>
          {Platform.OS === "web"
            ? "This web preview uses browser storage. Clearing site data removes local journeys."
            : "The mobile app saves your journeys in a local SQLite database."}{" "}
          Export a backup before changing devices.
        </Txt>
        <Button
          title="Export a backup"
          icon="download-outline"
          onPress={() =>
            run(async () => {
              await exportBackup(state);
              setMessage(
                "Backup export opened. Keep the JSON file somewhere safe.",
              );
            })
          }
        />
        <Button
          secondary
          title="Restore from a backup"
          icon="cloud-upload-outline"
          onPress={() => run(async () => setPending(await chooseBackup()))}
        />
        <Txt size={12} muted>
          Backups contain your trip details and notes in readable JSON. Keep
          them private.
        </Txt>
      </Card>
      <Card>
        <Row>
          <Icon name="phone-portrait-outline" />
          <Txt size={19} bold>
            Mobile first. More to come.
          </Txt>
        </Row>
        <Txt muted>
          This release works independently on each device. Account-based cloud
          synchronization and shared journeys are planned for phase two; they
          are not active in this build.
        </Txt>
      </Card>
      <ErrorText error={error} />
      {!!message && <Txt>{message}</Txt>}
      <Txt muted size={12}>
        TRIPORA · 1.0.0 · A little peace of mind, wherever you go.
      </Txt>
      <Sheet
        visible={!!pending}
        title="Restore this backup?"
        onClose={() => setPending(null)}
      >
        <Txt>
          This backup contains {pending?.trips.length} journeys and{" "}
          {pending?.library.length} library items. Restoring replaces the data
          currently on this device.
        </Txt>
        <Txt muted>
          Export your current backup first if you want to keep it. Notification
          schedules from another device are not restored automatically.
        </Txt>
        <Button
          secondary
          title="Export current data first"
          onPress={() => run(() => exportBackup(state))}
        />
        <Button
          danger
          title="Replace local data with backup"
          onPress={() =>
            run(async () => {
              if (!pending) return;
              if (Platform.OS !== "web") {
                const n = await import("expo-notifications");
                for (const r of state.trips.flatMap((t) => t.reminders))
                  await n.cancelScheduledNotificationAsync(r.id);
              }
              await update(() => ({
                ...pending,
                trips: pending.trips.map((t) => ({ ...t, reminders: [] })),
              }));
              setPending(null);
              setMessage(
                "Backup restored. Set up any reminders again on this device.",
              );
            })
          }
        />
        <ErrorText error={error} />
      </Sheet>
    </Screen>
  );
}
