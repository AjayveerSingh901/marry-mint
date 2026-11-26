import styles from "./livestream.module.css";

export function LivestreamPlayer({
  videoId,
  preview = false,
}: {
  videoId: string;
  preview?: boolean;
}) {
  return (
    <div className={styles.player}>
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${videoId}`}
        title={
          preview
            ? "YouTube livestream preview"
            : "Wedding livestream on YouTube"
        }
        referrerPolicy="strict-origin-when-cross-origin"
        allow="encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
      />
      <a
        className={`button ${styles.secondary}`}
        href={`https://www.youtube.com/watch?v=${videoId}`}
        target="_blank"
        rel="noreferrer"
      >
        {preview ? "Open on YouTube" : "Watch on YouTube"}{" "}
        <span aria-hidden="true">↗</span>
      </a>
    </div>
  );
}
