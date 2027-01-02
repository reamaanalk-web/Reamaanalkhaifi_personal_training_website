# BBR app: setup

The app lives at **https://reamaanalkhaifipersonaltrainingwebs.vercel.app/app/**.

Until it's connected to a database it runs in **demo mode** with sample clients, so you can click around as a client or as the coach. Demo data stays on the device you're using.

To go live, do the steps below once. It takes about 15 minutes.

---

## 1. Create a free Supabase project
1. Go to supabase.com, sign up, and click **New project**.
2. Name it `reamaan-training`, choose a strong database password and save it somewhere safe, then pick the region closest to you (for example Frankfurt or Mumbai for the Gulf).
3. Turn on **two-factor authentication** for your Supabase account (Account → Security).

## 2. Create the database and security rules
1. In your project open **SQL Editor → New query**.
2. Copy everything in `supabase/schema.sql`, paste it, and click **Run**. When an update adds something to the database, run the file again: it's safe to re-run and keeps your data.
3. Make yourself the coach. Run this one line, with **your** email:
   ```sql
   insert into public.invites (email, full_name, role) values ('you@example.com', 'Rea''maan', 'coach');
   ```

## 3. Login settings
In **Authentication**:
- **Sign In / Providers → User Signups**: keep "Allow new users to sign up" **on**. That sounds open, but the database turns away any email you haven't invited.
- **Sign In / Providers → Email**: keep it on, keep "Enable magic links and email OTP" on, and set **Email OTP length** to **6**.
- **Emails → SMTP Settings**: Supabase only lets you edit the email wording once you use your own sender. With Gmail: turn on 2-Step Verification, create an App password at myaccount.google.com/apppasswords, then enable custom SMTP with host `smtp.gmail.com`, port `465`, your Gmail as sender and username, the app password as password, and sender name `BBR`. (This also lifts Supabase's limit of a few emails per hour.)
- **Emails → Templates**: in both **Magic Link** and **Confirm signup**, set the subject to `Your BBR login code` and the body to:
  ```html
  <h2>Your BBR login code</h2>
  <p>Enter this code in the app: <strong>{{ .Token }}</strong></p>
  <p>It expires in 1 hour. If you didn't ask for it, you can ignore this email.</p>
  ```
- **URL Configuration**: set **Site URL** to `https://reamaanalkhaifipersonaltrainingwebs.vercel.app/app/` and add that same address under **Redirect URLs**.

## 4. Connect the app
1. Open **Project Settings → API** (or **Data API**).
2. Copy the **Project URL** and the **anon public** key into `app/config.js`:
   ```js
   window.APP_CONFIG = {
     supabaseUrl: 'https://xxxx.supabase.co',
     supabaseAnonKey: 'eyJ...'
   };
   ```
   The anon key is meant to be public. **Never** put the `service_role` key in the app.
3. Commit and push. Vercel puts it live within a minute.

## 5. Try it
1. Open the app, enter your email, and type in the code from your inbox. You'll land on **Your clients**.
2. Build a workout, invite yourself as a client using a second email, assign the workout, and log in on your phone as that client.

## 6. Before you invite lots of clients: use a proper email sender
Supabase's built-in email is only for testing (a few login emails per hour). If you set up Gmail in step 3 you're already covered; otherwise connect a free email service:
1. Sign up at resend.com (free for up to 3,000 emails a month) and verify a domain, or use any email provider with SMTP.
2. In Supabase go to **Authentication → Emails → SMTP Settings**, turn on custom SMTP, and paste the details from Resend.

---

## How clients get the app
1. In the app go to **Clients → Invite a client** and enter their name, email, and optionally WhatsApp number.
2. Tap **Send on WhatsApp**. They get the link and the email to log in with.
3. They open the link, enter their email and code, then add it to their home screen: Safari → Share → *Add to Home Screen* on iPhone, or Chrome → ⋮ → *Install app* on Android. It opens full-screen with the red R icon.

## Security, in short
- Login uses emailed one-time codes, so there are no passwords to leak.
- Only invited emails can create an account.
- The database rules (in `supabase/schema.sql`) mean each client can only read and write **their own** workouts and logs. Only the coach account can see everyone, build workouts and assign them. This is enforced on the server, not just hidden in the app.
- **Pause client** (on a client's page) blocks their access immediately and keeps their history. **Delete client permanently** removes their login, workouts, logged sets, notes, ratings and measurements.
- **Photos aren't deleted with the client.** Before you delete a client, copy their ID from **Table Editor → profiles**. Afterwards open **Storage** and delete the folder with that ID in both `avatars` (profile photo) and `progress` (progress photos). The privacy policy promises this within 30 days.
- Progress photos and body measurements are private: only that client and the coach can see them. Profile photos have a public web link.
- Clients' exercise notes, workout ratings and comments can be read by the coach. Keep other health details minimal (no medical records in the app).

## What a workout looks like in the app
The web app and the iPhone app work the same way.
- **Client, during a workout:** every exercise is on one scrolling page, with a thin progress line at the top. The table shows Previous (tap it for the date and RPE), kg, Set reps (your target), Actual reps (what the client did) and RPE. kg and Actual reps start empty; ticking a set without typing a number of reps fills in your Set reps. Your note shows as **Coach note**, and the note icon on each exercise opens a **My note** box.
- **Timer:** starts after a ticked set, or any time from the clock icon: every 30 seconds up to 5:00, or a custom time. It beeps for the last 3 seconds and once at the end. ✕ closes it.
- **Client, after a workout:** **Finish workout**, then an optional rating out of 10 and a comment.
- **Coach:** the client's page shows Set reps next to Actual reps, their note on each exercise, their rating and their comment. Slide any workout left to reschedule it, including completed ones.

If the note icon is missing, or the app says the rating couldn't be saved, run `supabase/schema.sql` again.

## Files
| File | What it is |
|---|---|
| `app/index.html` | The app page |
| `app/app.js` | All the screens |
| `app/api.js` | Talking to the database (plus demo mode) |
| `app/library.js` | The ready-made workouts |
| `app/body.js` | The body figure for measurements |
| `app/strings.js` | Every piece of text, in English and Arabic |
| `app/style.css` | Look and feel |
| `app/config.js` | Your Supabase address and public key |
| `app/sw.js`, `app/manifest.webmanifest`, `app/icons/` | Home-screen install and offline support |
| `supabase/schema.sql` | Database tables, functions, photo storage and security rules |


---

## Website booking calendar (hides times that are already booked)
The same database also powers the consultation calendar on the website. Once `app/config.js` has your Supabase details (step 4), a time one client books disappears for everyone else, and two people can't book the same time.
- The `booked_slots` table is created by `supabase/schema.sql` (step 2). If you ran it before this was added, run the file again: it's safe to re-run.
- **A client cancels?** Open **Table Editor → booked_slots** and delete that row. The time shows as free again.
- **Changing your hours?** Edit `WEEKDAY` / `SATURDAY` at the top of the booking script in `index.html`, and the matching times in the `booked_slots` policy in `supabase/schema.sql`.
