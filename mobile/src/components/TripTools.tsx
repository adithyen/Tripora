import React, { useState } from "react";
import { Platform, Pressable, View } from "react-native";
import * as Crypto from "expo-crypto";
import { router } from "expo-router";
import { useStore } from "../data/store";
import { inventory, Trip, units } from "../domain/model";
import {
  Button,
  Card,
  Chips,
  ErrorText,
  Field,
  Icon,
  Row,
  Sheet,
  Toggle,
  Txt,
  useColors,
} from "./ui";

export function TripTools({
  trip,
  run,
}: {
  trip: Trip;
  run: (fn: () => Promise<void>) => Promise<void>;
}) {
  const { updateTrip } = useStore(),
    c = useColors();
  const [tool, setTool] = useState(""),
    [name, setName] = useState(""),
    [limit, setLimit] = useState(""),
    [empty, setEmpty] = useState(""),
    [phase, setPhase] = useState<"Before" | "After">("Before"),
    [date, setDate] = useState(""),
    [error, setError] = useState("");
  const open = (next: string) => {
    setTool(next);
    setName("");
    setLimit("");
    setEmpty("");
    setDate("");
    setError("");
  };
  const localRun = async (fn: () => Promise<void>) => {
    try {
      setError("");
      await fn();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const totals = trip.items.reduce<Record<string, number>>((acc, i) => {
    acc[i.currency] = (acc[i.currency] || 0) + i.priceMinor;
    return acc;
  }, {});
  async function scheduleReminder() {
    await localRun(async () => {
      if (!name.trim()) throw new Error("Add a reminder title.");
      const at = new Date(date);
      if (!date || !Number.isFinite(at.getTime()) || at.getTime() <= Date.now())
        throw new Error(
          "Choose a future local date and time, for example 2027-01-12T08:00.",
        );
      if (Platform.OS === "web")
        throw new Error(
          "Local reminders are available in the Android and iOS app.",
        );
      const Notifications = await import("expo-notifications");
      if (Platform.OS === "android")
        await Notifications.setNotificationChannelAsync("tripora", {
          name: "Travel reminders",
          importance: Notifications.AndroidImportance.DEFAULT,
        });
      const permission = await Notifications.requestPermissionsAsync();
      if (!permission.granted)
        throw new Error(
          "Notifications are disabled. Enable them in your device settings to schedule reminders.",
        );
      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: name.trim(),
          body: trip.name,
          data: { tripId: trip.id },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: at,
          channelId: "tripora",
        },
      });
      try {
        await updateTrip(trip.id, (t) => ({
          ...t,
          reminders: [
            ...t.reminders,
            { id, title: name.trim(), at: at.toISOString() },
          ],
        }));
      } catch (e) {
        await Notifications.cancelScheduledNotificationAsync(id);
        throw e;
      }
      setName("");
      setDate("");
    });
  }
  return (
    <>
      <Txt size={21} bold>
        The rest of your journey
      </Txt>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {[
          { name: "Luggage", icon: "briefcase-outline" },
          { name: "Checkpoints", icon: "location-outline" },
          { name: "Tasks", icon: "checkbox-outline" },
          { name: "Expenses", icon: "wallet-outline" },
          { name: "Reminders", icon: "alarm-outline" },
        ].map((t) => (
          <Pressable
            key={t.name}
            accessibilityRole="button"
            onPress={() => open(t.name)}
            style={{
              backgroundColor: c.card,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: c.line,
              padding: 16,
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              minWidth: "45%",
              flexGrow: 1,
            }}
          >
            <Icon name={t.icon as any} size={20} />
            <Txt size={14} bold>
              {t.name}
            </Txt>
          </Pressable>
        ))}
      </View>
      <Button
        secondary
        title="Find your essentials in the library"
        icon="albums-outline"
        onPress={() => router.push("/library")}
      />
      <Sheet visible={!!tool} title={tool} onClose={() => setTool("")}>
        {tool === "Luggage" && (
          <>
            <Txt muted>
              Give everything a place. Assign items and compartments in item
              details.
            </Txt>
            {trip.bags.map((bag) => {
              const items = trip.items.filter(
                  (i) => !i.deleted && i.bag === bag.id,
                ),
                weight =
                  bag.emptyGrams +
                  items.reduce(
                    (n, i) =>
                      n + (i.weightGrams * inventory(i).available) / 1000,
                    0,
                  ),
                unknown = items.filter(
                  (i) => inventory(i).available > 0 && !i.weightGrams,
                ).length;
              return (
                <Card key={bag.id}>
                  <Row>
                    <Icon name="briefcase-outline" />
                    <Txt bold>{bag.name}</Txt>
                  </Row>
                  <Txt muted>
                    {items.length} items · estimated{" "}
                    {(weight / 1000).toFixed(2)} kg
                    {bag.limitGrams
                      ? ` / ${bag.limitGrams / 1000} kg limit`
                      : ""}
                  </Txt>
                  {unknown > 0 && (
                    <Txt size={12} muted>
                      {unknown} items have unknown weight; estimate is
                      incomplete.
                    </Txt>
                  )}
                  {bag.limitGrams > 0 && weight > bag.limitGrams && (
                    <Txt style={{ color: c.danger }}>
                      Over your configured weight limit
                    </Txt>
                  )}
                  {items.map((i) => (
                    <Txt key={i.id} size={13}>
                      {i.name} · {units(inventory(i).available)} {i.unit}
                      {i.compartment ? ` · ${i.compartment}` : ""}
                    </Txt>
                  ))}
                  <Button
                    secondary
                    title="Remove bag · keep items"
                    onPress={() =>
                      localRun(() =>
                        updateTrip(trip.id, (t) => ({
                          ...t,
                          bags: t.bags.filter((b) => b.id !== bag.id),
                          items: t.items.map((i) =>
                            i.bag === bag.id
                              ? { ...i, bag: "", compartment: "" }
                              : i,
                          ),
                        })),
                      )
                    }
                  />
                </Card>
              );
            })}
            <Field
              label="Bag name"
              value={name}
              onChangeText={setName}
              placeholder="e.g. Cabin backpack"
            />
            <Field
              label="Weight limit · kg (optional)"
              value={limit}
              onChangeText={setLimit}
              keyboardType="decimal-pad"
            />
            <Field
              label="Empty bag weight · kg (optional)"
              value={empty}
              onChangeText={setEmpty}
              keyboardType="decimal-pad"
            />
            <Button
              title="Add bag"
              icon="add"
              onPress={() =>
                localRun(async () => {
                  if (!name.trim()) throw new Error("Name your bag.");
                  if (
                    trip.bags.some(
                      (b) => b.name.toLowerCase() === name.trim().toLowerCase(),
                    )
                  )
                    throw new Error("Choose a unique bag name.");
                  if (
                    [limit, empty].some(
                      (v) =>
                        v && (!/^\d+(\.\d{1,3})?$/.test(v) || Number(v) > 1000),
                    )
                  )
                    throw new Error(
                      "Use valid weights between 0 and 1,000 kg.",
                    );
                  await updateTrip(trip.id, (t) => ({
                    ...t,
                    bags: [
                      ...t.bags,
                      {
                        id: Crypto.randomUUID(),
                        name: name.trim(),
                        limitGrams: Math.round(Number(limit) * 1000),
                        emptyGrams: Math.round(Number(empty) * 1000),
                      },
                    ],
                  }));
                  setName("");
                })
              }
            />
          </>
        )}
        {tool === "Checkpoints" && (
          <>
            <Txt muted>
              Take an inventory snapshot before leaving a hotel, train, or stop.
              Completed snapshots stay unchanged as your trip continues.
            </Txt>
            {trip.checkpoints.map((cp) => (
              <Card key={cp.id}>
                <Txt size={18} bold>
                  {cp.name}
                </Txt>
                <Txt size={12} muted>
                  {cp.completedAt
                    ? `Completed ${new Date(cp.completedAt).toLocaleString()}`
                    : `${cp.entries.filter((e) => e.verified).length} / ${cp.entries.length} checked`}
                </Txt>
                {cp.entries.map((e) => (
                  <Toggle
                    key={e.itemId}
                    label={`${e.name} · ${units(e.quantity)} ${e.unit}`}
                    value={e.verified}
                    onChange={(verified) => {
                      if (cp.completedAt) return;
                      localRun(() =>
                        updateTrip(trip.id, (t) => {
                          const item = t.items.find(
                            (i) => i.id === e.itemId && !i.deleted,
                          );
                          if (
                            verified &&
                            (!item || inventory(item).available < e.quantity)
                          )
                            throw new Error(
                              "This snapshot quantity is no longer available. Recover missing items or create a new checkpoint for the current inventory.",
                            );
                          return {
                            ...t,
                            checkpoints: t.checkpoints.map((p) =>
                              p.id === cp.id
                                ? {
                                    ...p,
                                    entries: p.entries.map((x) =>
                                      x.itemId === e.itemId
                                        ? { ...x, verified }
                                        : x,
                                    ),
                                  }
                                : p,
                            ),
                          };
                        }),
                      );
                    }}
                  />
                ))}
                {!cp.completedAt && (
                  <Button
                    title="Complete checkpoint"
                    disabled={
                      !cp.entries.length || cp.entries.some((e) => !e.verified)
                    }
                    onPress={() =>
                      localRun(() =>
                        updateTrip(trip.id, (t) => ({
                          ...t,
                          checkpoints: t.checkpoints.map((p) =>
                            p.id === cp.id
                              ? { ...p, completedAt: new Date().toISOString() }
                              : p,
                          ),
                        })),
                      )
                    }
                  />
                )}
                {!cp.completedAt && (
                  <Button
                    secondary
                    title="Remove unfinished checkpoint"
                    onPress={() =>
                      localRun(() =>
                        updateTrip(trip.id, (t) => ({
                          ...t,
                          checkpoints: t.checkpoints.filter(
                            (p) => p.id !== cp.id,
                          ),
                        })),
                      )
                    }
                  />
                )}
              </Card>
            ))}
            <Field
              label="Checkpoint name"
              value={name}
              onChangeText={setName}
              placeholder="Before leaving the hotel"
            />
            <Button
              title="Create inventory snapshot"
              icon="location-outline"
              onPress={() =>
                localRun(async () => {
                  if (!name.trim()) throw new Error("Name this checkpoint.");
                  const entries = trip.items
                    .filter((i) => !i.deleted && inventory(i).remaining > 0)
                    .map((i) => ({
                      itemId: i.id,
                      name: i.name,
                      quantity: inventory(i).remaining,
                      unit: i.unit,
                      verified: false,
                    }));
                  if (!entries.length)
                    throw new Error(
                      "Pack or acquire items before creating a checkpoint.",
                    );
                  await updateTrip(trip.id, (t) => ({
                    ...t,
                    checkpoints: [
                      ...t.checkpoints,
                      {
                        id: Crypto.randomUUID(),
                        name: name.trim(),
                        createdAt: new Date().toISOString(),
                        completedAt: null,
                        entries,
                      },
                    ],
                  }));
                  setName("");
                })
              }
            />
          </>
        )}
        {tool === "Tasks" && (
          <>
            <Chips
              values={["Before", "After"] as const}
              value={phase}
              onChange={setPhase}
            />
            {trip.tasks
              .filter((t) => t.phase === phase)
              .map((task) => (
                <Row key={task.id}>
                  <View style={{ flex: 1 }}>
                    <Toggle
                      label={task.title}
                      value={task.done}
                      onChange={(done) =>
                        localRun(() =>
                          updateTrip(trip.id, (t) => ({
                            ...t,
                            tasks: t.tasks.map((x) =>
                              x.id === task.id ? { ...x, done } : x,
                            ),
                          })),
                        )
                      }
                    />
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Delete task ${task.title}`}
                    style={{ padding: 12 }}
                    onPress={() =>
                      localRun(() =>
                        updateTrip(trip.id, (t) => ({
                          ...t,
                          tasks: t.tasks.filter((x) => x.id !== task.id),
                        })),
                      )
                    }
                  >
                    <Icon name="trash-outline" size={18} />
                  </Pressable>
                </Row>
              ))}
            <Field
              label="Task"
              value={name}
              onChangeText={setName}
              placeholder={
                phase === "Before"
                  ? "Download tickets, lock windows…"
                  : "Unpack, wash clothes…"
              }
            />
            <Button
              title="Add task"
              icon="add"
              onPress={() =>
                localRun(async () => {
                  if (!name.trim()) throw new Error("Enter a task.");
                  await updateTrip(trip.id, (t) => ({
                    ...t,
                    tasks: [
                      ...t.tasks,
                      {
                        id: Crypto.randomUUID(),
                        title: name.trim(),
                        done: false,
                        phase,
                      },
                    ],
                  }));
                  setName("");
                })
              }
            />
          </>
        )}
        {tool === "Expenses" && (
          <>
            <Txt muted>
              Purchase totals stay in your history after consumption or
              disposal. Different currencies are kept separate; no exchange
              rates are assumed.
            </Txt>
            {Object.entries(totals)
              .filter(([, value]) => value > 0)
              .map(([currency, value]) => (
                <Card key={currency}>
                  <Txt size={27} bold>
                    {currency} {(value / 100).toFixed(2)}
                  </Txt>
                  <Txt muted>Total recorded purchases</Txt>
                </Card>
              ))}
            {trip.budgetMinor > 0 && (
              <Txt bold>
                {trip.currency}{" "}
                {(
                  (trip.budgetMinor - (totals[trip.currency] || 0)) /
                  100
                ).toFixed(2)}{" "}
                remaining of {trip.currency}{" "}
                {(trip.budgetMinor / 100).toFixed(2)} budget
              </Txt>
            )}
            {trip.items
              .filter((i) => i.priceMinor > 0)
              .map((i) => (
                <Row key={i.id} style={{ justifyContent: "space-between" }}>
                  <View>
                    <Txt>{i.name}</Txt>
                    <Txt size={12} muted>
                      {i.merchant || i.source}
                    </Txt>
                  </View>
                  <Txt bold>
                    {i.currency} {(i.priceMinor / 100).toFixed(2)}
                  </Txt>
                </Row>
              ))}
            <Field
              label={`Trip budget · ${trip.currency}`}
              value={limit}
              onChangeText={setLimit}
              keyboardType="decimal-pad"
              placeholder="e.g. 15000"
            />
            <Button
              title="Set budget"
              onPress={() =>
                localRun(async () => {
                  if (
                    !/^\d+(\.\d{1,2})?$/.test(limit) ||
                    Number(limit) > 10000000
                  )
                    throw new Error("Enter a valid budget.");
                  await updateTrip(trip.id, (t) => ({
                    ...t,
                    budgetMinor: Math.round(Number(limit) * 100),
                  }));
                })
              }
            />
          </>
        )}
        {tool === "Reminders" && (
          <>
            <Txt muted>
              {Platform.OS === "web"
                ? "Create local notifications in the Android or iOS app. Web notification scheduling is not enabled."
                : "Reminders work on this device without internet. Times use your current device time zone."}
            </Txt>
            {trip.reminders.map((r) => (
              <Card key={r.id}>
                <Txt bold>{r.title}</Txt>
                <Txt muted>{new Date(r.at).toLocaleString()}</Txt>
                <Button
                  secondary
                  title="Dismiss reminder"
                  onPress={() =>
                    localRun(async () => {
                      if (Platform.OS !== "web") {
                        const n = await import("expo-notifications");
                        await n.cancelScheduledNotificationAsync(r.id);
                      }
                      await updateTrip(trip.id, (t) => ({
                        ...t,
                        reminders: t.reminders.filter((x) => x.id !== r.id),
                      }));
                    })
                  }
                />
              </Card>
            ))}
            {Platform.OS !== "web" && (
              <>
                <Field
                  label="Reminder title"
                  value={name}
                  onChangeText={setName}
                  placeholder="Pack your charger"
                />
                <Field
                  label="Local date & time · YYYY-MM-DDTHH:mm"
                  value={date}
                  onChangeText={setDate}
                  placeholder="2027-01-12T08:00"
                />
                <Button
                  title="Schedule reminder"
                  icon="alarm-outline"
                  onPress={scheduleReminder}
                />
              </>
            )}
          </>
        )}
        <ErrorText error={error} />
      </Sheet>
    </>
  );
}
