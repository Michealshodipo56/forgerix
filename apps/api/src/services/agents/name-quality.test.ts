import { describe, expect, it } from "vitest";

import { extractDomainStrings, polishCandidates } from "./name-quality";

const IDEA = "A voice-first assistant that runs the kitchen, not the owner's pocket.";

describe("name-quality", () => {
  it("reads domain strings and the prompt's domain objects", () => {
    expect(
      extractDomainStrings([
        "hearth.com",
        { domain: "Hearth.io", status: "unverified", price: null },
        { status: "available" },
      ]),
    ).toEqual(["hearth.com", "hearth.io"]);
  });

  it("drops idea concatenations and keeps coined brand names", () => {
    const result = polishCandidates(
      [
        {
          name: "voice-firstassistant",
          style: "Descriptive",
          rationale: "Glued the brief together.",
          domains: [
            "voice-firstassistant.io",
            "getvoice-firstassistant.com",
            "tryvoice-firstassistant.io",
          ],
        },
        {
          name: "Hearthline",
          style: "Compound",
          rationale: "A line through the home, heard by voice.",
          domains: [
            { domain: "hearthline.com", status: "unverified", price: null },
            { domain: "hearthline.io", status: "unverified", price: null },
          ],
        },
      ],
      IDEA,
    );

    expect(result.map((candidate) => candidate.name)).toEqual(["Hearthline"]);
    expect(result[0]?.domains).toEqual(["hearthline.com", "hearthline.io"]);
  });

  it("builds clean domains from a strong name when the model only returned mashes", () => {
    const result = polishCandidates(
      [
        {
          name: "Sotto",
          style: "Invented",
          rationale: "Quiet help at the counter.",
          domains: ["voice-firstassistant.dev", "getvoicefirstassistant.com"],
        },
      ],
      IDEA,
    );

    expect(result[0]?.domains).toEqual(["sotto.com", "sotto.co", "sotto.io", "sotto.app"]);
  });
});
