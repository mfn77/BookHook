# BookHook

BookHook is a Firebase-based Progressive Web App (PWA) built for a private book club (originally run over WhatsApp). It combines daily reading tracking, a fairness-based penalty lottery, a gift-book exchange system, and a small social feed for book discovery and discussion.

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Configuration](#configuration)
- [Deployment](#deployment)
- [Security](#security)
- [License](#license)

## Features

### Daily Reading Tracking

- Members mark whether they read on a given day ("Read" / "Did not read"), with the logical day boundary rolling over at 06:00 local time.
- Admins can mark on behalf of any member and edit past days.
- A weekly report table shows every member's status per day, with per-week penalty/pass/clean summaries.
- Streak tracking and a tiered badge system (3/5/7/14/21/30 consecutive days), with a badge history table that can be recomputed from scratch by an admin at any time (fixes any drift from manual test edits).
- Reading check-in posts are automatically merged: if the same member has several within one hour, they collapse into a single post ("X kitap puanlaması yaptı", etc.) that expands into a chronological list on click, instead of flooding the feed.

### Lottery and Gift Books

- Members who miss two or more days in a week are automatically entered into a fairness-weighted lottery against members with a clean or single-pass record.
- Members can opt out of the **next reading week's** gift draw under Settings → App settings → Gift draw. A week runs from Monday 06:00 to the following Monday 06:00 (Türkiye time). The reservation can be made or cancelled until the start of that week. At 06:00 the preference is locked and the setting advances to the next week.
- Each calendar month allows two opted-out weeks (charged to the month of the week's Monday, not the day of booking). Cancelling before the deadline restores the allowance. Opted-out members neither give nor receive gifts for that week; normal reading records, streaks, badges, and the separate shared-book draw are unaffected.
- The authenticated `weeklyLotteryOptOut` callable validates the server clock and monthly limit in a Firestore transaction. Reservations are stored separately in `weeklyLotteryOptOuts/{uid}` and cannot be changed directly from clients. Both the scheduled weekly draw and admin redraws respect them.
- The receiving member can search for and select the book they want (with automatic cover art), with address and phone number pre-filled from their profile.
- A shipped/received confirmation flow tracks the full lifecycle of each gift, with history for completed exchanges.

### Social (Feed and Discover)

- A shared feed automatically posts reading check-ins, badges earned or lost, gift books won or received, new member sign-ups, book ratings/reviews, and library additions.
- The feed has two views: "Kulüp" (what members wrote themselves: posts, polls and reading notes), which the feed always opens on, and "Etkinlikler" (the automatic posts listed above).
- Members can also compose their own text or image posts.
- Posts and comments support emoji reactions, including a custom emoji picker.
- The feed loads the most recent posts first, with a "load older posts" control (up to five older batches) that switches to a date-jump picker for anything further back.
- Commenting on a post notifies not just its owner but everyone else already in that comment thread; comments show a relative timestamp that steps from minutes to hours to days, falling back to a full date after 9 days.
- After the first "Read" check-in of the day, the button on the Today card turns into an optional box for a sentence or anything else from that day's reading; a filled-in note is posted to the feed as a quote card. "Not now", switching tabs or leaving the app brings the button back.
- Members can be tagged with `@Name` in posts and comments (with suggestions while typing); a tagged member is always notified. Admins can write `@herkes` to notify the whole club.
- Feed notifications: reactions, comments and likes notify the post owner and everyone who commented on, reacted to or liked the post. During a two-week launch period (until 29 October 2026) every member-made post, comment, like and reaction also notifies the whole club: new posts on their phones, everything else only in the in-app notification list. Automatic posts (badges, check-ins, etc.) are not part of this.
- A Discover tab surfaces popular books by genre (via Open Library, with an internal English/original-title lookup to improve match rates on Turkish-titled catalog entries), highlights books the group has rated, and lets members submit a 1-10 rating and review, which is also shared to the feed.
- Admins can tap a Discover book's cover to rescan for a better match, search manually, or paste a direct image URL, correcting bad covers on the spot.
- A "Add to My Library" button is available anywhere a book's cover can be tapped (Discover, gifted-books history, another member's reading history).

### Other

- New members must complete their surname, phone, and address before using the rest of the app; the profile screen is enforced until saved. Existing members with incomplete profiles from before this was added receive a twice-daily reminder push until they fill it in.
- Personal reading history ("library") per member, viewable from any profile.
- Tapping a book cover or title anywhere in the app shows author, publisher, genre, and rating information (Open Library, with Google Books as a fallback).
- Personal and group book recommendations with comments and reactions.
- A Settings screen (available to both members and admins) for changing your password and per-category notification preferences (gifts, social); admins additionally see catalog maintenance tools there (cover scanning, page size, data cleanup, badge recomputation).
- Real-time push notifications (Firebase Cloud Messaging), plus scheduled reminders sent twice daily to members who have not yet checked in. Tapping a comment or reaction notification opens the specific post directly, even from a closed app.
- Installable as a PWA on mobile and desktop, with offline asset caching via a service worker.

## Tech Stack

- **Frontend**: A vanilla HTML/CSS/JavaScript application (`index.html` + `js/` + `css/style.css`), with no build step or framework dependency.
- **Backend**: [Firebase](https://firebase.google.com/) - Authentication, Firestore, and Cloud Functions (2nd gen) for push notifications and scheduled reminders.
- **Hosting**: Static hosting on GitHub Pages, with a service worker (`sw.js`) handling caching and background push delivery.
- **External data**: [Open Library API](https://openlibrary.org/developers/api) as the primary book data source, with the [Google Books API](https://developers.google.com/books) as a fallback.

## Project Structure

```
.
├── index.html               Page markup (loads the files below)
├── sw.js                    Service worker: offline caching (code is revalidated on every open) and background push.
│                            Stays at the root: a service worker only controls its own folder and the ones below it.
├── manifest.json            PWA manifest (name, icons, theme color)
├── js/
│   ├── app.js               Application logic (ES module, entry point)
│   ├── i18n.js              English translations and the language switch (loaded before first paint)
│   ├── feed.js              Feed: automatic and member posts, polls, votes/reactions, comments, pinned posts,
│   │                        reading notes after a check-in, and who is notified about feed activity
│   ├── mentions.js          @mentions in posts and comments: suggestions while typing, highlighting, "@herkes" for admins
│   ├── discover.js          Discover tab (category grid, book details, ratings, admin cover tools)
│   ├── quarterly.js         Quarterly shared-book pick (nominations, objections, bracket voting, reading) and the admin test copy
│   ├── gifts.js             Gift books tab (gift requests, shipping/receipt confirmations, gift stats, received-books grid)
│   ├── recs.js              Book recommendations (AI picks with explanations, member-to-member and club recommendations)
│   ├── worms.js             Bookworms screen (club reading streaks and the badge history shelf)
│   ├── books.js             Book lookup shared by every screen: the book info window (with "add to my list" buttons) and Google Books / Open Library search with autocomplete
│   ├── library.js           My books: currently reading, want to read and finished books (grids, moving between lists, add forms)
│   ├── notifications.js     Notifications: in-app list and unread badge, sending to members/admins, phone (push) notifications
│   ├── today.js             "Today" screen: the "Did you read today?" card and its instant "Read" button, page counts, personal goals, reading totals
│   ├── celebration.js       Full-screen celebration played after the daily check-in (wave, glow, confetti)
│   ├── reactions.js         Emoji reactions on posts, comments and recommendations (drawer, reaction bar, who reacted)
│   ├── admin.js             Admin screens: today's check-ins, edit past days, weekly report, draws and "Why?", manual draw, members
│   ├── library-import.js    Admin tool: import a member's reading-list CSV export into their library
│   └── catalog.js           Curated Discover book catalog (data only)
├── css/
│   └── style.css            Application styles (design tokens, components, layout)
├── icons/
│   ├── icon-512.png         App icon (home screen / favicon)
│   ├── icon-192.png
│   ├── apple-touch-icon.png
│   ├── favicon.png
│   ├── logo-mark.png        In-app logo (sign-in screen and sidebar), transparent background
│   └── notif-icon.png       Small monochrome icon shown in the notification bar
├── test/                    Test copy of the app (same layout; shares icons/ and functions/shared/ with the main app;
│                            its own manifest.json installs it separately as "BookHook Test")
├── firestore.rules          Firestore security rules
├── firestore.indexes.json   Firestore composite indexes
├── firebase.json            Firebase CLI config (points to the functions/ source folder)
├── .firebaserc              Firebase CLI project alias
└── functions/
    ├── package.json         Cloud Functions dependencies (firebase-admin, firebase-functions)
    ├── index.js             Cloud Functions source (push notifications and scheduled reminders)
    └── shared/              Rules used by both the app (js/app.js) and Cloud Functions
        ├── lottery.js       Weekly gift draw
        └── streak.js        Reading streaks and badges
```

## Getting Started

### Prerequisites

- A [Firebase](https://console.firebase.google.com/) project on the Blaze (pay-as-you-go) plan, required for Cloud Functions and scheduled jobs.
- The [Firebase CLI](https://firebase.google.com/docs/cli), for deploying Cloud Functions.

### Firebase Project Setup

1. Create a new Firebase project.
2. Under **Authentication**, enable the Email/Password provider (and Google, if desired).
3. Under **Firestore Database**, create a database, then paste the contents of `firestore.rules` into the Rules tab and publish.
   Then create the composite indexes from `firestore.indexes.json` with `firebase deploy --only firestore:indexes` (the feed's "Kulüp" view needs the `posts` index).
4. Under **Cloud Messaging**, generate a Web Push certificate (VAPID key).
5. In `js/app.js`, replace the Firebase configuration object (`apiKey`, `authDomain`, `projectId`, etc.) and the VAPID key with the values from your own project.

### Cloud Functions

From the repository root (where `firebase.json` and `.firebaserc` live), install dependencies and deploy:

```
cd functions
npm install
cd ..
firebase deploy --only functions
```

This provisions four functions:

- `sendPushOnNotification` - sends a push notification whenever an in-app notification document is created, unless the document is marked `push: false` (in-app only).
- `readingReminderNoon` / `readingReminderNight` - scheduled functions that run daily at 14:00 and 22:00 (Europe/Istanbul time) and notify members who have not yet checked in for the day.
- `profileCompletionReminderMorning` / `profileCompletionReminderEvening` - scheduled functions that run daily at 10:00 and 20:00 (Europe/Istanbul time) and notify any member with an incomplete profile (missing surname, phone, or address) until they fill it in. This exists only for members who joined before profile completion became mandatory at sign-up.

All scheduled functions require Cloud Scheduler, which is only available on the Blaze plan.

#### Weekly draw opt-out deployment

Deploy the rules and both affected functions from this code version before publishing the updated web app (including the `test/` copy):

```
firebase deploy --only firestore:rules,functions:weeklyLotteryOptOut,functions:weeklyLotteryDraw
```

No migration or custom composite index is required; members without reservations participate as before. The rules must be deployed so reports and redraws can read the reservation collection. Real draws can only be made for completed weeks; the manual simulation remains independent.

Run the dependency-free tests with `node --test functions/shared/lottery.test.js`.


#### Shared book selection and reset

- A new shared book requires at least three distinct active nominations. If the two-day nomination period or the one-day objection period ends with fewer than three, nominations reopen for two days, keeping valid suggestions and excluding objected-to books. No book is selected automatically.
- The knockout bracket keeps all eligible books. If the number is not a power of two, randomly allocated byes advance to the next round; no nomination is silently discarded.
- In **Settings → Administration → Maintenance tools and draw management → Shared book management**, admins can cancel a current reading period, then independently restart nominations. A cancelled reading period stays paused until the second button is used. Cancellation is archived without creating a penalty gift draw; previous gift requests and personal libraries are preserved. The new selection starts with empty nominations and votes.
- Deploy the updated rules and both affected functions before publishing the web app:

```
firebase deploy --only firestore:rules,functions:quarterlyPickTick,functions:adminQuarterlyBook
```

- Run the shared-book selection tests with `node --test functions/shared/quarterly.test.js`.

### Google Books API Key (optional)

Open Library is used as the primary book data source and requires no API key. If you want to configure Google Books as a more reliable fallback, add your own key to the `GOOGLE_BOOKS_API_KEY` constant in `js/app.js`, and restrict it to your domain in Google Cloud Console.

## Configuration

All configuration lives directly in `js/app.js` as plain constants near the top of the file:

| Constant | Purpose |
|---|---|
| Firebase config object | Identifies which Firebase project the app talks to. |
| `FCM_VAPID_KEY` | Public key used to register for Web Push notifications. |
| `GOOGLE_BOOKS_API_KEY` | Optional key for the Google Books fallback search. |
| `CLUB_START_DATE` | The date reading tracking begins for the club. |

## Deployment

1. Push all files to the `main` branch of your GitHub repository.
2. In the repository settings, under **Pages**, set the source to the `main` branch.
3. The app will be published at `https://<your-username>.github.io/<your-repo>/`.
4. Optionally, add a custom domain under **Pages → Custom domain** (four `A` records to GitHub's IPs, plus a `CNAME` record for `www`), and add that domain to **Firebase Console → Authentication → Settings → Authorized domains** — sign-in silently fails on any domain not listed there.

### First Admin Account

For security, no account can assign itself the admin role at sign-up; Firestore rules enforce that every new account is created with the `member` role.

1. Sign up normally through the app.
2. In Firebase Console, go to **Firestore Database**, open the `users` collection, and find your document.
3. Change the `role` field from `member` to `admin`, and save.

Subsequent admins do not require manual database edits: an existing admin can promote or demote any member from the in-app **Members** screen.

## Security

- The Firebase client configuration and VAPID key are public by design; Google's security model relies on Firestore rules and Authentication, not on hiding these values.
- No account can self-assign the admin role; this is enforced server-side by Firestore rules, not just in client code.
- If you use the Google Books API key, restrict it by HTTP referrer in Google Cloud Console so it can only be used from your own domain.

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.
