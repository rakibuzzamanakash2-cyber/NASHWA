import InfoPage from "@/components/InfoPage";

export const metadata = { title: "Privacy Policy - Nashwa" };

// Describes what the app stores today. Update it whenever that changes.
const sections = [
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
    text: "We use cookies only to keep you logged in.",
  },
  {
    heading: "Your choices",
    text: "You can change your details or delete your account on your profile page. To have uploaded documents removed, contact the Nashwa admin.",
  },
];

export default function PrivacyPolicyPage() {
  return <InfoPage title="Privacy Policy" updated="11 December 2026" sections={sections} />;
}
