// Written for people, so it is shown word for word. Anything else goes through errorMessage.
export class UserError extends Error {}

const GENERIC = "Something went wrong on our side. Please try again.";

export const CONTRACT_ERRORS: Record<number, string> = {
  1: "We can't find this event.",
  2: "We can't find this ticket.",
  3: "This event is sold out.",
  4: "This event has already started.",
  5: "Ticket sales are paused for this event.",
  6: "Only the person who created this event can do that.",
  7: "Only the ticket's owner can do that.",
  8: "This ticket has already been used.",
  9: "You can't resell a ticket for more than its original price.",
  10: "This ticket is no longer for sale.",
  11: "Enter a price above zero.",
  12: "Capacity can't be lower than the tickets already sold.",
  13: "Ask the ticket holder to open the live QR on their phone.",
  14: "This QR is too old. Ask the ticket holder to show the live one on their phone.",
  15: "That text is too long. Shorten the venue or details.",
};

const RULES: [RegExp, string][] = [
  [/timed out or was not allowed|NotAllowedError|AbortError|\bcancell?ed\b|\baborted\b/i, "Face ID or fingerprint was cancelled or took too long. Please try again."],
  [/InvalidStateError|already registered|excludeCredentials/i, "This device already has a pass. Choose \"I've used OrbitPass before\"."],
  [/NotSupportedError|not support|webauthn is not|SecurityError|public-key/i, "This browser can't use Face ID or fingerprint. Open OrbitPass in Safari or Chrome."],
  [/no passkey|credential not found|no wallet|wallet.*not found|not connected|candidates|ownership|provenance/i, "We couldn't find your pass on this device. Try the phone or computer you created it on, or create a new pass."],
  [/balance is not sufficient|insufficient|resulting balance|BalanceError/i, "You don't have enough test dollars for this. Add some from your account page."],
  [/already got test USDC/i, "You've already had free test dollars this hour. Try again later."],
  [/failed to fetch|networkerror|network request|load failed|couldn't reach|ECONN|ENOTFOUND|fetch failed/i, "We couldn't connect. Check your internet and try again."],
  [/time.?out|timed out|try again later|TRY_AGAIN|429|too many/i, "This is taking longer than usual. Check whether it went through before you try again."],
  [/expired|signature|auth/i, "We couldn't confirm it was you. Please try again."],
];

export function errorMessage(err: unknown): string {
  if (err instanceof UserError) return err.message;
  const text = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
  console.error("OrbitPass error", err);

  const code = Number(text.match(/Error\(Contract, #(\d+)\)/)?.[1]);
  // The dollar token also uses code 10, for a balance that is too low.
  if (code === 10 && /balance/i.test(text)) return RULES[4][1];
  if (CONTRACT_ERRORS[code]) return CONTRACT_ERRORS[code];
  return RULES.find(([pattern]) => pattern.test(text))?.[1] ?? GENERIC;
}
