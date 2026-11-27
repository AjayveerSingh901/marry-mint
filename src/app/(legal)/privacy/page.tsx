import type { Metadata } from "next";
import { legalEmail, legalLinks } from "@/components/legal-links";
import {
  LegalDocument,
  type LegalSection,
} from "../_components/legal-document";

export const metadata: Metadata = {
  title: `${legalLinks.privacy.label} | Marry Mint`,
  description: "How Marry Mint handles wedding information, RSVPs, and photos.",
};

const sections: LegalSection[] = [
  {
    id: "account-and-wedding",
    title: "Account and wedding information",
    content: (
      <p>
        Marry Mint uses your name, email, password hash, and sign-in session to
        give you access to your account. We store the wedding details and plans
        you enter so your authorized wedding team can work together.
      </p>
    ),
  },
  {
    id: "guest-information",
    title: "Guest information and RSVPs",
    content: (
      <>
        <p>
          Your wedding team can add a guest or group name, optional contact
          details and notes, a party-size limit, and invited events. Marry Mint
          uses this information to help the wedding team manage invitations,
          track responses, and plan attendance.
        </p>
        <p>
          Guests can open a private invitation link to see their invited events
          and submit one RSVP for their group without creating an account. The
          wedding team can see the response and confirmed headcount.
        </p>
      </>
    ),
  },
  {
    id: "photos-and-drive",
    title: "Wedding photos and Google Drive",
    content: (
      <>
        <p>
          The Admin who created the wedding can connect their Google Drive
          account. Marry Mint creates a private gallery folder and uses Google’s
          file-specific permission to create, read, and manage gallery files. We
          save a Google account identifier, folder and file references, photo
          review status, and an encrypted connection credential. Connecting
          Drive leaves existing Cloudflare R2 photos in their original storage
          location.
        </p>
        <p>
          Wedding Admins and Managers can view and download team gallery photos.
          When guest uploads are enabled, guests can submit photos through a
          private link. An Admin approves each guest photo before it can appear
          to other guests. Separate settings control guest viewing and
          downloads.
        </p>
      </>
    ),
  },
  {
    id: "retention-and-deletion",
    title: "Data retention and deletion",
    content: (
      <ul>
        <li>
          <strong>Guest records.</strong> Deleting a guest group removes its
          active record and saved RSVP and makes its invitation link
          unavailable.
        </li>
        <li>
          <strong>Photos.</strong> Removing a photo moves the Google Drive file
          to Trash or deletes the Cloudflare R2 file. Marry Mint keeps a record
          of the removal. Downloaded copies may remain with recipients.
        </li>
        <li>
          <strong>Google Drive.</strong> Disconnecting Drive removes the saved
          connection credential. Your Drive folder and photos remain in your
          Google account.
        </li>
        <li>
          <strong>Weddings.</strong> Delete wedding archives the workspace,
          removes team access, and disables guest gallery access. Archived
          records and stored photos may remain.
        </li>
      </ul>
    ),
  },
  {
    id: "privacy-questions",
    title: "Privacy questions and requests",
    content: (
      <p>
        To ask how your information is used or request removal of your
        information or a photo, email{" "}
        <a href={`mailto:${legalEmail}`}>{legalEmail}</a>.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalDocument
      document="privacy"
      description="How Marry Mint handles your account, guest information, and wedding photos."
      sections={sections}
    />
  );
}
