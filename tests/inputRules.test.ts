import assert from "node:assert/strict";
import { test } from "node:test";
import { isOurPhotoUrl, isShortList, isSocialLink, tooLong } from "../src/lib/inputRules";
import { checkProductInput } from "../src/lib/productInput";

test("photo links must come from our Cloudinary account", () => {
  process.env.CLOUDINARY_CLOUD_NAME = "nashwa";
  assert.equal(isOurPhotoUrl("https://res.cloudinary.com/nashwa/image/upload/a.jpg"), true);
  assert.equal(isOurPhotoUrl("https://res.cloudinary.com/someone-else/image/upload/a.jpg"), false);
  assert.equal(isOurPhotoUrl("https://evil.example/a.jpg"), false);
  assert.equal(isOurPhotoUrl("javascript:alert(1)"), false);
  assert.equal(isOurPhotoUrl('https://res.cloudinary.com/nashwa/a.jpg" onerror="x'), false);
  assert.equal(isOurPhotoUrl(42), false);
  delete process.env.CLOUDINARY_CLOUD_NAME;
});

test("text longer than allowed is named in the message", () => {
  assert.equal(tooLong({ Note: ["short", 10] }), null);
  assert.equal(tooLong({ Note: ["x".repeat(11), 10] }), "Note can be at most 10 characters");
  assert.equal(tooLong({ Note: [undefined, 10] }), null);
});

test("social links must be https links to the named site", () => {
  assert.equal(isSocialLink("", ["instagram.com"]), true);
  assert.equal(isSocialLink(null, ["instagram.com"]), true);
  assert.equal(isSocialLink("https://www.instagram.com/shop", ["instagram.com"]), true);
  assert.equal(isSocialLink("http://instagram.com/shop", ["instagram.com"]), false);
  assert.equal(isSocialLink("javascript:alert(1)", ["instagram.com"]), false);
  assert.equal(isSocialLink("https://instagram.com.evil.example/x", ["instagram.com"]), false);
});

test("product choices and details stay small", () => {
  assert.equal(isShortList([{ name: "Size", options: ["S", "M"] }], 20, 100), true);
  assert.equal(isShortList(Array.from({ length: 21 }, () => ({ name: "a" })), 20, 100), false);
  assert.equal(isShortList([{ name: "x".repeat(101) }], 20, 100), false);
  assert.equal(isShortList("not a list", 20, 100), false);
});

test("product input refuses outside photos and too many photos", () => {
  const photo = "https://res.cloudinary.com/demo/image/upload/a.jpg";
  assert.equal(checkProductInput({ title: "Shawl", images: [photo], allowUploads: false }), null);
  assert.match(checkProductInput({ title: "Shawl", images: ["https://evil.example/a.jpg"], allowUploads: false }) ?? "", /photo/);
  assert.match(checkProductInput({ title: "Shawl", images: Array(11).fill(photo), allowUploads: false }) ?? "", /at most 10/);
  assert.equal(checkProductInput({ title: "Shawl", images: ["data:image/jpeg;base64,AAAA"], allowUploads: true }), null);
  assert.match(checkProductInput({ title: "x".repeat(151), allowUploads: false }) ?? "", /Title/);
});
