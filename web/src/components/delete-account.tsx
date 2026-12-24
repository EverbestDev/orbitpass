"use client";

import { useRef, useState } from "react";
import { errorMessage } from "@/lib/errors";
import { listEvents, listTickets, TicketStatus } from "@/lib/orbitpass";
import { useAccount } from "./account-provider";

type Check = { blocked: string | null; tickets: number };

async function checkAccount(address: string): Promise<Check> {
  const [events, tickets] = await Promise.all([listEvents(), listTickets()]);
  const now = Date.now() / 1000;
  const upcoming = new Map(events.filter((e) => Number(e.event.starts_at) > now).map((e) => [e.id, e.event]));
  const mine = [...upcoming.values()].filter((e) => e.organizer === address);
  const usable = tickets.filter((t) => t.ticket.owner === address && t.ticket.status === TicketStatus.Valid && upcoming.has(t.ticket.event_id));

  const sold = mine.find((e) => e.sold > 0);
  const open = mine.find((e) => e.active);
  const blocked = sold
    ? `People have tickets for ${sold.name}, and only this account can check them in. You can delete it after the event.`
    : open
      ? `${open.name} is still on sale. Pause its sales first, then come back.`
      : null;
  return { blocked, tickets: usable.length };
}

export function DeleteAccount() {
  const { address, deleteAccount } = useAccount();
  const dialog = useRef<HTMLDialogElement>(null);
  const [check, setCheck] = useState<Check | null>(null);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const close = () => dialog.current?.close();

  if (!address) return null;

  async function open() {
    setCheck(null);
    setTyped("");
    setError("");
    dialog.current?.showModal();
    try {
      setCheck(await checkAccount(address!));
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function confirm(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await deleteAccount();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
      <div>
        <p className="font-semibold">Delete account</p>
        <p className="text-sm text-muted">Remove this pass and lose access to its tickets, events and balance.</p>
      </div>
      <button type="button" className="btn btn-ghost text-bad hover:!border-bad" onClick={open}>
        Delete account
      </button>

      <dialog
        ref={dialog}
        aria-label="Delete account"
        className="m-auto w-[min(92vw,440px)] rounded-[24px] bg-bg p-6 text-start text-ink shadow-2xl backdrop:bg-ink/60"
        onClick={(e) => e.target === e.currentTarget && close()}
      >
        <p className="font-display text-2xl">{check?.blocked ? "You can't delete this yet" : "Delete this account?"}</p>

        {!check && !error && <div className="shimmer mt-4 h-28 rounded-2xl" />}

        {check?.blocked && <p className="mt-2 text-sm text-muted">{check.blocked}</p>}

        {check && !check.blocked && (
          <form id="delete-account" onSubmit={confirm} className="mt-2 flex flex-col gap-3 text-sm">
            <p className="text-muted">You&apos;ll lose access to your tickets, events and balance. We can&apos;t bring them back.</p>
            {check.tickets > 0 && (
              <p className="rounded-xl bg-bad/10 px-3 py-2 font-semibold text-bad">
                You still have {check.tickets === 1 ? "a ticket" : `${check.tickets} tickets`} for upcoming events.
              </p>
            )}
            <p className="text-muted">
              Past sales and tickets stay on the public Stellar record, without your name. If your phone still lists the OrbitPass passkey
              afterwards, delete it in your password settings.
            </p>
            <label htmlFor="delete-word" className="font-semibold">
              Type DELETE to confirm
            </label>
            <input id="delete-word" className="field" autoComplete="off" autoCapitalize="characters" value={typed} onChange={(e) => setTyped(e.target.value)} />
          </form>
        )}

        {error && <p className="mt-3 rounded-xl bg-bad/10 px-3 py-2 text-sm font-semibold text-bad">{error}</p>}

        <div className={`mt-5 grid gap-3 ${check && !check.blocked ? "grid-cols-2" : ""}`}>
          <button type="button" className="btn btn-ghost" onClick={close}>
            {check && !check.blocked ? "Keep account" : "Close"}
          </button>
          {check && !check.blocked && (
            <button form="delete-account" className="btn bg-bad text-white" disabled={busy || typed.trim().toUpperCase() !== "DELETE"}>
              {busy ? "Deleting…" : "Delete account"}
            </button>
          )}
        </div>
      </dialog>
    </div>
  );
}
