import { describe, expect, it } from "vitest";
import { sampleMail } from "./samples";
import { indexSampleMail, searchSampleMail } from "./search";

const index = indexSampleMail(sampleMail);
const ids = (query: string) => searchSampleMail(index, query).map(({ id }) => id);

describe("fictional mailbox search", () => {
  it("finds all and only the file's mail by number or property address", () => {
    const oakridge = ["oak-01", "oak-02", "oak-03", "oak-04", "oak-05", "oak-06"];
    expect(ids("26-4821")).toEqual(oakridge);
    expect(ids("4821 oakridge dr, COSTA MESA")).toEqual(oakridge);
    expect(ids("26 4838")).toEqual(["bal-01", "bal-02", "bal-03", "bal-04", "bal-05", "bal-06"]);
  });

  it("finds the sender or a person mentioned in the original message body", () => {
    expect(ids("Morgan Lane")).toEqual(["oak-01", "oak-05", "bal-01", "bal-05"]);
    expect(ids("Daniel Okafor")).toEqual(["oak-01"]);
    expect(ids("Remy West")).toEqual(["unmatched-01"]);
    expect(ids("26-4821 Morgan Lane")).toEqual(["oak-01", "oak-05"]);
    expect(ids("does not exist")).toEqual([]);
  });
});
