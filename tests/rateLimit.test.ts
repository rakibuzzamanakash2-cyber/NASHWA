import assert from "node:assert/strict";
import { test } from "node:test";
import { clearLimit, countRequest, isLimited, takeRequest } from "../src/lib/rateLimit";

test("requests stop at the limit and other people are not affected", () => {
  for (let i = 0; i < 3; i++) assert.equal(takeRequest("a", 3, 10), true);
  assert.equal(takeRequest("a", 3, 10), false);
  assert.equal(takeRequest("b", 3, 10), true);
});

test("the limit ends after the waiting time", (t) => {
  t.mock.timers.enable({ apis: ["Date"] });
  countRequest("c", 15);
  assert.equal(isLimited("c", 1), true);
  t.mock.timers.tick(15 * 60 * 1000);
  assert.equal(isLimited("c", 1), false);
});

test("a correct login clears the count", () => {
  countRequest("d", 15);
  clearLimit("d");
  assert.equal(isLimited("d", 1), false);
});
