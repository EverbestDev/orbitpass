"use client";

import Link from "next/link";
import { useAccount } from "./account-provider";
import { SignOutButton } from "./sign-out-button";

export function HeaderAccount() {
  const { status } = useAccount();
  const style = "btn btn-ghost !min-h-[44px] !px-4 text-sm";

  if (status === "ready") return <SignOutButton className={style} />;

  return (
    <Link href="/signin" className={`${style} ${status === "loading" ? "invisible" : ""}`}>
      Sign in
    </Link>
  );
}
