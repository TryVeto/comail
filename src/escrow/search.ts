import { matchFile, originalBody } from "./recap";
import type { SampleMail } from "./samples";

function normalize(text: string) {
  return text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, " ").trim();
}

export function indexSampleMail(messages: readonly SampleMail[]) {
  return messages.map((mail) => {
    const file = matchFile(mail);
    return {
      mail,
      text: normalize([mail.sender, mail.subject, originalBody(mail), file?.id, file?.address, file?.city].join(" ")),
    };
  });
}

export function searchSampleMail(index: ReturnType<typeof indexSampleMail>, query: string) {
  const terms = normalize(query).split(" ").filter(Boolean);
  return index.filter(({ text }) => terms.every((term) => text.includes(term))).map(({ mail }) => mail);
}
