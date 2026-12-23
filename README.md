# Her Ride

Women-only ride hailing for Cairo, built as a real app: a real map, real address
search, real routes, prices calculated from the real distance, real accounts on
a server, and rides saved in a database.

This replaces the Figma Make demo. The design language (magenta on pink, Manrope,
rounded pill cards, mobile-first) is kept; the fake parts are replaced.

---

## الخطوات بالعربي (Windows)

1. نزّل Node.js LTS من <https://nodejs.org> لو مش متسطب (عندك واحد بالفعل، المهم يكون 22.13 أو أحدث).
2. فك ضغط الفولدر، مثلاً في `C:\Users\Marwan\Downloads\her-ride`.
3. افتح الفولدر في VS Code → Terminal → New Terminal.
4. اكتب الأمرين دول بالترتيب:

```powershell
npm install
npm start
```

5. افتح المتصفح على <http://localhost:4000>.

لو ظهرلك `EADDRINUSE` (البورت 4000 مشغول)، اكتب في PowerShell:

```powershell
$env:PORT=4001; npm start
```

وبعدها افتح <http://localhost:4001>.

عشان تبدأ من الأول وتمسح الحسابات والرحلات: اقفل السيرفر وامسح فولدر `data`.

---

## تفتحه من الموبايل (نفس شبكة الواي فاي)

1. على اللاب، شغّل السيرفر:

```powershell
npm start
```

2. في الترمنال هتلاقي سطرين زي دول:

```
  This machine:   http://localhost:4000
  Phone (Wi-Fi):  http://192.168.1.5:4000
```

الرقم اللي في السطر التاني (`192.168.1.5` في المثال) هو عنوان اللاب على الشبكة.

3. لو السطر التاني مش ظاهر، اكتب في PowerShell:

```powershell
ipconfig
```

واقرأ `IPv4 Address` من تحت `Wireless LAN adapter Wi-Fi`. ده نفس الرقم.

4. على الموبايل، وهو على **نفس شبكة الواي فاي**، افتح المتصفح واكتب:

```
http://192.168.1.5:4000
```

(بالرقم اللي عندك، مش 192.168.1.5 بالحرف).

5. أول مرة ويندوز هيسألك عن الفايروول: اختار **Allow access** وعلّم على **Private networks**.
   لو مظهرش السؤال أو الموبايل مش فاتح، افتح PowerShell كـ Administrator واكتب:

```powershell
New-NetFirewallRule -DisplayName "Her Ride 4000" -Direction Inbound -LocalPort 4000 -Protocol TCP -Action Allow -Profile Private
```

حاجات تستاهل تعرفها:

- السيرفر بيسمع على كل الشبكات (`0.0.0.0`) مش على `localhost` بس.
- الابليكيشن بينادي الـ API على نفس العنوان اللي فتحته منه، فمفيش `localhost` متثبت في الكود، والموبايل بيشتغل عادي.
- الموبايل واللاب لازم يكونوا على نفس الشبكة. شبكة الضيوف (Guest Wi-Fi) في بعض الراوترات بتعزل الأجهزة عن بعضها، فلو مش فاتح جرّب شبكة البيت العادية.
- ده على الشبكة المحلية بس. لو عايز لينك يفتح من أي مكان في العالم، شوف قسم النشر تحت.

---

## What is real

| Part | How it works |
| --- | --- |
| Map | Leaflet + OpenStreetMap tiles (no API key) |
| Address search | Type-ahead geocoding through Nominatim, biased to Cairo (no key) |
| Route, distance, duration | OSRM public routing API (no key) |
| Price | Computed per tier from the real distance and duration, with the breakdown shown |
| Accounts | Sign up / sign in against the server, passwords hashed with scrypt + salt, sessions in an httpOnly cookie |
| Rides | Stored in SQLite with a status timeline; History reads from the database |
| Favorites, profile | Stored in SQLite, per account |

## What is simulated (and labelled in the app)

- The driver. A demo driver is generated and the card says "Simulated demo driver.
  No real driver was dispatched."
- The ride progress. It moves on a timer: requested → finding a driver →
  driver assigned → on trip → completed. There is no real dispatch.
- Payment. No money moves anywhere. There is no payment step at all.
- Live driver tracking and safety features. Not built.

---

## Requirements

- Node.js 22.13 or newer (Node 24 recommended). The database uses Node's
  built-in `node:sqlite`, so there is nothing to compile.
- Internet access. Map tiles, address search and routing are online services.
- Windows, macOS or Linux.

## Run it

```powershell
npm install
npm start
```

`npm start` builds the client and starts the server. Open <http://localhost:4000>.

The server listens on `0.0.0.0` and prints both the localhost URL and the
Wi-Fi URL for your phone. Set `HOST` to change the bind address, `PORT` to change
the port.

For development with hot reload, use two terminals:

```powershell
npm run dev:server     # API on http://localhost:4000
npm run dev:client     # Vite on http://localhost:5173 (proxies /api)
```

## First look

On the sign-in screen press **Try the demo account** (a seeded account:
`rider@example.com`). Or press **Sign up** and make your own.

Then: type in the Destination field, pick a real place from the list, and the app
draws the actual driving route, the distance and time, and three prices. Press
**Book Ride**, review, confirm. The ride then appears in History and keeps its
status.

## Project structure

```
server/
  index.js     Express API: auth, places, quote, rides, favorites, static client
  db.js        SQLite setup (node:sqlite, with better-sqlite3 fallback)
  auth.js      scrypt password hashing, session tokens
  geo.js       Nominatim address search + OSRM routing, cached and throttled
  rides.js     Ride tiers, distance-based pricing, status lifecycle
client/
  src/App.jsx            Shell, tabs, session
  src/screens/           Auth, Home, History, Favorites, Profile
  src/components/        MapView (Leaflet), PlaceInput (type-ahead), RideSheet
  src/styles.css         The whole design system
data/her-ride.db         Created on first run
render.yaml              One-click deploy blueprint for Render
Dockerfile               For Railway, Fly, Render or any Docker host
```

## Deploy it (a public link)

Nothing here needs a code change. The server reads `PORT` from the environment
and listens on `0.0.0.0`; every API call is relative, so it works behind any host
or proxy. Build tools (Vite) are in `dependencies`, not `devDependencies`, so a
host that installs with `--omit=dev` still builds fine, and `npm start` builds and
serves in one step.

**Render, free plan, one click**

1. Push this folder to a GitHub repo.
2. On Render: **New -> Blueprint**, pick the repo, **Apply**. Render reads
   `render.yaml`, so the build command (`npm install && npm run build`), the start
   command (`npm run start:prod`), the Node version and `DATA_DIR` are already set.
3. Wait for the build, then open the URL Render gives you
   (`https://<service-name>.onrender.com`).

If you prefer a plain Web Service instead of a Blueprint: Runtime **Node**, Build
Command `npm install && npm run build`, Start Command `npm run start:prod`.

**Railway / Fly / any Docker host**

The `Dockerfile` is ready. On Railway: New Project -> Deploy from repo; it detects
the Dockerfile and sets `PORT` itself.

**The database on free hosts:** free plans give you a temporary disk, so accounts
and rides are wiped on every restart or redeploy (and free services also sleep
after a while). The app itself keeps working; it just starts empty again. To keep
the data, attach a persistent disk and point `DATA_DIR` at it (in `render.yaml` the
disk block is ready, commented out, for the starter plan).

## Changing things

- **Prices and tiers**: `server/rides.js`, the `TIERS` array. Each tier has a base
  fare, a price per km, a price per minute and a minimum fare, all in EGP.
- **Port**: `PORT` environment variable (default 4000).
- **Bind address**: `HOST` environment variable (default `0.0.0.0`).
- **Data folder**: `DATA_DIR` environment variable (default `data/`). The database
  is `DATA_DIR/her-ride.db`. Set `DATA_DIR` to a mounted disk on a host.
- **Database file**: `HER_RIDE_DB` sets the full path and wins over `DATA_DIR`.
- **Status timing**: `STATUS_FLOW` in `server/rides.js` (milliseconds after booking).

## Notes

- The three public services (OpenStreetMap tiles, Nominatim, OSRM) are free
  community services. Nominatim calls are cached and limited to one per second on
  the server, as its usage policy requires. For real traffic, use a paid tile
  provider and a hosted routing engine.
- Durations are OSRM's free-flow estimates, not live Cairo traffic.
- `npm install` may pull `better-sqlite3` as an optional package. If it cannot
  build on your machine, nothing breaks: the app uses Node's built-in SQLite.

## Before this goes to real users

Needed, in rough order:

1. HTTPS and a real domain (the session cookie is not marked `secure` yet).
2. Password reset and email verification.
3. A driver app and real dispatch (the current driver is simulated).
4. Payments, with a provider that supports Egypt.
5. Live tracking, trip sharing, and an emergency button.
6. A real tile/routing provider with an SLA instead of the public services.
7. Data protection work: ride location history is personal data.
