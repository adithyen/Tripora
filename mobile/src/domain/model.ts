import { z } from "zod";

// Quantities are integer thousandths. Never perform inventory math on floats.
const quantity = z.number().int().min(0).max(1_000_000_000);
const text = z.string().max(2000);
export const countsSchema = z.object({
  packed: quantity,
  consumed: quantity,
  discarded: quantity,
  gifted: quantity,
  left: quantity,
  ownerReturned: quantity,
  lost: quantity,
  lent: quantity,
  returnPacked: quantity,
  home: quantity,
});
export const itemSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(150),
  category: text,
  source: z.enum([
    "home",
    "purchased",
    "gift",
    "borrowed",
    "complimentary",
    "other",
  ]),
  planned: quantity.positive(),
  unit: z.string().min(1).max(30),
  counts: countsSchema,
  returnRequired: z.boolean(),
  essential: z.boolean(),
  lastMinute: z.boolean(),
  owner: text,
  bag: text,
  compartment: text,
  notes: text,
  weightGrams: quantity,
  priceMinor: quantity,
  currency: z.string().regex(/^[A-Z]{3}$/),
  merchant: text,
  createdAt: text,
  updatedAt: text,
  deleted: z.boolean(),
  history: z
    .array(
      z.object({
        id: z.string().uuid(),
        at: text,
        action: text,
        note: text,
        before: countsSchema,
      }),
    )
    .max(10000),
});
export const tripSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(150),
  destination: text,
  type: text,
  start: text,
  end: text,
  notes: text,
  status: z.enum([
    "Planning",
    "Upcoming",
    "Ongoing",
    "Completed",
    "Cancelled",
    "Archived",
  ]),
  items: z.array(itemSchema).max(10000),
  bags: z.array(
    z.object({
      id: z.string().uuid(),
      name: text,
      limitGrams: quantity,
      emptyGrams: quantity,
    }),
  ),
  checkpoints: z.array(
    z.object({
      id: z.string().uuid(),
      name: text,
      createdAt: text,
      completedAt: text.nullable(),
      entries: z.array(
        z.object({
          itemId: z.string().uuid(),
          name: text,
          quantity,
          unit: text,
          verified: z.boolean(),
        }),
      ),
    }),
  ),
  tasks: z.array(
    z.object({
      id: z.string().uuid(),
      title: text,
      done: z.boolean(),
      phase: z.enum(["Before", "After"]),
    }),
  ),
  reminders: z.array(z.object({ id: z.string(), title: text, at: text })),
  budgetMinor: quantity,
  currency: z.string().regex(/^[A-Z]{3}$/),
  createdAt: text,
});
export const stateSchema = z.object({
  version: z.literal(1),
  trips: z.array(tripSchema).max(1000),
  library: z.array(itemSchema).max(10000),
  templates: z.array(
    z.object({ id: text, name: text, items: z.array(itemSchema) }),
  ),
  settings: z.object({
    theme: z.enum(["system", "light", "dark"]),
    haptics: z.boolean(),
  }),
});
export type Counts = z.infer<typeof countsSchema>;
export type Item = z.infer<typeof itemSchema>;
export type Trip = z.infer<typeof tripSchema>;
export type AppState = z.infer<typeof stateSchema>;
export type InventoryAction =
  | "pack"
  | "unpack"
  | "consume"
  | "discard"
  | "gift"
  | "leave"
  | "return-owner"
  | "lose"
  | "recover"
  | "lend"
  | "retrieve"
  | "return-pack"
  | "return-unpack"
  | "home"
  | "unhome";
export const emptyCounts = (): Counts => ({
  packed: 0,
  consumed: 0,
  discarded: 0,
  gifted: 0,
  left: 0,
  ownerReturned: 0,
  lost: 0,
  lent: 0,
  returnPacked: 0,
  home: 0,
});
// The model is plain JSON, so cloning also works on Hermes versions without structuredClone.
export const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value));
export const emptyState = (): AppState => ({
  version: 1,
  trips: [],
  library: [],
  templates: [],
  settings: { theme: "system", haptics: true },
});
export const units = (n: number) => Number((n / 1000).toFixed(3)).toString();
export function toQuantity(value: string): number {
  if (!/^\d+(\.\d{1,3})?$/.test(value.trim()))
    throw new Error("Enter a positive quantity with at most 3 decimal places.");
  const result = Math.round(Number(value) * 1000);
  if (!Number.isSafeInteger(result) || result <= 0 || result > 1_000_000_000)
    throw new Error(
      "Quantity must be greater than zero and no more than 1,000,000.",
    );
  return result;
}
export const categories = [
  "Clothing",
  "Electronics",
  "Toiletries",
  "Documents",
  "Food & drinks",
  "Medicines",
  "Footwear",
  "Outdoor",
  "Souvenirs",
  "Other",
];
export const tripTypes = [
  "IV tour",
  "Vacation",
  "Holiday",
  "Weekend",
  "Business",
  "Trekking",
  "Camping",
  "Family",
  "International",
  "Custom",
];
export function inventory(item: Item) {
  const c = item.counts;
  const acquired = item.source === "home" ? c.packed : item.planned;
  const disposed =
    c.consumed + c.discarded + c.gifted + c.left + c.ownerReturned;
  const remaining = acquired - disposed;
  return {
    acquired,
    disposed,
    remaining,
    available: remaining - c.lost - c.lent,
    unresolved: c.lost + c.lent,
    expected: item.returnRequired ? remaining : 0,
  };
}
export function validateItem(item: Item) {
  itemSchema.parse(item);
  const i = inventory(item),
    c = item.counts;
  if (
    c.packed > item.planned ||
    i.remaining < 0 ||
    i.available < 0 ||
    c.returnPacked > i.available ||
    c.home > c.returnPacked
  )
    throw new Error(`Invalid inventory balance for ${item.name}.`);
  if (!item.returnRequired && (c.home || c.returnPacked))
    throw new Error(
      "Remove return confirmations before changing the return requirement.",
    );
}
export function applyAction(
  item: Item,
  action: InventoryAction,
  amount: number,
  eventId: string,
  at: string,
  note = "",
): Item {
  if (!Number.isSafeInteger(amount) || amount <= 0)
    throw new Error("Choose a quantity greater than zero.");
  const next = clone(item),
    c = next.counts,
    i = inventory(item);
  const requireAmount = (max: number) => {
    if (amount > max)
      throw new Error(
        `Only ${units(max)} ${item.unit} available for this action.`,
      );
  };
  const unconfirmed = i.available - c.returnPacked;
  switch (action) {
    case "pack":
      if (item.source !== "home")
        throw new Error("Acquired items are already in your inventory.");
      requireAmount(item.planned - c.packed);
      c.packed += amount;
      break;
    case "unpack":
      if (item.source !== "home")
        throw new Error("Only home items have outbound packing.");
      requireAmount(unconfirmed);
      c.packed -= amount;
      break;
    case "return-pack":
      if (!item.returnRequired)
        throw new Error("This item does not require a return.");
      requireAmount(unconfirmed);
      c.returnPacked += amount;
      break;
    case "return-unpack":
      requireAmount(c.returnPacked - c.home);
      c.returnPacked -= amount;
      break;
    case "home":
      requireAmount(c.returnPacked - c.home);
      c.home += amount;
      break;
    case "unhome":
      requireAmount(c.home);
      c.home -= amount;
      break;
    case "recover":
      requireAmount(c.lost);
      c.lost -= amount;
      break;
    case "retrieve":
      requireAmount(c.lent);
      c.lent -= amount;
      break;
    default: {
      requireAmount(unconfirmed);
      const keys = {
        consume: "consumed",
        discard: "discarded",
        gift: "gifted",
        leave: "left",
        "return-owner": "ownerReturned",
        lose: "lost",
        lend: "lent",
      } as const;
      c[keys[action]] += amount;
    }
  }
  next.updatedAt = at;
  next.history.push({
    id: eventId,
    at,
    action: `${action} · ${units(amount)} ${item.unit}`,
    note,
    before: { ...item.counts },
  });
  validateItem(next);
  return next;
}
export function undoItem(item: Item): Item {
  const last = item.history.at(-1);
  if (!last) return item;
  const next = {
    ...item,
    counts: { ...last.before },
    history: item.history.slice(0, -1),
  };
  validateItem(next);
  return next;
}
export function createItem(
  id: string,
  name: string,
  at: string,
  fields: Partial<Item> = {},
): Item {
  const item: Item = {
    id,
    name,
    category: "Other",
    source: "home",
    planned: 1000,
    unit: "pieces",
    counts: emptyCounts(),
    returnRequired: true,
    essential: false,
    lastMinute: false,
    owner: "Me",
    bag: "",
    compartment: "",
    notes: "",
    weightGrams: 0,
    priceMinor: 0,
    currency: "INR",
    merchant: "",
    createdAt: at,
    updatedAt: at,
    deleted: false,
    history: [],
    ...fields,
  };
  validateItem(item);
  return item;
}
export function freshItem(item: Item, id: string, at: string): Item {
  return {
    ...clone(item),
    id,
    source: "home",
    counts: emptyCounts(),
    history: [],
    deleted: false,
    createdAt: at,
    updatedAt: at,
    priceMinor: 0,
  };
}
export function createTrip(
  id: string,
  name: string,
  at: string,
  fields: Partial<Trip> = {},
): Trip {
  return tripSchema.parse({
    id,
    name,
    destination: "",
    type: "Vacation",
    start: "",
    end: "",
    notes: "",
    status: "Planning",
    items: [],
    bags: [],
    checkpoints: [],
    tasks: [],
    reminders: [],
    budgetMinor: 0,
    currency: "INR",
    createdAt: at,
    ...fields,
  });
}
export function completionIssues(trip: Trip): string[] {
  return trip.items
    .filter(
      (i) =>
        !i.deleted &&
        (inventory(i).unresolved > 0 ||
          (i.returnRequired && inventory(i).expected > i.counts.home) ||
          (i.source === "borrowed" && inventory(i).remaining > 0)),
    )
    .map((i) => i.name);
}
export function parseBackup(raw: string): AppState {
  if (raw.length > 15_000_000)
    throw new Error("Backup exceeds the 15 MB limit.");
  const state = stateSchema.parse(JSON.parse(raw));
  const ids = new Set<string>();
  const unique = (id: string) => {
    if (ids.has(id)) throw new Error("Backup contains duplicate IDs.");
    ids.add(id);
  };
  for (const trip of state.trips) {
    unique(trip.id);
    for (const item of trip.items) {
      unique(item.id);
      validateItem(item);
      for (const event of item.history)
        validateItem({ ...item, counts: event.before, history: [] });
    }
    for (const bag of trip.bags) unique(bag.id);
    // A completed snapshot intentionally survives permanent item deletion.
    for (const cp of trip.checkpoints) unique(cp.id);
  }
  state.library.forEach(validateItem);
  state.templates.forEach((t) => t.items.forEach(validateItem));
  return state;
}
