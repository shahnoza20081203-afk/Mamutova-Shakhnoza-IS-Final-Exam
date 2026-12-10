# KBTU Campus Store

## Course and team information

| Field | Value |
|---|---|
| Lecture / practice time | **Fill in** |
| Group number and name | **Fill in** |
| Team number | **Fill in** |
| Project | KBTU Campus Store |

| Student ID | GitHub username | Contribution |
|---|---|---|
| Fill in | Fill in | Fill in |

Add one row per team member. The student column must contain IDs only, without names. Each member should make their own commits from their own GitHub account.

## What the system does

KBTU Campus Store is a student merch shop demo. Visitors can browse and search products, see product details, select available variants, add items to a cart, place pickup orders, view QR pickup codes, and leave product ratings and reviews. The admin area supports inventory and discount management. A BI dashboard summarizes shop activity.

## Run locally

Requirements: Node.js and a local PostgreSQL database.

1. Create a PostgreSQL database named `kbtu_shop`.
2. Copy `.env.example` to `.env` only if `.env` does not already exist. If it already exists, keep its database settings and add `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and a long random `SESSION_SECRET`. Keep `.env` private.
3. Install dependencies with `npm install`.
4. Apply `seed/schema.sql` to create or extend tables. Run `seed/demo-data.sql` only for a new, empty database; skip it if `kbtu_shop` already contains the shop products, so the sample catalog is not duplicated.
5. Start the app with `npm start` and open the `PORT` value from `.env` (default `http://localhost:3000`).

## Four demo components

| Component | Status in this demo |
|---|---|
| More than five functions | Catalog, filters, product details, variants, cart, checkout, reviews, discounts, pickup scheduling, QR pickup, BI, inventory tools. |
| Two languages | English and Russian UI; use the language toggle. Product names and SKU values stay as entered. |
| Search | Products and categories, plus matching review text. |
| Admin panel | Admin login with server-side role checks; create, read, update stock/discount, and deactivate products. |

This is an academic demo. Payment processing and public production deployment are not included.

## Project structure

- `src/` — Express server and browser app (`index.html`, `app.js`, `styles.css`).
- `seed/` — schema setup and repeatable sample data.
- `docs/` — aim, competitor review, SWOT, use-case and ER diagrams.
- `AI_USAGE.md` — AI tools used and how their output was checked.
- `.env.example` — settings template only; secrets belong in ignored `.env`.
# Mamutova-Shakhnoza-IS-Final-Exam
