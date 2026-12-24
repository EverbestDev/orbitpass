import { Address, BASE_FEE, Keypair, Operation, rpc, scValToNative, TransactionBuilder, xdr } from "@stellar/stellar-sdk";
import { CONTRACT_ID, NETWORK_PASSPHRASE, RPC_URL } from "@/lib/config";
import { COVERS_ON, decodeCover, saveCover } from "@/lib/cover-store";

const server = new rpc.Server(RPC_URL);
let queue: Promise<unknown> = Promise.resolve();

const fail = (message: string, status = 400) => Response.json({ success: false, error: message }, { status });

type HostFunctionShape = {
  type: string;
  invokeContract?: { contractAddress: Parameters<typeof Address.fromScAddress>[0]; functionName: { toString(): string }; args: xdr.ScVal[] };
};

function isAllowed(func: xdr.HostFunction): boolean {
  const { type, invokeContract } = func as unknown as HostFunctionShape;
  if (type === "hostFunctionTypeCreateContractV2" || type === "hostFunctionTypeCreateContract") return true;
  if (type !== "hostFunctionTypeInvokeContract" || !invokeContract) return false;
  return Address.fromScAddress(invokeContract.contractAddress).toString() === CONTRACT_ID;
}

async function sponsorAndSend(func: xdr.HostFunction, auth: xdr.SorobanAuthorizationEntry[], sponsor: Keypair) {
  const account = await server.getAccount(sponsor.publicKey());
  const tx = new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: NETWORK_PASSPHRASE })
    .addOperation(Operation.invokeHostFunction({ func, auth }))
    .setTimeout(60)
    .build();

  const prepared = await server.prepareTransaction(tx);
  prepared.sign(sponsor);

  const sent = await server.sendTransaction(prepared);
  if (sent.status === "ERROR") throw new Error("Rejected by the network, try again");

  const final = await server.pollTransaction(sent.hash, { attempts: 30 });
  if (final.status !== rpc.Api.GetTransactionStatus.SUCCESS) throw new Error(`Transaction ${final.status.toLowerCase()}`);
  return { hash: sent.hash, returnValue: final.returnValue };
}

// The contract only accepts these calls with the organiser's signature, so success proves who sent the picture.
function coveredEvent(func: xdr.HostFunction, returnValue?: xdr.ScVal): number | null {
  const call = (func as unknown as HostFunctionShape).invokeContract;
  const name = call?.functionName.toString();
  if (name === "create_event" && returnValue) return Number(scValToNative(returnValue));
  if (name === "update_event" && call) return Number(scValToNative(call.args[1]));
  return null;
}

export async function POST(request: Request) {
  const secret = process.env.TREASURY_SECRET;
  if (!secret) return fail("Fee sponsor isn't configured", 503);

  const body = (await request.json().catch(() => null)) as { func?: string; auth?: string[]; cover?: string } | null;
  if (!body?.func || !Array.isArray(body.auth)) return fail("Expected { func, auth }");

  let func: xdr.HostFunction;
  let auth: xdr.SorobanAuthorizationEntry[];
  try {
    func = xdr.HostFunction.fromXDR(body.func, "base64");
    auth = body.auth.map((a) => xdr.SorobanAuthorizationEntry.fromXDR(a, "base64"));
  } catch {
    return fail("Malformed transaction data");
  }
  if (!isAllowed(func)) return fail("OrbitPass only sponsors wallet creation and OrbitPass calls", 403);

  const sponsor = Keypair.fromSecret(secret);
  const run = queue.then(() => sponsorAndSend(func, auth, sponsor));
  queue = run.catch(() => undefined);

  try {
    const { hash, returnValue } = await run;
    const cover = COVERS_ON ? decodeCover(body.cover) : null;
    const eventId = cover && coveredEvent(func, returnValue);
    if (cover && eventId) await saveCover(eventId, cover).catch((err) => console.error("Cover not saved", err));
    return Response.json({ success: true, data: { hash, status: "confirmed" } });
  } catch (err) {
    return fail(err instanceof Error ? err.message : "Submission failed", 502);
  }
}
