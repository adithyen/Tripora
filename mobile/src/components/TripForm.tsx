import React, { useState } from "react";
import * as Crypto from "expo-crypto";
import { Button, Chips, ErrorText, Field, Sheet, Txt } from "./ui";
import { createTrip, Trip, tripTypes } from "../domain/model";
import { useStore } from "../data/store";
export function TripForm({
  trip,
  visible,
  onClose,
  onSaved,
}: {
  trip?: Trip;
  visible: boolean;
  onClose: () => void;
  onSaved?: (id: string) => void;
}) {
  const { update } = useStore();
  const [name, setName] = useState(trip?.name || ""),
    [destination, setDestination] = useState(trip?.destination || ""),
    [type, setType] = useState(trip?.type || "Vacation"),
    [start, setStart] = useState(trip?.start || ""),
    [end, setEnd] = useState(trip?.end || ""),
    [notes, setNotes] = useState(trip?.notes || ""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function save() {
    setError("");
    setBusy(true);
    try {
      if (!name.trim()) throw new Error("Give your journey a name.");
      for (const date of [start, end])
        if (
          date &&
          (!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
            Number.isNaN(Date.parse(date)) ||
            new Date(date).toISOString().slice(0, 10) !== date)
        )
          throw new Error("Use valid dates in YYYY-MM-DD format.");
      if (start && end && end < start)
        throw new Error("The return date must be on or after departure.");
      const next = createTrip(
        trip?.id || Crypto.randomUUID(),
        name.trim(),
        trip?.createdAt || new Date().toISOString(),
        {
          ...trip,
          name: name.trim(),
          destination: destination.trim(),
          type,
          start,
          end,
          notes,
        },
      );
      await update((s) => ({
        ...s,
        trips: trip
          ? s.trips.map((t) => (t.id === trip.id ? next : t))
          : [...s.trips, next],
      }));
      onClose();
      onSaved?.(next.id);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Sheet
      visible={visible}
      title={trip ? "Edit journey" : "A new adventure"}
      onClose={onClose}
    >
      <Txt muted>Where are we headed?</Txt>
      <Field
        label="Journey name"
        value={name}
        onChangeText={setName}
        placeholder="e.g. North India IV"
        autoFocus
        maxLength={150}
      />
      <Field
        label="Destination"
        value={destination}
        onChangeText={setDestination}
        placeholder="Cities, places, little detours…"
      />
      <Txt bold size={13}>
        Kind of journey
      </Txt>
      <Chips values={tripTypes} value={type} onChange={setType} />
      <Field
        label="Departure · YYYY-MM-DD"
        value={start}
        onChangeText={setStart}
        placeholder="2027-01-12"
      />
      <Field
        label="Return · YYYY-MM-DD"
        value={end}
        onChangeText={setEnd}
        placeholder="2027-01-19"
      />
      <Field
        label="Notes & companions"
        value={notes}
        onChangeText={setNotes}
        multiline
      />
      <ErrorText error={error} />
      <Button
        title={busy ? "Saving…" : trip ? "Save changes" : "Create journey"}
        onPress={save}
        disabled={busy}
        icon="arrow-forward"
      />
    </Sheet>
  );
}
