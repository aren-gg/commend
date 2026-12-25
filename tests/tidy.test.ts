import { describe, expect, it } from "vitest";
import { keepAsking, NO_REFEREE_FIELDS, ownWords, wasSaid } from "@/lib/helper";
import { looksLikeName, looksLikeText, tidyName, tidyPlace, tidyRole } from "@/lib/tidy";

describe("names", () => {
  it.each(["Ng", "Li Wei", "Nguyen Van An", "Krzysztof Szczepański", "Goldschmidt", "José Ángel", "Siân O’Neil", "Mary-Jane Smith", "J. R. Wertz", "Mohammed", "Flynn", "李伟", "Анна", "Henry III", "Wojciechowski", "Schwartz", "Bryn"])("accepts %s", (n) => expect(looksLikeName(n)).toBe(true));
  it.each(["asdfgh", "sdfkjhsd", "xzcvbn", "hjkl", "aaaa", "1234", "John123", "bcdfg", "@@@", "qwerty", "a"])("rejects %s", (n) => expect(looksLikeName(n)).toBe(false));
  it.each([["tess example", "Tess Example"], ["MARY-JANE O'NEIL", "Mary-Jane O'Neil"], ["  ruth   calloway ", "Ruth Calloway"], ["DeShawn de la Cruz", "DeShawn de la Cruz"], ["ian mcdonald", "Ian McDonald"], ["henry ford iii", "Henry Ford III"], ["élodie", "Élodie"]])("tidies %s", (from, to) => expect(tidyName(from)).toBe(to));
});

describe("other text", () => {
  it.each(["HTML/CSS developer", "SDR", "NHS", "Barista", "3M", "Software engineer II", "R&D lead", "BBC"])("accepts %s", (t) => expect(looksLikeText(t)).toBe(true));
  it.each(["asdfasdf", "sdfghj kjhgf", "!!!", "zzzzz", "fghfghfgh"])("rejects %s", (t) => expect(looksLikeText(t)).toBe(false));
  it("tidies places and roles", () => {
    expect(tidyPlace("house of the rising sun")).toBe("House of the Rising Sun");
    expect(tidyPlace("iPlace")).toBe("iPlace");
    expect(tidyRole("junior developer")).toBe("Junior developer");
    expect(tidyRole("iOS developer")).toBe("iOS developer");
  });
});

describe("wasSaid", () => {
  const said = "tess ran the till, the card machine died n she wrote every order by hand. im the owner of corner cafe, omar@cafe.com";
  it("keeps what was said, with the grammar fixed", () => {
    expect(wasSaid("moment", "The card machine died and she wrote every order by hand.", said)).toBe(true);
    expect(wasSaid("refereeOrg", "Corner Cafe", said)).toBe(true);
    expect(wasSaid("refereeEmail", "Omar@cafe.com", said)).toBe(true);
  });
  it("drops what wasn't", () => {
    expect(wasSaid("moment", "She increased revenue and trained new colleagues brilliantly.", said)).toBe(false);
    expect(wasSaid("moment", "The card machine died and she wrote 40 orders by hand.", said)).toBe(false);
    expect(wasSaid("refereeOrg", "Corner Bakery", said)).toBe(false);
    expect(wasSaid("refereeEmail", "omar@example.com", said)).toBe(false);
  });
});

describe("when the AI strays", () => {
  const said = ["great, hard worker", "lol ok. i ran the cafe, maria did weekends for abt a year"];
  it("keeps the person's own message instead of a loose rewording", () => {
    expect(ownWords("relationship", "I managed Maria at the cafe for approximately twelve months, a full year.", said)).toBe(said[1]);
    expect(ownWords("moment", "Increased revenue through excellent leadership.", said)).toBe("");
    expect(ownWords("refereeOrg", "Costa", said)).toBe("");
  });
  it("asks for what's missing even if the AI says it's done", () => {
    const fields = { ...NO_REFEREE_FIELDS, relationship: "a", moment: "b", refereeTitle: "c", refereeOrg: "d" };
    expect(keepAsking("That's enough for a letter – press the button.", fields, "Maria")).toBe("Nearly there. What did Maria do there?");
    expect(keepAsking("Got it.", fields, "Maria")).toBe("Got it. What did Maria do there?");
    expect(keepAsking("That's enough for a letter.", { ...fields, work: "e" }, "Maria")).toBe("That's enough for a letter.");
  });
});
