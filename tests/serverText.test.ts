import { test } from "node:test";
import assert from "node:assert/strict";
import { serverText, translateApiFields } from "../src/i18n/server-text";

test("English pages keep the server's English", () => {
  assert.equal(serverText("en", "Order not found"), "Order not found");
});

test("plain server messages are shown in Bangla", () => {
  assert.equal(serverText("bn", "Order not found"), "অর্ডার পাওয়া যায়নি");
  assert.equal(serverText("bn", "Unauthorized"), "আগে লগ ইন করুন");
});

test("saved notifications with names are translated, names kept", () => {
  assert.equal(serverText("bn", "Craft Ghor confirmed your order and will deliver it soon."), "Craft Ghor আপনার অর্ডার নিশ্চিত করেছে, শিগগিরই ডেলিভারি দেবে।");
  assert.equal(serverText("bn", "Rima ordered for ৳450."), "Rima ৳450-এর অর্ডার করেছেন।");
  assert.equal(serverText("bn", 'We checked "Shawl". It follows Nashwa\'s rules, so it stays up.'), 'আমরা "Shawl" দেখেছি। এটি নাশওয়ার নিয়ম মেনে চলে, তাই থাকছে।');
});

test("field names and statuses inside messages are translated too", () => {
  assert.equal(serverText("bn", "Postal code can be at most 20 characters"), "পোস্টাল কোড সর্বোচ্চ 20 অক্ষরের হতে পারে");
  assert.equal(serverText("bn", "A delivered order can't be changed to cancelled"), "ডেলিভারি হওয়া অর্ডারকে বাতিল করা যায় না");
});

test("unknown texts are left as they are", () => {
  assert.equal(serverText("bn", "Some brand new message"), "Some brand new message");
});

test("API answers get their error and message fields translated", () => {
  const data = { error: "Product not found", success: false, count: 3 };
  assert.equal(translateApiFields("bn", data), true);
  assert.deepEqual(data, { error: "পণ্য পাওয়া যায়নি", success: false, count: 3 });
  assert.equal(translateApiFields("en", { error: "Product not found" }), false);
});

test("older notification wordings saved in the database are covered", () => {
  assert.equal(serverText("bn", "The shop confirmed your order and will deliver it soon."), "দোকানটি আপনার অর্ডার নিশ্চিত করেছে, শিগগিরই ডেলিভারি দেবে।");
  assert.equal(serverText("bn", "New order for ৳500."), "৳500-এর নতুন অর্ডার।");
  assert.equal(serverText("bn", "Test Buyer started following your shop."), "Test Buyer আপনার দোকান ফলো করা শুরু করেছেন।");
});

test("Nashwa's quick reasons for taking a product down read in Bangla", () => {
  assert.equal(serverText("bn", "This item is not allowed on Nashwa."), "এই জিনিস নাশওয়ায় বিক্রি করা যায় না।");
  assert.equal(
    serverText("bn", 'Nashwa removed "Red shawl". Reason: It is fake or misleading.'),
    'নাশওয়া "Red shawl" সরিয়ে দিয়েছে। কারণ: এটি ভুয়া বা বিভ্রান্তিকর।',
  );
  assert.equal(serverText("bn", "Something the admin typed"), "Something the admin typed");
});
