import Link from "next/link";

const links = [
  { href: "/dashboard", label: "Organisers" },
  { href: "/scan", label: "Scan" },
];

export function SiteHeader() {
  return (
    <header className="band !py-4 border-b border-line">
      <div className="wrap flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2" aria-label="OrbitPass home">
          <span className="grid size-9 place-items-center rounded-full bg-sun font-display text-lg text-sun-ink">
            O
          </span>
          <span className="font-display text-2xl tracking-wide">ORBITPASS</span>
        </Link>
        <nav className="flex items-center gap-1 sm:gap-3">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="hidden rounded-full px-3 py-2 font-semibold text-muted hover:text-ink sm:inline-flex"
            >
              {l.label}
            </Link>
          ))}
          <Link href="/dashboard" className="btn btn-ink !min-h-[44px] text-sm">
            Create event
          </Link>
        </nav>
      </div>
    </header>
  );
}
