import InfoPage from "@/components/InfoPage";

export const metadata = { title: "Terms & Conditions - Nashwa" };

const sections = [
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

export default function TermsPage() {
  return <InfoPage title="Terms & Conditions" updated="11 December 2026" sections={sections} />;
}
