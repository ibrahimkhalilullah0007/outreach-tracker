# Outreach Tracker

A small full stack app to track SEO outreach, built with React, Node.js, TypeScript, Express and MongoDB.

Live demo: link will be added after Vercel connection.
GitHub repository: link will be added after GitHub connection.

The live demo runs the client with sample data stored in the browser, so it works with no server and no sign up. The full version in this repository runs the Express API with MongoDB, and the client uses that API automatically when the server is running.

## What it does

1. Keep a list of outreach prospects, with website, contact name, email and status.
2. Add a new prospect in seconds.
3. Move a prospect from new to contacted to replied, and mark a win or a loss.
4. Filter the list by status, so follow up work stays clear.
5. Keep notes on each prospect, so the next message has context.
6. Search the list by website, contact name or email, together with the status filter.
7. Set a next follow up date on each prospect. Follow ups due today or overdue stand out, and a due only filter shows what needs attention first.
8. Download the visible list as a CSV file, with website, contact name, email, status, next follow up date and notes.

## Who it is for

Ibrahim Khalil Ullah, SEO and outreach specialist and full stack developer. This is a personal project, built in December 2026 to show real full stack work and to help with daily outreach. The sample prospects in the seed data are examples only. They are not real clients and they are not real results.

## Stack

1. Client: React with TypeScript and Vite.
2. Server: Node.js with TypeScript and Express.
3. Data: MongoDB with Mongoose when a connection is set, with a safe in memory store when it is not set.
4. Language: TypeScript on both sides.

## How to run it

1. Start the server.
   1. Go to the server folder.
   2. Copy `.env.example` to `.env` if you want MongoDB. Leave it out to use the in memory store.
   3. Run `npm install`.
   4. Run `npm run dev`.
   5. The API runs at `http://localhost:4000`.
2. Start the client.
   1. Go to the client folder.
   2. Run `npm install`.
   3. Run `npm run dev`.
   4. Open the address Vite prints, usually `http://localhost:5173`.
3. Try it.
   1. Add a prospect with the form.
   2. Change its status from the list.
   3. Filter by status to see only the work that needs attention.
   4. Search for a prospect by website, name or email.
   5. Set a next follow up date, then tick Due follow ups only to see what needs attention first.
   6. Download the visible list as a CSV file.

## API

1. `GET /health` returns ok when the server is up.
2. `GET /api/prospects` returns the full list.
3. `POST /api/prospects` adds one prospect. Website is required. Next follow up date is optional.
4. `PATCH /api/prospects/:id` changes status, notes or next follow up date.
5. `DELETE /api/prospects/:id` removes one prospect.

## Status values

1. new
2. contacted
3. replied
4. won
5. lost

## What this proves to an employer

1. Building a complete product across client and server, with one TypeScript codebase style on both sides.
2. Designing a REST API with clear routes for create, read, update and delete work.
3. Working with MongoDB through Mongoose, with a safe fallback when no database is connected.
4. Shipping useful product details, including search, filters, due date warnings and CSV export.
5. Keeping demo data honest and clearly marked as sample data.

## Notes on honesty

This project does not claim client results. Any traffic, link or ranking number on a portfolio or a CV needs its own real proof. The seed data here is clearly marked as sample data, and it should stay that way.
