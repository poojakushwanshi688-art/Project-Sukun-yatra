export type Lang = "en" | "hi" | "gu";
export type Category = "overcrowding" | "exiting" | "passed" | "waiting" | "other";
export type Vote = "still" | "not" | "unsure";

export type Service = "AMTS" | "BRTS";
export type Direction = "towards_city" | "away_city";

export interface Report {
  id: string;
  route: string;
  stop: string;
  direction?: Direction;
  category: Category;
  note: string;
  createdAt: number;
  mine?: boolean;
  votes: { still: number; not: number; unsure: number };
}

export type GroupStatus = "unconfirmed" | "supported" | "conflicting" | "expired";

export const DEMO_ROUTES = ["24", "42", "56", "112", "BRTS 1", "BRTS 7"];
export const DEMO_STOPS = [
  "Lal Darwaja",
  "Paldi",
  "Maninagar",
  "Naroda",
  "ISKCON Cross Road",
  "Shivranjani",
  "Vasna",
  "Kalupur",
];

const CATEGORY_WORDS: Record<Category, string[]> = {
  overcrowding: ["full", "crowd", "bhid", "bheed", "bhari", "ભીડ", "ભરેલી", "ફુલ", "भीड़", "भरी", "फुल", "chadh nahi", "chadh na", "board", "चढ़", "ચડ"],
  exiting: ["utar", "exit", "get off", "उतर", "ઉતર"],
  passed: ["ruki nahi", "stop nahi", "didn't stop", "did not stop", "passed", "nikal gayi", "रुकी नहीं", "ઊભી ના", "ઉભી ના", "નીકળી ગઈ"],
  waiting: ["wait", "intezaar", "intezar", "late", "der", "इंतज़ार", "इंतजार", "देर", "રાહ", "મોડી"],
  other: [],
};

export interface Parsed {
  route?: string;
  routeCandidates: string[];
  stop?: string;
  category?: Category;
}

/** Understands a spoken sentence. Never invents a route, stop or issue: missing stays undefined. */
export function parseUtterance(text: string): Parsed {
  const t = text.toLowerCase();
  const digits = t.replace(/[०-९]/g, (d) => String("०१२३४५६७८९".indexOf(d))).replace(/[૦-૯]/g, (d) => String("૦૧૨૩૪૫૬૭૮૯".indexOf(d)));
  const nums = Array.from(digits.matchAll(/\b(\d{1,3})\b/g)).map((m) => m[1] ?? "");
  const brts = /brts\s*(\d{1,2})/.exec(digits);
  const routeCandidates = brts ? [`BRTS ${brts[1] ?? ""}`] : Array.from(new Set(nums.filter(Boolean)));
  let category: Category | undefined;
  // passed / exiting checked before overcrowding so "ruki nahi" isn't read as boarding
  for (const c of ["passed", "exiting", "waiting", "overcrowding"] as Category[]) {
    if (CATEGORY_WORDS[c].some((w) => t.includes(w))) { category = c; break; }
  }
  const stop = DEMO_STOPS.find((s) => t.includes(s.toLowerCase()));
  const out: Parsed = { routeCandidates };
  if (routeCandidates.length === 1 && routeCandidates[0]) out.route = routeCandidates[0];
  if (stop) out.stop = stop;
  if (category) out.category = category;
  return out;
}

/** "Any updates on Route 24?" → "24". Returns undefined if no single route is heard. */
export function parseRouteQuery(text: string): string | undefined {
  return parseUtterance(text).route;
}

export const EXPIRY_MS = 90 * 60 * 1000;

export interface Group {
  key: string;
  service: Service;
  route: string;
  stop: string;
  category: Category;
  reports: Report[];
  latest: number;
  still: number;
  not: number;
  status: GroupStatus;
}

export function groupStatus(count: number, still: number, not: number, latest: number, now: number): GroupStatus {
  if (now - latest > EXPIRY_MS) return "expired";
  if (not > 0 && not >= Math.max(1, still)) return "conflicting";
  if (count + still >= 3) return "supported";
  return "unconfirmed";
}

export const GROUP_WINDOW_MS = 45 * 60 * 1000;

export function serviceOf(route: string): Service { return route.startsWith("BRTS") ? "BRTS" : "AMTS"; }
export function expiresAt(r: Pick<Report, "createdAt">) { return r.createdAt + EXPIRY_MS; }

/** Similar reports become one update only when route, stop, issue, direction (if both known) and time window match. */
export function groupReports(reports: Report[], now: number): Group[] {
  const map = new Map<string, Report[]>();
  const sorted = [...reports].sort((a, b) => a.createdAt - b.createdAt);
  const clusters: { base: string; dir: Direction | undefined; last: number; key: string }[] = [];
  for (const r of sorted) {
    const base = `${r.route}|${r.stop}|${r.category}`;
    const c = clusters.find((x) => x.base === base && r.createdAt - x.last <= GROUP_WINDOW_MS && (!x.dir || !r.direction || x.dir === r.direction));
    if (c) { c.last = r.createdAt; c.dir = c.dir ?? r.direction; map.get(c.key)!.push(r); }
    else { const key = `${base}|${r.createdAt}`; clusters.push({ base, dir: r.direction, last: r.createdAt, key }); map.set(key, [r]); }
  }
  return Array.from(map.entries())
    .map(([key, rs]) => {
      const first = rs[0]!;
      const latest = Math.max(...rs.map((r) => r.createdAt));
      const still = rs.reduce((a, r) => a + r.votes.still, 0);
      const not = rs.reduce((a, r) => a + r.votes.not, 0);
      return { key, service: serviceOf(first.route), route: first.route, stop: first.stop, category: first.category, reports: rs, latest, still, not, status: groupStatus(rs.length, still, not, latest, now) };
    })
    .sort((a, b) => (a.status === "expired" ? 1 : 0) - (b.status === "expired" ? 1 : 0) || b.latest - a.latest);
}

export function seedReports(now: number): Report[] {
  const m = 60 * 1000;
  return [
    { id: "d1", route: "24", stop: "Paldi", category: "overcrowding", note: "Demo: bus very full in the morning", createdAt: now - 12 * m, votes: { still: 1, not: 0, unsure: 0 } },
    { id: "d2", route: "BRTS 1", stop: "Shivranjani", category: "waiting", note: "Demo: waiting over 20 minutes", createdAt: now - 25 * m, votes: { still: 0, not: 0, unsure: 1 } },
    { id: "d3", route: "56", stop: "Maninagar", category: "passed", note: "Demo: bus passed without stopping", createdAt: now - 40 * m, votes: { still: 1, not: 2, unsure: 0 } },
    { id: "d4", route: "112", stop: "Naroda", category: "exiting", note: "Demo: hard to get off at rear door", createdAt: now - 150 * m, votes: { still: 0, not: 0, unsure: 0 } },
  ];
}
