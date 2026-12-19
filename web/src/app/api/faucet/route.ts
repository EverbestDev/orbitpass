import { contract, Keypair, StrKey } from "@stellar/stellar-sdk";
import { NETWORK_PASSPHRASE, RPC_URL, USDC_ID } from "@/lib/config";

const GRANT = 100n * 10_000_000n;
const COOLDOWN_MS = 60 * 60 * 1000;
const lastGrant = new Map<string, number>();

interface Token {
  transfer(a: { from: string; to: string; amount: bigint }): Promise<contract.AssembledTransaction<null>>;
}

export async function POST(request: Request) {
  const secret = process.env.TREASURY_SECRET;
  if (!secret) return Response.json({ error: "Test USDC faucet isn't configured" }, { status: 503 });

  const { to } = (await request.json().catch(() => ({}))) as { to?: string };
  if (!to || !(StrKey.isValidContract(to) || StrKey.isValidEd25519PublicKey(to))) {
    return Response.json({ error: "Invalid address" }, { status: 400 });
  }

  const last = lastGrant.get(to) ?? 0;
  if (Date.now() - last < COOLDOWN_MS) {
    return Response.json({ error: "You already got test USDC this hour" }, { status: 429 });
  }

  const treasury = Keypair.fromSecret(secret);
  const token = await contract.Client.from<Token>({
    contractId: USDC_ID,
    rpcUrl: RPC_URL,
    networkPassphrase: NETWORK_PASSPHRASE,
    publicKey: treasury.publicKey(),
    signTransaction: contract.basicNodeSigner(treasury, NETWORK_PASSPHRASE).signTransaction,
  });

  try {
    const tx = await token.transfer({ from: treasury.publicKey(), to, amount: GRANT });
    const sent = await tx.signAndSend();
    lastGrant.set(to, Date.now());
    return Response.json({ hash: sent.sendTransactionResponse?.hash, amount: GRANT.toString() });
  } catch (err) {
    return Response.json({ error: err instanceof Error ? err.message : "Transfer failed" }, { status: 500 });
  }
}
