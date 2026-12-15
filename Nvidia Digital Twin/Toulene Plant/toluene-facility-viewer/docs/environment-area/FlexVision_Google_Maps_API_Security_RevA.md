# Flex-Vision Google Maps API Security — Rev A

**Status:** Proposed · implement with Environment Area geospatial work<br />
**Goal:** Keep Maps credentials out of git, out of the public bundle by default, and behind admin gates.

## Key separation

| Variable | Where used | Google Cloud restrictions |
|----------|------------|---------------------------|
| `GOOGLE_MAPS_API_KEY` | Server only (`lib/server/google-maps.ts`, `/api/maps/*`) | Application: IP (local/dev) or none on Vercel + API restriction to Geocoding (and only approved REST APIs) |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Browser Maps JavaScript API only (optional; leave blank until needed) | Application: HTTP referrers for localhost + flexvision.pro + Vercel previews; API restriction to Maps JavaScript API only |

Never reuse one unrestricted key for both. Never commit real values. `.env*` is gitignored except `.env.example`.

## Application controls (this repo)

1. Server helper never returns the key to clients.
2. `GET /api/maps/geocode` and `GET /api/maps/status` require the admin access cookie.
3. `proxy.ts` redirects unauthenticated `/api/maps/*` traffic to admin sign-in.
4. Geocode responses are `Cache-Control: no-store`; upstream request URLs (which contain the key) are not forwarded.
5. Browser key stays empty until a **separate** referrer-restricted key exists.

## Google Cloud Console checklist

1. Create **two** API keys (or rotate the exposed one into a server-only key).
2. Server key → API restrictions: Geocoding API (add others only when coded).
3. Browser key (later) → API restrictions: Maps JavaScript API only; HTTP referrers as in `.env.example`.
4. Disable unused Google Maps Platform APIs on the project.
5. Enable billing alerts / quotas.
6. If a key was pasted in chat or committed: **rotate** it and delete the old key.

## Vercel

Store `GOOGLE_MAPS_API_KEY` as a **Sensitive** environment variable for Production / Preview / Development. Do not set `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` in Production until referrers are locked.

## Calls from the admin UI

Use the proxy (cookie sent automatically when signed into admin):

- Status: `GET /api/maps/status`
- Forward: `GET /api/maps/geocode?address=...`
- Reverse: `GET /api/maps/geocode?lat=...&lng=...`

Do not call `maps.googleapis.com` with the server key from browser JavaScript.
