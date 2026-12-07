// Connect the app to your Supabase project.
// Find both values in Supabase → Project Settings → API.
// The "anon public" key is SAFE to put here: it's meant to be public. The database
// security rules (supabase/schema.sql) decide what each person can see.
// NEVER put the "service_role" key here.
//
// While these are empty, the app runs in demo mode with sample data.
window.APP_CONFIG = {
  supabaseUrl: 'https://zwygujtpqhhzvexzsskb.supabase.co',
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp3eWd1anRwcWhoenZleHpzc2tiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY2NTY2NzYsImV4cCI6MjExMjIzMjY3Nn0.kpa1fs3TfUx7_nLxvgSAzPFOQwLqfGqPVLRLdTf10Tc'
};
