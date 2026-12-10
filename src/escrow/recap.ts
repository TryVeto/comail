import { files, sampleMail, type SampleMail } from "./samples";

const subjects = [
  ["Signed amendment", /\b(?:signed|executed)\s+amendment/i],
  ["HOA demand", /\bHOA\s+demand/i],
  ["Payoff demand", /\bpayoff\s+(?:demand|statement)/i],
  ["Insurance binder", /\binsurance\s+binder/i],
  ["Deposit receipt", /\b(?:deposit|earnest money)\s+receipt/i],
  ["Signing availability", /\b(?:signing availability|notary times)/i],
] as const;

const request = /\b(?:please|need(?:s|ed)?|await(?:ing)?|waiting on|outstanding|can you|could you)\b/i;
const completed = /\b(?:received|uploaded|attached|has arrived|now on file|no longer needed)\b/i;
const negated = /\b(?:not yet|haven't|have not|still waiting|not received)\b/i;
const commitment = /\b(?:I’ll|I'll|I will)\s+(?:follow up|send|provide|contact)\b/i;

export function originalBody(mail: SampleMail) {
  return mail.body.split(/\n(?:On .+ wrote:|[- ]*Original Message[- ]*)/i, 1)[0]
    .split("\n").filter((line) => !line.trimStart().startsWith(">")).join("\n");
}

// Match by explicit file number first, then address. An unknown number or
// conflicting address isn't a reason to reuse the last selected file.
export function matchFile(mail: SampleMail) {
  const text = `${mail.subject}\n${originalBody(mail)}`;
  const numbers = new Set(text.match(/\b\d{2}-\d{4}\b/g) ?? []);
  const normalized = text.toLowerCase().replace(/[.,]/g, "").replace(/\s+/g, " ");
  const addresses = files.filter((file) => normalized.includes(file.address.toLowerCase()));
  if (numbers.size === 0) return addresses.length === 1 ? addresses[0] : undefined;
  if (numbers.size > 1 || addresses.length > 1) return undefined;
  const file = files.find(({ id }) => numbers.has(id));
  return file && (!addresses.length || addresses[0].id === file.id) ? file : undefined;
}

export interface Evidence {
  mail: SampleMail;
  quote: string;
}

interface OpenItem {
  title: string;
  request: Evidence;
  owner?: { name: string; source: Evidence };
}

// Spec 4's request/closure rules, with separately sourced follow-up owners.
// A sender is not assigned work merely because they mentioned a request.
function extractOpenItems(messages: SampleMail[]) {
  const open = new Map<string, OpenItem>();
  for (const mail of messages) {
    for (const raw of originalBody(mail).split(/\n|(?<=[.!?])\s+/)) {
      const quote = raw.trim();
      for (const [title, pattern] of subjects) {
        if (!pattern.test(quote)) continue;
        const evidence = { mail, quote };
        const item = open.get(title);
        if (request.test(quote) || negated.test(quote)) {
          if (!item) open.set(title, { title, request: evidence });
        } else if (completed.test(quote)) {
          open.delete(title);
        }
        if (commitment.test(quote)) {
          open.set(title, {
            title, request: item?.request ?? evidence,
            owner: { name: mail.sender, source: evidence },
          });
        }
      }
    }
  }
  return [...open.values()];
}

export function recapFor(selection: SampleMail, mailbox = sampleMail) {
  const file = matchFile(selection);
  if (!file) return undefined;
  const messages = mailbox.filter((mail) => matchFile(mail)?.id === file.id)
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  const reviewed = messages.filter((mail) => !mail.needsReview);
  const mail = reviewed[reviewed.length - 1];
  // These fixtures have greeting, body, signature. Keep the exact body quote.
  const quote = mail && originalBody(mail).split(/\n\s*\n/)[1]?.trim();
  return {
    file,
    latest: mail && quote ? { mail, quote } : undefined,
    openItems: extractOpenItems(reviewed),
    reviewCount: messages.length - reviewed.length,
  };
}
