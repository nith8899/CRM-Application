# Enterprise CRM — notes for Claude

- Stack: `backend/` Node 22 + Express + PostgreSQL (tables in schema `crm`), `frontend/` React 19 + Vite. See `README.md`.
- Run: `npm run db:setup`, `npm run build && npm start` → http://localhost:4000 (admin / Crm@Demo2026). Tests: `npm test`.
- **UI target:** the reference design at https://crm-admin-portal-web.vercel.app/ is the agreed look and feel.
  Read `docs/ui-reference/README.md` (review, layout, screen-by-screen patterns, porting checklist) and
  `docs/ui-reference/tokens.css` (full light/dark token set) before any frontend/UI work, and converge on it.
