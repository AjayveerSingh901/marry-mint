export const navigation = [
  { label: "How it works", href: "#workflows" },
  { label: "Guests & RSVPs", href: "#guest-experience" },
  { label: "Features", href: "#features" },
  { label: "FAQ", href: "#faq" },
] as const;

export const instagramHandle = "marrymint.site";
const homepageShareMessage =
  "Check out Marry Mint, a shared space to plan your wedding with family. https://marrymint.site/";
export const homepageWhatsAppUrl = `https://wa.me/?text=${encodeURIComponent(homepageShareMessage)}`;

type SampleEvent = {
  name: string;
  day: string;
  date: string;
  venue: string;
  guests: number;
};

const sampleEvents = {
  mehendi: {
    name: "Mehendi & High Tea",
    day: "Day 1 · Ritual",
    date: "Dec 12, 4:00 PM",
    venue: "Courtyard Pavilion",
    guests: 180,
  },
  sangeet: {
    name: "Sangeet & Cocktail",
    day: "Day 2 · Celebration",
    date: "Dec 13, 7:30 PM",
    venue: "Palace Ballroom",
    guests: 320,
  },
  ceremony: {
    name: "Wedding Ceremony",
    day: "Day 3 · Ceremony",
    date: "Dec 14, 5:00 PM",
    venue: "Lakeside Pavilion",
    guests: 320,
  },
  reception: {
    name: "Reception",
    day: "Day 4 · Celebration",
    date: "Dec 15, 7:00 PM",
    venue: "Palace Gardens",
    guests: 332,
  },
} satisfies Record<string, SampleEvent>;

export const sampleWedding: {
  couple: string;
  dates: string;
  location: string;
  events: SampleEvent[];
  rsvps: { confirmed: number; pending: number; declined: number };
} = {
  couple: "Ananya & Kabir",
  dates: "December 12–15, 2027",
  location: "Udaipur, Rajasthan",
  events: [sampleEvents.mehendi, sampleEvents.sangeet],
  rsvps: { confirmed: 284, pending: 36, declined: 12 },
};

type PhotoStory = {
  image: string;
  alt: string;
  label: string;
  title: string;
  description: string;
};
export const photoStories: PhotoStory[] = [
  {
    image: "/homepage/invitation.png",
    alt: "Wedding invitation stationery with delicate calligraphy and a sky-blue silk ribbon",
    label: "An invitation to remember",
    title: "Thoughtfully shared. Happily received.",
    description:
      "Share a personal invitation link and let guests RSVP without creating an account.",
  },
  {
    image: "/homepage/mehendi.png",
    alt: "Family and friends celebrating a Mehendi together in a sunlit courtyard",
    label: "Together, from the start",
    title: "From courtyard laughter to midnight pheras",
    description:
      "Keep parents, siblings, and your favourite people on the same page for every celebration.",
  },
  {
    image: "/homepage/ceremony.png",
    alt: "An Indian couple sharing a smile during their candlelit wedding ceremony",
    label: "Room for every ritual",
    title: "A little calm in every sacred moment",
    description:
      "Give each ceremony its own time, place, and plan, so you can be present for the moments that matter.",
  },
];

export const workflows = [
  {
    label: "Plan",
    title: "Add the Sangeet to the schedule",
    description:
      "Bring every celebration into one itinerary, with dates, venues, and the details everyone needs.",
  },
  {
    label: "Share the work",
    title: "Ask a family member to confirm the venue",
    description:
      "Assign a task, set a due date, and give your family a clear view of what still needs doing.",
  },
  {
    label: "Bring guests together",
    title: "Choose who’s invited to the Sangeet",
    description:
      "Invite guests to the right events, from an intimate Mehendi to a reception with everyone you love.",
  },
] as const;

export const sampleInvitation = {
  name: "The Sharma Family",
  people: 4,
  events: [sampleEvents.sangeet, sampleEvents.ceremony],
  status: "Confirmed",
} as const;

export const sampleGuests = [
  sampleInvitation,
  {
    name: "Dr. Ashok Mehta",
    people: 2,
    events: Object.values(sampleEvents),
    status: "Confirmed",
  },
  {
    name: "The Kapoor Family",
    people: 3,
    events: [sampleEvents.ceremony, sampleEvents.reception],
    status: "Pending",
  },
] as const;

export const features = [
  {
    symbol: "₹",
    title: "Expense tracker",
    description:
      "Keep wedding expenses, amounts paid, and outstanding balances together. See where things stand at a glance.",
    detail: "Every expense, in one place",
  },
  {
    symbol: "↗",
    title: "Your wedding vendors",
    description:
      "Save your chosen vendors and their contact details. Discover nearby options as your plans come together.",
    detail: "Less searching through chats",
  },
  {
    symbol: "Aa",
    title: "A wedding website",
    description:
      "Share your story, event details, and a YouTube livestream through your own themed wedding page.",
    detail: "Your celebration, beautifully shared",
  },
  {
    symbol: "▧",
    title: "A shared photo gallery",
    description:
      "Collect wedding memories from your family and guests through a private gallery link and QR code.",
    detail: "All your favourite perspectives",
  },
] as const;

export const faqs = [
  {
    question: "Can my family help manage the wedding?",
    answer:
      "Yes. You can invite family members as Admins or Managers to help organise the same wedding. Both roles can manage everyday planning, while Admins also manage the wedding’s members.",
  },
  {
    question: "Do guests need an account to RSVP?",
    answer:
      "Guests can respond directly through their personal invitation link. They can view their invited events and confirm attendance without signing up or installing an app.",
  },
  {
    question: "What can guests see from their invitation link?",
    answer:
      "Guests see the wedding details and the events they’re invited to. Your private planning workspace, tasks, expenses, and vendor information stay with the wedding organisers.",
  },
  {
    question: "How does WhatsApp sharing work?",
    answer:
      "You’ll be able to open WhatsApp with a prepared message containing a guest’s invitation link, then choose when to send it. RSVP email reminders are also part of the planned guest-management features.",
  },
] as const;
