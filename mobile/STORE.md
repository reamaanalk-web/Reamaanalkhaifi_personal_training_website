# BBR iPhone app: getting into the App Store

Ready now (free):
- App icon 1024×1024 (same red icon as the web app, BBR in the corner), splash screen showing that icon like the web app's sign-in, Android icon layers.
- App name "BBR", bundle ID `com.bbr.coaching`, version 1.0.0, iPhone only (no iPad), light and dark mode.
- Photo permission wording, "no special encryption" answer for Apple (so no export paperwork).
- Build profiles in `eas.json`: `preview` (install on your own phones), `production` (App Store, build number goes up by itself).
- Linked to the Expo project @bbrs-team/bbr-training. Updates after launch go out with `eas update` (no new App Store review for small changes).

Still needed before submitting:
1. Apple Developer Program ($99 USD/year), enrolled as yourself or as a business.
2. Privacy policy: the page is on the website at `/privacy.html`. Keep it in step with what the app collects (now also exercise notes, workout ratings and comments, body measurements and progress photos), and give the same answers in the App Privacy section of the listing.
3. Account deletion: done the coach's way. Clients tap "Request account deletion" on Profile, which emails the coach; the coach deletes from the client's page. In the note to Apple's reviewer, explain: "Accounts are created only by the coach (invite-only, no sign-up). Clients can request deletion in the app (Profile → Request account deletion); the coach deletes the account and all data within 30 days." Photos are not removed with the account yet: delete the client's folders in Supabase Storage too (see `app/SETUP.md`). If Apple insists on instant self-deletion, add a client "Delete my account" button (small change, needs one database function).
4. A way for Apple's reviewer to sign in: they can't receive your email codes, so we need a review account (for example sample data or a review-only login).
5. Screenshots for the listing (iPhone 6.9" size): Today, workout page, rating screen, progress, client page, library. Take them after the December 2026 redesign, not from older pictures.

Listing text (draft):
- Name: BBR — BarbellbyRa2maan
- Subtitle (30 chars): Coaching with Rea'maan
- Promotional text: Your workouts from your coach, every set logged, every new best celebrated.
- Description:
  BBR is the coaching app for clients of BarbellbyRa2maan.
  • See today's workout from your coach on one page, with sets, reps, rest and coach's notes
  • Log weight, reps and effort for every set, next to what you did last time
  • Rest timer with sound, or start your own timer whenever you need it
  • Watch how-to videos for each exercise
  • Track progress: workouts done, week streak, new personal bests and a chart for each exercise
  • Add body measurements and private progress photos
  • Write a note on any exercise, then rate the workout out of 10 and leave your coach a comment
  Invite only: your coach adds you, then you sign in with your email.
- Keywords: personal training,workout,coach,gym,strength,fitness,Muscat,Oman,log,progress
- Category: Health & Fitness
- Age rating: 4+
- Support URL: the website. Privacy policy URL: the website's privacy page (to be added).
