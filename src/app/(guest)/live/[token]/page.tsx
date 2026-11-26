import type { Metadata } from "next";
import { Brand } from "@/components/brand";
import styles from "@/modules/livestream/components/livestream.module.css";
import { LivestreamPlayer } from "@/modules/livestream/components/player";
import { getGuestLivestream } from "@/modules/livestream/server/livestream.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Watch the wedding | Marry Mint",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const dateFormat = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "long",
  timeZone: "UTC",
});

export default async function WatchLivePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const stream = await getGuestLivestream(token);

  return (
    <div className={styles.guestPage}>
      <header className={styles.guestHeader}>
        <Brand />
      </header>
      <main className={styles.guestMain}>
        <div className={styles.guestHeading}>
          {stream && (
            <>
              <time dateTime={stream.date}>
                {dateFormat.format(new Date(`${stream.date}T00:00:00Z`))}
              </time>
              <p className={styles.couple}>{stream.name}</p>
            </>
          )}
          <h1>Watch the wedding</h1>
        </div>
        {stream ? (
          <div className={styles.guestPlayer}>
            <LivestreamPlayer videoId={stream.videoId} />
          </div>
        ) : (
          <section className={styles.card} aria-labelledby="stream-unavailable">
            <h2 id="stream-unavailable">
              This wedding livestream is currently unavailable.
            </h2>
            <p>
              Check again later or ask the wedding team when viewing will open.
            </p>
            <a
              className={`button ${styles.secondary}`}
              href={`/live/${encodeURIComponent(token)}`}
            >
              Check again
            </a>
          </section>
        )}
      </main>
    </div>
  );
}
