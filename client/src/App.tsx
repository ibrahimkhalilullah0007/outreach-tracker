import { useEffect, useMemo, useState } from "react";
import { createProspect, deleteProspect, fetchProspects, resetDemoData, saveProspect, type ProspectInput } from "./api";
import { DetailPanel, DueBadge, PriorityBadge, ProspectForm, RatingMeter, StageBadge, StatCard } from "./components";
import { HowItWorks } from "./journey";
import { clearSession, loadSession, saveSession, type Session } from "./auth";
import { LoginPage } from "./Login";
import {
  CATEGORIES,
  STAGES,
  applyStageChange,
  dateOffset,
  dueState,
  filterProspects,
  formatDate,
  markContactedToday,
  prospectsToCsv,
  sortProspects,
  stageLabel,
  summarise,
  todayKey,
  type Priority,
  type Prospect,
  type ProspectSortKey,
  type ProspectStatus,
} from "./model";
import "./styles.css";

type ViewMode = "table" | "board";
type DueFilter = "all" | "overdue" | "today" | "soon" | "none";

export default function App() {
  const [session, setSession] = useState<Session | null>(() => loadSession());
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [mode, setMode] = useState<"server" | "demo">("demo");
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<ViewMode>("table");
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState<ProspectStatus | "all">("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState<Priority | "all">("all");
  const [dueFilter, setDueFilter] = useState<DueFilter>("all");
  const [sortKey, setSortKey] = useState<ProspectSortKey>("followUp");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [formTarget, setFormTarget] = useState<Prospect | "new" | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    fetchProspects(session.token).then((result) => {
      if (cancelled) return;
      setProspects(result.prospects);
      setMode(result.mode);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [session]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey || event.key.toLowerCase() !== "n") return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT"))
        return;
      setFormTarget((current) => current ?? "new");
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const summary = useMemo(() => summarise(prospects), [prospects]);
  const selected = prospects.find((prospect) => prospect.id === selectedId) ?? null;

  const filtered = useMemo(
    () =>
      sortProspects(
        filterProspects(prospects, {
          search,
          stage: stageFilter,
          category: categoryFilter,
          priority: priorityFilter,
          due: dueFilter,
        }),
        sortKey,
      ),
    [prospects, search, stageFilter, categoryFilter, priorityFilter, dueFilter, sortKey],
  );

  const filtersActive =
    search.trim() !== "" ||
    stageFilter !== "all" ||
    categoryFilter !== "all" ||
    priorityFilter !== "all" ||
    dueFilter !== "all";

  const dueFilterLabels: Record<DueFilter, string> = {
    all: "Any timing",
    overdue: "Overdue",
    today: "Due today",
    soon: "Due within 3 days",
    none: "No date set",
  };

  const activeChips: { label: string; clear: () => void }[] = [
    ...(search.trim() !== "" ? [{ label: `Search: ${search.trim()}`, clear: () => setSearch("") }] : []),
    ...(stageFilter !== "all"
      ? [{ label: `Stage: ${stageLabel(stageFilter)}`, clear: () => setStageFilter("all") }]
      : []),
    ...(categoryFilter !== "all"
      ? [{ label: `Category: ${categoryFilter}`, clear: () => setCategoryFilter("all") }]
      : []),
    ...(priorityFilter !== "all"
      ? [
          {
            label: `Priority: ${priorityFilter[0].toUpperCase() + priorityFilter.slice(1)}`,
            clear: () => setPriorityFilter("all"),
          },
        ]
      : []),
    ...(dueFilter !== "all"
      ? [{ label: `Follow up: ${dueFilterLabels[dueFilter]}`, clear: () => setDueFilter("all") }]
      : []),
  ];

  function clearFilters() {
    setSearch("");
    setStageFilter("all");
    setCategoryFilter("all");
    setPriorityFilter("all");
    setDueFilter("all");
  }

  function replaceLocal(updated: Prospect) {
    setProspects((current) => current.map((item) => (item.id === updated.id ? updated : item)));
  }

  async function persist(updated: Prospect, message: string) {
    replaceLocal(updated);
    const saved = await saveProspect(updated, mode, session?.token);
    replaceLocal(saved);
    setNotice(message);
  }

  async function handleFormSubmit(input: ProspectInput) {
    if (formTarget === "new" || formTarget === null) {
      const created = await createProspect(input, mode, session?.token);
      setProspects((current) => [created, ...current]);
      setSelectedId(created.id);
      setNotice(`${created.website} joined the pipeline.`);
    } else {
      const updated: Prospect = {
        ...formTarget,
        ...input,
        activity: [...formTarget.activity, { id: `note${Date.now()}`, date: todayKey(), text: "Details updated." }],
      };
      await persist(updated, `${updated.website} updated.`);
      setSelectedId(updated.id);
    }
    setFormTarget(null);
  }

  function handleStageChange(prospect: Prospect, status: ProspectStatus) {
    if (status === prospect.status) return;
    void persist(applyStageChange(prospect, status), `${prospect.website} moved to ${stageLabel(status)}.`);
  }

  function handleMarkContacted(prospect: Prospect) {
    void persist(
      markContactedToday(prospect),
      `Contact logged for ${prospect.website}. Follow up set for ${formatDate(dateOffset(4))}.`,
    );
  }

  function handleAddNote(prospect: Prospect, text: string) {
    const updated: Prospect = {
      ...prospect,
      activity: [...prospect.activity, { id: `note${Date.now()}`, date: todayKey(), text }],
    };
    void persist(updated, `Note added for ${prospect.website}.`);
  }

  async function handleDelete(prospect: Prospect) {
    await deleteProspect(prospect.id, mode, session?.token);
    setProspects((current) => current.filter((item) => item.id !== prospect.id));
    setSelectedId(null);
    setNotice(`${prospect.website} removed from the pipeline.`);
  }

  function exportCsv() {
    const blob = new Blob([prospectsToCsv(filtered)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "outreach-prospects.csv";
    link.click();
    URL.revokeObjectURL(url);
    setNotice(`Exported ${filtered.length} prospects to CSV.`);
  }

  function handleReset() {
    const seed = resetDemoData();
    setProspects(seed);
    setSelectedId(null);
    setFormTarget(null);
    clearFilters();
    setNotice("Sample data restored. Your demo edits were cleared.");
  }

  function handleSignedIn(next: Session) {
    setLoading(true);
    saveSession(next);
    setSession(next);
    setNotice(next.demo ? "You are in the demo workspace with sample data." : `Welcome back, ${next.name}.`);
  }

  function handleSignOut() {
    clearSession();
    setSession(null);
    setProspects([]);
    setSelectedId(null);
    setFormTarget(null);
    setNotice("");
  }

  if (!session) {
    return <LoginPage onSignedIn={handleSignedIn} />;
  }

  return (
    <div className="page">
      <header className="hero">
        <div className="heroText">
          <p className="eyebrow light">Link building pipeline</p>
          <h1>Outreach Tracker</h1>
          <p className="heroLead">
            Every prospect, pitch and follow up in one calm workspace. See who needs attention today, who replied, and
            which placements you have already won.
          </p>
          <p className="sampleNote">
            {session.demo
              ? "Demo workspace with sample data. The websites and people below are invented, and your edits save in this browser only."
              : `Signed in as ${session.name}. This workspace belongs to your account.`}
          </p>
        </div>
        <div className="heroActions">
          <span className={`modePill ${mode}`}>{mode === "server" ? "Connected to local API" : "Demo mode"}</span>
          <span className="sessionLine">
            {session.name} · {session.email}
          </span>
          <button type="button" className="ghostButton light" onClick={handleSignOut}>
            Sign out
          </button>
          <button type="button" className="primaryButton light" onClick={() => setFormTarget("new")}>
            Add prospect
          </button>
          <button type="button" className="ghostButton light" onClick={exportCsv} disabled={filtered.length === 0}>
            Export CSV
          </button>
          <p className="shortcutHint">
            Press <kbd>N</kbd> anywhere to add a prospect.
          </p>
        </div>
      </header>

      <main className="layout">
        <HowItWorks />
        <section className="statsGrid" aria-label="Pipeline summary">
          <StatCard
            label="Prospects tracked"
            value={String(summary.total)}
            detail={`${summary.active} still active in the pipeline`}
          />
          <StatCard
            label="Reply rate"
            value={`${summary.replyRate}%`}
            detail={`${summary.replies} replies from ${summary.contactedEver} contacted`}
            tone="toneTeal"
          />
          <StatCard
            label="Needs attention"
            value={String(summary.overdue + summary.dueToday)}
            detail={`${summary.overdue} overdue and ${summary.dueToday} due today`}
            tone={summary.overdue > 0 ? "toneAlert" : "toneTeal"}
          />
          <StatCard
            label="Placements won"
            value={String(summary.won)}
            detail={`${summary.winRate}% of closed prospects converted`}
            tone="toneGold"
          />
          <StatCard
            label="Average domain rating"
            value={String(summary.averageRating)}
            detail="Across every prospect in the pipeline"
          />
        </section>

        <section className="panel pipelinePanel" aria-label="Pipeline stages">
          <div className="panelHead">
            <div>
              <h2>Pipeline at a glance</h2>
              <p>Select a stage to filter the list below.</p>
            </div>
            <div className="panelHeadActions">
              <span className="ribbonReply">
                Reply rate <strong>{summary.replyRate}%</strong> from {summary.contactedEver} contacted
              </span>
              <div className="viewToggle" role="group" aria-label="Choose list view">
                <button
                  type="button"
                  className={view === "table" ? "toggleButton active" : "toggleButton"}
                  onClick={() => setView("table")}
                >
                  Table
                </button>
                <button
                  type="button"
                  className={view === "board" ? "toggleButton active" : "toggleButton"}
                  onClick={() => setView("board")}
                >
                  Board
                </button>
              </div>
            </div>
          </div>
          <div className="stageBar" aria-hidden="true">
            {STAGES.map((stage) => {
              const count = summary.stageCounts[stage.value];
              const width = summary.total === 0 ? 0 : (count / summary.total) * 100;
              return (
                <span
                  key={stage.value}
                  className={`stageSegment segment-${stage.value}`}
                  style={{ width: `${width}%` }}
                />
              );
            })}
          </div>
          <div className="stageCards">
            {STAGES.map((stage) => (
              <button
                key={stage.value}
                type="button"
                className={`stageCard ${stageFilter === stage.value ? "active" : ""}`}
                onClick={() => setStageFilter(stageFilter === stage.value ? "all" : stage.value)}
              >
                <span className={`stageDot segment-${stage.value}`} aria-hidden="true" />
                <strong>{summary.stageCounts[stage.value]}</strong>
                <span>{stage.label}</span>
                <small>{stage.hint}</small>
              </button>
            ))}
          </div>
        </section>

        {formTarget ? (
          <ProspectForm
            key={formTarget === "new" ? "new" : formTarget.id}
            initial={formTarget === "new" ? null : formTarget}
            onCancel={() => setFormTarget(null)}
            onSubmit={(input) => void handleFormSubmit(input)}
          />
        ) : null}

        <section className="panel toolbarPanel" aria-label="Search and filters">
          <div className="toolbar">
            <label className="searchField">
              Search prospects
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Website, person, category or note"
              />
            </label>
            <label>
              Stage
              <select
                value={stageFilter}
                onChange={(event) => setStageFilter(event.target.value as ProspectStatus | "all")}
              >
                <option value="all">All stages</option>
                {STAGES.map((stage) => (
                  <option key={stage.value} value={stage.value}>
                    {stage.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Category
              <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
                <option value="all">All categories</option>
                {CATEGORIES.map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>
            </label>
            <label>
              Priority
              <select
                value={priorityFilter}
                onChange={(event) => setPriorityFilter(event.target.value as Priority | "all")}
              >
                <option value="all">All priorities</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </label>
            <label>
              Follow up
              <select value={dueFilter} onChange={(event) => setDueFilter(event.target.value as DueFilter)}>
                <option value="all">Any timing</option>
                <option value="overdue">Overdue</option>
                <option value="today">Due today</option>
                <option value="soon">Due within 3 days</option>
                <option value="none">No date set</option>
              </select>
            </label>
            <label>
              Sort by
              <select value={sortKey} onChange={(event) => setSortKey(event.target.value as ProspectSortKey)}>
                <option value="followUp">Follow up date</option>
                <option value="rating">Domain rating</option>
                <option value="priority">Priority</option>
                <option value="newest">Newest first</option>
                <option value="website">Website name</option>
              </select>
            </label>
          </div>
          <div className="toolbarFoot">
            <p aria-live="polite">
              {loading ? "Loading prospects." : `Showing ${filtered.length} of ${prospects.length} prospects.`}
            </p>
            <div className="toolbarActions">
              {mode === "demo" ? (
                <button type="button" className="ghostButton" onClick={handleReset}>
                  Reset sample data
                </button>
              ) : null}
            </div>
          </div>
          {filtersActive ? (
            <div className="filterChips" aria-label="Active filters">
              <span className="filterChipsLabel">Active filters</span>
              {activeChips.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  className="filterChip"
                  onClick={chip.clear}
                  aria-label={`Remove filter ${chip.label}`}
                >
                  {chip.label} <span aria-hidden="true">×</span>
                </button>
              ))}
              <button type="button" className="filterChip filterChipClear" onClick={clearFilters}>
                Clear all
              </button>
            </div>
          ) : null}
        </section>

        <div className={`contentGrid ${selected ? "withDetail" : ""}`}>
          <section className="panel listPanel" aria-label="Prospects">
            {loading ? (
              <p className="emptyState">Loading your pipeline.</p>
            ) : filtered.length === 0 ? (
              <div className="emptyState">
                <h2>No prospects match</h2>
                <p>Try a wider search, or clear the filters to see the full pipeline again.</p>
                {filtersActive ? (
                  <button type="button" className="primaryButton" onClick={clearFilters}>
                    Clear filters
                  </button>
                ) : (
                  <button type="button" className="primaryButton" onClick={() => setFormTarget("new")}>
                    Add your first prospect
                  </button>
                )}
              </div>
            ) : view === "board" ? (
              <div className="board">
                {STAGES.map((stage) => {
                  const column = filtered.filter((prospect) => prospect.status === stage.value);
                  return (
                    <div key={stage.value} className="boardColumn">
                      <h3>
                        <span className={`stageDot segment-${stage.value}`} aria-hidden="true" />
                        {stage.label}
                        <span className="columnCount">{column.length}</span>
                      </h3>
                      {column.length === 0 ? (
                        <p className="columnEmpty">Nothing here with the current filters.</p>
                      ) : (
                        column.map((prospect) => (
                          <button
                            key={prospect.id}
                            type="button"
                            className={`boardCard ${selectedId === prospect.id ? "active" : ""}`}
                            onClick={() => setSelectedId(prospect.id)}
                          >
                            <strong>{prospect.website}</strong>
                            <span>{prospect.contactName || "No contact yet"}</span>
                            <span className="boardMeta">
                              {prospect.opportunity} · rating {prospect.domainRating}
                            </span>
                            <DueBadge prospect={prospect} />
                          </button>
                        ))
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="tableWrap">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Website</th>
                      <th scope="col">Contact</th>
                      <th scope="col">Opportunity</th>
                      <th scope="col">Rating</th>
                      <th scope="col">Stage</th>
                      <th scope="col">Follow up</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((prospect) => (
                      <tr
                        key={prospect.id}
                        className={`${selectedId === prospect.id ? "selectedRow" : ""} row-${dueState(prospect)}`}
                        onClick={() => setSelectedId(prospect.id)}
                      >
                        <td>
                          <button
                            type="button"
                            className="rowButton"
                            onClick={(event) => {
                              event.stopPropagation();
                              setSelectedId(prospect.id);
                            }}
                          >
                            <strong>{prospect.website}</strong>
                            <small>{prospect.category}</small>
                          </button>
                        </td>
                        <td>
                          {prospect.contactName || "No contact yet"}
                          <small className="cellSmall">{prospect.contactRole}</small>
                        </td>
                        <td>
                          {prospect.opportunity}
                          <small className="cellSmall">
                            <PriorityBadge priority={prospect.priority} />
                          </small>
                        </td>
                        <td>
                          <RatingMeter value={prospect.domainRating} />
                        </td>
                        <td>
                          <StageBadge status={prospect.status} />
                        </td>
                        <td>
                          <DueBadge prospect={prospect} />
                          <small className="cellSmall">{formatDate(prospect.nextFollowUpDate)}</small>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {selected ? (
            <DetailPanel
              key={selected.id}
              prospect={selected}
              onClose={() => setSelectedId(null)}
              onEdit={() => setFormTarget(selected)}
              onDelete={() => void handleDelete(selected)}
              onStageChange={(status) => handleStageChange(selected, status)}
              onMarkContacted={() => handleMarkContacted(selected)}
              onAddNote={(text) => handleAddNote(selected, text)}
            />
          ) : null}
        </div>

        <footer className="footer">
          <p>
            Built by Ibrahim Khalil Ullah as a portfolio project in December 2026. Summary numbers are computed live
            from the prospects on screen, and the demo data is sample data only.
          </p>
        </footer>
      </main>
      {notice ? (
        <div className="toast" role="status">
          <p>{notice}</p>
          <button type="button" onClick={() => setNotice("")}>
            Dismiss
          </button>
        </div>
      ) : null}
    </div>
  );
}
