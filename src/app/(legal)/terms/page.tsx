import type { Metadata } from "next";
import { legalEmail, legalLinks } from "@/components/legal-links";
import {
  LegalDocument,
  type LegalSection,
} from "../_components/legal-document";

export const metadata: Metadata = {
  title: `${legalLinks.terms.label} | Marry Mint`,
  description:
    "How to use Marry Mint and share wedding information responsibly.",
};

const sections: LegalSection[] = [
  {
    id: "accounts",
    title: "Accounts and team access",
    content: (
      <p>
        Marry Mint helps couples and their teams plan a wedding together. Keep
        your account credentials private and manage access through Wedding Team.
        Invite people you trust and choose a role that suits their
        responsibilities.
      </p>
    ),
  },
  {
    id: "invitations",
    title: "Guest invitations and RSVPs",
    content: (
      <p>
        Add guest information only when you have permission or another valid
        basis to use it for your wedding. Share private invitation links only
        with their intended recipients. Guests can respond on behalf of their
        group for the events on their invitation.
      </p>
    ),
  },
  {
    id: "gallery",
    title: "Gallery uploads and approvals",
    content: (
      <p>
        Upload photos you have permission to share. Wedding Admins review guest
        uploads before they become visible to other guests. If the wedding team
        enables guest viewing, people with the gallery link may see approved
        photos and, when downloads are enabled, save a copy.
      </p>
    ),
  },
  {
    id: "acceptable-use",
    title: "Acceptable use",
    content: (
      <p>
        Respect other people’s privacy and access permissions. Use the service
        for lawful wedding planning and sharing. Do not send spam, upload
        harmful material, or attempt to access someone else’s wedding workspace.
      </p>
    ),
  },
  {
    id: "live-wedding",
    title: "Live Wedding",
    content: (
      <p>
        Share the Watch Live link with your intended guests. Playback depends on
        the stream provider and the permissions set by the stream owner.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact Marry Mint",
    content: (
      <p>
        For questions about these terms, email{" "}
        <a href={`mailto:${legalEmail}`}>{legalEmail}</a>. See the{" "}
        <a href={legalLinks.privacy.href}>{legalLinks.privacy.label}</a> for how
        Marry Mint handles guest information and photos.
      </p>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalDocument
      document="terms"
      description="The rules for using Marry Mint to plan and share your wedding."
      sections={sections}
    />
  );
}
