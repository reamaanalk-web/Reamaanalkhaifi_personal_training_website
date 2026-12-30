# BBR mobile app (React Native + Expo)

The native iOS app for BBR. It uses the **same Supabase database** as the web app in `../app/`,
so coaches and clients see the same data on the web and on the phone.

- Screens live in `src/app/` (Expo Router: every file is a screen; `(coach)` and `(client)` are the two tab sets).
- Texts, the workout library and the Supabase settings are copied from the web app: run `npm run sync-shared`
  after changing `app/strings.js`, `app/library.js` or `app/config.js`.
- Business rules shared with the web app are in `src/shared/logic.ts` (for example the workout time estimate).
- This folder is excluded from the Vercel deployment by `../.vercelignore`, so the website and web app are unaffected.

Run locally: `npm install`, then `npx expo start`.
