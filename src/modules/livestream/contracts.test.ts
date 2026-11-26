import { expect, it } from "vitest";
import { livestreamUpdate, youtubeVideoId } from "./contracts";

const videoId = "dQw4w9WgXcQ";

it.each([
  `https://www.youtube.com/watch?v=${videoId}&feature=share`,
  `https://youtube.com/live/${videoId}`,
  `https://youtu.be/${videoId}?si=abc`,
])("accepts YouTube video links (%s)", (url) => {
  expect(youtubeVideoId(url)).toBe(videoId);
});

it.each([
  `https://www.youtube.com.example.com/watch?v=${videoId}`,
  `https://example.com@youtube.com/watch?v=${videoId}`,
  `https://youtube.com/redirect?v=${videoId}`,
  `https://youtu.be/${videoId}/extra`,
  "https://youtube.com/watch?v=short",
])("rejects URLs outside the supported video formats (%s)", (url) => {
  expect(youtubeVideoId(url)).toBeNull();
  expect(
    livestreamUpdate.safeParse({
      expectedWeddingId: "1".repeat(24),
      youtubeUrl: url,
    }).success,
  ).toBe(false);
});
