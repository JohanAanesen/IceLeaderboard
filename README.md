<div align="center">

# 🧊 Ice Leaderboard

**A retro arcade high-score board for the fastest ice chuggers in the room.**

Live scores on a glowing CRT, a stopwatch to time your run, and an admin-approved
submission queue so nobody can fake their way to the top.

![Ice Leaderboard screenshot](docs/screenshot.png)

</div>

## Features

- **Arcade CRT scoreboard**: green phosphor glow, scanlines, a curved screen and a grainy white plastic cabinet. The top 3 get Space-Invaders-style red, yellow and cyan.
- **Live updates**: scores stream from Firestore, so every screen in the room updates the moment the board changes.
- **Gap to the row above**: every score shows how far behind the one ahead it is (`+0,07`).
- **Pinned podium, scrolling rest**: the top 3 always stay put; once there are more than 8 other entries the rest scroll upward in a loop (pauses on hover, and respects reduced-motion settings).
- **Built-in stopwatch**: time a run, then send it straight to the board.
- **Guest submissions with approval**: anyone can submit a time, but it only reaches the official board after an admin approves it.
- **Admin page** (`/admin`): Google sign-in, approve or reject submissions, add, edit and delete scores.
- **IcePlayer**: a spinning-record music player, because why not.

## Tech stack

[React 18](https://react.dev) · [TypeScript](https://www.typescriptlang.org) · [Vite](https://vitejs.dev) · [Tailwind CSS](https://tailwindcss.com) · [Firebase](https://firebase.google.com) (Firestore, Authentication, Hosting)

## How it works

```
 Guest ──submit──▶ submissions (pending) ──admin approves──▶ scores ──live──▶ CRT board
                         ▲                                      ▲
                         └──── admin rejects / clears           └── admin add / edit / delete
```

| Collection    | Who can read       | Who can write                                        |
| ------------- | ------------------ | ---------------------------------------------------- |
| `scores`      | Everyone           | Admins only (validated)                              |
| `submissions` | Admins only        | Anyone can create **one** pending entry; admins delete |
| `admins`      | The user themselves | Nobody (managed by hand in the Firebase console)     |

All access control lives in [`firestore.rules`](firestore.rules), not in the client. The Firebase web config in
`src/firebase.ts` is public by design.

## Getting started

You need Node 18+ and a Firebase project.

```bash
git clone https://github.com/JohanAanesen/IceLeaderboard.git
cd IceLeaderboard
npm install
npm run dev
```

The site runs at <http://localhost:5173>, and the admin page at <http://localhost:5173/admin>.

### Using your own Firebase project

Running a fork? Point it at your own backend:

1. Create a project in the [Firebase console](https://console.firebase.google.com) and add a **web app**.
2. Paste its config into [`src/firebase.ts`](src/firebase.ts) and set your project id in [`.firebaserc`](.firebaserc).
3. **Firestore**: create the database in production mode.
4. **Authentication → Sign-in method**: enable **Google** (for admins) and **Anonymous** (for guest submissions). Make sure your domain is under *Authorized domains*.
5. **Deploy the security rules**:
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase deploy --only firestore:rules
   ```
6. **Make yourself an admin**: open `/admin` and sign in. It will tell you that you aren't an admin and show your UID. In the Firestore console create a document at `admins/<your-uid>`. Any field will do; only its existence is checked.
7. On a fresh, empty board, `/admin` offers a one-click **Import original scores** button.

### Recommended: App Check

Guest submissions are open to the internet. The rules limit each visitor to one pending entry and validate every field, but
only [App Check](https://firebase.google.com/docs/app-check) stops scripts from calling Firestore directly:

1. Register your site for reCAPTCHA v3 and add it under **App Check** in the Firebase console.
2. Paste the site key into `RECAPTCHA_SITE_KEY` in [`src/firebase.ts`](src/firebase.ts).
3. Turn on enforcement for Firestore.

It's a no-op while the key is empty.

## Scripts

| Command           | What it does                         |
| ----------------- | ------------------------------------ |
| `npm run dev`     | Start the dev server with hot reload |
| `npm run build`   | Type-check and build to `dist/`      |
| `npm run preview` | Preview the production build         |

## Deployment

The site is hosted on Firebase Hosting. Pushes to `main` are built and deployed by the GitHub Actions workflow in
[`.github/workflows`](.github/workflows), and pull requests get a preview channel. Forks need to add their own
`FIREBASE_SERVICE_ACCOUNT_…` secret (see `firebase init hosting:github`).

Security rules are **not** deployed by that workflow; run `firebase deploy --only firestore:rules` when
[`firestore.rules`](firestore.rules) changes.

## Project structure

```
src/
├── components/
│   ├── CrtScoreboard.tsx   # CRT cabinet, pinned top 3, scrolling rest
│   ├── GuestSubmit.tsx     # guest score submission form
│   └── WindowBox.tsx       # retro window chrome
├── hooks/useScores.ts      # live Firestore subscription + time formatting
├── views/
│   ├── ice/                # public page: scoreboard, stopwatch, IcePlayer
│   └── admin/              # /admin: sign-in, approval queue, score editing
└── firebase.ts             # Firebase init (config, Auth, Firestore, App Check)
firestore.rules             # all access control
```

## Contributing

Issues and pull requests are welcome. For anything bigger than a small fix, please open an issue first so we can talk it
through. Before opening a PR, make sure `npm run build` passes.

## License

No license has been chosen yet. Until one is added, all rights are reserved by the author. If you'd like to use or
contribute to this project, please open an issue.
