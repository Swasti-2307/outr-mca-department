# OUTR MCA Department Website

## Stack
HTML, CSS, browser JavaScript, Node.js, Express, MySQL-compatible TiDB Cloud.

## Run locally
1. Install Node.js 20 or newer.
2. Extract this project and open its folder in a terminal.
3. Run `npm install`.
4. Copy `.env.example` to `.env`.
5. Fill in the TiDB connection values in `.env`.
6. Run `npm start`.
7. Open http://localhost:3000.

The server creates the `users` table automatically at startup. The database account must have permission to create tables, or run `schema.sql` in TiDB SQL Editor first.

## Render deployment
- Push the project to GitHub.
- Create a Render Web Service connected to the repository.
- Build command: `npm install`
- Start command: `npm start`
- Add environment variables from `.env.example` in Render, using the actual TiDB connection values.
- Set `NODE_ENV=production`.
- Set a long random `SESSION_SECRET`.
- Keep `DB_SSL=true`.
- Deploy and test `/health`, `/register.html`, and `/login.html`.

Do not commit `.env` or put database credentials in frontend files.
