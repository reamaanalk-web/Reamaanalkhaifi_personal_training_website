// Connect the app to your Supabase project.
// Find both values in Supabase → Project Settings → API.
// The "anon public" key is SAFE to put here: it's meant to be public. The database
// security rules (supabase/schema.sql) decide what each person can see.
// NEVER put the "service_role" key here.
//
// While these are empty, the app runs in demo mode with sample data.
window.APP_CONFIG = {
  supabaseUrl: '',
  supabaseAnonKey: ''
};
