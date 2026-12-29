# OrbitPass

**Event tickets a screenshot can't fake. Fans buy with Face ID: no wallet app, no seed phrase, no network fees, and no touts.**

OrbitPass is event ticketing on Stellar built for how events actually sell in Nigeria: a link shared on WhatsApp, a price in naira, and fans who will never install a crypto wallet. Fans pay in USDC with a passkey, OrbitPass sponsors the network fee, tickets live on-chain in the fan's own smart account, and resale is **capped at face value by the contract**.

**Live demo: [orbitpass-jade.vercel.app](https://orbitpass-jade.vercel.app)** · try an event: [orbitpass-jade.vercel.app/e/1](https://orbitpass-jade.vercel.app/e/1) · **[watch the 2-minute demo](https://youtu.be/QRwH0tVH6xo)**

> Built for **Stellar Hacks: Full Orbit** (Dec 2026). Runs on **Stellar testnet**.

<p>
  <img src="docs/screenshots/00-home-laptop.jpg" width="820" alt="Home page with a gate demo: scan a live ticket or a screenshot of it">
</p>
<p>
  <img src="docs/screenshots/03-event-checkout.jpg" width="200" alt="Event page with Face ID checkout">
  <img src="docs/screenshots/04-ticket.jpg" width="200" alt="Ticket with a live QR">
  <img src="docs/screenshots/08-scanner.jpg" width="200" alt="Gate scanner letting a fan in">
</p>

---

## The problem
Organisers in Nigeria lose sales to failed card payments, FX costs and chargebacks. Fans get scammed with fake tickets, and touts resell at several times face value. Fans abroad often can't pay at all. Crypto could fix the payments, but most fans will not install a wallet, write down a seed phrase or buy gas.

## What OrbitPass does
| For fans | For organisers |
|---|---|
| Sign up and pay with **Face ID or fingerprint** (passkey smart account) | Create an event in a minute, priced in **₦ or USDC** |
| **No fees**: OrbitPass sponsors every transaction | Share a link that previews as a **ticket card on WhatsApp** |
| Ticket is **owned on-chain**; recover it any time from **My tickets** | Get paid in USDC **the moment** a ticket sells |
| Resell if plans change, **never above face value** | Pause or resume sales, edit details, watch a **live activity feed** |
| **Live QR** that refreshes every 10 seconds, so screenshots are useless | **Scan tickets** with the phone camera; the contract verifies each code |

## How it works
```
Fan's phone (passkey) ──signs──▶ OrbitPass /api/relay ──pays fee, submits──▶ Stellar testnet
                                     │ only sponsors wallet creation           │
                                     │ and calls to the OrbitPass contract     ▼
                                                                    OrbitPass contract (Soroban)
                                                                    ├─ events, tickets, check-in
                                                                    ├─ resale capped at face value
                                                                    └─ USDC via the Stellar Asset Contract
```
1. The fan taps **Get ticket** and confirms with Face ID. The [Smart Account Kit](https://github.com/stellar/smart-account-kit) creates an OpenZeppelin smart account secured by their passkey.
2. The signed call goes to OrbitPass's own relay route, which wraps it in a transaction paid by a sponsor account and submits it. The relay refuses anything except wallet creation and OrbitPass calls.
3. The contract moves USDC from the fan to the organiser and records the ticket under the fan's account.
4. **Screenshot-proof QR.** With one Face ID tap, the fan's phone registers a device key on-chain (`set_gate_key`). The private half never leaves the phone. The ticket QR then changes every 10 seconds, each code signed with that key and a timestamp.
5. At the gate, `check_in_signed` verifies the Ed25519 signature **inside the contract** and rejects codes older than 60 seconds or signed by any other device, then marks the ticket **Used**. A screenshot shared with a friend or a tout stops working within a minute.
6. Reselling a ticket clears the seller's device key, so only the new owner's phone can produce codes.
7. Resale listings above face value fail on-chain with `AboveFaceValue`.

## Stellar features used
| Feature | Where |
|---|---|
| Smart accounts + passkeys (Smart Account Kit, Protocol 27 delegated auth) | Fan and organiser sign-in, every signature |
| Fee sponsorship (self-hosted relay, sponsor pays) | `web/src/app/api/relay/route.ts` |
| USDC through the Stellar Asset Contract | Ticket payments and resale payouts |
| Soroban contract with typed errors and events | `contracts/orbitpass` |
| Contract events read over RPC `getEvents` | Live activity feed on the dashboard |
| Ed25519 verification in Soroban (`env.crypto().ed25519_verify`) | Live QR codes checked on-chain at the gate |
| Contract upgrade (`update_current_contract`) | Admin-only `upgrade`; the live QR feature shipped this way with all events and tickets kept |

## On-chain proof (testnet)
A full run on the live app with a real phone and laptop, 29 December 2026. Every fee was paid by the sponsor account.

| Step | Transaction |
|---|---|
| OrbitPass contract | [`CBLYBUF2SYADZHJRLQ27WHXMS2QIWQVZQAIVVW5VBTIXCP4ZANO3PERO`](https://stellar.expert/explorer/testnet/contract/CBLYBUF2SYADZHJRLQ27WHXMS2QIWQVZQAIVVW5VBTIXCP4ZANO3PERO) |
| Organiser creates an event with a passkey | [`6ce6f6…0a431`](https://stellar.expert/explorer/testnet/tx/6ce6f6e905dd0fdfbc9755a1d82b59344780a1c0875bb379d2763f275a40a431) |
| Fan buys a ticket on a phone with Face ID, organiser paid in USDC | [`89b4cd…66541`](https://stellar.expert/explorer/testnet/tx/89b4cd9deeacd144aec11ac74fce57258116f96efc66f974b034d44d8b166541) |
| Fan turns on live QR (`set_gate_key`) | [`d0bc8f…db7fd`](https://stellar.expert/explorer/testnet/tx/d0bc8f64d00be77c339a973211b4b6a5cc234098dde68cf0be5d3f88741db7fd) |
| Gate scans the live QR, signature checked by the contract (`check_in_signed`) | [`f14546…83b1d`](https://stellar.expert/explorer/testnet/tx/f14546db8cae70d12e7eeb4b65da6c22b02440267eefba582c345f4f27b83b1d) |

These ran on the [earlier deployment](https://stellar.expert/explorer/testnet/contract/CDDMQI4I37T5ZMGGR7OFI5K47EECCWXEG2TM2NNQM4XYDWDYFQPD52RO), which has the same purchase, resale and check-in rules:

| Item | Link |
|---|---|
| Event created | [`956994…effaa`](https://stellar.expert/explorer/testnet/tx/956994647395d081794079c27783934e9263d34fdd7a5d3adad221762eaeffaa) |
| Event created from a passkey smart account, fee paid by the sponsor | [`80ac79…777e4`](https://stellar.expert/explorer/testnet/tx/80ac798e22d27ae202e32a03c9dd7b7d4025d67826e88079f1c472d1515777e4) |
| Ticket bought in USDC, organiser paid | [`8c3c6f…696e0`](https://stellar.expert/explorer/testnet/tx/8c3c6fa23f7df7b554b5adf487b51efd37a9aa23725c0f061a7e72f29b4696e0) |
| Ticket bought on a phone with Face ID, organiser paid, fee paid by the sponsor | [`512e5f…b2138`](https://stellar.expert/explorer/testnet/tx/512e5f0bf5055ddd0d0048db581054c43d857e630ca20723250853c04e0b2138) |
| Resale listed at $20 (face value $25) | [`55324b…cdaaf`](https://stellar.expert/explorer/testnet/tx/55324b8f29e4599ff504d0dfe3c5b101180a519aed581ed12cf30abaee1cdaaf) |
| Resale at $30 rejected | Simulation fails with `Error(Contract, #9)` (`AboveFaceValue`), see test `resale_above_face_value_is_rejected` |
| Contract upgraded in place (live QR added, state kept) | [`e33a0f…5bb08`](https://stellar.expert/explorer/testnet/tx/e33a0fd7006888a7559d90285249026818eae02141520fd373326115cfc5bb08) |

## How OrbitPass compares
Ticketing on Stellar has been explored before, for example [StellarTickets](https://github.com/StellarTickets/blockchain), [StellarSeat](https://github.com/Stellar-Soroban/stellar-seat) and the [Entry•X](https://dev.to/josectoscano/entryx-decentralized-ticketing-platform-3ak1) challenge winner, and Fewticket brings USDC ticket payments to Nigerian events. Those projects ask fans to connect a wallet such as Freighter. OrbitPass's difference is that a fan never sees a wallet: **passkey sign-in, sponsored fees, naira-first prices and WhatsApp-ready links**, while ownership, check-in and the resale cap stay enforced on-chain.

---

## How to run

**Fastest: use the live demo at [orbitpass-jade.vercel.app](https://orbitpass-jade.vercel.app)** (Stellar testnet). Passkeys need a phone or laptop with Face ID, fingerprint or a PIN (Windows Hello, Touch ID). Inside WhatsApp's in-app browser they don't work; open the link in Chrome or Safari.

### Run the web app yourself
Needs Node 22.12+ and pnpm. No Stellar CLI or Rust needed.
```bash
git clone https://github.com/EverbestDev/orbitpass && cd orbitpass/web
pnpm install
pnpm setup-testnet   # creates a funded testnet sponsor account and writes .env.local
pnpm dev             # http://localhost:3000
```
`pnpm setup-testnet` makes a fresh testnet account with Friendbot, adds a USDC trustline, swaps 2,000 test XLM for test USDC on the testnet DEX, and writes `.env.local` from `.env.example` with that account as `TREASURY_SECRET`. The account pays every network fee and tops new fans up with test USDC. It never touches mainnet, and it won't overwrite an existing key unless you pass `--force`.

The app talks to the deployed contract by default, so there is nothing else to deploy. Passkeys need HTTPS or `localhost`; to try it on a phone, expose port 3000 over HTTPS (for example `cloudflared tunnel --url http://localhost:3000`) and set `NEXT_PUBLIC_SITE_URL` to that address.

### Try the full flow
1. **Organiser:** open `/dashboard`, create a pass, then create an event (price in naira or USDC).
2. **Fan** (another browser profile or device): open the event link, create a pass, tap **Get ticket**. Test USDC is added automatically.
3. **Live QR:** on the ticket, tap **Turn on live QR**. The code refreshes every 10 seconds.
4. **Gate:** as the organiser, open **Scanner** and scan the fan's QR: "Let them in". Scan again: "Already used".
5. **Resale:** on the ticket, list it above face value (refused by the contract), then at face value.

### Contract (optional)
Needs Rust with the `wasm32v1-none` target and Stellar CLI 30. Run from the repo root:
```bash
cargo test                      # 19 tests
stellar contract build
stellar contract deploy --wasm target/wasm32v1-none/release/orbitpass.wasm \
  --source admin --network testnet -- --admin admin \
  --usdc CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA
```

### Environment variables (`web/.env.local`)
| Name | Used by | Notes |
|---|---|---|
| `NEXT_PUBLIC_RPC_URL` | browser + server | `https://soroban-testnet.stellar.org` |
| `NEXT_PUBLIC_NETWORK_PASSPHRASE` | browser + server | `Test SDF Network ; September 2015` |
| `NEXT_PUBLIC_ORBITPASS_CONTRACT_ID` | browser + server | defaults to the deployed contract |
| `NEXT_PUBLIC_USDC_CONTRACT_ID` | browser + server | Circle testnet USDC (SAC) |
| `NEXT_PUBLIC_SITE_URL` | server | absolute base for link previews |
| `TREASURY_SECRET` | **server only** | testnet fee sponsor; never commit, never use a mainnet key |

---

## Project structure
```
contracts/orbitpass/        Soroban contract and tests
web/src/app/                Next.js pages: landing, event, ticket, my tickets, sign-in, dashboard, scanner
web/src/app/api/relay/      Fee sponsor relay (allowlisted)
web/src/app/api/faucet/     Test USDC faucet (testnet only, rate limited)
web/src/app/api/rate/       USD to NGN rate for naira prices
web/src/lib/                Contract client, passkey kit setup, activity reader
```

## Contract API
| Function | Signer | Purpose |
|---|---|---|
| `create_event(organizer, name, venue, details, price, capacity, starts_at)` | organizer | Create an event, returns its id |
| `buy(buyer, event_id)` | buyer | Pay USDC to the organiser and receive a ticket |
| `check_in(organizer, ticket_id)` | organizer | Mark a ticket used (only for tickets without a live QR) |
| `set_gate_key(owner, ticket_id, key)` | owner | Register the phone's Ed25519 key for the live QR |
| `check_in_signed(organizer, ticket_id, issued_at, signature)` | organizer | Verify a live QR on-chain, then mark the ticket used |
| `set_sales_open(organizer, event_id, open)` | organizer | Pause or resume sales |
| `update_event(organizer, event_id, name, venue, details, capacity, starts_at)` | organizer | Edit details; price stays fixed, capacity can't drop below sold |
| `list_resale(owner, ticket_id, ask)` | owner | List for resale at or below face value |
| `cancel_resale(owner, ticket_id)` | owner | Remove a listing |
| `buy_resale(buyer, ticket_id)` | buyer | Pay the seller and take ownership |
| `upgrade(new_wasm_hash)` | admin | Upgrade code while keeping state |
| `get_event`, `get_ticket`, `event_count`, `ticket_count` | none | Reads |

## Status
| Feature | Status |
|---|---|
| Contract: events, purchase, check-in, capped resale, sales toggle, edits, upgrade, live QR; 19 tests | Working |
| Live, screenshot-proof QR verified on-chain | Working (tested with a real phone at a laptop scanner) |
| Face ID sign-up and purchase with sponsored fees | Working (tested on a phone) |
| Naira prices (live USD to NGN rate) | Working (display and organiser input; on-chain price is USDC) |
| WhatsApp link preview card | Working (generated per event) |
| My tickets recovery, organiser dashboard, live feed, gate scanner | Working |
| Test USDC | Faucet tops fans up automatically on testnet |

### Known limits
- Testnet only. The smart-account kit has not completed a public audit yet.
- Fees are sponsored by one OrbitPass account and submitted one at a time, which is enough for a demo but not for a large event.
- The naira rate comes from a public FX API and is shown for convenience; settlement is in USDC.
- Face ID doesn't work inside WhatsApp's in-app browser; OrbitPass detects it and asks the fan to open Chrome or Safari.

## Roadmap
- Offline gate mode: verify live QR signatures on the scanner and sync check-ins when the network returns
- Naira on-ramp through a Stellar anchor
- Pay from any chain with Circle CCTP
- Mainnet pilot with an event organiser in Lagos or Ijebu Ode

## Built by
**Usamah Abidemi** (EverbestDev), full-stack developer, Ijebu Ode, Nigeria
[Portfolio](https://everbestdev.vercel.app) · [X @EverbestDev](https://x.com/EverbestDev) · [GitHub](https://github.com/EverbestDev)

## License
MIT
