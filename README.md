# Student Event Seat Reservation (Assignment #06)

Small web app: a student reserves 1–3 seats for a campus event. Fictional data only.

## Structure
- `logic.js` – input validation + core rules (pure functions, no DOM)
- `app.js` – user-facing output (reads the form, renders the result and table)
- `index.html`, `style.css` – page
- `tests/logic.test.js` – automated tests (Node built-in test runner)

## Run
- **In a browser:** open `index.html` (no build step, no dependencies), or use the GitHub Pages link.
- **Tests:** `npm test` (Node 18+, no dependencies to install). Tests also run automatically on every push (GitHub Actions).

## Rules
1. Student code must match `S` + 4 digits.
2. Seats: whole number 1–3.
3. Today must be `YYYY-MM-DD`; registration closes after the event deadline.
4. The same student cannot reserve the same event twice.
5. Seats cannot exceed the remaining capacity.
