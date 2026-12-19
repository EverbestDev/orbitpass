import { CONTRACT_ID, explorerContract } from "@/lib/config";

export function SiteFooter() {
  return (
    <footer className="band !py-8 border-t border-line text-sm text-muted">
      <div className="wrap flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <p>
          <span className="font-display text-base tracking-wide text-ink">ORBITPASS</span> · Built on
          Stellar testnet for Stellar Hacks: Full Orbit
        </p>
        <a href={explorerContract(CONTRACT_ID)} className="underline underline-offset-4 hover:text-ink">
          View the contract on-chain
        </a>
      </div>
    </footer>
  );
}
