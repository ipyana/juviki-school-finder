import { addVisits, fillVisits, isRobot, periodPoints, visitDay } from "./visits";

describe("visits", () => {
  it("leaves out robots but not phones", () => {
    expect(
      isRobot("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"),
    ).toBe(true);
    expect(isRobot("Mozilla/5.0 (X11; Linux x86_64) HeadlessChrome/140.0")).toBe(true);
    expect(isRobot("")).toBe(true);
    expect(isRobot(null)).toBe(true);
    expect(isRobot("Mozilla/5.0 (Linux; Android 13; CUBOT NOTE 21) Chrome/140.0 Mobile")).toBe(
      false,
    );
    expect(isRobot("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1")).toBe(
      false,
    );
  });

  it("starts the day at midnight in Tanzania", () => {
    expect(visitDay(new Date("2027-01-31T20:59:00Z"))).toBe("2027-01-31");
    expect(visitDay(new Date("2027-01-31T21:00:00Z"))).toBe("2027-02-01");
  });

  it("lists each period's points up to today", () => {
    const week = periodPoints("week", "2027-03-02");
    expect(week).toHaveLength(7);
    expect([week[0], week[6]]).toEqual(["2027-02-24", "2027-03-02"]);
    expect(periodPoints("month", "2027-03-02")).toHaveLength(30);
    // The 31st must not skip the shorter months.
    const year = periodPoints("year", "2027-03-31");
    expect(year).toHaveLength(12);
    expect([year[0], year[10], year[11]]).toEqual(["2026-04-01", "2027-02-01", "2027-03-01"]);
  });

  it("shows zero for a quiet day, and nothing before counting began", () => {
    const points = ["2027-01-01", "2027-01-02", "2027-01-03"];
    const rows = [
      { site: "group", point: "2027-01-02", visits: 4 },
      { site: "juviki", point: "2027-01-03", visits: 2 },
    ];
    const firstDays = new Map([
      ["group", "2027-01-02"],
      ["juviki", "2027-01-03"],
    ]);
    const filled = fillVisits("week", points, ["group", "juviki"], rows, firstDays);
    expect(filled.map((p) => p.visits)).toEqual([
      { group: null, juviki: null },
      { group: 4, juviki: null },
      { group: 0, juviki: 2 },
    ]);
    // A month counts from the one that holds the first day.
    const year = fillVisits("year", ["2026-12-01", "2027-01-01"], ["group"], [], firstDays);
    expect(year.map((p) => p.visits["group"])).toEqual([null, 0]);
  });

  it("adds up only the sites that were counted", () => {
    expect(addVisits([null, 3, 0])).toBe(3);
    expect(addVisits([null, undefined])).toBeNull();
  });
});
