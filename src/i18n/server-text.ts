// Bangla for the English texts that come from the server: API error and
// success messages, and saved notifications (which stay English in the
// database). The server keeps speaking English; the screen translates.
//
// A text with {name} parts is matched as a pattern, and each matched part is
// itself translated when it is one of the WORDS below (a field name, a status).
// A text that is not in this list is shown as it is.

import type { Lang } from "./types";

const WORDS: Record<string, string> = {
  // field names used in "... can be at most N characters"
  Username: "ইউজারনেম",
  Email: "ইমেইল",
  Phone: "ফোন",
  Location: "লোকেশন",
  Name: "নাম",
  Address: "ঠিকানা",
  City: "শহর",
  "Postal code": "পোস্টাল কোড",
  Note: "নোট",
  "Event name": "ইভেন্টের নাম",
  Description: "বিবরণ",
  Host: "আয়োজক",
  Place: "স্থান",
  Title: "শিরোনাম",
  Category: "ক্যাটাগরি",
  // order statuses
  pending: "অপেক্ষমাণ",
  confirmed: "নিশ্চিত",
  delivered: "ডেলিভারি হওয়া",
  cancelled: "বাতিল",
  // fallbacks the server puts inside sentences
  "Your product": "আপনার পণ্য",
  "the product": "পণ্যটি",
  Shop: "দোকান",
  "The shop": "দোকানটি",
  // the reason an admin gives by default when removing a reported product
  "It breaks Nashwa's rules.": "এটি নাশওয়ার নিয়ম ভাঙে।",
  // the admin's quick reasons for taking a product down (saved in English)
  "It is fake or misleading.": "এটি ভুয়া বা বিভ্রান্তিকর।",
  "This item is not allowed on Nashwa.": "এই জিনিস নাশওয়ায় বিক্রি করা যায় না।",
  "The photos belong to someone else.": "ছবিগুলো অন্য কারও।",
  "It is spam or posted many times.": "এটি স্প্যাম বা বারবার পোস্ট করা।",
  // admin results
  approved: "অনুমোদিত",
  rejected: "বাতিল",
  removed_post: "পোস্ট সরানো হয়েছে",
  dismissed: "পোস্ট রাখা হয়েছে",
  Item: "পণ্য",
  A: "একজন ক্রেতা",
};

const TEXTS: [en: string, bn: string][] = [
  // sign in and account
  ["Unauthorized", "আগে লগ ইন করুন"],
  ["Forbidden", "এটি করার অনুমতি নেই"],
  ["Unauthorized. Please log in.", "আগে লগ ইন করুন।"],
  ["Unauthorized: Session expired", "সেশনের মেয়াদ শেষ। আবার লগ ইন করুন।"],
  ["Unauthorized admin access.", "এটি শুধু অ্যাডমিনের জন্য।"],
  ["Unauthorized shop access", "এই দোকানে আপনার প্রবেশাধিকার নেই"],
  ["Invalid or unauthorized session", "সেশনটি সঠিক নয়। আবার চেষ্টা করুন।"],
  ["Invalid session", "সেশনটি সঠিক নয়"],
  ["Invalid session or user", "সেশন বা ব্যবহারকারী সঠিক নয়"],
  ["Invalid token", "লগ ইন সঠিক নয়। আবার লগ ইন করুন।"],
  ["Token mismatch", "লগ ইন মিলছে না। আবার লগ ইন করুন।"],
  ["Token refreshed", "লগ ইন নবায়ন হয়েছে"],
  ["Session expired", "সেশনের মেয়াদ শেষ"],
  ["Session expired. Please restart.", "সেশনের মেয়াদ শেষ। আবার শুরু করুন।"],
  ["Session expired or incomplete data. Please restart.", "সেশনের মেয়াদ শেষ বা তথ্য অসম্পূর্ণ। আবার শুরু করুন।"],
  ["Your session has expired. Please start again.", "আপনার সেশনের মেয়াদ শেষ। আবার শুরু করুন।"],
  ["Session not found", "সেশন পাওয়া যায়নি"],
  ["Session not found in database", "সেশন পাওয়া যায়নি"],
  ["Session has been revoked", "এই সেশন থেকে লগ আউট করা হয়েছে"],
  ["Session ID is required.", "সেশন বেছে নিন।"],
  ["Session not found or unauthorized.", "সেশন পাওয়া যায়নি।"],
  ["Session revoked successfully.", "সেই ডিভাইস থেকে লগ আউট করা হয়েছে।"],
  ["Logged out of all other sessions.", "অন্য সব ডিভাইস থেকে লগ আউট করা হয়েছে।"],
  ["Logged out on all devices.", "সব ডিভাইস থেকে লগ আউট করা হয়েছে।"],
  ["Logged out successfully", "লগ আউট হয়েছে"],
  ["Security check", "নিরাপত্তা যাচাই"],
  ["Security check failed", "নিরাপত্তা যাচাই হয়নি। পাতাটি রিফ্রেশ করে আবার চেষ্টা করুন।"],
  ["Security check failed.", "নিরাপত্তা যাচাই হয়নি। পাতাটি রিফ্রেশ করে আবার চেষ্টা করুন।"],
  ["Please sign in with Google.", "Google দিয়ে সাইন ইন করুন।"],
  ["Google did not return a confirmed email", "Google থেকে যাচাই করা ইমেইল পাওয়া যায়নি"],
  ["Invalid credentials", "ইমেইল বা পাসওয়ার্ড ভুল"],
  ["Please verify your account.", "আগে আপনার অ্যাকাউন্ট যাচাই করুন।"],
  ["Login successful!", "লগ ইন হয়েছে!"],
  ["Account verified successfully!", "অ্যাকাউন্ট যাচাই হয়েছে!"],
  ["Code accepted. You can now set a new password.", "কোড সঠিক। এখন নতুন পাসওয়ার্ড দিন।"],
  ["Registration successful! Verify your account.", "নিবন্ধন হয়েছে! এখন অ্যাকাউন্ট যাচাই করুন।"],
  ["This email already has an account. Please log in.", "এই ইমেইলে আগেই অ্যাকাউন্ট আছে। লগ ইন করুন।"],
  ["A new code has been sent to your email!", "আপনার ইমেইলে নতুন কোড পাঠানো হয়েছে!"],
  ["Failed to resend code", "কোড আবার পাঠানো যায়নি"],
  ["Password reset code sent to your email!", "পাসওয়ার্ড বদলানোর কোড আপনার ইমেইলে পাঠানো হয়েছে!"],
  ["Failed to process request. Please try again later.", "অনুরোধটি সম্পন্ন হয়নি। পরে আবার চেষ্টা করুন।"],
  ["Password updated! Please log in with your new password.", "পাসওয়ার্ড বদলেছে! নতুন পাসওয়ার্ড দিয়ে লগ ইন করুন।"],
  ["Password updated. You were logged out on your other devices.", "পাসওয়ার্ড বদলেছে। অন্য ডিভাইসগুলো থেকে লগ আউট করা হয়েছে।"],
  ["Password must be at least 6 characters long.", "পাসওয়ার্ড কমপক্ষে 6 অক্ষরের হতে হবে।"],
  ["Current password is required.", "বর্তমান পাসওয়ার্ড দিন।"],
  ["Incorrect current password.", "বর্তমান পাসওয়ার্ড ভুল।"],
  ["Too many codes requested. Please wait 10 minutes and try again.", "অনেকবার কোড চাওয়া হয়েছে। 10 মিনিট পর আবার চেষ্টা করুন।"],
  ["Too many failed attempts. Please wait 15 minutes and try again.", "অনেকবার ভুল হয়েছে। 15 মিনিট পর আবার চেষ্টা করুন।"],
  ["Too many wrong codes. Please request a new one.", "অনেকবার ভুল কোড দেওয়া হয়েছে। নতুন কোড চান।"],
  ["Switched to shop dashboard", "দোকানের ড্যাশবোর্ডে যাওয়া হয়েছে"],
  ["Switched to user profile", "আপনার প্রোফাইলে ফেরা হয়েছে"],
  ["Shop not found or not approved.", "দোকান পাওয়া যায়নি বা এখনো অনুমোদিত নয়।"],
  ["Invalid admin credentials.", "অ্যাডমিনের ইমেইল বা পাসওয়ার্ড ভুল।"],
  ["Admin login successful!", "অ্যাডমিন লগ ইন হয়েছে!"],
  ["All fields are required.", "সব ঘর পূরণ করুন।"],

  // profile
  ["Username and Email are required.", "ইউজারনেম ও ইমেইল দিন।"],
  ["Invalid phone number.", "ফোন নম্বর সঠিক নয়।"],
  ["Enter a valid phone number.", "সঠিক ফোন নম্বর দিন।"],
  ["Enter a valid phone number", "সঠিক ফোন নম্বর দিন"],
  ["Invalid email format", "ইমেইল সঠিক নয়"],
  ["Enter a valid email", "সঠিক ইমেইল দিন"],
  ["Email is already in use by another account.", "এই ইমেইল অন্য একটি অ্যাকাউন্টে ব্যবহার হচ্ছে।"],
  ["Phone number is already in use by another account.", "এই ফোন নম্বর অন্য একটি অ্যাকাউন্টে ব্যবহার হচ্ছে।"],
  ["User not found", "ব্যবহারকারী পাওয়া যায়নি"],
  ["User not found.", "ব্যবহারকারী পাওয়া যায়নি।"],
  ["User update failed: User not found", "তথ্য বদলানো যায়নি: ব্যবহারকারী পাওয়া যায়নি"],
  ["Profile information updated successfully.", "প্রোফাইলের তথ্য বদলানো হয়েছে।"],
  ["We sent a code to {email}. Enter it to finish changing your email.", "{email}-এ একটি কোড পাঠানো হয়েছে। ইমেইল বদলানো শেষ করতে কোডটি দিন।"],
  ["Email address updated.", "ইমেইল ঠিকানা বদলানো হয়েছে।"],
  ["Profile photo updated", "প্রোফাইল ছবি বদলানো হয়েছে"],
  ["Profile photo removed", "প্রোফাইল ছবি সরানো হয়েছে"],
  ["Cover photo updated", "কভার ছবি বদলানো হয়েছে"],
  ["Cover photo removed", "কভার ছবি সরানো হয়েছে"],
  ["The photo was not uploaded. Try again.", "ছবিটি আপলোড হয়নি। আবার চেষ্টা করুন।"],
  ["A photo was not uploaded. Try again.", "একটি ছবি আপলোড হয়নি। আবার চেষ্টা করুন।"],
  ["The logo was not uploaded. Try again.", "লোগো আপলোড হয়নি। আবার চেষ্টা করুন।"],
  ["Unknown Browser", "অজানা ব্রাউজার"],
  ["Unknown OS", "অজানা সিস্টেম"],

  // uploads
  ["Invalid document type", "ডকুমেন্টের ধরন সঠিক নয়"],
  ["Photo uploads aren't available yet. Please try again later.", "ছবি আপলোড এখনো চালু হয়নি। পরে আবার চেষ্টা করুন।"],
  ["Too many uploads. Please try again later.", "অনেকবার আপলোড হয়েছে। পরে আবার চেষ্টা করুন।"],
  ["You can't upload here", "এখানে আপলোড করতে পারবেন না"],
  ["Couldn't start the upload", "আপলোড শুরু করা যায়নি"],
  ["Document upload failed", "ডকুমেন্ট আপলোড হয়নি"],
  ["Document not found.", "ডকুমেন্ট পাওয়া যায়নি।"],

  // general
  ["Something went wrong. Please try again.", "কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।"],
  ["Internal server error", "সার্ভারে সমস্যা হয়েছে"],
  ["Internal server error.", "সার্ভারে সমস্যা হয়েছে।"],
  ["Server error", "সার্ভারে সমস্যা হয়েছে"],
  ["Not found", "পাওয়া যায়নি"],
  ["Invalid request.", "অনুরোধটি সঠিক নয়।"],
  ["Invalid action.", "কাজটি সঠিক নয়।"],
  ["Missing fields", "কিছু তথ্য বাকি আছে"],
  ["Missing required fields", "দরকারি সব তথ্য দিন"],
  ["Missing required fields.", "দরকারি সব তথ্য দিন।"],
  ["No fields to update.", "বদলানোর মতো কিছু নেই।"],
  ["Please log in first.", "আগে লগ ইন করুন।"],
  ["{label} can be at most {max} characters", "{label} সর্বোচ্চ {max} অক্ষরের হতে পারে"],

  // shop and products
  ["Shop not found", "দোকান পাওয়া যায়নি"],
  ["Shop UID required", "দোকান বেছে নিন"],
  ["shopUid required", "দোকান বেছে নিন"],
  ["Shop not approved", "দোকান এখনো অনুমোদিত নয়"],
  ["Shop is blocked due to unpaid platform fees", "প্ল্যাটফর্ম ফি বাকি থাকায় দোকান বন্ধ আছে"],
  ["This shop is currently unavailable", "এই দোকান এখন বন্ধ আছে"],
  ["Choose a valid listing type", "সঠিক পোস্টের ধরন বেছে নিন"],
  ["This event is over or no longer available", "এই ইভেন্ট শেষ হয়ে গেছে বা আর নেই"],
  ["Title is required", "শিরোনাম দিন"],
  ["Too many choices, or a choice is too long", "অপশন অনেক বেশি, বা কোনো অপশন খুব লম্বা"],
  ["Too many details, or a detail is too long", "বিবরণ অনেক বেশি, বা কোনো বিবরণ খুব লম্বা"],
  ["Add at most {n} photos", "সর্বোচ্চ {n}টি ছবি দিন"],
  ["Price must be more than 0", "দাম 0-এর বেশি হতে হবে"],
  ["The original price can't be lower than the sale price", "আসল দাম বিক্রির দামের চেয়ে কম হতে পারে না"],
  ["Discount must be between 0 and 99%", "ছাড় 0 থেকে 99%-এর মধ্যে হতে হবে"],
  ["Delivery charge can't be negative", "ডেলিভারি চার্জ শূন্যের কম হতে পারে না"],
  ["Product not found", "পণ্য পাওয়া যায়নি"],
  ["This product is not available", "এই পণ্যটি এখন পাওয়া যাচ্ছে না"],
  ["About can be at most 500 characters", "পরিচিতি সর্বোচ্চ 500 অক্ষরের হতে পারে"],
  ["Email, phone and location are required", "ইমেইল, ফোন ও লোকেশন দিন"],
  ["Use a link to your Instagram page, starting with https://", "https:// দিয়ে শুরু হওয়া আপনার Instagram পাতার লিংক দিন"],
  ["Use a link to your Facebook page, starting with https://", "https:// দিয়ে শুরু হওয়া আপনার Facebook পাতার লিংক দিন"],
  ["NID document is required.", "জাতীয় পরিচয়পত্রের ছবি দিন।"],
  ["Store limit reached (Max 2).", "সর্বোচ্চ 2টি দোকান খোলা যায়।"],
  ["Shop opening requested successfully!", "দোকান খোলার অনুরোধ পাঠানো হয়েছে!"],
  ["Failed to submit request.", "অনুরোধ পাঠানো যায়নি।"],
  ["Please upload your student ID document.", "আপনার স্টুডেন্ট আইডির ছবি দিন।"],
  ["Invalid university selection.", "সঠিক বিশ্ববিদ্যালয় বেছে নিন।"],
  ["University join request submitted successfully.", "বিশ্ববিদ্যালয়ে যুক্ত হওয়ার অনুরোধ পাঠানো হয়েছে।"],
  ["You can't follow your own shop", "নিজের দোকান ফলো করা যায় না"],

  // platform fee
  ["Choose how you paid", "কীভাবে টাকা দিয়েছেন তা বেছে নিন"],
  ["Enter the transaction ID", "ট্রানজেকশন আইডি দিন"],
  ["Enter an amount between 1 and {n}", "1 থেকে {n}-এর মধ্যে টাকার পরিমাণ দিন"],
  ["Payment sent for checking. Your balance updates once an admin approves it.", "পেমেন্ট যাচাইয়ের জন্য পাঠানো হয়েছে। অ্যাডমিন অনুমোদন দিলে আপনার বাকি হালনাগাদ হবে।"],
  ["You already have a payment waiting, or this transaction ID was used before.", "আপনার একটি পেমেন্ট আগেই অপেক্ষায় আছে, অথবা এই ট্রানজেকশন আইডি আগে ব্যবহার হয়েছে।"],

  // events
  ["The event must end after it starts, and not in the past.", "ইভেন্ট শুরুর পরে এবং ভবিষ্যতে শেষ হতে হবে।"],
  ["Your shop must be approved and not blocked to add events.", "ইভেন্ট যোগ করতে দোকানটি অনুমোদিত ও চালু থাকতে হবে।"],
  ["eventUid is required", "ইভেন্ট বেছে নিন"],
  ["Event not found", "ইভেন্ট পাওয়া যায়নি"],
  ["Event not found.", "ইভেন্ট পাওয়া যায়নি।"],
  ["Event deleted successfully", "ইভেন্ট মুছে ফেলা হয়েছে"],
  ["Failed to load events", "ইভেন্ট লোড করা যায়নি"],
  ["Failed to create event", "ইভেন্ট তৈরি করা যায়নি"],
  ["Failed to delete event", "ইভেন্ট মোছা যায়নি"],
  ["Failed to fetch feed", "পোস্ট লোড করা যায়নি"],

  // orders
  ["Invalid delivery type", "ডেলিভারির ধরন সঠিক নয়"],
  ["Invalid order details", "অর্ডারের তথ্য সঠিক নয়"],
  ["You can't order from your own shop", "নিজের দোকান থেকে অর্ডার করা যায় না"],
  ["Order form not found", "অর্ডার ফর্ম পাওয়া যায়নি"],
  ["This order form was already used", "এই অর্ডার ফর্ম আগেই ব্যবহার হয়েছে"],
  ["Add at least one product", "অন্তত একটি পণ্য যোগ করুন"],
  ["Enter a valid quantity", "সঠিক পরিমাণ দিন"],
  ["Invalid status", "অবস্থা সঠিক নয়"],
  ["Order not found", "অর্ডার পাওয়া যায়নি"],
  ["A {from} order can't be changed to {to}", "{from} অর্ডারকে {to} করা যায় না"],

  // chat
  ["Message is too long (2000 characters max)", "মেসেজ খুব লম্বা (সর্বোচ্চ 2000 অক্ষর)"],
  ["Invalid message type", "মেসেজের ধরন সঠিক নয়"],
  ["You can't send messages for this shop", "এই দোকানের হয়ে মেসেজ পাঠাতে পারবেন না"],
  ["Only the shop can send an order form", "শুধু দোকান অর্ডার ফর্ম পাঠাতে পারে"],
  ["receiverUid is required", "কাকে পাঠাবেন তা বেছে নিন"],
  ["Customer not found", "ক্রেতা পাওয়া যায়নি"],
  ["Quantity must be between 1 and 1000", "পরিমাণ 1 থেকে 1000-এর মধ্যে হতে হবে"],
  ["Enter a valid price", "সঠিক দাম দিন"],
  ["New message from {name}", "{name}-এর কাছ থেকে নতুন মেসেজ"],

  // comments, reviews, reports
  ["Comment not found", "মন্তব্য পাওয়া যায়নি"],
  ["Comment text required", "মন্তব্য লিখুন"],
  ["A comment can be at most 1000 characters", "মন্তব্য সর্বোচ্চ 1000 অক্ষরের হতে পারে"],
  ["That comment was removed", "মন্তব্যটি মুছে ফেলা হয়েছে"],
  ["Failed to load reactors", "কারা লাইক দিয়েছে তা লোড করা যায়নি"],
  ["Failed to fetch reviews", "রিভিউ লোড করা যায়নি"],
  ["Invalid rating", "রেটিং সঠিক নয়"],
  ["A review can be at most 1000 characters", "রিভিউ সর্বোচ্চ 1000 অক্ষরের হতে পারে"],
  ["You can't review your own product.", "নিজের পণ্যের রিভিউ দেওয়া যায় না।"],
  ["You can review a product after your order is completed.", "অর্ডার সম্পন্ন হলে পণ্যের রিভিউ দিতে পারবেন।"],
  ["Review submitted successfully!", "রিভিউ জমা হয়েছে!"],
  ["Failed to submit review", "রিভিউ জমা দেওয়া যায়নি"],
  ["Please keep the reason under 500 characters", "কারণ 500 অক্ষরের মধ্যে লিখুন"],
  ["You already reported this. Our team will check it.", "আপনি আগেই এটি রিপোর্ট করেছেন। আমাদের টিম দেখবে।"],

  ["Choose a conversation first.", "আগে একটি কথোপকথন বেছে নিন।"],
  ["Couldn't send the message.", "মেসেজ পাঠানো যায়নি।"],
  ["No connection. Your message was not sent.", "ইন্টারনেট সংযোগ নেই। মেসেজ পাঠানো হয়নি।"],
  // the text saved for photo and order-form messages, shown in chat lists
  ["Photo", "ছবি"],
  ["Order Form", "অর্ডার ফর্ম"],

  // codes sent by email
  ["Please enter the 6-digit code.", "6 অঙ্কের কোডটি দিন।"],
  ["This code is no longer valid. Please request a new one.", "এই কোড আর কাজ করবে না। নতুন কোড চান।"],
  ['This code has expired. Tap "Send a new code" to get another one.', 'এই কোডের মেয়াদ শেষ। নতুন কোড পেতে "নতুন কোড পাঠান"-এ চাপুন।'],
  ["That code is not right. Check your email and try again.", "কোডটি সঠিক নয়। ইমেইল দেখে আবার চেষ্টা করুন।"],
  ["This code was already used.", "এই কোড আগেই ব্যবহার হয়েছে।"],
  ["Username must be 3+ characters", "ইউজারনেম কমপক্ষে 3 অক্ষরের হতে হবে"],
  ["Password must be 6+ characters", "পাসওয়ার্ড কমপক্ষে 6 অক্ষরের হতে হবে"],

  // campus
  ["Institution not found", "প্রতিষ্ঠানটি পাওয়া যায়নি"],
  ["Enter your student ID number", "আপনার স্টুডেন্ট আইডি নম্বর দিন"],
  ["Upload your student ID card again", "স্টুডেন্ট আইডি কার্ড আবার আপলোড করুন"],
  ["Join a campus first", "আগে একটি ক্যাম্পাসে যোগ দিন"],
  ["You're already a verified student", "আপনি আগেই ভেরিফায়েড স্টুডেন্ট"],
  ["This request was already answered.", "এই অনুরোধের উত্তর আগেই দেওয়া হয়েছে।"],
  ["You're a verified student", "আপনি এখন ভেরিফায়েড স্টুডেন্ট"],
  ["Student check not accepted", "স্টুডেন্ট যাচাই গ্রহণ করা হয়নি"],
  ["You now have the verified student badge at {name}.", "{name}-এ আপনি এখন ভেরিফায়েড স্টুডেন্ট ব্যাজ পেয়েছেন।"],
  ["Please send a clearer photo of your student ID card.", "স্টুডেন্ট আইডি কার্ডের আরও পরিষ্কার ছবি পাঠান।"],

  // community board
  ["Write something first", "আগে কিছু লিখুন"],
  ["Keep the post under 2000 characters", "পোস্ট ২০০০ অক্ষরের মধ্যে রাখুন"],
  ["Up to 4 photos, uploaded here", "এখানে আপলোড করা সর্বোচ্চ ৪টি ছবি"],
  ["Join this campus to post on its board", "এই বোর্ডে পোস্ট করতে ক্যাম্পাসে যোগ দিন"],
  ["You've posted a lot today. Please try again tomorrow.", "আজ অনেক পোস্ট করেছেন। আগামীকাল আবার চেষ্টা করুন।"],
  ["Only approved shops can post shop updates", "শুধু অনুমোদিত শপ শপ আপডেট পোস্ট করতে পারে"],
  ["A shop can post 2 updates a week. Try again in a few days.", "একটি শপ সপ্তাহে ২টি আপডেট দিতে পারে। কয়েক দিন পর আবার চেষ্টা করুন।"],
  ["Pick one of your shop's products", "আপনার শপের একটি পণ্য বেছে নিন"],
  ["Post not found", "পোস্টটি পাওয়া যায়নি"],
  ["Keep the comment under 1000 characters", "মন্তব্য ১০০০ অক্ষরের মধ্যে রাখুন"],
  ["You've commented a lot today. Please try again tomorrow.", "আজ অনেক মন্তব্য করেছেন। আগামীকাল আবার চেষ্টা করুন।"],
  ["{name} replied to you", "{name} আপনার মন্তব্যের উত্তর দিয়েছেন"],
  ["{name} commented on your post", "{name} আপনার পোস্টে মন্তব্য করেছেন"],

  // community moderation
  ["Tell us what's wrong", "সমস্যাটা কী জানান"],
  ["You can't report your own post", "নিজের পোস্ট রিপোর্ট করা যায় না"],
  ["You already reported this", "আপনি আগেই রিপোর্ট করেছেন"],
  ["Only this campus's moderators can do that", "শুধু এই ক্যাম্পাসের মডারেটররা এটি করতে পারেন"],
  ["Only verified students can be moderators.", "শুধু ভেরিফায়েড স্টুডেন্টরা মডারেটর হতে পারেন।"],
  ["You're now a campus moderator", "আপনি এখন ক্যাম্পাস মডারেটর"],
  ["You can pin, hide and remove posts on your campus board. Thank you for helping.", "আপনি ক্যাম্পাস বোর্ডে পোস্ট পিন, লুকানো ও সরাতে পারবেন। সাহায্যের জন্য ধন্যবাদ।"],
  ["A post was hidden after reports", "রিপোর্টের পর একটি পোস্ট লুকানো হয়েছে"],
  ["Please check it and keep it or remove it.", "দেখে রাখুন বা সরিয়ে দিন।"],
  ["Your comment was removed", "আপনার মন্তব্য সরানো হয়েছে"],
  ["Your post was removed", "আপনার পোস্ট সরানো হয়েছে"],
  ["It didn't follow the community rules.", "এটি কমিউনিটির নিয়ম মানেনি।"],

  // email codes
  ["We couldn't send the email code right now. Please try again later.", "এখন ইমেইলে কোড পাঠানো যাচ্ছে না। পরে আবার চেষ্টা করুন।"],

  // admin
  ["Submission not found.", "জমা দেওয়া পণ্য পাওয়া যায়নি।"],
  ["Product submission successfully approved.", "পণ্যটি ইভেন্টে যোগ করা হয়েছে।"],
  ["Product submission successfully rejected.", "পণ্যটি ইভেন্টে নেওয়া হয়নি।"],
  ["Title, Banner Image, Venue, Start Time, and End Time are required.", "শিরোনাম, ব্যানার ছবি, স্থান, শুরুর ও শেষের সময় দিন।"],
  ['Event "{title}" created successfully.', '"{title}" ইভেন্ট তৈরি হয়েছে।'],
  ["This payment was already reviewed.", "এই পেমেন্ট আগেই দেখা হয়েছে।"],
  ["Payment approved.", "পেমেন্ট অনুমোদন করা হয়েছে।"],
  ["Payment rejected.", "পেমেন্ট বাতিল করা হয়েছে।"],
  ["Report not found.", "রিপোর্ট পাওয়া যায়নি।"],
  ["Report resolved successfully with action: removed_post.", "রিপোর্ট নিষ্পত্তি হয়েছে: পোস্ট সরানো হয়েছে।"],
  ["Report resolved successfully with action: dismissed.", "রিপোর্ট নিষ্পত্তি হয়েছে: পোস্ট রাখা হয়েছে।"],
  ["Shop request not found.", "দোকানের অনুরোধ পাওয়া যায়নি।"],
  ["Rejection reasoning is required.", "বাতিলের কারণ লিখুন।"],
  ["This shop is already approved.", "এই দোকান আগেই অনুমোদিত।"],
  ['Shop "{name}" approved successfully.', '"{name}" দোকান অনুমোদন করা হয়েছে।'],
  ['Shop request for "{name}" rejected and removed.', '"{name}" দোকানের অনুরোধ বাতিল করে সরানো হয়েছে।'],
  ["Name and Logo URL are required.", "নাম ও লোগো দিন।"],
  ['Community "{name}" created successfully.', '"{name}" কমিউনিটি তৈরি হয়েছে।'],
  ["University UID is required.", "বিশ্ববিদ্যালয় বেছে নিন।"],
  ["University not found.", "বিশ্ববিদ্যালয় পাওয়া যায়নি।"],
  ["University details updated successfully.", "বিশ্ববিদ্যালয়ের তথ্য বদলানো হয়েছে।"],
  ["Request not found.", "অনুরোধ পাওয়া যায়নি।"],
  ["Request successfully approved.", "অনুরোধ অনুমোদন করা হয়েছে।"],
  ["Request successfully rejected.", "অনুরোধ বাতিল করা হয়েছে।"],
  // fallbacks for the three above, if the server ever sends another result
  ["Product submission successfully {status}.", "জমা দেওয়া পণ্য: {status}।"],
  ["Request successfully {status}.", "অনুরোধ: {status}।"],
  ["Report resolved successfully with action: {action}.", "রিপোর্ট নিষ্পত্তি হয়েছে: {action}।"],

  // server actions (shop setup, shop settings, account)
  ["Shop name can be at most 80 characters.", "দোকানের নাম সর্বোচ্চ 80 অক্ষরের হতে পারে।"],
  ["Enter a valid shop email.", "দোকানের সঠিক ইমেইল দিন।"],
  ["Phone number must be exactly 11 digits.", "ফোন নম্বর ঠিক 11 অঙ্কের হতে হবে।"],
  ["Failed to save shop information. Please try again.", "দোকানের তথ্য সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।"],
  ["Session expired. Please start over.", "সেশনের মেয়াদ শেষ। আবার শুরু করুন।"],
  ["Location can be at most 150 characters.", "লোকেশন সর্বোচ্চ 150 অক্ষরের হতে পারে।"],
  ["Description cannot exceed 300 characters.", "বিবরণ 300 অক্ষরের বেশি হতে পারে না।"],
  ["Failed to save location & description.", "লোকেশন ও বিবরণ সংরক্ষণ করা যায়নি।"],
  ["Failed to delete account: auth error.", "অ্যাকাউন্ট মোছা যায়নি: লগ ইনে সমস্যা।"],
  ["Your shop owes ৳{amount} in platform fees. Please pay it before deleting your account.", "আপনার দোকানের ৳{amount} প্ল্যাটফর্ম ফি বাকি। অ্যাকাউন্ট মোছার আগে তা পরিশোধ করুন।"],
  ["Your shop has open orders. Deliver or cancel them before deleting your account.", "আপনার দোকানে চলমান অর্ডার আছে। অ্যাকাউন্ট মোছার আগে সেগুলো ডেলিভারি বা বাতিল করুন।"],
  ["An admin account can't be deleted here.", "অ্যাডমিন অ্যাকাউন্ট এখান থেকে মোছা যায় না।"],
  ["Account permanently deleted.", "অ্যাকাউন্ট চিরতরে মুছে ফেলা হয়েছে।"],
  ["Failed to delete account.", "অ্যাকাউন্ট মোছা যায়নি।"],
  ["Failed to Logout: auth error.", "লগ আউট করা যায়নি: লগ ইনে সমস্যা।"],

  // notifications (titles and bodies saved in the database)
  ["New order", "নতুন অর্ডার"],
  ["{name} ordered for ৳{amount}.", "{name} ৳{amount}-এর অর্ডার করেছেন।"],
  ["Order confirmed", "অর্ডার নিশ্চিত হয়েছে"],
  ["Order cancelled", "অর্ডার বাতিল হয়েছে"],
  ["Order delivered", "অর্ডার ডেলিভারি হয়েছে"],
  ["{shop} confirmed your order and will deliver it soon.", "{shop} আপনার অর্ডার নিশ্চিত করেছে, শিগগিরই ডেলিভারি দেবে।"],
  ["{shop} cancelled your order.", "{shop} আপনার অর্ডার বাতিল করেছে।"],
  ["Your order from {shop} was delivered. You can now review it.", "{shop} থেকে আপনার অর্ডার ডেলিভারি হয়েছে। এখন রিভিউ দিতে পারেন।"],
  ["{name} cancelled an order of ৳{amount}.", "{name} ৳{amount}-এর একটি অর্ডার বাতিল করেছেন।"],
  ["New follower", "নতুন ফলোয়ার"],
  ["{name} started following your shop", "{name} আপনার দোকান ফলো করা শুরু করেছেন"],
  ["Added to the event", "ইভেন্টে যোগ হয়েছে"],
  ["Not added to the event", "ইভেন্টে যোগ হয়নি"],
  ['"{product}" from {shop} is now part of {event}.', '{shop}-এর "{product}" এখন {event}-এর অংশ।'],
  ['"{product}" wasn\'t accepted for {event}. It is now listed as a regular product.', '"{product}" {event}-এ নেওয়া হয়নি। এটি এখন সাধারণ পণ্য হিসেবে আছে।'],
  ["Payment approved", "পেমেন্ট অনুমোদন হয়েছে"],
  ["Payment not approved", "পেমেন্ট অনুমোদন হয়নি"],
  ['Your payment of ৳{amount} for "{shop}" was approved.', '"{shop}"-এর জন্য আপনার ৳{amount} পেমেন্ট অনুমোদন হয়েছে।'],
  ['We couldn\'t confirm your payment of ৳{amount} for "{shop}". Please check the transaction ID and send it again.', '"{shop}"-এর জন্য আপনার ৳{amount} পেমেন্ট নিশ্চিত করা যায়নি। ট্রানজেকশন আইডি দেখে আবার পাঠান।'],
  ["Product removed", "পণ্য সরানো হয়েছে"],
  ['"{product}" was removed because it breaks Nashwa\'s rules.', '"{product}" নাশওয়ার নিয়ম ভাঙায় সরানো হয়েছে।'],
  ["Thanks for your report", "রিপোর্টের জন্য ধন্যবাদ"],
  ['We removed "{product}" you reported.', 'আপনার রিপোর্ট করা "{product}" আমরা সরিয়ে দিয়েছি।'],
  ["Report checked", "রিপোর্ট দেখা হয়েছে"],
  ['We checked "{product}". It follows Nashwa\'s rules, so it stays up.', 'আমরা "{product}" দেখেছি। এটি নাশওয়ার নিয়ম মেনে চলে, তাই থাকছে।'],
  ["University request approved", "বিশ্ববিদ্যালয়ের অনুরোধ অনুমোদন হয়েছে"],
  ["University request not approved", "বিশ্ববিদ্যালয়ের অনুরোধ অনুমোদন হয়নি"],
  // product checks and removal
  ["Product hidden for a check", "যাচাইয়ের জন্য পণ্য লুকানো হয়েছে"],
  ['Several people reported "{product}", so it is hidden until Nashwa checks it.', 'কয়েকজন "{product}" রিপোর্ট করেছেন, তাই নাশওয়া যাচাই না করা পর্যন্ত এটি লুকানো থাকবে।'],
  ['Nashwa removed "{product}". Reason: {reason}', 'নাশওয়া "{product}" সরিয়ে দিয়েছে। কারণ: {reason}'],
  ["Product is back", "পণ্যটি আবার দেখা যাচ্ছে"],
  ['"{product}" is showing on Nashwa again.', '"{product}" আবার নাশওয়ায় দেখা যাচ্ছে।'],
  ["This product is already off Nashwa.", "এই পণ্য আগেই নাশওয়া থেকে সরানো হয়েছে।"],
  ["Only a product Nashwa took down can be brought back.", "শুধু নাশওয়ার সরানো পণ্যই ফিরিয়ে আনা যায়।"],
  ["Write why the product is removed. The seller sees it.", "পণ্যটি কেন সরানো হচ্ছে লিখুন। বিক্রেতা এটি দেখবেন।"],
  ["Please keep the reason under 300 characters", "কারণ 300 অক্ষরের মধ্যে লিখুন"],
  ["You can't report your own product.", "নিজের পণ্য রিপোর্ট করা যায় না।"],

  // institutions
  ["Enter the institution's full name (3 to 150 characters).", "প্রতিষ্ঠানের পুরো নাম লিখুন (3 থেকে 150 অক্ষর)।"],
  ["Choose what kind of institution it is.", "প্রতিষ্ঠানের ধরন বেছে নিন।"],
  ["Enter the city or district.", "শহর বা জেলার নাম লিখুন।"],
  ["Keep the short name under 20 characters.", "সংক্ষিপ্ত নাম 20 অক্ষরের মধ্যে রাখুন।"],
  ["This institution is already on the list.", "এই প্রতিষ্ঠান আগেই তালিকায় আছে।"],
  ["Someone already asked to add it. An admin will check it soon.", "কেউ আগেই এটি যোগ করতে বলেছেন। অ্যাডমিন শিগগিরই দেখবেন।"],
  ["You already have 3 requests waiting. Please wait for an admin to check them.", "আপনার 3টি অনুরোধ আগেই অপেক্ষায় আছে। অ্যাডমিন দেখা পর্যন্ত অপেক্ষা করুন।"],
  ["Thanks! An admin will check it, and you'll be told when it's added.", "ধন্যবাদ! অ্যাডমিন দেখবেন, যোগ হলে আপনাকে জানানো হবে।"],
  ["Shops belong to this institution, so it can't be removed. Edit it instead.", "এই প্রতিষ্ঠানে দোকান যুক্ত আছে, তাই সরানো যাবে না। বরং এডিট করুন।"],
  ["Institution removed.", "প্রতিষ্ঠান সরানো হয়েছে।"],
  ["Institution added", "প্রতিষ্ঠান যোগ হয়েছে"],
  ["Institution not added", "প্রতিষ্ঠান যোগ হয়নি"],
  ['"{name}" is now on Nashwa. You can choose it.', '"{name}" এখন নাশওয়ায় আছে। এটি বেছে নিতে পারেন।'],
  ['We couldn\'t add "{name}". Check the name and ask again.', '"{name}" যোগ করা যায়নি। নাম দেখে আবার অনুরোধ করুন।'],

  // older wordings still saved in the database
  ["New order request!", "নতুন অর্ডারের অনুরোধ!"],
  ["New order request for ৳{amount}", "৳{amount}-এর নতুন অর্ডারের অনুরোধ"],
  ["New order for ৳{amount}.", "৳{amount}-এর নতুন অর্ডার।"],
  ["An order was cancelled", "একটি অর্ডার বাতিল হয়েছে"],
  ["{name} cancelled an order of ৳{amount}", "{name} ৳{amount}-এর একটি অর্ডার বাতিল করেছেন"],
  ["Your order has been confirmed! 🎉", "আপনার অর্ডার নিশ্চিত হয়েছে! 🎉"],
  ["Your order is completed! Thank you for your purchase.", "আপনার অর্ডার সম্পন্ন হয়েছে! কেনার জন্য ধন্যবাদ।"],
  ["Your order was cancelled.", "আপনার অর্ডার বাতিল হয়েছে।"],
  ["Your order was delivered. You can now review it.", "আপনার অর্ডার ডেলিভারি হয়েছে। এখন রিভিউ দিতে পারেন।"],
  ["Order {status}", "অর্ডার {status}"],
  ["New Follower", "নতুন ফলোয়ার"],
  ["{name} started following your shop.", "{name} আপনার দোকান ফলো করা শুরু করেছেন।"],
  ["Product Approved for Event!", "পণ্য ইভেন্টে অনুমোদন পেয়েছে!"],
  ["Product Rejected for Event", "পণ্য ইভেন্টে নেওয়া হয়নি"],
  ['Your product "{product}" from "{shop}" has been approved to participate in "{event}".', '"{shop}"-এর "{product}" পণ্যটি "{event}"-এ অংশ নেওয়ার অনুমোদন পেয়েছে।'],
  ['Your product "{product}" request to participate in "{event}" was rejected.', '"{product}" পণ্যটির "{event}"-এ অংশ নেওয়ার অনুরোধ বাতিল হয়েছে।'],
  ['Your product "{product}" wasn\'t accepted for "{event}". It is now listed as a regular product.', '"{product}" "{event}"-এ নেওয়া হয়নি। এটি এখন সাধারণ পণ্য হিসেবে আছে।'],
  ["Product Removed", "পণ্য সরানো হয়েছে"],
  ["Report Resolved", "রিপোর্ট নিষ্পত্তি হয়েছে"],
  ["Report Reviewed", "রিপোর্ট দেখা হয়েছে"],
  ['The product "{product}" you reported has been removed. Thank you for keeping Nashwa safe!', 'আপনার রিপোর্ট করা "{product}" সরানো হয়েছে। নাশওয়াকে নিরাপদ রাখার জন্য ধন্যবাদ!'],
  ['Your product "{product}" has been removed by administrators due to violations of community guidelines.', 'নিয়ম ভাঙায় অ্যাডমিন আপনার "{product}" পণ্যটি সরিয়ে দিয়েছেন।'],
  ['Your report regarding "{product}" has been reviewed by admins and dismissed as it does not violate guidelines.', '"{product}" নিয়ে আপনার রিপোর্ট অ্যাডমিন দেখেছেন; এটি নিয়ম ভাঙে না, তাই রিপোর্টটি বন্ধ করা হয়েছে।'],
  ['Your request for "{shop}" to join the "{uni}" community has been approved.', '"{uni}" কমিউনিটিতে "{shop}"-এর যুক্ত হওয়ার অনুরোধ অনুমোদন হয়েছে।'],
  ['Your request for "{shop}" to join the "{uni}" community was rejected.', '"{uni}" কমিউনিটিতে "{shop}"-এর যুক্ত হওয়ার অনুরোধ বাতিল হয়েছে।'],
  ["{shop} is now part of {uni} on Nashwa.", "{shop} এখন নাশওয়ায় {uni}-এর অংশ।"],
  ["{shop} couldn't join {uni}. Check your student ID and send the request again.", "{shop} {uni}-এ যুক্ত হতে পারেনি। স্টুডেন্ট আইডি দেখে আবার অনুরোধ পাঠান।"],
  // Shop controls: stock, holiday mode, customers
  ["This shop is on a break and not taking orders right now", "দোকানটি এখন বিরতিতে আছে, অর্ডার নিচ্ছে না"],
  ["{title} is sold out", "{title} শেষ হয়ে গেছে"],
  ["Only {n} left of {title}", "{title} আর মাত্র {n}টি আছে"],
  ["Sold out", "শেষ হয়ে গেছে"],
  ["{title} is sold out. Add more stock to keep selling it.", "{title} শেষ হয়ে গেছে। বিক্রি চালু রাখতে স্টক বাড়ান।"],
  ["Stock must be a whole number from 0", "স্টক ০ বা তার বেশি পূর্ণ সংখ্যা হতে হবে"],
  ["Open your shop first", "আগে আপনার দোকান খুলুন"],
  ["Keep the note under 200 characters", "নোট ২০০ অক্ষরের মধ্যে রাখুন"],
  ["Pick a date from today to one year ahead", "আজ থেকে এক বছরের মধ্যে একটি তারিখ বেছে নিন"],
  // Events
  ["Choose an institution from the list", "তালিকা থেকে একটি প্রতিষ্ঠান বেছে নিন"],
  // Commission
  ["Enter a rate from 0 to 50%", "০ থেকে ৫০% এর মধ্যে রেট দিন"],
  ["Default rate saved.", "ডিফল্ট রেট সেভ হয়েছে।"],
  ["Rate saved.", "রেট সেভ হয়েছে।"],
  ["Nashwa fee changed", "নাশওয়া ফি বদলেছে"],
  ["Your Nashwa fee is now {rate} of the product total on new orders.", "নতুন অর্ডারে আপনার নাশওয়া ফি এখন পণ্যের দামের {rate}।"],
  ["You pay no Nashwa fee on new orders.", "নতুন অর্ডারে আপনাকে কোনো নাশওয়া ফি দিতে হবে না।"],
];

const exact = new Map<string, string>();
const patterns: { re: RegExp; names: string[]; bn: string }[] = [];

for (const [en, bn] of TEXTS) {
  if (!en.includes("{")) {
    exact.set(en, bn);
    continue;
  }
  const names: string[] = [];
  const source = en
    .split(/(\{\w+\})/)
    .map((part) => {
      const m = part.match(/^\{(\w+)\}$/);
      if (m) {
        names.push(m[1]);
        return "(.+?)";
      }
      return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    })
    .join("");
  patterns.push({ re: new RegExp(`^${source}$`), names, bn });
}

/** The Bangla for a server text, or the text itself when there is none. */
export function serverText(lang: Lang, text: string): string;
export function serverText(lang: Lang, text: string | null | undefined): string | null | undefined;
export function serverText(lang: Lang, text: string | null | undefined) {
  if (lang !== "bn" || !text) return text;
  const trimmed = text.trim();
  const hit = exact.get(trimmed) ?? WORDS[trimmed];
  if (hit) return hit;
  for (const { re, names, bn } of patterns) {
    const m = trimmed.match(re);
    if (!m) continue;
    return names.reduce(
      (out, name, i) => out.split(`{${name}}`).join(WORDS[m[i + 1]] ?? m[i + 1]),
      bn,
    );
  }
  return text;
}

/** Translates the error/message/reply fields of an API answer, in place. */
export function translateApiFields(lang: Lang, data: unknown): boolean {
  if (lang !== "bn" || !data || typeof data !== "object" || Array.isArray(data)) return false;
  const obj = data as Record<string, unknown>;
  let changed = false;
  for (const key of ["error", "message", "reply"]) {
    const value = obj[key];
    if (typeof value === "string") {
      const bn = serverText(lang, value);
      if (bn !== value) {
        obj[key] = bn;
        changed = true;
      }
    }
  }
  return changed;
}
