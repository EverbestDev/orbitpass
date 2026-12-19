// Creates a funded testnet sponsor account and writes .env.local. Usage: pnpm setup-testnet [--force] [--out file]
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { Asset, BASE_FEE, Horizon, Keypair, Networks, Operation, TransactionBuilder } from "@stellar/stellar-sdk";

const HORIZON = "https://horizon-testnet.stellar.org";
const USDC = new Asset("USDC", "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5");
const XLM_TO_SWAP = "2000";

const args = process.argv.slice(2);
const force = args.includes("--force");
const out = args.includes("--out") ? args[args.indexOf("--out") + 1] : ".env.local";

if (!force && existsSync(out) && /^TREASURY_SECRET=S\w+/m.test(readFileSync(out, "utf8"))) {
  console.log(`${out} already has a TREASURY_SECRET. Nothing to do (use --force to replace it).`);
  process.exit(0);
}

const server = new Horizon.Server(HORIZON);
const kp = Keypair.random();
const step = (msg) => console.log(`• ${msg}`);

async function submit(ops) {
  const account = await server.loadAccount(kp.publicKey());
  const builder = new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: Networks.TESTNET });
  ops.forEach((op) => builder.addOperation(op));
  const tx = builder.setTimeout(60).build();
  tx.sign(kp);
  return server.submitTransaction(tx);
}

step(`Creating sponsor account ${kp.publicKey()} with Friendbot`);
const res = await fetch(`https://friendbot.stellar.org?addr=${kp.publicKey()}`);
if (!res.ok) throw new Error(`Friendbot failed: ${res.status} ${await res.text()}`);

step("Adding a USDC trustline");
await submit([Operation.changeTrust({ asset: USDC })]);

step(`Swapping ${XLM_TO_SWAP} test XLM for test USDC on the testnet DEX`);
const paths = await server.strictSendPaths(Asset.native(), XLM_TO_SWAP, [USDC]).call();
if (!paths.records.length) throw new Error("No XLM to USDC path on the testnet DEX right now. Try again in a few minutes.");
const best = paths.records[0];
await submit([
  Operation.pathPaymentStrictSend({
    sendAsset: Asset.native(),
    sendAmount: XLM_TO_SWAP,
    destination: kp.publicKey(),
    destAsset: USDC,
    destMin: "1",
    path: best.path.map((p) => (p.asset_type === "native" ? Asset.native() : new Asset(p.asset_code, p.asset_issuer))),
  }),
]);

const account = await server.loadAccount(kp.publicKey());
const usdc = account.balances.find((b) => b.asset_code === "USDC")?.balance ?? "0";
const xlm = account.balances.find((b) => b.asset_type === "native")?.balance ?? "0";

const template = readFileSync(".env.example", "utf8");
writeFileSync(out, template.replace(/^TREASURY_SECRET=.*$/m, `TREASURY_SECRET=${kp.secret()}`));

step(`Wrote ${out} (sponsor holds ${Number(usdc).toFixed(2)} USDC and ${Number(xlm).toFixed(0)} XLM)`);
console.log("\nDone. Start the app with: pnpm dev");
