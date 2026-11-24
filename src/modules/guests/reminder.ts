export function whatsappNumber(phone: string) {
  const input = phone.trim();
  if (!/^\+?[\d ().-]+$/.test(input) || /\(0\)/.test(input)) return "";
  const digits = input.replace(/\D/g, "");
  if (input.startsWith("+") || input.startsWith("00")) {
    const international = input.startsWith("+") ? digits : digits.slice(2);
    return /^[1-9]\d{7,14}$/.test(international) ? international : "";
  }
  if (/^91[6-9]\d{9}$/.test(digits)) return digits;
  return /^[6-9]\d{9}$/.test(digits) ? `91${digits}` : "";
}

export function reminderDrafts(name: string, bride: string, groom: string) {
  return {
    en: `Hi ${name}! A quick reminder to RSVP for ${bride} and ${groom}’s wedding when you get a chance. You can reply using your invitation link below. Thank you!`,
    hi: `नमस्ते ${name}! ${bride} और ${groom} की शादी में आप शामिल हो पाएँगे या नहीं, कृपया नीचे दिए गए निमंत्रण लिंक से हमें बता दें। धन्यवाद!`,
  };
}

export type ReminderDetails = {
  url: string;
  name: string;
  phone: string;
  drafts: ReturnType<typeof reminderDrafts>;
};

export function reminderMessage(draft: string, invitationUrl: string) {
  return `${draft.trim()}\n\n${invitationUrl}`;
}

export function whatsappReminderUrl(phone: string, message: string) {
  const url = new URL(`https://wa.me/${phone}`);
  url.searchParams.set("text", message);
  return url.toString();
}
