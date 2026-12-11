import { test } from "node:test";
import assert from "node:assert/strict";
import { readBackOn, readStock, stockState } from "../src/lib/shopControls";

test("stock: empty means not counting, otherwise a whole number from 0", () => {
  assert.deepEqual(readStock(null), { ok: true, stock: null });
  assert.deepEqual(readStock(""), { ok: true, stock: null });
  assert.deepEqual(readStock(0), { ok: true, stock: 0 });
  assert.deepEqual(readStock("12"), { ok: true, stock: 12 });
  for (const bad of [-1, 1.5, "abc", 100001, true, {}]) assert.equal(readStock(bad).ok, false, String(bad));
});

test("stock: what buyers see", () => {
  assert.equal(stockState(null), "untracked");
  assert.equal(stockState(0), "soldOut");
  assert.equal(stockState(5), "few");
  assert.equal(stockState(6), "plenty");
});

test("break: back-on date is today to a year ahead", () => {
  const today = new Date("2026-12-11T10:00:00Z");
  assert.deepEqual(readBackOn("", today), { ok: true, date: null });
  assert.deepEqual(readBackOn("2026-12-11", today), { ok: true, date: "2026-12-11" });
  assert.deepEqual(readBackOn("2027-06-01", today), { ok: true, date: "2027-06-01" });
  for (const bad of ["2026-12-10", "2028-01-01", "2026-02-30", "12/20/2026", 20261220]) {
    assert.equal(readBackOn(bad, today).ok, false, String(bad));
  }
});
