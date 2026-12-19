# OrbitPass 🎟️

**Buy a concert ticket with your fingerprint. No crypto wallet, no seed phrase, no fees, and no touts.**

OrbitPass is event ticketing on Stellar. Fans pay in USDC with a passkey (fingerprint or Face ID), the organiser covers the network fees, tickets are checked in on-chain, and resale is **capped at face value by the smart contract**.

> Built for **Stellar Hacks: Full Orbit** (Dec 2026). Runs on **Stellar testnet**.

<!-- TODO: hero screenshot or GIF of the purchase flow -->

---

## The problem
Event organisers in Nigeria lose sales to failed card payments, FX costs and chargebacks. Fans get scammed with fake tickets, and touts resell at 3–5x face value. Fans abroad often can't pay at all. Crypto could fix the payments, but most fans will never install a wallet or write down a seed phrase.

## Who it's for
- **Organisers** of concerts, tech meetups and campus events who share ticket links on WhatsApp and X
- **Fans**, including those abroad, who want to pay quickly and get a ticket that can't be faked

## How it works
1. The organiser creates an event (name, price in USDC, capacity, date) and shares the link.
2. A fan taps **Buy with fingerprint**. A passkey smart account is created, USDC is paid, and the ticket is recorded on-chain. The organiser pays the fee through OpenZeppelin Channels, so the fan needs **no XLM**.
3. The fan gets a QR ticket.
4. At the gate, the organiser scans it and the contract marks it **Used**, so it can't be used twice.
5. If a fan can't attend, they can resell the ticket, **but never above face value**. The contract rejects it with `AboveFaceValue`.

## What's new on Stellar here
| Stellar 2026 feature | How OrbitPass uses it |
|---|---|
| Smart accounts and passkeys (Smart Account Kit, Protocol 27 delegated auth) | Fans sign up with a fingerprint, with no seed phrase |
| Sponsored fees (OpenZeppelin Relayer, Stellar Channels) | Fans never need XLM |
| USDC through the Stellar Asset Contract | Stable pricing and instant settlement to the organiser |
| Soroban contract | Ticket ownership, check-in and the resale cap, all verifiable on-chain |

## On-chain proof (testnet)
<!-- TODO: fill in with your own transactions after deploying -->
| Item | Value |
|---|---|
| OrbitPass contract ID | `C...` |
| Event created | tx `...` |
| Ticket bought with a passkey (fee sponsored) | tx `...` |
| Check-in | tx `...` |
| Resale at face value | tx `...` |

## Live demo
<!-- TODO -->
- App: https://...
- Video (under 2 min): https://...

---

## How to run

### Prerequisites
- Node 22.12 or later, pnpm
- Rust with the `wasm32v1-none` target, and Stellar CLI 30.0.1 (only needed to rebuild or redeploy the contract)
- A free Channels testnet API key: https://channels.openzeppelin.com/testnet/gen

### Web app
```bash
git clone https://github.com/EverbestDev/orbitpass && cd orbitpass/web
cp .env.example .env.local
pnpm install
pnpm dev
```

### Contract
```bash
cargo test
stellar contract build
```

### Deploy your own copy (optional)
```bash
stellar keys generate organizer --network testnet --fund
stellar contract deploy --wasm target/wasm32v1-none/release/orbitpass.wasm \
  --source organizer --network testnet -- --usdc <USDC_CONTRACT_ID>
```

### Environment variables (`web/.env.local`)
| Name | Where it's used | Example |
|---|---|---|
| `NEXT_PUBLIC_RPC_URL` | browser | `https://soroban-testnet.stellar.org` |
| `NEXT_PUBLIC_NETWORK_PASSPHRASE` | browser | `Test SDF Network ; September 2015` |
| `NEXT_PUBLIC_ORBITPASS_CONTRACT_ID` | browser | `C...` |
| `NEXT_PUBLIC_USDC_CONTRACT_ID` | browser | `C...` |
| `CHANNELS_API_KEY` | **server only** | from the Channels key generator |

No secrets are committed. `.env.example` contains placeholders only.

---

## Project structure
```
contracts/orbitpass/   Soroban contract (Rust) and tests
web/                   Next.js app (event page, ticket, dashboard, scanner)
```

## Contract API
| Function | Signer | Purpose |
|---|---|---|
| `create_event(organizer, name, price, capacity, starts_at)` | organizer | Create an event and return its id |
| `buy(buyer, event_id)` | buyer | Pay USDC to the organiser and receive a ticket |
| `check_in(organizer, ticket_id)` | organizer | Mark a ticket as used at the gate |
| `list_resale(owner, ticket_id, ask)` | owner | List for resale; `ask` must be at or below face value |
| `cancel_resale(owner, ticket_id)` | owner | Remove a resale listing |
| `buy_resale(buyer, ticket_id)` | buyer | Pay the seller and take ownership |
| `get_event`, `get_ticket`, `event_count`, `ticket_count` | none | Reads |

## Status
<!-- Update before submitting. Anything judges can't confirm counts as not done. -->
| Feature | Status |
|---|---|
| Contract: events, purchase, check-in, capped resale, 10 tests | ✅ |
| Web: event page, purchase, QR ticket, scanner | 🚧 |
| Passkey purchase with sponsored fees | 🚧 |

## Security notes
- **Testnet only.** The smart-account kits haven't completed a public audit yet.
- The Channels API key stays on the server.

## Roadmap
- A rotating QR code signed by the fan's passkey, against screenshot fraud
- Card and naira on-ramps; Circle CCTP so fans abroad can pay from any chain
- Mainnet pilot with a Lagos or Ijebu Ode event organiser

## Built by
**Usamah Abidemi** (EverbestDev), full-stack developer, Ijebu Ode, Nigeria
[Portfolio](https://everbestdev.vercel.app) · [X @EverbestDev](https://x.com/EverbestDev) · [GitHub](https://github.com/EverbestDev)

## License
MIT
