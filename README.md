# Al Saedy Statistics (إحصائيات الصاعدي)

Standalone statistics app for Al-Saedy Polyclinic, built from the "Al Saedy Statistics" design.
Reports: Ministry of Health statistics, doctor statistics, unpaid services, paid services, laboratory, radiology, pharmacy sales.

Stack: React 19, Vite 8, Tailwind CSS 4, shadcn/ui (radix, RTL), TanStack Router + Query, axios, react-hook-form + zod.

## Run

```bash
cp .env.example .env   # set VITE_API_PORT (dev) / VITE_BASE_URL (production build)
npm install
npm run dev
```

The API is AlSaedy-HIS-Backend (`/api/v1`). Login uses the same account and endpoint as
AlSaedy-HIS-Frontend (`POST /auth/login-direct`, tokens in localStorage, silent refresh on 401).

## Layout

- `src/pages/` — login and the reports
- `src/components/report/` — page header, stat cards, date-range filter, pagination…
- `src/components/layout/` — sidebar + header shell
- `src/services/`, `src/hooks/` — API calls and TanStack Query hooks
- `src/i18n/` — Arabic (default, RTL) and English strings
- `src/index.css` — brand tokens (navy #102B4E, red #ED1C24, sky #2399D6; Cairo + El Messiri)

Report filters are kept in the URL (`/moh?from=2026-11-15&to=2026-12-14`), so a report link can be shared.
"Export to Excel" downloads a UTF-8 CSV that Excel opens with Arabic intact.
