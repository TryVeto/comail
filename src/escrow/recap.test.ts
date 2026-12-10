import { describe, expect, it } from "vitest";
import { matchFile, recapFor } from "./recap";
import { sampleMail } from "./samples";

function sample(id: string) {
  return sampleMail.find((mail) => mail.id === id)!;
}

describe("fictional escrow file recap", () => {
  it("keeps the selected file, quoted requests, and owner evidence scoped together", () => {
    const oakridge = recapFor(sample("oak-05"))!;
    const balboa = recapFor(sample("bal-05"))!;
    expect(oakridge.file.id).toBe("26-4821");
    expect(oakridge.openItems.map(({ title, request }) => [title, request.mail.id])).toEqual([
      ["Signed amendment", "oak-01"],
      ["HOA demand", "oak-04"],
    ]);
    expect(oakridge.openItems.every(({ owner }) => owner === undefined)).toBe(true);
    expect(balboa.file.id).toBe("26-4838");
    expect(balboa.openItems.map(({ title }) => title)).toEqual(["Insurance binder"]);
    expect(balboa.openItems[0].owner).toMatchObject({
      name: "Hayden Brooks",
      source: { mail: { id: "bal-02" }, quote: "I’ll follow up on the insurance binder and keep you posted." },
    });
    for (const { latest, openItems } of [oakridge, balboa]) {
      for (const evidence of [latest!, ...openItems.map(({ request }) => request)]) {
        expect(evidence.mail.body).toContain(evidence.quote);
      }
    }
  });

  it("uses the most recent eligible update and excludes mail that needs review", () => {
    const oakridge = recapFor(sample("oak-06"))!;
    expect(oakridge.latest?.mail.id).toBe("oak-05");
    expect(oakridge.reviewCount).toBe(1);
    expect(recapFor(sample("bal-06"))?.latest?.mail.id).toBe("bal-05");
  });

  it("never resolves absent, quoted, or conflicting file evidence to a recap", () => {
    const unmatched = sample("unmatched-01");
    expect(recapFor(unmatched)).toBeUndefined();
    expect(matchFile({ ...unmatched, body: `${unmatched.body}\n> File 26-4821` })).toBeUndefined();
    expect(matchFile({ ...unmatched, subject: "26-4821 or 26-4838?" })).toBeUndefined();
    expect(matchFile({ ...unmatched, subject: "26-4821 · 1142 Balboa Blvd" })).toBeUndefined();
    expect(matchFile({ ...unmatched, subject: "26-0000 · 1142 Balboa Blvd" })).toBeUndefined();
    expect(matchFile(sample("bal-02"))?.id).toBe("26-4838");
  });
});
