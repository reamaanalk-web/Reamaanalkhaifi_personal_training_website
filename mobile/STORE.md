# BBR iPhone app: getting into the App Store

Ready now (free):
- App icon 1024×1024 (same red icon as the web app, BBR in the corner), splash screen showing that icon like the web app's sign-in, Android icon layers.
- App name "BBR", bundle ID `com.bbr.coaching`, version 1.0.0, iPhone only (no iPad), light and dark mode.
- Photo permission wording, "no special encryption" answer for Apple (so no export paperwork).
- Build profiles in `eas.json`: `preview` (install on your own phones), `production` (App Store, build number goes up by itself).
- Linked to the Expo project @bbrs-team/bbr-training. Updates after launch go out with `eas update` (no new App Store review for small changes).

Still needed before submitting:
1. Apple Developer Program ($99 USD/year), enrolled as yourself or as a business.
2. Privacy policy page on the website (Apple asks for its link). Draft to be reviewed by you.
3. "Delete my account" inside the app (Apple rule 5.1.1(v): apps with accounts must let people delete them in the app). Needs a small database function.
4. A way for Apple's reviewer to sign in: they can't receive your email codes, so we need a review account (for example sample data or a review-only login).
5. Screenshots for the listing (iPhone 6.9" size): Today, workout player, progress, client page, library.

Listing text (draft):
- Name: BBR — BarbellbyRa2maan
- Subtitle (30 chars): Coaching with Rea'maan
- Promotional text: Your workouts from your coach, every set logged, every new best celebrated.
- Description:
  BBR is the coaching app for clients of BarbellbyRa2maan.
  • See today's workout from your coach, with sets, reps, rest and coaching tips
  • Log weight, reps and effort for every set, with a rest timer
  • Watch how-to videos for each exercise
  • Track progress: workouts done, week streak, new personal bests and a chart for each exercise
  • Send your coach a note after each workout
  Invite only: your coach adds you, then you sign in with your email.
- Keywords: personal training,workout,coach,gym,strength,fitness,Muscat,Oman,log,progress
- Category: Health & Fitness
- Age rating: 4+
- Support URL: the website. Privacy policy URL: the website's privacy page (to be added).
