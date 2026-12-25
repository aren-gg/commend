import { describe, expect, it } from "vitest";
import { wasSaid } from "@/lib/helper";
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
