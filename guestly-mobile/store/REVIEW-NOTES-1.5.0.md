# Guest-ly 1.5.0: App Review notes (Apple Watch app)

Written Nov 11 2026. 1.5.0 is 1.4.0 plus the Apple Watch app. store/metadata.json and
REVIEW-NOTES-1.4.0.md stay as they are until 1.4.0 is released; this file is what goes into
App Store Connect for 1.5.0. Submission only on Nicolas's `SUBMIT IOS`.

## What changed for review in 1.5.0

- New: Apple Watch app (`com.zcventures.guestly.watchkitapp`, watchOS 10) and its watch widgets.
  The watch never signs in and makes no network requests. The iPhone app sends it a summary over
  WatchConnectivity and runs every action.
- No new data collected, no new permission, no new provider. App Privacy label: no change from 1.4.0.
- Ask on the watch uses the text entry watchOS gives (keyboard, Scribble, dictation). The app has no
  microphone purpose string on the watch and records no audio.
- Fix in build 51: a question from the watch goes to the Coordinator only if the person already
  allowed it on the iPhone permission screen (5.1.2(i)). Before, the watch path skipped that check.
- Build 51: the watch is always on for `demo-review` (WATCH_ALWAYS in src/features/watch/snapshot.ts),
  so the reviewer sees it without a flag row.

## What's new in 1.5.0

en-US:

Guest-ly is now on Apple Watch. See your countdown, replies, today's tasks and budget on your wrist. Answer what needs you and ask the Coordinator without taking out your phone. On the wedding day: what is happening now and what comes next, guest check-in at the door, and one tap to shift the timeline if you are running late.

es-MX:

Guest-ly ahora está en Apple Watch. Mira tu cuenta regresiva, las confirmaciones, las tareas de hoy y el presupuesto en tu muñeca. Responde lo que te necesita y pregúntale al Coordinador sin sacar el teléfono. El día de la boda: lo que pasa ahora y lo que sigue, registro de invitados en la puerta y un toque para mover el cronograma si van tarde.

## Apple Watch screenshots (store/screenshots/watch)

416 x 496 (Series 10 and 11, 46 mm), no alpha, fictional data.

- en-US (10): countdown, replies, needsyou, today, nownext, door, runninglate, ask, budget, weddings.
- es-MX (4): countdown, needsyou, today, door.
- No guest pages in the store set: guests have no release path yet.

## Open before submit

- 1.4.0 has to be out of review first. Apple takes one version at a time, and a version waiting
  for developer release also blocks the next one, so Nicolas presses Release on 1.4.0.
- Build: 51 or later (has the consent fix and demo-review always on). Not build 49 or 50.
- Feature flags. The 1.4 flags from REVIEW-NOTES-1.4.0.md stay on for the review wedding in production.
  - MW_WATCH: the Apple Watch app for couples and planners. The review wedding does not need it
    (always on in the build). Real weddings do: the portal branch feat/watch-api (7ef7004e, clean
    merge onto main) has to be deployed in production before the videos go out, or no couple can
    turn the watch on in "New in Guest-ly".
- MW_TRAVEL_WINDOWS stays off, as in 1.4.0.
- A pass on a real Apple Watch (Nicolas, TestFlight): the watch shows the wedding after the iPhone
  app is opened once, a task ticks, Ask answers.
- Release type: MANUAL, as always.

## review_notes_en (paste as is)

Guest-ly is the free companion app to a wedding service couples set up at guest-ly.com. Couples can also create their account in the app; planner accounts are created by their agency. The app has no In-App Purchase, subscription or price.

DEMO WEDDING (all data fictional): Camila & Andrés, 21 March 2027.
GUEST: tap "Open my invitation", enter code CAMAND, type Whit and pick Whitney Adler, then allow notifications or tap Not now. You can RSVP, read the schedule, ask the Concierge (try the Dress code chip) and open the day-of screen.
COUPLE: on the entrance tap "I'm the couple or the planner" and sign in with review@guest-ly.com (password in the Sign-in information fields). Tabs: Home, Guests, Guest Messages, Coordinator and Tools (wedding site, budget, tasks, seating, door check-in). Settings is the gear on Home.

NEW IN 1.5: APPLE WATCH APP
TO SEE IT: sign in on the iPhone as the COUPLE above and leave Guest-ly open, then open Guest-ly on the paired Apple Watch. Swipe through the pages: countdown, replies, messages that need you, today's tasks, budget, team and Ask. Signed in as the GUEST above, the watch shows the countdown, the guest's schedule and their check-in pass. Signed out, it shows only "Open Guest-ly on your iPhone".
HOW IT WORKS: the watch app has no sign-in and makes no network requests. The iPhone app sends it a summary of the wedding over WatchConnectivity, and every action on the watch (tick a task, check in a guest, ask a question) is carried out by the iPhone app with the same account. No new data is collected and no new permission is requested.
ASK: the question is entered with the text entry watchOS provides; the app records no audio. It goes to the same Coordinator as on the iPhone, and only after the person allowed it on the iPhone permission screen described under AI. Until then the watch sends nothing and says to allow it on the iPhone.
WEDDING DAY: on the wedding date the watch also shows Now and Next, door check-in by name and a 15-minute shift of the timeline. The demo wedding is before its date, so the watch shows the planning pages.

AI: the guest Concierge and the couple/planner Coordinator are AI features, labelled as AI. Questions the AI cannot answer go to the couple; nothing is guessed. Before a couple or planner first sends anything to the Coordinator, a permission screen names Anthropic (Claude API), says what is sent (their messages and the wedding details the chat reads) and why, with "Allow and continue" and "Not now"; "Not now" sends nothing (5.1.2(i)). Services: Anthropic (Claude API) for the AI, Supabase for database and sign-in, Resend for email, Netlify for the backend, Expo push for optional notifications, and a backend we operate for opt-in WhatsApp messages (WhatsApp Business API). No payment processor is integrated.
CAMERA: only to scan a guest's QR pass at door check-in and, for couples and planners, to photograph a floor plan or a receipt. No audio or video is recorded. NOTIFICATIONS are optional.
ACCOUNT DELETION: Settings > Delete account deletes the account immediately. The shared demo logins are protected so every reviewer can use them; to test deletion, create an account with "Getting married? Create your account".
PLANS are sold only on the web. On the United States storefront only, the locked home of a new account shows "Choose your plan", which opens guest-ly.com in Safari (guideline 3.1.1(a)). On every other storefront the app shows no price, purchase wording or link.

ON THE IPHONE (as reviewed in 1.4): Tools > Day-of on the demo wedding has "Preview the day": pick a moment and the screen runs as it would at that time. Nothing done in the preview is saved; the control exists only on demo weddings. A Coordinator plan changes nothing until the person taps "Run N actions". After the wedding day a "Your feedback" card can open our feedback page and may ask iOS once for Apple's rating prompt (SKStoreReviewController).
