import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import * as Crypto from "expo-crypto";
import * as Haptics from "expo-haptics";
import { useStore } from "../../data/store";
import {
  applyAction,
  completionIssues,
  createTrip,
  freshItem,
  inventory,
  Item,
  units,
} from "../../domain/model";
import {
  Button,
  Card,
  Chips,
  Empty,
  ErrorText,
  Field,
  Icon,
  IconButton,
  Progress,
  Row,
  Screen,
  Sheet,
  Txt,
  useColors,
} from "../../components/ui";
import { TripForm } from "../../components/TripForm";
import { ItemForm } from "../../components/ItemForm";
import { ItemDetail } from "../../components/ItemDetail";
import { TripTools } from "../../components/TripTools";

export default function TripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(),
    { state, updateTrip, update } = useStore(),
    c = useColors();
  const trip = state.trips.find((t) => t.id === id);
  const [tab, setTab] = useState("Packing"),
    [filter, setFilter] = useState("All items"),
    [search, setSearch] = useState(""),
    [bagFilter, setBagFilter] = useState("All bags"),
    [returnMode, setReturnMode] = useState("Pack for return"),
    [add, setAdd] = useState(false),
    [editing, setEditing] = useState<Item | null>(null),
    [detailId, setDetailId] = useState<string | null>(null),
    [editTrip, setEditTrip] = useState(false),
    [options, setOptions] = useState(false),
    [error, setError] = useState(""),
    [bulkConfirm, setBulkConfirm] = useState(false),
    [deleteId, setDeleteId] = useState<string | null>(null);
  const run = async (fn: () => Promise<void>) => {
    try {
      setError("");
      await fn();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  if (!trip)
    return (
      <Screen title="Journey">
        <Empty
          title="Journey not found"
          detail="Head back to your journeys to choose another trip."
        />
        <Button title="Back to journeys" onPress={() => router.replace("/")} />
      </Screen>
    );
  const active = trip.items.filter((i) => !i.deleted);
  const base = active.filter((i) =>
    tab === "Packing"
      ? i.source === "home" &&
        (inventory(i).remaining > 0 || inventory(i).acquired === 0)
      : tab === "Acquired"
        ? i.source !== "home" && inventory(i).remaining > 0
        : tab === "Return"
          ? (i.returnRequired && inventory(i).expected > 0) ||
            inventory(i).unresolved > 0 ||
            (i.source === "borrowed" && inventory(i).remaining > 0)
          : inventory(i).acquired > 0 && inventory(i).remaining === 0,
  );
  const checked = (i: Item) =>
    tab === "Packing"
      ? i.counts.packed === i.planned
      : tab === "Return"
        ? i.returnRequired &&
          (returnMode === "At home" ? i.counts.home : i.counts.returnPacked) >=
            inventory(i).expected &&
          inventory(i).unresolved === 0
        : false;
  const shown = base.filter(
    (i) =>
      `${i.name} ${i.category} ${i.notes} ${i.owner}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (bagFilter === "All bags" ||
        i.bag === trip.bags.find((b) => b.name === bagFilter)?.id) &&
      (filter === "Essential"
        ? i.essential
        : filter === "Last minute"
          ? i.lastMinute
          : filter === "Unresolved"
            ? inventory(i).unresolved > 0 ||
              (i.source === "borrowed" && inventory(i).remaining > 0)
            : filter === "Pending"
              ? !checked(i)
              : true),
  );
  const done = base.filter(checked).length;
  async function checkItem(item: Item) {
    if (!trip) return;
    if (tab !== "Packing" && tab !== "Return") {
      setDetailId(item.id);
      return;
    }
    await run(async () => {
      await updateTrip(trip.id, (t) => ({
        ...t,
        items: t.items.map((i) => {
          if (i.id !== item.id) return i;
          const stock = inventory(i),
            isChecked = checked(i);
          const action =
            tab === "Packing"
              ? isChecked
                ? "unpack"
                : "pack"
              : returnMode === "At home"
                ? isChecked
                  ? "unhome"
                  : "home"
                : isChecked
                  ? "return-unpack"
                  : "return-pack";
          const amount =
            tab === "Packing"
              ? isChecked
                ? i.counts.packed
                : i.planned - i.counts.packed
              : returnMode === "At home"
                ? isChecked
                  ? i.counts.home
                  : i.counts.returnPacked - i.counts.home
                : isChecked
                  ? i.counts.returnPacked
                  : stock.available - i.counts.returnPacked;
          return applyAction(
            i,
            action,
            amount,
            Crypto.randomUUID(),
            new Date().toISOString(),
          );
        }),
      }));
      if (state.settings.haptics) Haptics.selectionAsync().catch(() => {});
    });
  }
  async function bulk() {
    if (!trip) return;
    await run(async () => {
      await updateTrip(trip.id, (t) => ({
        ...t,
        items: t.items.map((i) => {
          if (!shown.some((x) => x.id === i.id) || checked(i)) return i;
          const amount =
            tab === "Packing"
              ? i.planned - i.counts.packed
              : returnMode === "At home"
                ? i.counts.returnPacked - i.counts.home
                : inventory(i).available - i.counts.returnPacked;
          if (!amount || (tab === "Return" && !i.returnRequired)) return i;
          return applyAction(
            i,
            tab === "Packing"
              ? "pack"
              : returnMode === "At home"
                ? "home"
                : "return-pack",
            amount,
            Crypto.randomUUID(),
            new Date().toISOString(),
          );
        }),
      }));
      setBulkConfirm(false);
    });
  }
  const detail = trip.items.find((i) => i.id === detailId);
  return (
    <Screen
      title={trip.name}
      subtitle={`${trip.type} / ${trip.status}`}
      action={
        <IconButton
          name="ellipsis-horizontal"
          label="Journey options"
          onPress={() => setOptions(true)}
        />
      }
    >
      <Row>
        <IconButton
          name="arrow-back"
          label="Back to journeys"
          onPress={() => router.replace("/")}
        />
        <View style={{ flex: 1 }}>
          <Txt muted>
            {trip.destination || "The journey is the destination"}
          </Txt>
          <Txt size={12} muted>
            {trip.start || "Departure TBD"}
            {trip.end ? ` → ${trip.end}` : ""}
          </Txt>
        </View>
      </Row>
      <Card style={{ backgroundColor: c.soft, borderColor: c.soft }}>
        <Row style={{ justifyContent: "space-between" }}>
          <View>
            <Txt size={12} bold muted style={{ letterSpacing: 1 }}>
              A LITTLE MORE READY
            </Txt>
            <Txt size={34} bold>
              {done}
              <Txt size={20} muted>
                {" "}
                / {base.length}
              </Txt>
            </Txt>
            <Txt size={13} muted>
              {tab === "Packing"
                ? "items fully packed"
                : tab === "Return"
                  ? returnMode === "At home"
                    ? "items verified at home"
                    : "items packed for return"
                  : "Check an item to record its journey"}
            </Txt>
          </View>
          <Icon
            name={tab === "Return" ? "home-outline" : "bag-handle-outline"}
            size={48}
          />
        </Row>
        <Progress value={base.length ? done / base.length : 0} />
      </Card>
      <View
        style={{
          flexDirection: "row",
          backgroundColor: c.line,
          borderRadius: 14,
          padding: 4,
        }}
      >
        {["Packing", "Acquired", "Return"].map((label) => (
          <Pressable
            key={label}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === label }}
            onPress={() => {
              setTab(label);
              setFilter("All items");
            }}
            style={{
              flex: 1,
              alignItems: "center",
              paddingVertical: 13,
              borderRadius: 11,
              backgroundColor: tab === label ? c.card : "transparent",
            }}
          >
            <Txt bold size={14}>
              {label}
            </Txt>
          </Pressable>
        ))}
      </View>
      {tab === "Return" && (
        <>
          <Txt size={13} muted>
            Automatically built from what you actually packed and acquired.
            Used-up items are kept in History.
          </Txt>
          <Chips
            values={["Pack for return", "At home"]}
            value={returnMode}
            onChange={setReturnMode}
          />
        </>
      )}
      <Field
        label="Find in this journey"
        placeholder="Search items, categories, or owners"
        value={search}
        onChangeText={setSearch}
      />
      <Chips
        values={[
          "All items",
          "Pending",
          "Essential",
          "Last minute",
          "Unresolved",
        ]}
        value={filter}
        onChange={setFilter}
      />
      {!!trip.bags.length && (
        <Chips
          values={["All bags", ...trip.bags.map((b) => b.name)]}
          value={bagFilter}
          onChange={setBagFilter}
        />
      )}
      <Row style={{ justifyContent: "space-between" }}>
        <Txt bold size={20}>
          {tab === "History"
            ? "Used & resolved"
            : `${shown.length} ${shown.length === 1 ? "item" : "items"}`}
        </Txt>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setTab(tab === "History" ? "Packing" : "History");
            setFilter("All items");
          }}
          style={{ padding: 12 }}
        >
          <Txt bold size={13} style={{ color: c.green }}>
            {tab === "History" ? "Back to packing" : "View history"}
          </Txt>
        </Pressable>
      </Row>
      <ErrorText error={error} />
      {!shown.length && (
        <Empty
          title={
            search || filter !== "All items"
              ? "No matching items"
              : tab === "Return"
                ? "Nothing to bring back yet"
                : tab === "History"
                  ? "Nothing used up yet"
                  : "Room for your essentials"
          }
          detail={
            tab === "Return"
              ? "Pack items from home or add acquisitions. Your return checklist will build itself."
              : "Add an item, use a template, or adjust your filters."
          }
          icon="bag-outline"
        />
      )}
      {[...new Set(shown.map((i) => i.category))].map((category) => (
        <View key={category} style={{ gap: 10 }}>
          <Txt
            size={12}
            bold
            muted
            style={{ letterSpacing: 1.5, textTransform: "uppercase" }}
          >
            {category}
          </Txt>
          <Card style={{ padding: 0, gap: 0 }}>
            {shown
              .filter((i) => i.category === category)
              .map((item, index) => {
                const stock = inventory(item),
                  complete = checked(item),
                  bag = trip.bags.find((b) => b.id === item.bag);
                return (
                  <Row
                    key={item.id}
                    style={{
                      padding: 14,
                      borderTopWidth: index ? 1 : 0,
                      borderColor: c.line,
                      gap: 10,
                    }}
                  >
                    <Pressable
                      accessibilityRole={
                        tab === "Packing" || tab === "Return"
                          ? "checkbox"
                          : "button"
                      }
                      accessibilityLabel={`${complete ? "Uncheck" : "Check"} ${item.name}`}
                      accessibilityState={{ checked: complete }}
                      onPress={() => checkItem(item)}
                      style={{
                        minWidth: 44,
                        minHeight: 48,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Icon
                        name={
                          complete
                            ? "checkmark-circle"
                            : stock.unresolved
                              ? "alert-circle-outline"
                              : tab === "Acquired" || tab === "History"
                                ? "cube-outline"
                                : "ellipse-outline"
                        }
                        size={27}
                        color={
                          stock.unresolved
                            ? c.danger
                            : complete
                              ? c.green
                              : c.muted
                        }
                      />
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Details for ${item.name}`}
                      onPress={() => setDetailId(item.id)}
                      style={{ flex: 1, gap: 3 }}
                    >
                      <Txt
                        bold
                        style={{
                          textDecorationLine: complete
                            ? "line-through"
                            : "none",
                          color: complete ? c.muted : c.ink,
                        }}
                      >
                        {item.name}
                      </Txt>
                      <Txt size={12} muted>
                        {tab === "Packing"
                          ? `${units(item.counts.packed)} / ${units(item.planned)} packed`
                          : `${units(stock.remaining)} ${item.unit} remaining`}
                        {bag ? ` · ${bag.name}` : ""}
                        {item.compartment ? ` / ${item.compartment}` : ""}
                      </Txt>
                      <Row style={{ gap: 8, flexWrap: "wrap" }}>
                        {item.essential && (
                          <Txt size={10} bold style={{ color: c.green }}>
                            ◆ ESSENTIAL
                          </Txt>
                        )}
                        {item.lastMinute && (
                          <Txt size={10} muted>
                            LAST MINUTE
                          </Txt>
                        )}
                        {stock.unresolved > 0 && (
                          <Txt size={10} bold style={{ color: c.danger }}>
                            ! {units(stock.unresolved)} UNRESOLVED
                          </Txt>
                        )}
                        {item.source === "borrowed" && (
                          <Txt size={10} bold>
                            BORROWED
                          </Txt>
                        )}
                      </Row>
                    </Pressable>
                    <Icon name="chevron-forward" size={16} color={c.muted} />
                  </Row>
                );
              })}
          </Card>
        </View>
      ))}
      {tab !== "Return" && tab !== "History" && (
        <Button
          title={tab === "Acquired" ? "Add an acquisition" : "Add an item"}
          icon="add"
          onPress={() => setAdd(true)}
        />
      )}
      {(tab === "Packing" || tab === "Return") &&
        shown.some((i) => !checked(i)) && (
          <Button
            secondary
            title="Confirm visible items"
            icon="checkmark-done-outline"
            onPress={() => setBulkConfirm(true)}
          />
        )}
      <TripTools trip={trip} run={run} />
      {!!trip.items.filter((i) => i.deleted).length && (
        <Card>
          <Txt bold>Removed items</Txt>
          {trip.items
            .filter((i) => i.deleted)
            .map((i) => (
              <View key={i.id} style={{ gap: 8 }}>
                <Txt>{i.name}</Txt>
                <Row>
                  <Button
                    secondary
                    title="Restore"
                    onPress={() =>
                      run(() =>
                        updateTrip(trip.id, (t) => ({
                          ...t,
                          items: t.items.map((x) =>
                            x.id === i.id ? { ...x, deleted: false } : x,
                          ),
                        })),
                      )
                    }
                  />
                  <Button
                    secondary
                    title="Delete forever"
                    onPress={() => setDeleteId(i.id)}
                  />
                </Row>
              </View>
            ))}
        </Card>
      )}
      {add && (
        <ItemForm
          trip={trip}
          source={tab === "Acquired" ? "purchased" : "home"}
          onClose={() => setAdd(false)}
        />
      )}
      {editing && (
        <ItemForm trip={trip} item={editing} onClose={() => setEditing(null)} />
      )}
      {detail && (
        <ItemDetail
          trip={trip}
          item={detail}
          onClose={() => setDetailId(null)}
          onEdit={() => {
            setEditing(detail);
            setDetailId(null);
          }}
        />
      )}
      {editTrip && (
        <TripForm visible trip={trip} onClose={() => setEditTrip(false)} />
      )}
      <Sheet
        visible={bulkConfirm}
        title="Confirm what you checked"
        onClose={() => setBulkConfirm(false)}
      >
        <Txt>
          Confirm all available quantities for the visible items? Lost, lent,
          and unconfirmed return quantities will remain unresolved.
        </Txt>
        <Button title="Yes, confirm visible items" onPress={bulk} />
      </Sheet>
      <Sheet
        visible={!!deleteId}
        title="Delete permanently?"
        onClose={() => setDeleteId(null)}
      >
        <Txt>
          This removes the item and its activity history. Completed checkpoint
          snapshots are retained.
        </Txt>
        <Button
          danger
          title="Delete permanently"
          onPress={() =>
            run(async () => {
              await updateTrip(trip.id, (t) => ({
                ...t,
                items: t.items.filter((i) => i.id !== deleteId),
                checkpoints: t.checkpoints.map((cp) => ({
                  ...cp,
                  entries: cp.entries.map((e) =>
                    e.itemId === deleteId ? { ...e, itemId: e.itemId } : e,
                  ),
                })),
              }));
              setDeleteId(null);
            })
          }
        />
      </Sheet>
      <Sheet
        visible={options}
        title="Journey options"
        onClose={() => setOptions(false)}
      >
        <Button
          secondary
          title="Edit journey details"
          onPress={() => {
            setOptions(false);
            setEditTrip(true);
          }}
        />
        <Txt bold>Status</Txt>
        <Chips
          values={
            [
              "Planning",
              "Upcoming",
              "Ongoing",
              "Completed",
              "Cancelled",
              "Archived",
            ] as const
          }
          value={trip.status}
          onChange={(status) =>
            run(async () => {
              if (status === "Completed") {
                const issues = completionIssues(trip);
                if (issues.length)
                  throw new Error(
                    `Resolve or verify these items first: ${issues.join(", ")}`,
                  );
              }
              await updateTrip(trip.id, (t) => ({ ...t, status }));
              setOptions(false);
            })
          }
        />
        <ErrorText error={error} />
        <Button
          secondary
          title="Duplicate journey · fresh packing list"
          onPress={() =>
            run(async () => {
              const newId = Crypto.randomUUID(),
                at = new Date().toISOString();
              await update((s) => ({
                ...s,
                trips: [
                  ...s.trips,
                  createTrip(newId, `${trip.name} (copy)`, at, {
                    destination: trip.destination,
                    type: trip.type,
                    notes: trip.notes,
                    bags: trip.bags.map((b) => ({
                      ...b,
                      id: Crypto.randomUUID(),
                    })),
                    items: trip.items
                      .filter((i) => !i.deleted && i.source === "home")
                      .map((i) => ({
                        ...freshItem(i, Crypto.randomUUID(), at),
                        bag: "",
                      })),
                  }),
                ],
              }));
              setOptions(false);
              router.replace(`/trip/${newId}`);
            })
          }
        />
        <Button
          secondary
          title="Save packing list as a template"
          onPress={() =>
            run(async () => {
              await update((s) => ({
                ...s,
                templates: [
                  ...s.templates,
                  {
                    id: Crypto.randomUUID(),
                    name: trip.name,
                    items: trip.items
                      .filter((i) => !i.deleted && i.source === "home")
                      .map((i) =>
                        freshItem(
                          i,
                          Crypto.randomUUID(),
                          new Date().toISOString(),
                        ),
                      ),
                  },
                ],
              }));
              setOptions(false);
            })
          }
        />
        <Txt muted size={12}>
          Completing a trip requires home verification and resolution of lost,
          lent, or borrowed belongings. Archiving keeps its history.
        </Txt>
      </Sheet>
    </Screen>
  );
}
