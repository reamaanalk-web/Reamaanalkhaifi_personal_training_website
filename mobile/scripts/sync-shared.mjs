// Copies the shared data from the web app (app/strings.js, app/library.js, app/config.js) into the mobile app,
// so the texts and the workout library have ONE source of truth: the web app's files.
// Run after changing either file:  npm run sync-shared
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const webApp = path.resolve(here, '../../app');
const out = path.resolve(here, '../src/shared/generated');
mkdirSync(out, { recursive: true });

const load = file => {
  const window = {};
  vm.runInNewContext(readFileSync(path.join(webApp, file), 'utf8'), { window });
  return window;
};
const s = load('strings.js');
const l = load('library.js');
const c = load('config.js');
const write = (name, data) => writeFileSync(path.join(out, name), JSON.stringify(data, null, 1) + '\n');
write('strings.json', s.STRINGS);
write('library.json', { cats: l.LIBRARY_CATS, workouts: l.LIBRARY });
// public Supabase settings (URL + anon key are meant to be public; the database rules protect the data)
write('config.json', { supabaseUrl: c.APP_CONFIG.supabaseUrl, supabaseAnonKey: c.APP_CONFIG.supabaseAnonKey });
// icon drawings (SVG paths) from app.js: the UI icons and the equipment icons, so both apps look the same
const appJs = readFileSync(path.join(webApp, 'app.js'), 'utf8');
const grab = name => { const m = appJs.match(new RegExp(`const ${name} = (\\{[\\s\\S]*?\\n\\});`)); if (!m) throw new Error(`${name} not found in app.js`); return vm.runInNewContext(`(${m[1]})`); };
write('icons.json', { ui: grab('ICONS'), gear: grab('GEAR_ICONS') });
console.log(`synced ${Object.keys(s.STRINGS.en).length} strings and ${l.LIBRARY.length} library workouts from app/`);
