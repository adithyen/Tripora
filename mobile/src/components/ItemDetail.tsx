import React, { useState } from "react";
import { View } from "react-native";
import * as Crypto from "expo-crypto";
import { useStore } from "../data/store";
import {
  applyAction,
  freshItem,
  inventory,
  InventoryAction,
  Item,
  toQuantity,
  Trip,
  undoItem,
  units,
} from "../domain/model";
import {
  Button,
  Chips,
  ErrorText,
  Field,
  Row,
  Sheet,
  Txt,
  useColors,
} from "./ui";
const actions: { label: string; key: InventoryAction }[] = [
  { label: "Pack", key: "pack" },
  { label: "Unpack", key: "unpack" },
  { label: "Consume", key: "consume" },
  { label: "Discard", key: "discard" },
  { label: "Gift", key: "gift" },
  { label: "Leave behind", key: "leave" },
  { label: "Lost", key: "lose" },
  { label: "Recovered", key: "recover" },
  { label: "Lend", key: "lend" },
  { label: "Retrieve", key: "retrieve" },
  { label: "Return to owner", key: "return-owner" },
  { label: "Pack for return", key: "return-pack" },
  { label: "Unpack return", key: "return-unpack" },
  { label: "Confirm at home", key: "home" },
  { label: "Undo home check", key: "unhome" },
];
export function ItemDetail({
  trip,
  item,
  onClose,
  onEdit,
}: {
  trip: Trip;
  item: Item;
  onClose: () => void;
  onEdit: () => void;
}) {
  const { update, updateTrip } = useStore(),
    c = useColors(),
    stock = inventory(item);
  const [action, setAction] = useState(
      item.source === "home" && item.counts.packed < item.planned
        ? "Pack"
        : "Consume",
    ),
    [quantity, setQuantity] = useState("1"),
    [note, setNote] = useState(""),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [deleting, setDeleting] = useState(false);
  const run = async (fn: () => Promise<void>, success = "Saved") => {
    try {
      setError("");
      await fn();
      setMessage(success);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <Sheet visible title={item.name} onClose={onClose}>
      <Txt muted>
        {item.category} · {item.source} · {item.owner || "Me"}
      </Txt>
      <Row style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
        <View>
          <Txt size={25} bold>
            {units(stock.available)}
          </Txt>
          <Txt muted size={12}>
            Available {item.unit}
          </Txt>
        </View>
        <View>
          <Txt size={25} bold>
            {units(stock.disposed)}
          </Txt>
          <Txt muted size={12}>
            Used / resolved
          </Txt>
        </View>
        <View>
          <Txt size={25} bold>
            {units(stock.unresolved)}
          </Txt>
          <Txt muted size={12}>
            Lost / lent
          </Txt>
        </View>
      </Row>
      <Txt size={13} muted>
        Outbound: {units(item.counts.packed)} · Return packed:{" "}
        {units(item.counts.returnPacked)} · At home: {units(item.counts.home)}
      </Txt>
      {stock.unresolved > 0 && (
        <Txt style={{ color: c.danger }}>
          Still unresolved: {units(item.counts.lost)} lost,{" "}
          {units(item.counts.lent)} lent. Recover or retrieve these before
          returning.
        </Txt>
      )}
      {!!item.notes && <Txt>{item.notes}</Txt>}
      <Txt bold>Record what happened</Txt>
      <Chips
        values={actions
          .filter(
            (a) =>
              (item.source === "home" || !["pack", "unpack"].includes(a.key)) &&
              (item.returnRequired ||
                !["return-pack", "return-unpack", "home", "unhome"].includes(
                  a.key,
                )),
          )
          .map((a) => a.label)}
        value={action}
        onChange={setAction}
      />
      <Field
        label={`Quantity · ${item.unit}`}
        value={quantity}
        onChangeText={setQuantity}
        keyboardType="decimal-pad"
      />
      <Field
        label="Optional note / who has it"
        value={note}
        onChangeText={setNote}
        placeholder="e.g. Lent to Arjun at the hotel"
      />
      <ErrorText error={error} />
      {!!message && (
        <Txt style={{ color: c.green }} accessibilityLiveRegion="polite">
          {message}
        </Txt>
      )}
      <Button
        title={`Record: ${action.toLowerCase()}`}
        onPress={() =>
          run(() =>
            updateTrip(trip.id, (t) => ({
              ...t,
              items: t.items.map((i) =>
                i.id === item.id
                  ? applyAction(
                      i,
                      actions.find((a) => a.label === action)!.key,
                      toQuantity(quantity),
                      Crypto.randomUUID(),
                      new Date().toISOString(),
                      note,
                    )
                  : i,
              ),
            })),
          )
        }
      />
      <Txt size={12} muted>
        For an item already packed for return, undo that confirmation before
        recording consumption or loss. History is kept even when the remaining
        quantity reaches zero.
      </Txt>
      {!!item.history.length && (
        <Button
          secondary
          title="Undo latest inventory action"
          icon="arrow-undo-outline"
          onPress={() =>
            run(
              () =>
                updateTrip(trip.id, (t) => ({
                  ...t,
                  items: t.items.map((i) =>
                    i.id === item.id ? undoItem(i) : i,
                  ),
                })),
              "Latest action undone",
            )
          }
        />
      )}
      <Row>
        <View style={{ flex: 1 }}>
          <Button secondary title="Edit details" onPress={onEdit} />
        </View>
        <View style={{ flex: 1 }}>
          <Button
            secondary
            title="Save to library"
            onPress={() =>
              run(
                () =>
                  update((s) => ({
                    ...s,
                    library: [
                      ...s.library,
                      freshItem(
                        item,
                        Crypto.randomUUID(),
                        new Date().toISOString(),
                      ),
                    ],
                  })),
                "Saved to your reusable library",
              )
            }
          />
        </View>
      </Row>
      <Button
        secondary
        title="Duplicate as unpacked item"
        onPress={() =>
          run(
            () =>
              updateTrip(trip.id, (t) => ({
                ...t,
                items: [
                  ...t.items,
                  freshItem(
                    item,
                    Crypto.randomUUID(),
                    new Date().toISOString(),
                  ),
                ],
              })),
            "Added a fresh copy to Packing",
          )
        }
      />
      <Txt size={18} bold>
        Item history
      </Txt>
      {!item.history.length && <Txt muted>No inventory actions yet.</Txt>}
      {[...item.history].reverse().map((event) => (
        <View
          key={event.id}
          style={{
            borderLeftWidth: 2,
            borderLeftColor: c.line,
            paddingLeft: 14,
            gap: 4,
          }}
        >
          <Txt bold size={14}>
            {event.action}
          </Txt>
          <Txt muted size={12}>
            {new Date(event.at).toLocaleString()}
            {event.note ? ` · ${event.note}` : ""}
          </Txt>
        </View>
      ))}
      {deleting ? (
        <>
          <Txt style={{ color: c.danger }}>
            Remove this item from every checklist? It stays in the removed
            section until you permanently delete it.
          </Txt>
          <Button
            danger
            title="Yes, remove item"
            onPress={() =>
              run(async () => {
                await updateTrip(trip.id, (t) => ({
                  ...t,
                  items: t.items.map((i) =>
                    i.id === item.id ? { ...i, deleted: true } : i,
                  ),
                }));
                onClose();
              })
            }
          />
        </>
      ) : (
        <Button
          secondary
          title="Remove item from trip"
          icon="trash-outline"
          onPress={() => setDeleting(true)}
        />
      )}
    </Sheet>
  );
}
