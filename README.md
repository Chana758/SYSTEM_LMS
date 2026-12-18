# Smart Nexus LMS: Library Management System (Frontend)

A bilingual (**Khmer / English**) library management system for a university or school library.
Librarians run the door, the desk and the cash box; members find books, reserve them and pay fines by KHQR on their phone.

Built with **Vue 3**, **Pinia**, **Vue Router** and **Tailwind CSS 4**. It talks to a Laravel REST API.
Case study: a university library in Phnom Penh (practicum by Sam Channa and Vyza).

- **Live demo:** [smart-nexus-lms.vercel.app](https://smart-nexus-lms.vercel.app). Tap **Admin**, **Librarian** or **Member** on the login page.
  Demo accounts are read-only and hold sample data. The free server sleeps, so the first login can take about a minute.
- Backend (Laravel API): [Chana758/SYSTEM_LMS_API](https://github.com/Chana758/SYSTEM_LMS_API)

![Dashboard](docs/screenshots/dashboard-dark.jpg)

---

## Features

### For librarians and admins
- **Dashboard** with loans, stock, members, fines, revenue in ៛/$ and visits by hour.
- **Catalogue:** books, categories, copies and batch barcode labels.
- **Members:** membership types, Excel import, sign-up QR poster, card approval and **batch card printing** (4 per A4).
- **Circulation:** scan the member card, then the book; returns, overdue list, reservations queue.
- **Fines and money:** KHQR (Riel or Dollar) or cash, deposits, a cash desk, daily cash closing. When a member pays from the same bank (e.g. ACLEDA → ACLEDA), staff confirm the transfer with the bank reference.
- **Visits:** who came in and out, and when.
- **Kiosk setup:** pair a door tablet with a one-time 6-digit code.
- **Notifications:** send a message to members by 🔔 app, 📧 e-mail or both.
- **Reports** with PDF and Excel export, login log, settings, staff, backup / restore.

### For members
- **My card:** a QR that changes every 60 seconds, for the door, the desk and self-checkout.
- Search the catalogue, reserve books, see loans, fines and payments.
- **Pay by KHQR** from any bank app; the screen turns to a green tick when Bakong confirms.

### Door kiosk
- `/kiosk`: check-in / check-out by phone card or student card, people inside, free seats, Khmer voice.
- `/kiosk/setup`: enter the 6-digit code from Admin → Settings → System → Kiosk.

### Public
- `/catalog`: search the catalogue and see where a book is, without logging in.

### AI book recommendations
Status: ✅ done · 🚧 in progress · 📋 planned. Unfinished parts are hidden from the menu (and from the demo) until they work.

A hybrid recommender that learns from what members borrow and from what the books are about, then explains each suggestion in Khmer.
It only suggests books the library really has, and puts books on the shelf first.

| Feature | Where | Status |
|---|---|---|
| **Recommended for you**: top 10 books with a reason ("because you borrowed …") | Member home | 🚧 first version uses the categories a member borrowed |
| **Similar books**: "people who borrowed this also borrowed …" | Book page, public catalogue | 📋 |
| Khmer-aware matching of titles and descriptions (Khmer has no spaces between words) | Engine | 📋 |
| New members get suggestions from their major and year | Member home | 📋 |
| Shelf and availability on every suggestion, one tap to reserve | Member home | 📋 |
| **Not interested** 👎 hides a book and similar ones | Member home | 📋 |
| **Course reading lists**: lecturers or librarians attach books to a course; members get them for the courses they study | Courses page, member home | 📋 |
| **Thesis helper**: type a topic in Khmer or English, get books and past theses on it | AI page | 📋 |
| **Ask AI**: the chatbot answers from the library's own books, never invented ones | AI page | 🚧 prototype (Groq) |
| **Books to buy**: books in high demand with few copies, and searches that found nothing | Librarian reports | 📋 |
| **AI dashboard**: suggestions shown, opened and borrowed; accuracy (Hit Rate@10) against simple baselines | Admin | 📋 |
| Members can turn recommendations off | Profile | 📋 |

### E-books and theses
The library shares theses, lecturers' handouts and books it has the right to share. They are read inside the app, not downloaded.

| Feature | Status |
|---|---|
| Read in the app, reading progress, favourites | ✅ first version |
| Access levels: **public**, **members**, **in the library only**, **abstract only** | 🚧 public and members |
| Secure reading: short-lived links, watermark with the reader's name and ID, no download by default, reading log | 🚧 short-lived links |
| **Continue reading** from the last page, bookmarks | 🚧 progress is saved |
| **Thesis repository**: student, supervisor, year, faculty, major, abstract, keywords; search by any of them | 📋 |
| Reading statistics for librarians | 📋 |
| Files kept in cloud storage, so they survive server restarts | 📋 |

### For everyone
- Khmer and English, light and dark mode, works on phones and can be installed (PWA).
- Real-time notifications (Laravel Reverb).
- Role-based pages for **admin**, **librarian** and **member**.

---

## Screenshots

| Books (Khmer) | Digital library (in progress) |
|---|---|
| ![Books in Khmer](docs/screenshots/books-km-light.jpg) | ![Digital library](docs/screenshots/digital-library.jpg) |

| Reports | Member on mobile | Admin on mobile |
|---|---|---|
| ![Reports](docs/screenshots/reports.jpg) | ![Member on mobile](docs/screenshots/mobile-member.jpg) | ![Admin on mobile](docs/screenshots/mobile-admin.jpg) |

---

## Tech stack

| Area | Tools |
|---|---|
| UI | Vue 3, Tailwind CSS 4, Heroicons |
| Build | Vite, vite-plugin-pwa |
| State and routing | Pinia, Vue Router |
| Languages | vue-i18n (Khmer, English) |
| HTTP and real time | Axios, Laravel Echo + pusher-js (Reverb) |
| Charts | Chart.js, ECharts |
| Scanning and QR | @zxing/browser, qrcode |
| E-books | epub.js |
| Export | jsPDF (+ autotable), SheetJS (xlsx) |

---

## Project structure

The code is grouped by feature. Each feature has its own pages, components, API services and Pinia store.

```
src/
├── api/              # Axios instance, endpoints, interceptors
├── features/
│   ├── auth/  catalog/  circulation/  reservation/  fines/  members/
│   ├── scanner/  visits/  digital-library/  reports/  notifications/
│   └── dashboard/  ai-chatbot/  ai-recommendation/  settings/  staff/
├── layouts/          # AdminLayout, MemberLayout
├── locales/en, km/   # translations
├── middleware/       # route guards: auth, guest, role, demo
├── router/           # one route file per feature
├── stores/           # shared stores: language, theme, branding
└── echo.js           # real-time connection (Reverb)
```

---

## Getting started

### Requirements
- Node.js 20+
- The [Smart Nexus API](https://github.com/Chana758/SYSTEM_LMS_API) running on `http://localhost:8000`, with Reverb on port `8080` and `php artisan schedule:work` (needed for KHQR payments)

### Install and run

```bash
git clone https://github.com/Chana758/SYSTEM_LMS.git
cd SYSTEM_LMS
npm install
cp .env.example .env
npm run dev          # http://localhost:5173
```

In development, Vite forwards `/api`, `/broadcasting/auth`, `/app` and `/storage` to the Laravel backend and Reverb (see `vite.config.js`).

| Variable | What to put |
|---|---|
| `VITE_API_BASE_URL` | API address; keep `/api` in development to use the Vite proxy |
| `VITE_PUBLIC_URL` | Address that phones open, used in sign-up and card QR codes |
| `VITE_REVERB_APP_KEY` | Same as `REVERB_APP_KEY` in the backend |

### On a phone

The phone and the computer must be on the same Wi-Fi. Open the **Network** address that `npm run dev` prints (e.g. `http://192.168.x.x:5173`).
To scan with the phone camera, use `npm run dev:phone`: the camera needs HTTPS.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run dev:phone` | Start the dev server over HTTPS, for phone cameras |
| `npm run build` | Build for production into `dist/` |
| `npm run preview` | Preview the production build |

The live demo runs on **Vercel**: `vercel.json` sends every page to `index.html`, so links such as `/books` work after a refresh.

---

## Team

- **Sam Channa**: frontend and backend (auth, fines and KHQR, door and kiosk, loans, notifications)
- **Vyza**: members and catalogue (MEM1, MEM2, CAT1, CAT2), testing

ITE students at the Royal University of Phnom Penh · GitHub [@Chana758](https://github.com/Chana758) · csam26176@gmail.com
