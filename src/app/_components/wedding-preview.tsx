import {
  sampleGuests,
  sampleInvitation,
  sampleWedding,
} from "./homepage-content";

export function RsvpSummary() {
  const { confirmed, pending, declined } = sampleWedding.rsvps;
  const total = confirmed + pending + declined;
  return (
    <div className="rsvp-summary">
      <h3>RSVP overview</h3>
      <div className="rsvp-counts">
        <span>
          <strong>{confirmed}</strong> confirmed
        </span>
        <span>
          <strong>{pending}</strong> pending
        </span>
        <span>
          <strong>{declined}</strong> declined
        </span>
      </div>
      <div className="rsvp-bar" aria-hidden="true">
        <span style={{ width: `${(confirmed / total) * 100}%` }} />
        <span style={{ width: `${(pending / total) * 100}%` }} />
        <span style={{ width: `${(declined / total) * 100}%` }} />
      </div>
    </div>
  );
}

export function WeddingPreview() {
  return (
    <section
      className="wedding-preview preview-panel"
      aria-label="Sample wedding planning dashboard"
    >
      <div className="preview-heading">
        <div>
          <p className="sample-label">Sample wedding</p>
          <h2>{sampleWedding.couple}’s Wedding</h2>
          <p className="small-copy">
            {sampleWedding.dates} · {sampleWedding.location}
          </p>
        </div>
        <div className="avatar-stack" aria-hidden="true">
          <span>A</span>
          <span>K</span>
          <span>R</span>
          <span>+2</span>
        </div>
      </div>
      <div className="preview-columns">
        <div className="itinerary">
          <p className="preview-label">The celebrations</p>
          {sampleWedding.events.map((event) => (
            <div key={event.name} className="event-card">
              <div className="event-card-meta">
                <span>{event.day}</span>
                <span>{event.guests} guests</span>
              </div>
              <h3>{event.name}</h3>
              <p>{event.date}</p>
              <p className="event-venue">{event.venue}</p>
            </div>
          ))}
        </div>
        <div className="family-tasks">
          <p className="preview-label">A little teamwork</p>
          <div className="task-card">
            <span className="status-pill">In progress</span>
            <h3>Confirm the Sangeet venue soundcheck</h3>
            <p className="task-assignee">
              <span className="avatar">R</span> Rohan · Sibling
            </p>
          </div>
          <RsvpSummary />
        </div>
      </div>
      <div className="preview-bottom">
        <span className="status-dot" /> A shared plan for your favourite people
      </div>
    </section>
  );
}

export function GuestPreview() {
  return (
    <div className="guest-preview-grid">
      <div className="invitation-preview preview-panel">
        <div className="invitation-top">
          <span className="preview-label">Your invitation</span>
          <span className="status-pill">No account needed</span>
        </div>
        <div className="invitation-title">
          <p>You’re invited to celebrate</p>
          <h3>
            The Wedding of <em>{sampleWedding.couple}</em>
          </h3>
          <p>
            {sampleWedding.dates}
            <br />
            {sampleWedding.location}
          </p>
        </div>
        <div className="invitation-family">
          <p className="preview-label">With love, to</p>
          <strong>{sampleInvitation.name}</strong>
          <span>{sampleInvitation.people} guests</span>
        </div>
        {sampleInvitation.events.map((event) => (
          <div className="invitation-event" key={event.name}>
            <div>
              <strong>{event.name}</strong>
              <p>{event.date}</p>
            </div>
            <span className="confirmed-tag">
              Attending · {sampleInvitation.people}
            </span>
          </div>
        ))}
        <div className="invitation-response">
          <span aria-hidden="true">✓</span> RSVP confirmed for{" "}
          {sampleInvitation.people} guests
        </div>
        <p className="preview-note">Illustrative invitation and RSVP</p>
      </div>
      <div className="guest-list-preview preview-panel">
        <div className="preview-heading">
          <div>
            <p className="sample-label">Sample organiser view</p>
            <h3>Every reply, a little more clarity.</h3>
          </div>
        </div>
        <RsvpSummary />
        <div className="sample-guest-list">
          {sampleGuests.map((guest) => (
            <div className="guest-row" key={guest.name}>
              <div>
                <strong>
                  {guest.name} <span>({guest.people} guests)</span>
                </strong>
                <p>{guest.events.map((event) => event.name).join(" · ")}</p>
              </div>
              <span
                className={
                  guest.status === "Confirmed" ? "confirmed-tag" : "pending-tag"
                }
              >
                {guest.status}
              </span>
            </div>
          ))}
        </div>
        <p className="guest-list-note">
          Share invitation links through WhatsApp. Keep track of replies in your
          wedding workspace.
        </p>
      </div>
    </div>
  );
}
