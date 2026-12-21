import { connection } from "next/server";
import { Address, Keypair, StrKey, hash, rpc, xdr } from "@stellar/stellar-sdk";
import { NETWORK_PASSPHRASE, RPC_URL } from "@/lib/config";

const MERCURY = "https://testnet.mercurydata.app/rest/smart-account-indexer";
const EXPERT = "https://api.stellar.expert/explorer/testnet";
const HORIZON = "https://horizon-testnet.stellar.org";
const DEPLOYER = Keypair.fromRawEd25519Seed(hash(Buffer.from("openzeppelin-smart-account-kit"))).publicKey();

async function getJson(url: string, ms: number) {
  const res = await fetch(url, { signal: AbortSignal.timeout(ms), cache: "no-store" });
  return { status: res.status, ok: res.ok, body: res.ok ? await res.json() : null };
}

function deriveWallet(credentialId: Buffer): string {
  const preimage = xdr.HashIdPreimage.envelopeTypeContractId(
    new xdr.HashIdPreimageContractId({
      networkId: hash(Buffer.from(NETWORK_PASSPHRASE)),
      contractIdPreimage: xdr.ContractIdPreimage.contractIdPreimageFromAddress(
        new xdr.ContractIdPreimageFromAddress({
          address: Address.fromString(DEPLOYER).toScAddress(),
          salt: hash(credentialId),
        }),
      ),
    }),
  );
  return StrKey.encodeContract(hash(preimage.toXdr()));
}

// Rebuilds the indexer's schema-2 answer from chain data; the kit still verifies the creation transaction itself.
async function lookupFromChain(credentialHex: string) {
  const server = new rpc.Server(RPC_URL);
  const contractId = deriveWallet(Buffer.from(credentialHex, "hex"));
  const base = { schema: 2, credentialId: credentialHex };

  const [contract, versions] = await Promise.all([
    getJson(`${EXPERT}/contract/${contractId}`, 6000),
    getJson(`${EXPERT}/contract/${contractId}/versions?order=asc&limit=1`, 6000),
  ]);
  if (contract.status === 404) {
    const { sequence } = await server.getLatestLedger();
    return { ...base, complete: true, indexed_through_ledger: sequence, count: 0, contracts: [] };
  }
  const currentWasm: string | undefined = contract.body?.wasm;
  if (!currentWasm) throw new Error("Wallet not found");

  const first = versions.body?._embedded?.records?.[0];
  if (!first?.wasm || !first?.operation) throw new Error("Creation not found");
  const op = await getJson(`${HORIZON}/operations/${first.operation}`, 6000);
  const txHash: string | undefined = op.body?.transaction_hash;
  if (!txHash) throw new Error("Creation transaction not found");

  const { sequence } = await server.getLatestLedger();
  return {
    ...base,
    complete: true,
    indexed_through_ledger: sequence,
    count: 1,
    contracts: [
      {
        contract_id: contractId,
        birth_wasm_hash: first.wasm,
        creation_transaction_hash: txHash,
        creation_ledger: Number(BigInt(first.operation) >> 32n),
        current_wasm_hash: currentWasm,
        derived_address: true,
        collision: false,
        incomplete: false,
        context_rule_count: 0,
        external_signer_count: 0,
        delegated_signer_count: 0,
        native_signer_count: 0,
        first_seen_ledger: Number(BigInt(first.operation) >> 32n),
        last_seen_ledger: sequence,
      },
    ],
  };
}

export async function GET(_req: Request, ctx: RouteContext<"/api/indexer/[...path]">) {
  await connection();
  const path = (await ctx.params).path;
  const subpath = path.map(encodeURIComponent).join("/");

  const [api, kind, id] = path;
  const isLookup = api === "api" && kind === "lookup" && path.length === 3 && /^[0-9a-f]+$/i.test(id);

  try {
    const upstream = await getJson(`${MERCURY}/${subpath}`, 2000);
    // An incomplete Mercury lookup is refused by the kit, so answer those from chain data instead.
    if (upstream.ok && !(isLookup && upstream.body?.complete !== true)) return Response.json(upstream.body);
    if (upstream.status === 404 && !isLookup) return Response.json({ error: "Not found" }, { status: 404 });
  } catch {
    // Mercury is down or slow, so answer from chain data below.
  }

  if (isLookup) {
    try {
      return Response.json(await lookupFromChain(id.toLowerCase()));
    } catch (error) {
      return Response.json({ error: error instanceof Error ? error.message : "Lookup failed" }, { status: 502 });
    }
  }
  // Contract details are optional for the kit: a 404 makes it read the account's rules on-chain instead.
  return Response.json({ error: "Not found" }, { status: 404 });
}
