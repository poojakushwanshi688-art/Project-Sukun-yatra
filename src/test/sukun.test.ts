import { describe, expect, it } from "vitest";
import { groupReports, groupStatus, parseUtterance, parseRouteQuery, EXPIRY_MS, type Report } from "@/lib/sukun";

describe("parseUtterance", () => {
  it("reads route 24 overcrowding from mixed Hindi", () => {
    const p = parseUtterance("Route 24 ki bus full thi, main chadh nahi paayi");
    expect(p.route).toBe("24");
    expect(p.category).toBe("overcrowding");
  });
  it("never invents a missing stop", () => {
    expect(parseUtterance("Route 24 ki bus full thi").stop).toBeUndefined();
  });
  it("asks instead of guessing when two routes are heard", () => {
    const p = parseUtterance("24 ya 42 bus full");
    expect(p.route).toBeUndefined();
    expect(p.routeCandidates).toEqual(["24", "42"]);
  });
  it("detects a bus passing without stopping", () => {
    expect(parseUtterance("56 bus Maninagar pe ruki nahi").category).toBe("passed");
  });
});

describe("grouping and status", () => {
  const now = 1_000_000_000;
  const r = (id: string, ago: number, still = 0, not = 0): Report => ({ id, route: "24", stop: "Paldi", category: "overcrowding", note: "", createdAt: now - ago, votes: { still, not, unsure: 0 } });
  it("groups similar reports into one update", () => {
    expect(groupReports([r("a", 1000), r("b", 2000)], now)).toHaveLength(1);
  });
  it("a single report is unconfirmed", () => expect(groupStatus(1, 0, 0, now, now)).toBe("unconfirmed"));
  it("several passengers make it community-supported", () => expect(groupStatus(2, 1, 0, now, now)).toBe("supported"));
  it("one passenger plus one 'still happening' is community-supported", () => expect(groupStatus(1, 1, 0, now, now)).toBe("supported"));
  it("two reports from the same passenger stay unconfirmed", () => {
    const g = groupReports([{ ...r("a", 1000), userId: "u1" }, { ...r("b", 2000), userId: "u1" }], now)[0]!;
    expect(g.reporters).toBe(1);
    expect(g.status).toBe("unconfirmed");
  });
  it("two different passengers make it community-supported", () => {
    expect(groupReports([{ ...r("a", 1000), userId: "u1" }, { ...r("b", 2000), userId: "u2" }], now)[0]!.status).toBe("supported");
  });
  it("crowding reports expire after 45 minutes", () => {
    expect(groupReports([r("a", 46 * 60 * 1000)], now)[0]!.status).toBe("expired");
  });
  it("demo samples never merge with real reports", () => {
    expect(groupReports([{ ...r("a", 1000), demo: true }, r("b", 2000)], now)).toHaveLength(2);
  });
  it("disagreement shows as conflicting", () => expect(groupStatus(1, 1, 1, now, now)).toBe("conflicting"));
  it("old reports expire", () => expect(groupStatus(3, 3, 0, now - EXPIRY_MS - 1, now)).toBe("expired"));
});

describe("Passenger Pulse time window", () => {
  const now = 1_000_000_000;
  const base = { route: "24", stop: "Paldi", category: "overcrowding" as const, note: "", votes: { still: 0, not: 0, unsure: 0 } };
  it("does not group matching reports far apart in time", () => {
    expect(groupReports([{ ...base, id: "a", createdAt: now }, { ...base, id: "b", createdAt: now - 2 * 60 * 60 * 1000 }], now)).toHaveLength(2);
  });
  it("does not group different stops", () => {
    expect(groupReports([{ ...base, id: "a", createdAt: now }, { ...base, id: "b", stop: "Vasna", createdAt: now }], now)).toHaveLength(2);
  });
  it("reads the route from a spoken question", () => {
    expect(parseRouteQuery("Any updates on Route 24?")).toBe("24");
  });
});
