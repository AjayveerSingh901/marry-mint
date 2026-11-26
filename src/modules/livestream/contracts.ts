import { z } from "zod";

const videoIdPattern = /^[a-zA-Z0-9_-]{11}$/;
const youtubeHosts = ["youtube.com", "www.youtube.com", "m.youtube.com"];

export function youtubeVideoId(input: string) {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port) {
    return null;
  }
  const path = url.pathname.split("/");
  let id: string | null = null;
  if (url.hostname === "youtu.be" && path.length === 2) {
    id = path[1];
  } else if (youtubeHosts.includes(url.hostname)) {
    if (url.pathname === "/watch") id = url.searchParams.get("v");
    if (path.length === 3 && path[1] === "live") id = path[2];
  }
  return id && videoIdPattern.test(id) ? id : null;
}

export const youtubeLinkError =
  "Enter a YouTube watch, live, or youtu.be link beginning with https://.";

export const livestreamToken = z.string().regex(/^[a-zA-Z0-9_-]{43}$/);

export const livestreamUpdate = z
  .strictObject({
    expectedWeddingId: z
      .string()
      .regex(/^[a-f0-9]{24}$/i)
      .toLowerCase(),
    youtubeUrl: z
      .string()
      .trim()
      .max(2048)
      .refine(youtubeVideoId, youtubeLinkError)
      .nullable()
      .optional(),
    isEnabled: z.boolean().optional(),
  })
  .refine(
    (input) => input.youtubeUrl !== undefined || input.isEnabled !== undefined,
    {
      message: "Provide a livestream setting to update.",
    },
  );

export type LivestreamSettings = {
  youtubeUrl: string | null;
  isEnabled: boolean;
  guestUrl: string | null;
};
