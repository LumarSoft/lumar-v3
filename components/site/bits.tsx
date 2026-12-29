import type { ReactNode } from "react";

export function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export function WhatsAppIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M16 2C8.268 2 2 8.268 2 16c0 2.478.648 4.8 1.782 6.818L2 30l7.374-1.762A13.94 13.94 0 0 0 16 30c7.732 0 14-6.268 14-14S23.732 2 16 2Zm0 25.6a11.54 11.54 0 0 1-5.88-1.606l-.422-.252-4.374 1.046 1.072-4.254-.276-.436A11.56 11.56 0 0 1 4.4 16C4.4 9.59 9.59 4.4 16 4.4S27.6 9.59 27.6 16 22.41 27.6 16 27.6Zm6.34-8.674c-.348-.174-2.06-1.016-2.38-1.132-.318-.116-.55-.174-.782.174-.232.348-.898 1.132-1.1 1.364-.202.232-.404.26-.752.086-.348-.174-1.47-.542-2.8-1.726-1.034-.922-1.732-2.06-1.934-2.408-.202-.348-.022-.536.152-.708.156-.156.348-.406.522-.61.174-.202.232-.348.348-.58.116-.232.058-.436-.028-.61-.088-.174-.782-1.888-1.072-2.584-.282-.678-.568-.586-.782-.596l-.666-.012c-.232 0-.61.086-.928.434-.318.348-1.216 1.188-1.216 2.896s1.244 3.36 1.418 3.592c.174.232 2.448 3.736 5.932 5.238.83.358 1.478.572 1.982.732.832.264 1.59.226 2.188.138.668-.1 2.06-.842 2.35-1.656.29-.814.29-1.512.202-1.656-.086-.144-.318-.232-.666-.406Z" />
    </svg>
  );
}

/** Polisend's mark: a chat bubble whose tail is the stem of a "P", with a shield cut out. */
export function PolisendMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="11 3 34 42" className={className} aria-hidden="true">
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M12 20A16 16 0 1 1 28 36H21.5L13.6 43.4C13 44 12 43.6 12 42.8ZM28 11.5L34.5 13.9V20C34.5 24.2 31.7 27 28 28.6C24.3 27 21.5 24.2 21.5 20V13.9Z"
      />
    </svg>
  );
}

/** Primary call to action: a pill with an arrow that turns on hover. */
export function CtaLink({
  href,
  children,
  className = "",
  track,
}: {
  href: string;
  children: ReactNode;
  className?: string;
  /** Where this button is, for the contact-click count. */
  track?: string;
}) {
  const external = href.startsWith("http");
  return (
    <a
      href={href}
      className={`btn ${className}`}
      data-track={track}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {children}
      <span className="btn-ico">
        <Arrow className="size-4" />
      </span>
    </a>
  );
}

/** Small numbered label that opens a section. */
export function Eyebrow({
  index,
  children,
}: {
  index?: string;
  children: ReactNode;
}) {
  return (
    <p className="mono flex items-center gap-3" data-reveal>
      <span
        className="inline-block h-px w-8 bg-[var(--orange)]"
        aria-hidden="true"
      />
      {index && <span className="text-[var(--orange)]">{index}</span>}
      <span className="opacity-70">{children}</span>
    </p>
  );
}
