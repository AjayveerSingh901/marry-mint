import Link from "next/link";

const moments = [
  {
    number: "01",
    title: "Plan the moments",
    description:
      "From the first haldi to the last dance, make room for every celebration.",
  },
  {
    number: "02",
    title: "Bring everyone together",
    description:
      "A wedding takes a family. Give your favourite people a shared place to plan.",
  },
  {
    number: "03",
    title: "Keep the memories",
    description:
      "The big moments, the little details, and all the joy in between.",
  },
];

export default function Home() {
  return (
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-6 sm:px-10">
      <header className="flex items-center justify-between border-b border-mint/10 py-7 sm:py-9">
        <Link
          href="/"
          aria-label="marry-mint home"
          className="flex items-center gap-3 text-mint"
        >
          <span className="flex size-10 items-center justify-center rounded-full bg-mint">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              className="size-6 text-cream"
            >
              <path
                d="M6 18C6 10 10 5 19 5c0 9-5 13-13 13Zm0 0 8-8"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="font-serif text-2xl tracking-tight">marry-mint</span>
        </Link>
        <span className="hidden text-xs tracking-wide text-muted sm:block">
          A little more together.
        </span>
      </header>

      <main
        id="main-content"
        className="flex flex-1 flex-col justify-center py-16 sm:py-24"
      >
        <div className="max-w-3xl">
          <p className="mb-7 text-xs font-semibold tracking-[0.18em] text-mint uppercase">
            For the days you’ll always remember
          </p>
          <h1 className="font-serif text-5xl leading-[1.08] tracking-tight text-mint sm:text-7xl lg:text-8xl">
            Every moment.
            <br />
            <span className="italic">All your people.</span>
          </h1>
          <p className="mt-7 max-w-lg text-base leading-7 text-muted sm:text-lg">
            One shared place for your people, your plans, and every wedding
            celebration in between. Something beautiful is taking shape.
          </p>
          <div className="mt-9 inline-flex items-center gap-2.5 rounded-full bg-mint-light px-4 py-2.5 text-xs font-medium text-mint">
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-mint"
            />
            The beginning of something lovely
          </div>
        </div>

        <div className="mt-16 grid gap-8 border-t border-mint/10 pt-9 sm:mt-20 sm:grid-cols-3 sm:gap-10">
          {moments.map((moment) => (
            <section key={moment.number}>
              <span
                aria-hidden="true"
                className="text-xs tracking-widest text-muted"
              >
                {moment.number}
              </span>
              <h2 className="mt-3 font-serif text-2xl text-mint">
                {moment.title}
              </h2>
              <p className="mt-2 max-w-xs text-sm leading-6 text-muted">
                {moment.description}
              </p>
            </section>
          ))}
        </div>
      </main>

      <footer className="border-t border-mint/10 py-6 text-xs leading-6 text-muted">
        Made for weddings. Built around family.
      </footer>
    </div>
  );
}
