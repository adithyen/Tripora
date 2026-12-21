import React, { useState } from "react";
import { Pressable, View } from "react-native";
import * as Crypto from "expo-crypto";
import { useStore } from "../../data/store";
import { freshItem, Item } from "../../domain/model";
import { starterTemplates, templateItems } from "../../domain/templates";
import {
  Button,
  Card,
  Chips,
  Empty,
  ErrorText,
  Field,
  Icon,
  Row,
  Screen,
  Sheet,
  Toggle,
  Txt,
  useColors,
} from "../../components/ui";
import { ItemForm } from "../../components/ItemForm";
export default function Library() {
  const { state, update, updateTrip } = useStore(),
    c = useColors();
  const [mode, setMode] = useState("Templates"),
    [search, setSearch] = useState(""),
    [adding, setAdding] = useState(false),
    [selected, setSelected] = useState<{ name: string; items: Item[] } | null>(
      null,
    ),
    [checked, setChecked] = useState<string[]>([]),
    [tripId, setTripId] = useState(""),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  function preview(name: string, items: Item[]) {
    setSelected({ name, items });
    setChecked(items.map((i) => i.id));
    setTripId(
      state.trips.find(
        (t) => !["Archived", "Completed", "Cancelled"].includes(t.status),
      )?.id || "",
    );
    setError("");
    setMessage("");
  }
  async function apply() {
    try {
      if (!tripId)
        throw new Error("Create a journey before applying a template.");
      let count = 0;
      await updateTrip(tripId, (t) => {
        const next = [...t.items];
        for (const item of selected!.items.filter((i) =>
          checked.includes(i.id),
        )) {
          if (
            next.some(
              (i) =>
                !i.deleted &&
                i.source === "home" &&
                i.name.toLowerCase() === item.name.toLowerCase() &&
                i.unit === item.unit,
            )
          )
            continue;
          next.push({
            ...freshItem(item, Crypto.randomUUID(), new Date().toISOString()),
            bag: "",
          });
          count++;
        }
        return { ...t, items: next };
      });
      setMessage(
        `${count} items added. Matching names and units already in the packing list were skipped.`,
      );
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <Screen title="Pack a little smarter." subtitle="YOUR TRAVEL LIBRARY">
      <Txt muted>Start with a thoughtful list. Make it your own.</Txt>
      <Chips
        values={["Templates", "My items"]}
        value={mode}
        onChange={setMode}
      />
      <Field
        label="Search the library"
        value={search}
        onChangeText={setSearch}
        placeholder="Essentials, beach, charger…"
      />
      {mode === "Templates" ? (
        <>
          {starterTemplates
            .filter((t) => t.name.toLowerCase().includes(search.toLowerCase()))
            .map((template) => (
              <Pressable
                key={template.name}
                accessibilityRole="button"
                onPress={() =>
                  preview(
                    template.name,
                    templateItems(
                      starterTemplates.findIndex(
                        (t) => t.name === template.name,
                      ),
                      Crypto.randomUUID,
                    ),
                  )
                }
              >
                <Card>
                  <Row>
                    <View
                      style={{
                        backgroundColor: c.soft,
                        padding: 16,
                        borderRadius: 16,
                      }}
                    >
                      <Icon name={template.icon} size={28} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Txt size={19} bold>
                        {template.name}
                      </Txt>
                      <Txt size={12} muted>
                        {template.items.length} considered essentials
                      </Txt>
                    </View>
                    <Icon name="arrow-forward" size={18} />
                  </Row>
                  <Txt muted size={14}>
                    {template.description}
                  </Txt>
                </Card>
              </Pressable>
            ))}
          {state.templates.map((t) => (
            <Card key={t.id}>
              <Txt bold>{t.name}</Txt>
              <Txt muted>{t.items.length} items · Your template</Txt>
              <Button
                secondary
                title="Preview template"
                onPress={() => preview(t.name, t.items)}
              />
              <Button
                secondary
                title="Delete saved template"
                onPress={() =>
                  update((s) => ({
                    ...s,
                    templates: s.templates.filter((x) => x.id !== t.id),
                  })).catch((e) => setError(e.message))
                }
              />
            </Card>
          ))}
        </>
      ) : (
        <>
          <Button
            title="Add reusable item"
            icon="add"
            onPress={() => setAdding(true)}
          />
          {!state.library.length && (
            <Empty
              title="Your familiar favourites"
              detail="Save an item from any journey, or add one here. Copies in your journeys stay independent."
            />
          )}
          {state.library
            .filter((i) => i.name.toLowerCase().includes(search.toLowerCase()))
            .map((i) => (
              <Card key={i.id}>
                <Row>
                  <Icon name="bookmark-outline" />
                  <View style={{ flex: 1 }}>
                    <Txt bold>{i.name}</Txt>
                    <Txt size={12} muted>
                      {i.category}
                    </Txt>
                  </View>
                </Row>
                <Button
                  secondary
                  title="Add to a journey"
                  onPress={() => preview(i.name, [i])}
                />
                <Button
                  secondary
                  title="Remove from library"
                  onPress={() =>
                    update((s) => ({
                      ...s,
                      library: s.library.filter((x) => x.id !== i.id),
                    })).catch((e) => setError(e.message))
                  }
                />
              </Card>
            ))}
        </>
      )}
      <ErrorText error={error} />
      {adding && <ItemForm library onClose={() => setAdding(false)} />}
      <Sheet
        visible={!!selected}
        title={selected?.name || "Template"}
        onClose={() => setSelected(null)}
      >
        <Txt muted>
          Choose what comes along. Existing items are never overwritten.
        </Txt>
        {selected?.items.map((i) => (
          <Toggle
            key={i.id}
            label={i.name}
            value={checked.includes(i.id)}
            onChange={(v) =>
              setChecked(
                v ? [...checked, i.id] : checked.filter((id) => id !== i.id),
              )
            }
          />
        ))}
        <Txt bold>Choose a journey</Txt>
        {state.trips
          .filter(
            (t) => !["Archived", "Completed", "Cancelled"].includes(t.status),
          )
          .map((t) => (
            <Toggle
              key={t.id}
              label={t.name}
              value={tripId === t.id}
              onChange={() => setTripId(t.id)}
            />
          ))}
        {!state.trips.length && (
          <Txt muted>Create your first journey from the Journeys tab.</Txt>
        )}
        <ErrorText error={error} />
        {!!message && <Txt style={{ color: c.green }}>{message}</Txt>}
        <Button
          title={`Add ${checked.length} selected items`}
          onPress={apply}
          disabled={!checked.length || !tripId}
        />
      </Sheet>
    </Screen>
  );
}
