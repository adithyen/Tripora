import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import {
  Button,
  Card,
  Chips,
  Empty,
  Icon,
  Progress,
  Row,
  Screen,
  Txt,
  useColors,
} from "../../components/ui";
import { TripForm } from "../../components/TripForm";
import { useStore } from "../../data/store";
import { inventory } from "../../domain/model";

export default function Journeys() {
  const { state } = useStore(),
    c = useColors();
  const [adding, setAdding] = useState(false),
    [filter, setFilter] = useState("All journeys");
  const trips = state.trips
    .filter((t) =>
      filter === "Past"
        ? ["Completed", "Archived", "Cancelled"].includes(t.status)
        : filter === "On the road"
          ? t.status === "Ongoing"
          : filter === "Upcoming"
            ? ["Planning", "Upcoming"].includes(t.status)
            : t.status !== "Archived",
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const active = state.trips.filter(
    (t) => !["Completed", "Archived", "Cancelled"].includes(t.status),
  );
  const packed = active
    .flatMap((t) => t.items)
    .filter((i) => !i.deleted && inventory(i).acquired > 0).length;
  return (
    <Screen
      title="Your next chapter."
      subtitle="TRIPORA / TRAVEL WELL"
      action={
        <View
          style={{
            width: 48,
            height: 48,
            backgroundColor: c.soft,
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 24,
          }}
        >
          <Icon name="paper-plane-outline" />
        </View>
      }
    >
      <View
        style={{
          backgroundColor: "#244C3B",
          borderRadius: 24,
          padding: 26,
          overflow: "hidden",
          gap: 20,
        }}
      >
        <Row>
          <View style={{ flex: 1 }}>
            <Txt size={12} bold style={{ color: "#C9DCB9", letterSpacing: 2 }}>
              LESS TO WORRY ABOUT
            </Txt>
            <Txt
              size={27}
              bold
              style={{
                color: "#FFFFFF",
                marginTop: 9,
                maxWidth: 460,
                letterSpacing: -0.8,
              }}
            >
              Make memories.{"\n"}Bring everything home.
            </Txt>
          </View>
        </Row>
        <Txt style={{ color: "#DFE8DD", maxWidth: 490 }}>
          From the first thing you pack to the last souvenir. A little peace of
          mind for every journey.
        </Txt>
        <View style={{ alignSelf: "flex-start" }}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setAdding(true)}
            style={{
              backgroundColor: "#E8C58A",
              borderRadius: 13,
              paddingVertical: 14,
              paddingHorizontal: 20,
            }}
          >
            <Row>
              <Txt bold style={{ color: "#244C3B" }}>
                Plan a journey
              </Txt>
              <Icon name="arrow-forward" color="#244C3B" size={18} />
            </Row>
          </Pressable>
        </View>
      </View>
      <Row style={{ gap: 24 }}>
        <View>
          <Txt size={25} bold>
            {active.length.toString().padStart(2, "0")}
          </Txt>
          <Txt size={12} muted>
            Journeys ahead
          </Txt>
        </View>
        <View style={{ width: 1, height: 35, backgroundColor: c.line }} />
        <View>
          <Txt size={25} bold>
            {packed.toString().padStart(2, "0")}
          </Txt>
          <Txt size={12} muted>
            Items along for the ride
          </Txt>
        </View>
        <View style={{ flex: 1 }} />
        <Icon name="cloud-offline-outline" size={18} />
      </Row>
      <Row style={{ justifyContent: "space-between" }}>
        <Txt size={22} bold>
          My journeys
        </Txt>
        <Txt size={12} muted>
          Saved on this device
        </Txt>
      </Row>
      <Chips
        values={["All journeys", "Upcoming", "On the road", "Past"]}
        value={filter}
        onChange={setFilter}
      />
      {!trips.length && (
        <Card>
          <Empty
            title="A good trip starts here"
            detail="Create your first journey, add a few essentials, and make room for the unexpected."
            icon="map-outline"
          />
          <Button
            title="Create a journey"
            onPress={() => setAdding(true)}
            icon="add"
          />
        </Card>
      )}
      {trips.map((trip) => {
        const items = trip.items.filter(
            (i) => !i.deleted && i.source === "home",
          ),
          done = items.filter((i) => i.counts.packed === i.planned).length;
        return (
          <Pressable
            key={trip.id}
            accessibilityRole="button"
            accessibilityLabel={`Open ${trip.name}`}
            onPress={() => router.push(`/trip/${trip.id}`)}
          >
            <Card>
              <Row>
                <View
                  style={{
                    backgroundColor: c.soft,
                    borderRadius: 14,
                    padding: 15,
                  }}
                >
                  <Icon
                    name={
                      trip.type === "IV tour"
                        ? "school-outline"
                        : trip.type === "Business"
                          ? "briefcase-outline"
                          : "sunny-outline"
                    }
                    size={28}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Txt
                    size={11}
                    bold
                    muted
                    style={{ textTransform: "uppercase", letterSpacing: 1 }}
                  >
                    {trip.type} · {trip.status}
                  </Txt>
                  <Txt size={21} bold>
                    {trip.name}
                  </Txt>
                  <Txt size={13} muted>
                    {trip.destination || "The destination is up to you"}
                  </Txt>
                </View>
                <Icon name="arrow-forward" size={19} />
              </Row>
              <Row style={{ justifyContent: "space-between" }}>
                <Txt size={12} muted>
                  {trip.start
                    ? new Date(`${trip.start}T12:00:00`).toLocaleDateString(
                        undefined,
                        { month: "short", day: "numeric", year: "numeric" },
                      )
                    : "Dates to be decided"}
                </Txt>
                <Txt size={12} bold>
                  {done} / {items.length} packed
                </Txt>
              </Row>
              <Progress value={items.length ? done / items.length : 0} />
            </Card>
          </Pressable>
        );
      })}
      <Row style={{ justifyContent: "center" }}>
        <Icon name="leaf-outline" size={15} />
        <Txt size={12} muted>
          A lighter mind. A better journey.
        </Txt>
      </Row>
      {adding && (
        <TripForm
          visible
          onClose={() => setAdding(false)}
          onSaved={(id) => router.push(`/trip/${id}`)}
        />
      )}
    </Screen>
  );
}
