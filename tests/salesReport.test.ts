import { test } from "node:test";
import assert from "node:assert/strict";
import { axisTicks, cancelRate, percentChange, shortTaka, toCsv, toReportRange } from "../src/lib/salesReport";

test("the change against the period before", () => {
  assert.equal(percentChange(150, 100), 50);
  assert.equal(percentChange(50, 100), -50);
  assert.equal(percentChange(100, 0), null); // nothing to compare with
});

test("the share of cancelled orders", () => {
  assert.equal(cancelRate(1, 4), 25);
  assert.equal(cancelRate(0, 0), 0);
});

test("side axis numbers are round and cover the top bar", () => {
  assert.deepEqual(axisTicks(0), [0]);
  assert.deepEqual(axisTicks(17500), [0, 10000, 20000, 30000]);
  assert.deepEqual(axisTicks(900), [0, 500, 1000, 1500]);
  for (const max of [7, 95, 1234, 21547, 999999]) {
    const ticks = axisTicks(max);
    assert.ok(ticks.at(-1)! >= max, `top tick for ${max}`);
  }
});

test("an unknown range falls back to 30 days", () => {
  assert.equal(toReportRange("12m"), "12m");
  assert.equal(toReportRange("forever"), "30d");
  assert.equal(toReportRange(null), "30d");
});

test("the CSV keeps commas, quotes and Bangla intact and blocks formulas", () => {
  assert.equal(toCsv([["Date", "Sales"], ["2026-12-01", 450]]), "Date,Sales\n2026-12-01,450");
  assert.equal(toCsv([['Shawl, red "big"', 2]]), '"Shawl, red ""big""",2');
  assert.equal(toCsv([["=HYPERLINK(1)", 1]]), "'=HYPERLINK(1),1");
  assert.equal(toCsv([["পিঠা", 3]]), "পিঠা,3");
});

test("short money on the chart drops a pointless .0", () => {
  assert.equal(shortTaka(9450), "৳9,450");
  assert.equal(shortTaka(20000), "৳20K");
  assert.equal(shortTaka(21547), "৳21.5K");
  assert.equal(shortTaka(23010), "৳23K");
});
