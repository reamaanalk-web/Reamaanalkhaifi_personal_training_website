// @ts-nocheck
// Generated from app/app.js by scripts/sync-shared.mjs. Do not edit here.
export const GEAR: [string, (n: string) => boolean][] = [
  ['barbell', n => /barbell|back squat|front squat|^deadlift|weighted pull-up/.test(n) || (/bench press/.test(n) && !/dumbbell|machine/.test(n))],
  ['dumbbells', n => /dumbbell|goblet|hammer curl|lateral raise|rear delt|biceps curl|scaption|floor press|single-arm row|farmer carry|bulgarian split squat|overhead triceps extension|chest-supported/.test(n)],
  ['kettlebell', n => /kettlebell|suitcase carry|half-kneeling press/.test(n)],
  ['cable', n => /cable|pushdown|face pull|pallof|woodchop|\bchop\b|straight-arm pulldown/.test(n)],
  ['machine', n => /machine|leg press|leg extension|leg curl|lat pulldown|assisted pull-up|back extension/.test(n) && !/rowing machine/.test(n)],
  ['bench', n => /bench|incline (dumbbell|press|push-up)|hip thrust|bulgarian|chest-supported/.test(n)],
  ['box', n => /box jump|depth jump|step-up/.test(n)],
  ['band', n => /band|clamshell|donkey kick|fire hydrant|frog pump/.test(n)],
  ['stabilityball', n => /ball wall squat|ball dumbbell|ball cobra|stability ball/.test(n)],
  ['medball', n => /medicine ball/.test(n)],
  ['foamroller', n => /foam roll/.test(n)],
  ['treadmill', n => (/treadmill|\brun\b|\bjog\b|power walk/.test(n)) && !/cone/.test(n)],
  ['bike', n => /\bbike\b|\bride\b/.test(n)],
  ['rower', n => /rowing|easy row|hard row|cool-down row/.test(n)],
  ['stairs', n => /stair|steady climb|warm-up climb/.test(n)],
  ['jumprope', n => /jump rope/.test(n)],
  ['ladder', n => /ladder|in-in-out-out|ickey|two feet in each square|lateral in-out/.test(n)],
  ['cones', n => /cone|shuttle|t-drill|box drill|zig-zag/.test(n)],
  ['pullupbar', n => /pull-up|hanging/.test(n) && !/assisted|weighted/.test(n)],
  ['abwheel', n => /ab wheel/.test(n)],
  ['strap', n => /strap/.test(n)],
  ['mat', n => /plank|dead bug|bird dog|bridge|crunch|hundred|roll-up|rolling like|leg circle|single-leg stretch|double-leg stretch|scissors|criss-cross|spine stretch|\bsaw\b|swan|swimming|teaser|side-lying|cobra|child|cat-cow|pose|pelvic|knee-to-chest|figure-four|twist|frog stretch|lying|supine|heel tap|mermaid|rest position|happy baby|relaxation|downward dog|pigeon|forward fold|butterfly|90\/90|thread the needle|quadruped|open book|clamshell|donkey|fire hydrant|frog pump|mountain climber|push-up|v-up/.test(n)]
];
export const COMMON: string[] = ['Back Squat', 'Goblet Squat', 'Front Squat', 'Bulgarian Split Squat', 'Walking Lunge', 'Reverse Lunge', 'Step-Up', 'Leg Press', 'Leg Extension', 'Leg Curl', 'Romanian Deadlift', 'Deadlift', 'Kettlebell Deadlift', 'Hip Thrust', 'Glute Bridge', 'Cable Kickback', 'Calf Raise', 'Bench Press', 'Dumbbell Bench Press', 'Incline Dumbbell Press', 'Push-Up', 'Seated Shoulder Press', 'Lateral Raise', 'Triceps Rope Pushdown', 'Overhead Triceps Extension', 'Lat Pulldown', 'Seated Cable Row', 'Dumbbell Row', 'Pull-Up', 'Assisted Pull-Up', 'Face Pull', 'Biceps Curl', 'Hammer Curl', 'Plank', 'Side Plank', 'Dead Bug', 'Bird Dog', 'Russian Twist', 'Mountain Climber', 'Farmer Carry', 'Kettlebell Swing', 'Burpee', 'Jump Rope', 'Rowing Machine', 'Treadmill Incline Walk'];
