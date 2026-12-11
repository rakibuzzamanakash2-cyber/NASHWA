import { getT } from "@/i18n/server";
import InfoPage from "@/components/InfoPage";
import { getLang } from "@/i18n/server";

// The browser tab title, in the visitor's language
export async function generateMetadata() {
  const t = await getT();
  return { title: `${t.titles.terms} - Nashwa`};
}

const en = [
  {
    heading: "What Nashwa does",
    text: "Nashwa lets students open shops and customers order from them. Each shop is responsible for its own products, prices, delivery and after-sales support.",
  },
  {
    heading: "Your account",
    text: "Give correct information and keep your password private. You are responsible for what happens through your account.",
  },
  {
    heading: "Orders and payment",
    text: "Orders are paid in cash on delivery. A shop can confirm or cancel an order request. Talk to the shop first if there is a problem with your order.",
  },
  {
    heading: "Shops",
    text: "Shops must sell only legal products and describe them honestly. Nashwa charges a 5% fee on the product total of each completed order. Shops that owe this fee for more than 30 days are hidden until it is paid.",
  },
  {
    heading: "Not allowed",
    text: "Fake products, misleading reviews, harassment, spam and illegal items are not allowed. Admins can remove posts or close accounts that break these rules.",
  },
];

// The same terms in Bangla. If the two ever differ, the English version applies.
const bn = [
  {
    heading: "নাশওয়া কী করে",
    text: "নাশওয়ায় শিক্ষার্থীরা দোকান খুলতে পারেন এবং ক্রেতারা সেখান থেকে অর্ডার করতে পারেন। প্রতিটি দোকান নিজের পণ্য, দাম, ডেলিভারি ও বিক্রয়-পরবর্তী সেবার জন্য দায়ী।",
  },
  {
    heading: "আপনার অ্যাকাউন্ট",
    text: "সঠিক তথ্য দিন এবং পাসওয়ার্ড গোপন রাখুন। আপনার অ্যাকাউন্ট দিয়ে যা কিছু হয়, তার দায় আপনার।",
  },
  {
    heading: "অর্ডার ও পেমেন্ট",
    text: "অর্ডারের টাকা ক্যাশ অন ডেলিভারিতে দিতে হয়। দোকান একটি অর্ডার নিশ্চিত বা বাতিল করতে পারে। অর্ডারে সমস্যা হলে আগে দোকানের সাথে কথা বলুন।",
  },
  {
    heading: "দোকান",
    text: "দোকান শুধু বৈধ পণ্য বিক্রি করবে এবং সৎভাবে বর্ণনা দেবে। প্রতিটি সম্পন্ন অর্ডারের পণ্যের মোট দামের ওপর নাশওয়া 5% ফি নেয়। যেসব দোকানের এই ফি 30 দিনের বেশি বাকি থাকে, ফি পরিশোধ না হওয়া পর্যন্ত সেগুলো লুকানো থাকে।",
  },
  {
    heading: "যা করা যাবে না",
    text: "ভুয়া পণ্য, বিভ্রান্তিকর রিভিউ, হয়রানি, স্প্যাম ও অবৈধ জিনিস নিষিদ্ধ। এই নিয়ম ভাঙলে অ্যাডমিন পোস্ট সরাতে বা অ্যাকাউন্ট বন্ধ করতে পারেন।",
  },
];

export default async function TermsPage() {
  const lang = await getLang();
  return lang === "bn" ? (
    <InfoPage title="শর্তাবলি" updated="11 ডিসেম্বর 2026" sections={bn} />
  ) : (
    <InfoPage title="Terms & Conditions" updated="11 December 2026" sections={en} />
  );
}
