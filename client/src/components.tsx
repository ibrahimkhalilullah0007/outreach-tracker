import { useState, type FormEvent } from "react";
import type { ProspectInput } from "./api";
import {
  CATEGORIES,
  OPPORTUNITIES,
  PRIORITIES,
  STAGES,
  cleanWebsite,
  dueLabel,
  dueState,
  formatDate,
  stageLabel,
  validateProspectFields,
  type Priority,
  type Prospect,
  type ProspectStatus,
} from "./model";

export function StatCard(props: { label: string; value: string; detail: string; tone?: string }) {
  return (
    <article className={`statCard ${props.tone ?? ""}`}>
      <p className="statLabel">{props.label}</p>
      <p className="statValue">{props.value}</p>
      <p className="statDetail">{props.detail}</p>
    </article>
  );
}

export function StageBadge({ status }: { status: ProspectStatus }) {
  return <span className={`badge stage-${status}`}>{stageLabel(status)}</span>;
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const label = priority === "high" ? "High priority" : priority === "medium" ? "Medium" : "Low";
  return <span className={`badge priority-${priority}`}>{label}</span>;
}

export function DueBadge({ prospect }: { prospect: Prospect }) {
  const state = dueState(prospect);
  return <span className={`badge due-${state}`}>{dueLabel(prospect)}</span>;
}

export function RatingMeter({ value }: { value: number }) {
  return (
    <span className="rating" title={`Domain rating ${value} out of 100`}>
      <span className="ratingTrack" aria-hidden="true">
        <span className="ratingFill" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
      </span>
      <strong>{value}</strong>
    </span>
  );
}

interface FormState {
  website: string;
  contactName: string;
  contactRole: string;
  email: string;
  category: string;
  status: ProspectStatus;
  priority: Priority;
  opportunity: Prospect["opportunity"];
  domainRating: string;
  notes: string;
  nextFollowUpDate: string;
  lastContactedDate: string;
}

function toFormState(prospect: Prospect | null): FormState {
  return {
    website: prospect?.website ?? "",
    contactName: prospect?.contactName ?? "",
    contactRole: prospect?.contactRole ?? "",
    email: prospect?.email ?? "",
    category: prospect?.category ?? CATEGORIES[1],
    status: prospect?.status ?? "new",
    priority: prospect?.priority ?? "medium",
    opportunity: prospect?.opportunity ?? "Guest article",
    domainRating: prospect ? String(prospect.domainRating) : "40",
    notes: prospect?.notes ?? "",
    nextFollowUpDate: prospect?.nextFollowUpDate ?? "",
    lastContactedDate: prospect?.lastContactedDate ?? "",
  };
}

export function ProspectForm(props: {
  initial: Prospect | null;
  onCancel: () => void;
  onSubmit: (input: ProspectInput) => void;
}) {
  const [form, setForm] = useState<FormState>(() => toFormState(props.initial));
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const rating = Number(form.domainRating);
    const nextErrors = validateProspectFields({
      website: form.website,
      email: form.email,
      domainRating: rating,
      nextFollowUpDate: form.nextFollowUpDate,
      lastContactedDate: form.lastContactedDate,
    });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    const website = cleanWebsite(form.website);
    props.onSubmit({
      website,
      contactName: form.contactName.trim(),
      contactRole: form.contactRole.trim(),
      email: form.email.trim(),
      category: form.category,
      status: form.status,
      priority: form.priority,
      opportunity: form.opportunity,
      domainRating: Math.round(rating),
      notes: form.notes.trim(),
      nextFollowUpDate: form.nextFollowUpDate || null,
      lastContactedDate: form.lastContactedDate || null,
    });
  }

  return (
    <form className="panel formPanel" onSubmit={handleSubmit} noValidate>
      <div className="panelHead">
        <div>
          <h2>{props.initial ? "Edit prospect" : "Add a prospect"}</h2>
          <p>Keep the next step clear and the follow up date honest.</p>
        </div>
        <button type="button" className="ghostButton" onClick={props.onCancel}>
          Close
        </button>
      </div>
      <div className="formGrid">
        <label>
          Website *
          <input
            value={form.website}
            onChange={(event) => set("website", event.target.value)}
            placeholder="example.com"
            aria-invalid={Boolean(errors.website)}
          />
          {errors.website ? <span className="fieldError">{errors.website}</span> : null}
        </label>
        <label>
          Contact name
          <input
            value={form.contactName}
            onChange={(event) => set("contactName", event.target.value)}
            placeholder="Full name"
          />
        </label>
        <label>
          Contact role
          <input
            value={form.contactRole}
            onChange={(event) => set("contactRole", event.target.value)}
            placeholder="Editor"
          />
        </label>
        <label>
          Email
          <input
            value={form.email}
            onChange={(event) => set("email", event.target.value)}
            placeholder="name@example.com"
          />
          {errors.email ? <span className="fieldError">{errors.email}</span> : null}
        </label>
        <label>
          Category
          <select value={form.category} onChange={(event) => set("category", event.target.value)}>
            {CATEGORIES.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </label>
        <label>
          Opportunity
          <select
            value={form.opportunity}
            onChange={(event) => set("opportunity", event.target.value as Prospect["opportunity"])}
          >
            {OPPORTUNITIES.map((opportunity) => (
              <option key={opportunity}>{opportunity}</option>
            ))}
          </select>
        </label>
        <label>
          Pipeline stage
          <select value={form.status} onChange={(event) => set("status", event.target.value as ProspectStatus)}>
            {STAGES.map((stage) => (
              <option key={stage.value} value={stage.value}>
                {stage.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Priority
          <select value={form.priority} onChange={(event) => set("priority", event.target.value as Priority)}>
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {priority[0].toUpperCase() + priority.slice(1)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Domain rating, 0 to 100
          <input
            type="number"
            min={0}
            max={100}
            value={form.domainRating}
            onChange={(event) => set("domainRating", event.target.value)}
          />
          {errors.domainRating ? <span className="fieldError">{errors.domainRating}</span> : null}
        </label>
        <label>
          Last contacted
          <input
            type="date"
            value={form.lastContactedDate}
            onChange={(event) => set("lastContactedDate", event.target.value)}
          />
        </label>
        <label>
          Next follow up
          <input
            type="date"
            value={form.nextFollowUpDate}
            onChange={(event) => set("nextFollowUpDate", event.target.value)}
          />
          {errors.nextFollowUpDate ? <span className="fieldError">{errors.nextFollowUpDate}</span> : null}
        </label>
        <label className="wideField">
          Notes
          <textarea
            rows={3}
            value={form.notes}
            onChange={(event) => set("notes", event.target.value)}
            placeholder="What makes this prospect a good fit, and what is the next step?"
          />
        </label>
      </div>
      <div className="formActions">
        <button type="submit" className="primaryButton">
          {props.initial ? "Save changes" : "Add to pipeline"}
        </button>
        <button type="button" className="ghostButton" onClick={props.onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export function DetailPanel(props: {
  prospect: Prospect;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onStageChange: (status: ProspectStatus) => void;
  onMarkContacted: () => void;
  onAddNote: (text: string) => void;
}) {
  const [note, setNote] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const prospect = props.prospect;
  const activity = [...prospect.activity].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <aside className="panel detailPanel" aria-label={`Details for ${prospect.website}`}>
      <div className="panelHead">
        <div className="detailHeadMain">
          <span className="contactAvatar" aria-hidden="true">
            {(prospect.contactName || prospect.website).trim().charAt(0).toUpperCase()}
          </span>
          <div>
            <p className="eyebrow">{prospect.category}</p>
            <h2>{prospect.website}</h2>
            <p>
              {prospect.contactName || "No contact yet"}
              {prospect.contactRole ? `, ${prospect.contactRole}` : ""}
            </p>
          </div>
        </div>
        <button type="button" className="ghostButton" onClick={props.onClose}>
          Close
        </button>
      </div>

      <div className="badgeRow">
        <StageBadge status={prospect.status} />
        <PriorityBadge priority={prospect.priority} />
        <DueBadge prospect={prospect} />
      </div>

      <dl className="detailGrid">
        <div>
          <dt>Opportunity</dt>
          <dd>{prospect.opportunity}</dd>
        </div>
        <div>
          <dt>Domain rating</dt>
          <dd>
            <RatingMeter value={prospect.domainRating} />
          </dd>
        </div>
        <div>
          <dt>Email</dt>
          <dd>{prospect.email || "Not recorded"}</dd>
        </div>
        <div>
          <dt>Last contacted</dt>
          <dd>{formatDate(prospect.lastContactedDate)}</dd>
        </div>
        <div>
          <dt>Next follow up</dt>
          <dd>{formatDate(prospect.nextFollowUpDate)}</dd>
        </div>
        <div>
          <dt>Added</dt>
          <dd>{formatDate(prospect.createdAt.slice(0, 10))}</dd>
        </div>
      </dl>

      {prospect.notes ? <p className="detailNotes">{prospect.notes}</p> : null}

      <label className="stagePicker">
        Move to stage
        <select value={prospect.status} onChange={(event) => props.onStageChange(event.target.value as ProspectStatus)}>
          {STAGES.map((stage) => (
            <option key={stage.value} value={stage.value}>
              {stage.label}
            </option>
          ))}
        </select>
      </label>

      <div className="detailActions">
        <button type="button" className="primaryButton" onClick={props.onMarkContacted}>
          Mark contacted today
        </button>
        <button type="button" className="ghostButton" onClick={props.onEdit}>
          Edit details
        </button>
        {confirmingDelete ? (
          <button type="button" className="dangerButton" onClick={props.onDelete}>
            Confirm delete
          </button>
        ) : (
          <button type="button" className="ghostButton dangerText" onClick={() => setConfirmingDelete(true)}>
            Delete
          </button>
        )}
      </div>

      <h3>Activity notes</h3>
      {activity.length === 0 ? (
        <p className="emptyNote">No activity recorded yet. Add the first note below.</p>
      ) : (
        <ol className="activityList">
          {activity.map((entry) => (
            <li key={entry.id}>
              <time>{formatDate(entry.date)}</time>
              <p>{entry.text}</p>
            </li>
          ))}
        </ol>
      )}
      <form
        className="noteForm"
        onSubmit={(event) => {
          event.preventDefault();
          const text = note.trim();
          if (!text) return;
          props.onAddNote(text);
          setNote("");
        }}
      >
        <label>
          Add an activity note
          <textarea
            rows={2}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="What happened, and what happens next?"
          />
        </label>
        <button type="submit" className="ghostButton" disabled={!note.trim()}>
          Add note
        </button>
      </form>
    </aside>
  );
}
