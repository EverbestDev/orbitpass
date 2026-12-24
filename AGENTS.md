# OrbitPass: notes for coding agents

Event ticketing on Stellar (testnet): a Soroban contract in `contracts/orbitpass` and a Next.js app in `web`. Fans and organisers sign in with passkeys (Smart Account Kit); a server route sponsors every fee.

## How to run

Live demo: https://orbitpass-jade.vercel.app

Web app (Node 22.12+, pnpm):
```bash
cd web
pnpm install
pnpm setup-testnet   # funds a new testnet sponsor account and writes .env.local
pnpm dev             # http://localhost:3000
```
The app uses the already-deployed contract `CDDMQI4I37T5ZMGGR7OFI5K47EECCWXEG2TM2NNQM4XYDWDYFQPD52RO`, so nothing else needs deploying. Passkey sign-in needs a real authenticator (Face ID, fingerprint, Windows Hello), so a headless browser can load pages but can't complete sign-in.

Contract (Rust with `wasm32v1-none`, Stellar CLI 30), from the repo root:
```bash
cargo test               # 19 tests
stellar contract build
```

## Checks CI runs
- `cargo test` and `stellar contract build`
- In `web`: `pnpm install --frozen-lockfile`, `pnpm exec next typegen`, `pnpm exec tsc --noEmit`, `pnpm exec eslint src`

## Layout
- `contracts/orbitpass/src/lib.rs`: contract (events, purchase, check-in, live-QR verification, capped resale, upgrade)
- `contracts/orbitpass/src/test.rs`: contract tests
- `web/src/app/api/relay`: fee-sponsoring relayer; only accepts calls to the OrbitPass contract
- `web/src/app/api/faucet`: test USDC for new accounts (testnet only)
- `web/src/app/api/indexer`: passkey wallet lookup; proxies Mercury and falls back to chain data when it is down
- `web/src/app/dashboard`: organiser area (overview, events, scanner, activity)
- `web/src/app/(fan)`: fan area (discover, my tickets, account)
- `web/src/lib/orbitpass.ts`: typed contract client and error messages
- `web/src/lib/gate-key.ts`: device key that signs the live QR

## Known limits
See "Status" and "Known limits" in `README.md`: testnet only, one sponsor account submitting one transaction at a time, naira shown at a public FX rate while payment settles in USDC.
