import { describe, expect, it } from "vitest";
import {
  applyStageChange,
  cleanWebsite,
  dateOffset,
  dueLabel,
  dueState,
  filterProspects,
  markContactedToday,
  prospectsToCsv,
  sortProspects,
  summarise,
  validateProspectFields,
  type Prospect,
} from "./model";
import { sampleProspects } from "./sampleData";

function makeProspect(overrides: Partial<Prospect>): Prospect {
  return {
    id: "test1",
    website: "example.com",
    contactName: "Test Person",
    contactRole: "Editor",
    email: "test@example.com",
    category: "Business",
    status: "new",
    priority: "medium",
    opportunity: "Guest article",
    domainRating: 50,
    notes: "",
    nextFollowUpDate: null,
    lastContactedDate: null,
    createdAt: "2026-12-01T00:00:00.000Z",
    activity: [],
    ...overrides,
  };
}

describe("summarise", () => {
  it("computes reply rate and win rate from the pipeline", () => {
    const prospects = [
      makeProspect({ id: "a", status: "new" }),
      makeProspect({ id: "b", status: "contacted" }),
      makeProspect({ id: "c", status: "replied" }),
      makeProspect({ id: "d", status: "won" }),
      makeProspect({ id: "e", status: "lost" }),
    ];
    const summary = summarise(prospects);
    expect(summary.total).toBe(5);
    expect(summary.active).toBe(3);
    expect(summary.contactedEver).toBe(4);
    expect(summary.replies).toBe(2);
    expect(summary.replyRate).toBe(50);
    expect(summary.winRate).toBe(50);
  });

  it("handles an empty pipeline without dividing by zero", () => {
    const summary = summarise([]);
    expect(summary.replyRate).toBe(0);
    expect(summary.winRate).toBe(0);
    expect(summary.averageRating).toBe(0);
  });
});

describe("due dates", () => {
  it("classifies overdue, today and closed prospects", () => {
    expect(dueState(makeProspect({ status: "contacted", nextFollowUpDate: dateOffset(-1) }))).toBe("overdue");
    expect(dueState(makeProspect({ status: "contacted", nextFollowUpDate: dateOffset(0) }))).toBe("today");
    expect(dueState(makeProspect({ status: "contacted", nextFollowUpDate: dateOffset(2) }))).toBe("soon");
    expect(dueState(makeProspect({ status: "won", nextFollowUpDate: dateOffset(-5) }))).toBe("closed");
    expect(dueState(makeProspect({ status: "new", nextFollowUpDate: null }))).toBe("none");
  });

  it("labels overdue work in plain words", () => {
    expect(dueLabel(makeProspect({ status: "replied", nextFollowUpDate: dateOffset(-3) }))).toBe("Overdue by 3 days");
    expect(dueLabel(makeProspect({ status: "replied", nextFollowUpDate: dateOffset(0) }))).toBe("Due today");
  });
});

describe("stage transitions", () => {
  it("clears the follow up date when a prospect is won and logs activity", () => {
    const prospect = makeProspect({ status: "replied", nextFollowUpDate: dateOffset(1) });
    const updated = applyStageChange(prospect, "won", "2026-12-12");
    expect(updated.status).toBe("won");
    expect(updated.nextFollowUpDate).toBeNull();
    expect(updated.activity).toHaveLength(1);
    expect(updated.activity[0].text).toContain("Moved from Replied to Won");
  });

  it("keeps the follow up date for open stages and ignores no op moves", () => {
    const prospect = makeProspect({ status: "new", nextFollowUpDate: "2026-12-20" });
    expect(applyStageChange(prospect, "contacted").nextFollowUpDate).toBe("2026-12-20");
    expect(applyStageChange(prospect, "new")).toBe(prospect);
  });

  it("marking contacted moves new prospects forward and sets a follow up", () => {
    const updated = markContactedToday(makeProspect({ status: "new" }), "2026-12-12");
    expect(updated.status).toBe("contacted");
    expect(updated.lastContactedDate).toBe("2026-12-12");
    expect(updated.nextFollowUpDate).toBe("2026-12-16");
  });
});

describe("filtering and sorting", () => {
  const prospects = [
    makeProspect({ id: "a", website: "alpha.example", status: "new", priority: "low", domainRating: 30 }),
    makeProspect({ id: "b", website: "beta.example", status: "replied", priority: "high", domainRating: 70 }),
    makeProspect({ id: "c", website: "gamma.example", status: "replied", priority: "medium", domainRating: 55 }),
  ];

  it("filters by stage and search text together", () => {
    const rows = filterProspects(prospects, {
      search: "beta",
      stage: "replied",
      category: "all",
      priority: "all",
      due: "all",
    });
    expect(rows.map((row) => row.id)).toEqual(["b"]);
  });

  it("sorts by domain rating and by priority", () => {
    expect(sortProspects(prospects, "rating").map((row) => row.id)).toEqual(["b", "c", "a"]);
    expect(sortProspects(prospects, "priority").map((row) => row.id)).toEqual(["b", "c", "a"]);
  });
});

describe("validation", () => {
  const valid = {
    website: "example.com",
    email: "hello@example.com",
    domainRating: 40,
    nextFollowUpDate: "2026-12-20",
    lastContactedDate: "2026-12-10",
  };

  it("accepts clean input", () => {
    expect(validateProspectFields(valid)).toEqual({});
  });

  it("rejects a missing website, a broken email and a rating out of range", () => {
    const errors = validateProspectFields({ ...valid, website: "", email: "not-an-email", domainRating: 140 });
    expect(errors.website).toBeTruthy();
    expect(errors.email).toBeTruthy();
    expect(errors.domainRating).toBeTruthy();
  });

  it("rejects a follow up date before the last contact date", () => {
    const errors = validateProspectFields({ ...valid, nextFollowUpDate: "2026-12-01" });
    expect(errors.nextFollowUpDate).toBeTruthy();
  });

  it("cleans pasted website addresses", () => {
    expect(cleanWebsite("https://Example.com/")).toBe("example.com");
  });
});

describe("csv export", () => {
  it("escapes commas and quotes in notes", () => {
    const csv = prospectsToCsv([makeProspect({ notes: 'Said "yes, please" twice' })]);
    expect(csv).toContain('"Said ""yes, please"" twice"');
    expect(csv.split("\n")).toHaveLength(2);
  });
});

describe("sample data", () => {
  it("has unique ids and covers every pipeline stage", () => {
    const prospects = sampleProspects();
    expect(new Set(prospects.map((prospect) => prospect.id)).size).toBe(prospects.length);
    const stages = new Set(prospects.map((prospect) => prospect.status));
    expect(stages).toEqual(new Set(["new", "contacted", "replied", "won", "lost"]));
    for (const prospect of prospects) {
      expect(prospect.website.endsWith(".example")).toBe(true);
      expect(prospect.domainRating).toBeGreaterThanOrEqual(0);
      expect(prospect.domainRating).toBeLessThanOrEqual(100);
    }
  });
});
