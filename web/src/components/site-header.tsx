import Link from "next/link";
import { Suspense } from "react";
import { HeaderAccount } from "./header-account";
import { Wordmark } from "./logo";
import { SiteMenu } from "./site-menu";
import { TopNav } from "./top-nav";

export function SiteHeader() {
  return (
    <header className="band sticky top-0 z-20 !py-3.5 border-b border-line bg-bg/85 backdrop-blur">
      <div className="wrap flex items-center justify-between gap-4 md:grid md:grid-cols-[1fr_auto_1fr]">
        <div className="flex items-center gap-3">
          <Suspense fallback={<span className="w-[46px] md:hidden" />}>
            <SiteMenu />
          </Suspense>
          <Link href="/" aria-label="OrbitPass home">
            <Wordmark />
          </Link>
        </div>
        <Suspense fallback={<span className="hidden md:block" />}>
          <TopNav />
        </Suspense>
        <div className="flex items-center justify-end gap-2 sm:gap-3">
          <HeaderAccount />
          <Link href="/dashboard/events/new" className="btn btn-brand hidden !min-h-[40px] !px-3.5 !text-[13px] lg:inline-flex">
            Create event <span aria-hidden>→</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
