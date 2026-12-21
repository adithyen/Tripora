import React, { useState } from "react";
import * as Crypto from "expo-crypto";
import { Button, Chips, ErrorText, Field, Sheet, Toggle, Txt } from "./ui";
import {
  categories,
  createItem,
  Item,
  toQuantity,
  Trip,
  units,
  validateItem,
} from "../domain/model";
import { useStore } from "../data/store";
export function ItemForm({
  trip,
  item,
  source = "home",
  onClose,
  library = false,
}: {
  trip?: Trip;
  item?: Item;
  source?: Item["source"];
  onClose: () => void;
  library?: boolean;
}) {
  const { update, updateTrip } = useStore();
  const [name, setName] = useState(item?.name || ""),
    [qty, setQty] = useState(item ? units(item.planned) : "1"),
    [unit, setUnit] = useState(item?.unit || "pieces"),
    [category, setCategory] = useState(item?.category || "Other"),
    [origin, setOrigin] = useState(item?.source || source),
    [essential, setEssential] = useState(item?.essential || false),
    [lastMinute, setLastMinute] = useState(item?.lastMinute || false),
    [returnRequired, setReturn] = useState(item?.returnRequired ?? true),
    [bag, setBag] = useState(item?.bag || ""),
    [compartment, setCompartment] = useState(item?.compartment || ""),
    [owner, setOwner] = useState(item?.owner || "Me"),
    [notes, setNotes] = useState(item?.notes || ""),
    [price, setPrice] = useState(item ? String(item.priceMinor / 100) : ""),
    [currency, setCurrency] = useState(
      item?.currency || trip?.currency || "INR",
    ),
    [weight, setWeight] = useState(
      item?.weightGrams ? String(item.weightGrams) : "",
    ),
    [merchant, setMerchant] = useState(item?.merchant || ""),
    [advanced, setAdvanced] = useState(!!item),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    setError("");
    try {
      const planned = toQuantity(qty);
      if (
        item?.history.length &&
        (planned !== item.planned ||
          unit !== item.unit ||
          origin !== item.source)
      )
        throw new Error(
          "Quantity, unit, and source cannot change after inventory actions. Undo those actions first, or add a separate item.",
        );
      if (
        price &&
        (!/^\d+(\.\d{1,2})?$/.test(price) || Number(price) > 10000000)
      )
        throw new Error(
          "Enter a valid total price with up to two decimal places.",
        );
      if (weight && !/^\d+$/.test(weight))
        throw new Error("Weight must be a whole number of grams.");
      const next = createItem(
        item?.id || Crypto.randomUUID(),
        name.trim(),
        item?.createdAt || new Date().toISOString(),
        {
          ...item,
          name: name.trim(),
          planned,
          unit,
          category,
          source: origin,
          essential,
          lastMinute,
          returnRequired,
          bag,
          compartment,
          owner,
          notes,
          priceMinor: Math.round(Number(price || 0) * 100),
          currency: currency.toUpperCase(),
          weightGrams: Number(weight || 0),
          merchant,
        },
      );
      validateItem(next);
      if (library)
        await update((s) => ({
          ...s,
          library: item
            ? s.library.map((i) => (i.id === item.id ? next : i))
            : [...s.library, next],
        }));
      else if (trip)
        await updateTrip(trip.id, (t) => ({
          ...t,
          items: item
            ? t.items.map((i) => (i.id === item.id ? next : i))
            : [...t.items, next],
        }));
      onClose();
    } catch (e) {
      setError((e as Error).message || "Please check your item details.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Sheet
      visible
      title={
        item
          ? "Edit item"
          : source === "home"
            ? "Add to your packing list"
            : "Something new on the road"
      }
      onClose={onClose}
    >
      <Field
        label="Item name"
        value={name}
        onChangeText={setName}
        placeholder="What are you bringing?"
        autoFocus
        maxLength={150}
      />
      <Field
        label="Quantity"
        value={qty}
        onChangeText={setQty}
        keyboardType="decimal-pad"
      />
      <Chips
        values={["pieces", "pairs", "packets", "bottles", "kg", "litres"]}
        value={unit}
        onChange={setUnit}
      />
      <Toggle
        label="Bring remaining quantity home"
        value={returnRequired}
        onChange={setReturn}
      />
      <Button
        title={
          advanced ? "Hide extra details" : "Add details · category, bag & more"
        }
        secondary
        onPress={() => setAdvanced(!advanced)}
      />
      {advanced && (
        <>
          <Txt bold>Category</Txt>
          <Chips values={categories} value={category} onChange={setCategory} />
          <Field
            label="Custom category"
            value={category}
            onChangeText={setCategory}
          />
          <Field label="Custom unit" value={unit} onChangeText={setUnit} />
          <Txt bold>Source</Txt>
          <Chips
            values={
              [
                "home",
                "purchased",
                "gift",
                "borrowed",
                "complimentary",
                "other",
              ] as const
            }
            value={origin}
            onChange={setOrigin}
          />
          <Toggle
            label="Essential item"
            value={essential}
            onChange={setEssential}
          />
          <Toggle
            label="Pack at the last minute"
            value={lastMinute}
            onChange={setLastMinute}
          />
          {!!trip?.bags.length && (
            <>
              <Txt bold>Bag</Txt>
              <Chips
                values={["Unassigned", ...trip.bags.map((b) => b.name)]}
                value={
                  trip.bags.find((b) => b.id === bag)?.name || "Unassigned"
                }
                onChange={(v) =>
                  setBag(trip.bags.find((b) => b.name === v)?.id || "")
                }
              />
            </>
          )}
          <Field
            label="Compartment"
            value={compartment}
            onChangeText={setCompartment}
            placeholder="e.g. Front pocket"
          />
          <Field
            label="Owner / borrowed from"
            value={owner}
            onChangeText={setOwner}
          />
          <Field
            label="Weight per unit · grams"
            value={weight}
            onChangeText={setWeight}
            keyboardType="numeric"
          />
          <Field
            label="Total purchase price · all units"
            value={price}
            onChangeText={setPrice}
            keyboardType="decimal-pad"
          />
          <Field
            label="Currency code"
            value={currency}
            onChangeText={setCurrency}
            maxLength={3}
            autoCapitalize="characters"
          />
          <Field
            label="Merchant / location"
            value={merchant}
            onChangeText={setMerchant}
          />
          <Field
            label="Notes"
            value={notes}
            onChangeText={setNotes}
            multiline
          />
        </>
      )}
      <ErrorText error={error} />
      <Button
        title={busy ? "Saving…" : item ? "Save item" : "Add item"}
        onPress={save}
        disabled={busy}
        icon="add"
      />
    </Sheet>
  );
}
