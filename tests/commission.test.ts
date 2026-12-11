import { test } from "node:test";
import assert from "node:assert/strict";
import { feeFor, percentText, readPercent } from "../src/lib/commission";

test("rate: 0 to 50 with at most two decimals", () => {
  for (const [input, want] of [[5, 5], ["2", 2], [0, 0], [2.5, 2.5], ["3.75", 3.75], [50, 50]] as const) {
    assert.equal(readPercent(input), want, String(input));
  }
  for (const bad of [-1, 50.01, 2.555, "", "abc", null, NaN, Infinity, true]) {
    assert.equal(readPercent(bad), null, String(bad));
  }
});

test("fee: percent of the product total, to the poisha", () => {
  assert.equal(feeFor(1000, 5), 50);
  assert.equal(feeFor(1000, 2), 20);
  assert.equal(feeFor(333, 2.5), 8.33);
  assert.equal(feeFor(1000, 0), 0);
});

test("rate text drops extra zeros", () => {
  assert.equal(percentText(5), "5%");
  assert.equal(percentText("2.50"), "2.5%");
});
