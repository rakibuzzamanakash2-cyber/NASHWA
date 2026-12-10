import assert from "node:assert/strict";
import { test } from "node:test";
import {
  canChangeStatus, checkProductNumbers, getDeliveryCharge, isValidQuantity,
} from "../src/lib/orderRules";

const product = {
  inside_delivery_charge: "20.00",
  outside_delivery_charge: "60.00",
  free_on_campus_delivery: false,
};

test("delivery uses the charge for the chosen type", () => {
  assert.equal(getDeliveryCharge(product, "on_campus"), 20);
  assert.equal(getDeliveryCharge(product, "standard"), 60);
  assert.equal(getDeliveryCharge({ ...product, free_on_campus_delivery: true }, "on_campus"), 0);
  assert.equal(getDeliveryCharge({ ...product, free_on_campus_delivery: true }, "standard"), 60);
});

test("quantity must be a whole number from 1 to 1000", () => {
  assert.equal(isValidQuantity(1), true);
  assert.equal(isValidQuantity(1000), true);
  for (const value of [0, -5, 1.5, 1001, "2", null, NaN]) assert.equal(isValidQuantity(value), false);
});

test("finished orders can't change again", () => {
  assert.equal(canChangeStatus("pending", "confirmed"), true);
  assert.equal(canChangeStatus("confirmed", "completed"), true);
  assert.equal(canChangeStatus("pending", "completed"), false);
  assert.equal(canChangeStatus("completed", "completed"), false);
  assert.equal(canChangeStatus("cancelled", "confirmed"), false);
});

test("product numbers are checked", () => {
  assert.equal(checkProductNumbers({ price: 250 }), null);
  assert.equal(checkProductNumbers({ price: 200, originalPrice: 250, discountPercent: 20 }), null);
  assert.ok(checkProductNumbers({ price: -1 }));
  assert.ok(checkProductNumbers({ price: 250, originalPrice: 200 }));
  assert.ok(checkProductNumbers({ price: 250, discountPercent: 100 }));
  assert.ok(checkProductNumbers({ price: 250, outsideDeliveryCharge: -10 }));
});
