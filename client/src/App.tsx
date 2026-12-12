import { useEffect, useState } from "react";
import { changeStatus, createProspect, fetchProspects, Prospect, ProspectStatus, updateProspect } from "./api";
import "./styles.css";

const statuses: Array<ProspectStatus | "all"> = ["all", "new", "contacted", "replied", "won", "lost"];

function todayString(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function isDue(date: string | null): boolean {
  return date !== null && date <= todayString();
}

function escapeCsvCell(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

function toCsv(list: Prospect[]): string {
  const header = ["Website", "Contact name", "Email", "Status", "Next follow up date", "Notes"];
  const rows = list.map((p) => [
    p.website,
    p.contactName,
    p.email,
    p.status,
    p.nextFollowUpDate ?? "",
    p.notes,
  ]);
  return [header, ...rows].map((row) => row.map(escapeCsvCell).join(",")).join("\n");
}

export default function App() {
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [filter, setFilter] = useState<ProspectStatus | "all">("all");
  const [search, setSearch] = useState("");
  const [dueOnly, setDueOnly] = useState(false);
  const [website, setWebsite] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [nextFollowUpDate, setNextFollowUpDate] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    try {
      setProspects(await fetchProspects());
    } catch {
      setMessage("Could not load prospects. Please refresh the page.");
    }
  }

  useEffect(() => {
    load();
  }, []);

  const query = search.trim().toLowerCase();
  const shown = prospects
    .filter((p) => filter === "all" || p.status === filter)
    .filter(
      (p) =>
        query === "" ||
        p.website.toLowerCase().includes(query) ||
        p.contactName.toLowerCase().includes(query) ||
        p.email.toLowerCase().includes(query)
    )
    .filter((p) => !dueOnly || isDue(p.nextFollowUpDate))
    .sort((a, b) => {
      if (a.nextFollowUpDate === null && b.nextFollowUpDate === null) return 0;
      if (a.nextFollowUpDate === null) return 1;
      if (b.nextFollowUpDate === null) return -1;
      return a.nextFollowUpDate.localeCompare(b.nextFollowUpDate);
    });

  const dueCount = prospects.filter((p) => isDue(p.nextFollowUpDate)).length;

  async function onAdd(event: React.FormEvent) {
    event.preventDefault();
    if (!website.trim()) return;
    try {
      const created = await createProspect({
        website,
        contactName,
        email,
        notes,
        nextFollowUpDate: nextFollowUpDate || null,
      });
      setProspects((list) => [...list, created]);
      setWebsite("");
      setContactName("");
      setEmail("");
      setNotes("");
      setNextFollowUpDate("");
      setMessage("Prospect added.");
    } catch {
      setMessage("Could not add prospect. Please try again.");
    }
  }

  async function onStatus(id: string, status: ProspectStatus) {
    try {
      const updated = await changeStatus(id, status);
      setProspects((list) => list.map((p) => (p.id === id ? updated : p)));
    } catch {
      setMessage("Could not update prospect. Please try again.");
    }
  }

  async function onFollowUpDate(id: string, value: string) {
    try {
      const updated = await updateProspect(id, { nextFollowUpDate: value || null });
      setProspects((list) => list.map((p) => (p.id === id ? updated : p)));
    } catch {
      setMessage("Could not update follow up date. Please try again.");
    }
  }

  function onDownloadCsv() {
    const blob = new Blob([toCsv(shown)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "outreach-prospects.csv";
    link.click();
    URL.revokeObjectURL(url);
    setMessage(`Downloaded ${shown.length} prospect${shown.length === 1 ? "" : "s"} as CSV.`);
  }

  return (
    <main>
      <h1>Outreach Tracker</h1>
      <p>Track SEO outreach prospects, from first contact to reply. The live demo uses sample data stored in your browser, and the full version runs on the Express and MongoDB server in this repository.</p>

      <form onSubmit={onAdd}>
        <label>
          Website
          <input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="example.com" required />
        </label>
        <label>
          Contact name
          <input value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="Name" />
        </label>
        <label>
          Email
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
        </label>
        <label>
          Next follow up date
          <input type="date" value={nextFollowUpDate} onChange={(e) => setNextFollowUpDate(e.target.value)} />
        </label>
        <label>
          Notes
          <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="One useful line" />
        </label>
        <button type="submit">Add prospect</button>
      </form>

      {message ? <p>{message}</p> : null}

      <div>
        <label>
          Search
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search website, name or email"
          />
        </label>
      </div>

      <div>
        {statuses.map((s) => (
          <button key={s} onClick={() => setFilter(s)} disabled={filter === s}>
            {s}
          </button>
        ))}
      </div>

      <div>
        <label className="inline">
          <input type="checkbox" checked={dueOnly} onChange={(e) => setDueOnly(e.target.checked)} />
          Due follow ups only
        </label>
        <button type="button" onClick={onDownloadCsv}>
          Download CSV
        </button>
      </div>

      {dueCount > 0 ? (
        <p>
          {dueCount} follow up{dueCount === 1 ? "" : "s"} due.
        </p>
      ) : null}

      <ul>
        {shown.map((p) => {
          const due = isDue(p.nextFollowUpDate);
          const dueToday = p.nextFollowUpDate === todayString();
          return (
            <li key={p.id} className={due ? "due" : ""}>
              <strong>{p.website}</strong> {p.contactName ? `, ${p.contactName}` : ""} {p.email ? `, ${p.email}` : ""}
              <br />
              Status: {p.status}
              {p.notes ? `, notes: ${p.notes}` : ""}
              <br />
              Next follow up: {p.nextFollowUpDate ? new Date(p.nextFollowUpDate + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "not set"}
              {due ? (
                <strong> {dueToday ? "Follow up due today" : "Follow up overdue"}</strong>
              ) : null}
              <br />
              <label>
                Follow up date
                <input
                  type="date"
                  value={p.nextFollowUpDate ?? ""}
                  onChange={(e) => onFollowUpDate(p.id, e.target.value)}
                />
              </label>
              <br />
              <select value={p.status} onChange={(e) => onStatus(p.id, e.target.value as ProspectStatus)}>
                <option value="new">new</option>
                <option value="contacted">contacted</option>
                <option value="replied">replied</option>
                <option value="won">won</option>
                <option value="lost">lost</option>
              </select>
            </li>
          );
        })}
      </ul>
      {shown.length === 0 ? <p>No prospects match this search and filter.</p> : null}
      <p>Sample data only. Replace the three sample prospects with real outreach targets.</p>
    </main>
  );
}
