import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import {
  applyAction,
  completionIssues,
  createItem,
  createTrip,
  emptyState,
  freshItem,
  inventory,
  parseBackup,
  toQuantity,
  undoItem,
  validateItem,
  type Item,
  type InventoryAction,
} from "../src/domain/model";
const now = "2026-12-20T10:00:00.000Z";
const item = (fields: Partial<Item> = {}) =>
  createItem(randomUUID(), "Noodles", now, {
    planned: 5000,
    unit: "packets",
    ...fields,
  });
const act = (i: Item, action: InventoryAction, n: number) =>
  applyAction(i, action, n, randomUUID(), now);
test("planned home items do not enter the return inventory", () => {
  assert.equal(inventory(item()).expected, 0);
});
test("five packed + three acquired - four consumed - one discarded = three", () => {
  let home = act(item(), "pack", 5000),
    bought = item({ source: "purchased", planned: 3000 });
  home = act(home, "consume", 4000);
  bought = act(bought, "discard", 1000);
  assert.equal(inventory(home).expected + inventory(bought).expected, 3000);
});
test("partial packing only adds packed quantity", () => {
  assert.equal(inventory(act(item(), "pack", 1500)).expected, 1500);
});
test("decimal quantities are exact thousandths", () => {
  const i = act(
    act(item(), "pack", toQuantity("0.3")),
    "consume",
    toQuantity("0.1"),
  );
  assert.equal(inventory(i).remaining, 200);
});
test("rejects invalid quantities", () => {
  for (const q of ["-1", "0", "1.0001", "NaN", "Infinity", "1e3", "1000001"])
    assert.throws(() => toQuantity(q));
});
test("cannot consume more than available", () => {
  assert.throws(() => act(act(item(), "pack", 1000), "consume", 1001));
});
test("disposal removes return obligation without deleting history", () => {
  const i = act(act(item(), "pack", 5000), "discard", 5000);
  assert.equal(inventory(i).expected, 0);
  assert.equal(i.history.length, 2);
  assert.equal(i.deleted, false);
});
test("undo restores consumption and all confirmations exactly", () => {
  const original = act(item(), "pack", 5000);
  assert.deepEqual(
    undoItem(act(original, "consume", 2000)).counts,
    original.counts,
  );
});
test("lost quantities remain unresolved and required for return", () => {
  const i = act(act(item(), "pack", 5000), "lose", 2000);
  assert.equal(inventory(i).available, 3000);
  assert.equal(inventory(i).expected, 5000);
  assert.equal(inventory(i).unresolved, 2000);
  assert.throws(() => act(i, "return-pack", 5000));
});
test("recover restores availability", () => {
  const i = act(act(act(item(), "pack", 5000), "lose", 2000), "recover", 2000);
  assert.equal(inventory(i).available, 5000);
});
test("lent items are not treated as gifts", () => {
  const i = act(act(item(), "pack", 5000), "lend", 2000);
  assert.equal(inventory(i).expected, 5000);
  assert.equal(inventory(i).disposed, 0);
  assert.equal(inventory(act(i, "retrieve", 2000)).available, 5000);
});
test("outbound, return and home confirmations are independent", () => {
  let i = act(item(), "pack", 5000);
  assert.equal(i.counts.returnPacked, 0);
  assert.throws(() => act(i, "home", 1000));
  i = act(i, "return-pack", 3000);
  i = act(i, "home", 1000);
  assert.deepEqual(
    [i.counts.packed, i.counts.returnPacked, i.counts.home],
    [5000, 3000, 1000],
  );
});
test("return-confirmed items cannot be consumed until unconfirmed", () => {
  const i = act(act(item(), "pack", 5000), "return-pack", 5000);
  assert.throws(() => act(i, "consume", 1000));
  assert.equal(
    inventory(act(act(i, "return-unpack", 1000), "consume", 1000)).remaining,
    4000,
  );
});
test("at-home quantities cannot be unpacked for return", () => {
  const i = act(
    act(act(item(), "pack", 5000), "return-pack", 5000),
    "home",
    5000,
  );
  assert.throws(() => act(i, "return-unpack", 1000));
});
test("optional return still tracks lost inventory", () => {
  const i = act(
    item({ source: "purchased", returnRequired: false }),
    "lose",
    1000,
  );
  assert.equal(inventory(i).expected, 0);
  assert.equal(inventory(i).unresolved, 1000);
  assert.throws(() => act(i, "return-pack", 1000));
});
test("borrowed items block completion until returned to owner", () => {
  const i = item({ source: "borrowed", returnRequired: false });
  const trip = createTrip(randomUUID(), "IV", now, { items: [i] });
  assert.equal(completionIssues(trip).length, 1);
  trip.items = [act(i, "return-owner", 5000)];
  assert.deepEqual(completionIssues(trip), []);
});
test("fresh copies reset inventory and financial history", () => {
  const i = act(act(item({ priceMinor: 500 }), "pack", 5000), "consume", 2000);
  const copy = freshItem(i, randomUUID(), now);
  assert.equal(copy.counts.packed, 0);
  assert.equal(copy.history.length, 0);
  assert.equal(copy.planned, 5000);
  assert.equal(copy.priceMinor, 0);
});
test("backup roundtrip validates balances and rejects malformed data", () => {
  const state = emptyState();
  state.trips.push(
    createTrip(randomUUID(), "IV", now, { items: [act(item(), "pack", 5000)] }),
  );
  assert.deepEqual(parseBackup(JSON.stringify(state)), state);
  state.trips[0].items[0].counts.consumed = 6000;
  assert.throws(() => parseBackup(JSON.stringify(state)));
  assert.throws(() => parseBackup("{"));
});
test("duplicate record IDs cannot be imported", () => {
  const state = emptyState();
  const i = item();
  state.trips.push(createTrip(randomUUID(), "IV", now, { items: [i, i] }));
  assert.throws(() => parseBackup(JSON.stringify(state)));
});
test("completed checkpoint snapshot survives item deletion and roundtrip", () => {
  const state = emptyState();
  state.trips.push(
    createTrip(randomUUID(), "IV", now, {
      checkpoints: [
        {
          id: randomUUID(),
          name: "Hotel",
          createdAt: now,
          completedAt: now,
          entries: [
            {
              itemId: randomUUID(),
              name: "Soap",
              quantity: 1000,
              unit: "pieces",
              verified: true,
            },
          ],
        },
      ],
    }),
  );
  assert.deepEqual(parseBackup(JSON.stringify(state)), state);
});
test("random actions preserve all inventory invariants", () => {
  let i = item({ source: "purchased", planned: 100000 });
  const actions: InventoryAction[] = [
    "consume",
    "discard",
    "gift",
    "lose",
    "recover",
    "lend",
    "retrieve",
    "return-pack",
    "return-unpack",
    "home",
    "unhome",
  ];
  let seed = 17;
  for (let n = 0; n < 1500; n++) {
    seed = (seed * 16807) % 2147483647;
    try {
      i = act(i, actions[seed % actions.length], ((seed % 9) + 1) * 100);
    } catch {}
    validateItem(i);
  }
});
