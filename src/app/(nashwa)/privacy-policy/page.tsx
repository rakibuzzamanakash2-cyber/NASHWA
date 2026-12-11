import { getT } from "@/i18n/server";
import InfoPage from "@/components/InfoPage";
import { getLang } from "@/i18n/server";

// The browser tab title, in the visitor's language
export async function generateMetadata() {
  const t = await getT();
  return { title: `${t.titles.privacy} - Nashwa`};
}

// Describes what the app stores today. Update both languages whenever that changes.
const en = [
  {
    heading: "What we collect",
    text: "Your name, email, password (stored in scrambled form), and any phone number, address or photos you add. We also keep your orders, messages, comments, reviews, and the device and IP address used for each login.",
  },
  {
    heading: "Shop owners",
    text: "To open a shop you upload a national ID document, and a student ID document to join a university community. Only Nashwa admins use these to check who you are.",
  },
  {
    heading: "Who can see it",
    text: "Your username, profile photo, comments and reviews are public. A shop you order from sees your name, phone, email and delivery address. Messages are seen by you and the shop.",
  },
  {
    heading: "Services we use",
    text: "Images and documents are stored with Cloudinary. Emails are sent through Gmail or Brevo. If you sign in with Google, Google shares your name and email with us. Messages you write to Nashwa AI are sent to OpenRouter to create a reply.",
  },
  {
    heading: "Cookies",
    text: "We use cookies only to keep you logged in and to remember the language you chose.",
  },
  {
    heading: "Your choices",
    text: "You can change your details or delete your account on your profile page. To have uploaded documents removed, contact the Nashwa admin.",
  },
];

// The same policy in Bangla. If the two ever differ, the English version applies.
const bn = [
  {
    heading: "আমরা কী তথ্য রাখি",
    text: "আপনার নাম, ইমেইল, পাসওয়ার্ড (এলোমেলো করা অবস্থায় রাখা হয়), আর আপনি যে ফোন নম্বর, ঠিকানা বা ছবি দেন। এ ছাড়া আপনার অর্ডার, মেসেজ, মন্তব্য, রিভিউ এবং প্রতিবার লগ ইনের ডিভাইস ও IP ঠিকানা রাখা হয়।",
  },
  {
    heading: "দোকানের মালিক",
    text: "দোকান খুলতে জাতীয় পরিচয়পত্র এবং বিশ্ববিদ্যালয়ে যুক্ত হতে স্টুডেন্ট আইডি আপলোড করতে হয়। শুধু নাশওয়ার অ্যাডমিন আপনার পরিচয় যাচাই করতে এগুলো ব্যবহার করেন।",
  },
  {
    heading: "কে দেখতে পায়",
    text: "আপনার ইউজারনেম, প্রোফাইল ছবি, মন্তব্য ও রিভিউ সবাই দেখতে পায়। যে দোকান থেকে অর্ডার করেন, সেই দোকান আপনার নাম, ফোন, ইমেইল ও ডেলিভারির ঠিকানা দেখে। মেসেজ শুধু আপনি আর দোকান দেখতে পান।",
  },
  {
    heading: "যেসব সেবা ব্যবহার করি",
    text: "ছবি ও ডকুমেন্ট Cloudinary-তে রাখা হয়। ইমেইল পাঠানো হয় Gmail বা Brevo দিয়ে। Google দিয়ে সাইন ইন করলে Google আপনার নাম ও ইমেইল আমাদের দেয়। নাশওয়া AI-কে লেখা মেসেজ উত্তর তৈরির জন্য OpenRouter-এ পাঠানো হয়।",
  },
  {
    heading: "কুকি",
    text: "আমরা কুকি ব্যবহার করি শুধু আপনাকে লগ ইন রাখতে আর আপনার বাছাই করা ভাষা মনে রাখতে।",
  },
  {
    heading: "আপনার পছন্দ",
    text: "প্রোফাইল পাতা থেকে আপনার তথ্য বদলাতে বা অ্যাকাউন্ট মুছতে পারেন। আপলোড করা ডকুমেন্ট সরাতে নাশওয়ার অ্যাডমিনের সাথে যোগাযোগ করুন।",
  },
];

export default async function PrivacyPolicyPage() {
  const lang = await getLang();
  return lang === "bn" ? (
    <InfoPage title="গোপনীয়তা নীতি" updated="11 ডিসেম্বর 2026" sections={bn} />
  ) : (
    <InfoPage title="Privacy Policy" updated="11 December 2026" sections={en} />
  );
}
