# Outreach Tracker

A full stack link building pipeline built by Ibrahim Khalil Ullah. It keeps every outreach prospect, pitch and follow up in one calm workspace, so the next action is always obvious and nothing quietly slips past its date.

Live demo: https://outreach-tracker-beige.vercel.app

## What it does

Outreach work fails in the gaps between messages. This app closes those gaps. Each prospect moves through five clear stages, from New to Contacted, Replied, Won or Lost. Follow up dates surface the work that needs attention today, and the summary header shows the health of the whole pipeline at a glance.

## Customer journey

For a freelancer or marketer who runs link building outreach and wants every follow up to happen on time.

1. Add a prospect with the website, contact, category, opportunity, priority, domain rating, notes and follow up date.
2. See who needs attention from the summary and pipeline ribbon, with reply rate, overdue and due today counts, placements won and stage counts. Select a stage card to filter the list.
3. Work the list in table or board view, with search and filters for stage, category, priority and follow up timing, plus sorting.
4. Open a prospect to move its stage from New to Contacted, Replied, Won or Lost, log contact today so the next follow up lands four days out, add activity notes, or edit the details.
5. Export the filtered prospects to CSV for a spreadsheet or a client report, then clear the next follow up. The demo starts with sample prospects, edits save in the browser only, and Reset sample data restores the sample set.

## Key features

1. A computed summary header with total prospects, reply rate, overdue and due today counts, placements won, win rate and average domain rating. Every number is calculated in code from the prospects on screen.
2. A pipeline view with a proportional stage bar and clickable stage cards that filter the list.
3. Table and board views of the same pipeline, so you can scan rows quickly or work stage by stage.
4. Due date highlighting that marks overdue rows, due today rows and upcoming follow ups with clear labels.
5. Search plus filters for stage, category, priority and follow up timing, with sorting by follow up date, domain rating, priority, newest first or website name.
6. A detail panel for each prospect with contact details, opportunity type, domain rating meter and a dated activity timeline.
7. Activity notes you can add as conversations move, plus a one tap action that logs contact today and sets the next follow up four days out.
8. Add and edit forms with validation for the website, email, domain rating and date order.
9. CSV export of the currently filtered prospects, ready for a spreadsheet or a client report.
10. Demo mode that saves your edits in the browser with localStorage, plus a reset button that restores the sample set.

## Stack

1. Client: React 18, TypeScript and Vite, with hand written CSS and no UI library.
2. Server: Node.js, Express and TypeScript, with a REST API for prospects.
3. Data: MongoDB through Mongoose when a connection string is provided, with an in memory store as a friendly fallback for local runs.
4. Quality: ESLint, Prettier and strict TypeScript checks on the client, and a TypeScript build on the server.

## How to run

Run the client on its own for the demo experience:

```bash
cd client
npm install
npm run dev
```

Run the full stack version with the API:

```bash
cd server
npm install
npm run dev
```

Then start the client in a second terminal with the commands above. The client checks for the API on port 4000 and falls back to demo mode when the API is not running, so the interface always works.

To use MongoDB, copy the example environment file in the server folder, set your own connection string there, and restart the server. Never commit a real connection string.

Quality checks:

```bash
cd client
npm run lint
npm run format:check
npm run typecheck
npm run build
```

```bash
cd server
npm run build
```

## Architecture

The project is a real client and server application, not a static mockup.

1. The client in the client folder is a React and TypeScript single page app. Pure pipeline logic lives in src/model.ts, covering summary maths, due date rules, filtering, sorting, stage transitions, validation and CSV building. Presentational pieces live in src/components.tsx, and src/App.tsx owns state and wires every control to that logic.
2. The server in the server folder is an Express and TypeScript REST API with endpoints to list, create, update and delete prospects. It validates status, priority, domain rating and date fields before anything is stored.
3. The data model is shared in shape between client and server. A prospect carries website, contact details, category, pipeline stage, priority, opportunity type, domain rating, notes, last contacted date, next follow up date and a dated activity timeline.
4. When the API is running, the client reads and writes through it. When the API is absent, as on the public demo, the client falls back to demo mode and persists the same model in browser localStorage, so every feature still works end to end.
5. Key decisions: summary numbers are always computed from the current prospects rather than stored, stage changes and contact logging are pure functions that append to the activity timeline, and the interface uses hand written CSS with no UI library so the bundle stays light.

## Tests

Unit tests cover the core logic in src/model.ts, including reply rate and win rate maths, due date classification, stage transitions, filtering, sorting, form validation, CSV escaping and sample data integrity.

```bash
cd client
npm test
```

## Honest limitations

1. The public demo runs on invented sample data in the browser. It is a portfolio demonstration, not a live client system.
2. There is no authentication or user account system yet, and the demo data lives in one browser only.
3. The server stores data in memory unless a MongoDB connection string is provided, and the public demo does not host the server.
4. A production version would add authentication, a hosted database, per user workspaces, email sending integration and reminder notifications.

## Sample data note

This is a portfolio project built in December 2026. The live demo runs on sample data. Every website, person, note and number in the demo is invented for demonstration, and the summary figures are computed from that sample set. Nothing here is a real client, a real placement or a real result.

## Author

Ibrahim Khalil Ullah, SEO and outreach specialist and full stack developer. More projects live on the GitHub profile linked from this repository.
