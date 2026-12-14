export const journeyAudience =
  "For a freelancer or marketer who runs link building outreach and wants every follow up to happen on time.";

export const journeySteps = [
  {
    title: "Sign in or enter the demo",
    text: "Use your own account when the local server is running, or enter the clearly labelled demo workspace to explore sample prospects with no sign up.",
  },
  {
    title: "Add a prospect",
    text: "Use Add prospect to save the website, contact, category, opportunity, priority, domain rating, notes and follow up date in one place.",
  },
  {
    title: "See who needs attention",
    text: "The summary and pipeline ribbon show reply rate, overdue and due today counts, placements won and stage counts. Select a stage card to filter the list.",
  },
  {
    title: "Work the list and act",
    text: "Switch between table and board views, search and filter, then open a prospect to move its stage, log contact today, add a note, or edit the details.",
  },
  {
    title: "Export and keep going",
    text: "Export the filtered prospects to CSV for a spreadsheet or a client report, then return to the pipeline and clear the next follow up.",
  },
];

export function HowItWorks() {
  return (
    <section className="panel journeyPanel" aria-label="How it works">
      <div className="journeyHead">
        <p className="eyebrow">How it works</p>
        <h2>From first prospect to placement won</h2>
        <p className="journeyAudience">{journeyAudience}</p>
      </div>
      <ol className="journeySteps">
        {journeySteps.map((step, index) => (
          <li key={step.title} className="journeyStep">
            <span className="journeyNumber" aria-hidden="true">
              {index + 1}
            </span>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
          </li>
        ))}
      </ol>
      <p className="journeyNote">
        The demo workspace starts with sample prospects. Your edits save in this browser only, and Reset sample data
        restores the sample set whenever you want a clean start. Your own account keeps a separate workspace on the
        server.
      </p>
    </section>
  );
}
