import React from "react";
import { View } from "react-native";
import { useStore } from "../../data/store";
import { Card, Empty, Icon, Row, Screen, Txt } from "../../components/ui";
export default function Activity() {
  const { state } = useStore();
  const entries = state.trips
    .flatMap((t) =>
      t.items.flatMap((i) =>
        i.history.map((e) => ({ ...e, item: i.name, trip: t.name })),
      ),
    )
    .sort((a, b) => b.at.localeCompare(a.at));
  return (
    <Screen title="Every little detail." subtitle="YOUR TRAVEL ACTIVITY">
      <Txt muted>
        A record of what you packed, used, shared, and brought back.
      </Txt>
      {!entries.length && (
        <Empty
          title="Your story is just starting"
          detail="Check off an item or record what happened to see it here."
          icon="time-outline"
        />
      )}
      {entries.slice(0, 200).map((e) => (
        <Card key={e.id}>
          <Row>
            <Icon
              name={
                e.action.startsWith("home")
                  ? "home-outline"
                  : "checkmark-circle-outline"
              }
            />
            <View style={{ flex: 1 }}>
              <Txt bold>{e.item}</Txt>
              <Txt size={13}>{e.action}</Txt>
            </View>
          </Row>
          <Txt muted size={12}>
            {e.trip} · {new Date(e.at).toLocaleString()}
          </Txt>
          {!!e.note && <Txt size={13}>{e.note}</Txt>}
        </Card>
      ))}
      {entries.length > 200 && (
        <Txt muted>
          Showing the latest 200 actions. Full history is available in each item
          and in your backup.
        </Txt>
      )}
    </Screen>
  );
}
