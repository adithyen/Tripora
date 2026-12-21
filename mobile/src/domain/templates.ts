import { createItem } from "./model";
export const starterTemplates = [
  {
    name: "The essentials",
    description: "Every journey starts here.",
    icon: "compass-outline",
    items: [
      ["ID card", "Documents"],
      ["Phone charger", "Electronics"],
      ["Wallet", "Documents"],
      ["Toothbrush", "Toiletries"],
      ["Water bottle", "Food & drinks"],
      ["Daily medication", "Medicines"],
    ],
  },
  {
    name: "College IV tour",
    description: "Ready for the bus, the visits, and everything between.",
    icon: "school-outline",
    items: [
      ["College ID", "Documents"],
      ["Permission letter", "Documents"],
      ["Power bank", "Electronics"],
      ["Notebook", "Other"],
      ["Comfortable shoes", "Footwear"],
      ["Snacks", "Food & drinks"],
    ],
  },
  {
    name: "Mountain escape",
    description: "A little preparation for the great outdoors.",
    icon: "trail-sign-outline",
    items: [
      ["Warm jacket", "Clothing"],
      ["Raincoat", "Outdoor"],
      ["Walking shoes", "Footwear"],
      ["First aid kit", "Medicines"],
      ["Sunscreen", "Toiletries"],
      ["Torch", "Electronics"],
    ],
  },
  {
    name: "Beach days",
    description: "Travel light. Leave only footprints.",
    icon: "sunny-outline",
    items: [
      ["Swimwear", "Clothing"],
      ["Sunglasses", "Other"],
      ["Sunscreen", "Toiletries"],
      ["Beach towel", "Other"],
      ["Sandals", "Footwear"],
    ],
  },
  {
    name: "International",
    description: "The important things, across borders.",
    icon: "airplane-outline",
    items: [
      ["Passport", "Documents"],
      ["Visa", "Documents"],
      ["Travel insurance", "Documents"],
      ["Travel adapter", "Electronics"],
      ["Booking confirmations", "Documents"],
    ],
  },
  {
    name: "Business trip",
    description: "Everything you need to show up prepared.",
    icon: "briefcase-outline",
    items: [
      ["Laptop", "Electronics"],
      ["Laptop charger", "Electronics"],
      ["Formal wear", "Clothing"],
      ["Business cards", "Documents"],
      ["Notebook", "Other"],
    ],
  },
] as const;
export function templateItems(index: number, uuid: () => string) {
  return starterTemplates[index].items.map(([name, category]) =>
    createItem(uuid(), name, new Date().toISOString(), {
      category,
      essential: category === "Documents" || category === "Medicines",
    }),
  );
}
