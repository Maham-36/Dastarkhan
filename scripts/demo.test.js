import { test } from "node:test";
import assert from "node:assert/strict";
import { sample, simulate } from "../src/demo.js";

test("sample data links to the correct participants and offers", () => {
  const d = sample();
  assert.equal(d.listings.length, 12);
  assert.equal(d.ngo_requests.length, 3);
  for (const msg of d.messages)
    assert(
      d.chats.some((c) => c.id === msg.chat && [c.a, c.b].includes(msg.owner)),
    );
  for (const r of d.reviews)
    assert(d.orders.some((o) => o.id === r.item && o.status === "Collected"));
  for (const request of d.ngo_requests) {
    const pledged = d.request_fulfillments
      .filter((f) => f.item === request.id)
      .reduce((sum, f) => sum + f.qty, 0);
    assert.equal(request.total - request.qty, pledged);
  }
});
test("the three small bakes can be reserved from the existing Lahore shops", () => {
  const data = sample();
  const buyer = data.profiles.find((p) => p.id === "me");
  assert.equal(
    data.profiles.filter((p) => p.role === "Seller" && p.status === "Verified")
      .length,
    9,
  );
  for (const [title, shop] of [
    ["Blueberry Muffins", "Liberty Bake Shop"],
    ["Chocolate Chip Cookies", "Baba Jee Bakers"],
    ["Chocolate Cupcakes", "Rehmat Bakers"],
  ]) {
    const food = data.listings.find((l) => l.title === title);
    const seller = data.profiles.find((p) => p.id === food.owner);
    assert.equal(seller.name, shop);
    assert.equal(seller.city, "Lahore");
    const after = simulate(data, buyer, "reserve", { id: food.id });
    assert.equal(after.orders[0].seller, seller.id);
    assert.equal(after.orders[0].price, food.price);
    assert.equal(
      after.listings.find((l) => l.id === food.id).qty,
      food.qty - 1,
    );
  }
});
test("independent demo runs can reserve and confirm a pickup", () => {
  const d = sample(),
    buyer = d.profiles.find((x) => x.id === "me"),
    seller = d.profiles[0];
  const after = simulate(d, buyer, "reserve", { id: "i0" });
  const id = after.orders[0].id,
    code = after.codes.find((x) => x.id === id).code;
  assert.equal(after.listings[0].qty, d.listings[0].qty - 1);
  assert.throws(() =>
    simulate(after, seller, "Collected", { id, code: "invalid" }),
  );
  assert.equal(
    simulate(after, seller, "Collected", { id, code }).orders[0].status,
    "Collected",
  );
  assert.equal(sample().listings[0].qty, d.listings[0].qty);
});
test("a pledge can be received and never overfills a request", () => {
  const d = sample(),
    seller = d.profiles[0],
    ngo = d.profiles[1];
  assert.throws(() => simulate(d, seller, "pledge", { id: "i1", qty: 41 }));
  const after = simulate(d, seller, "pledge", { id: "i1", qty: 40 });
  assert.equal(after.ngo_requests[0].qty, 0);
  const id = after.request_fulfillments[0].id;
  assert.equal(
    simulate(after, ngo, "receive", { id }).request_fulfillments[0].status,
    "Received",
  );
});

test("Lahore offers have distinct prices, nearby shops and traceable impact", () => {
  const data = sample();
  const shops = data.profiles.filter(
    (p) => p.role === "Seller" && p.city === "Lahore",
  );
  const offers = data.listings.filter((l) =>
    shops.some((s) => s.id === l.owner),
  );
  const discounts = new Set(
    offers.map((l) => Math.round(100 * (1 - l.price / l.original))),
  );
  assert(discounts.size >= 5);
  for (const food of offers) {
    assert(food.km > 0 && food.grams > 0 && food.qty > 0);
    assert(food.price > 0 && food.price < food.original);
    assert(data.sellers.some((s) => s.id === food.owner && s.address));
  }
  const saved = data.orders
    .filter((o) => o.buyer === "me" && o.status === "Collected")
    .map((o) => offers.find((l) => l.id === o.item).grams)
    .reduce((total, grams) => total + grams, 0);
  assert.equal(saved, 1200);
});
