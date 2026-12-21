import { useEffect } from "react";
import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { useStore } from "../data/store";
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});
export function NotificationBridge() {
  const { state, ready } = useStore();
  useEffect(() => {
    if (!ready) return;
    const open = (response: Notifications.NotificationResponse | null) => {
      const tripId = response?.notification.request.content.data?.tripId;
      if (
        typeof tripId === "string" &&
        state.trips.some((t) => t.id === tripId)
      )
        router.push(`/trip/${tripId}`);
    };
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, [ready, state.trips]);
  useEffect(() => {
    if (ready)
      Notifications.getLastNotificationResponseAsync()
        .then((response) => {
          const id = response?.notification.request.content.data?.tripId;
          if (typeof id === "string") {
            router.push(`/trip/${id}`);
            Notifications.clearLastNotificationResponseAsync();
          }
        })
        .catch(() => {});
  }, [ready]);
  return null;
}
