// Ready-made workouts the coach can use as they are, or copy and adjust.
// Each exercise: [name, sets, reps, rest in seconds, coaching tip, target RPE (optional)]
window.LIBRARY_CATS = ['phases', 'lower', 'upper', 'full', 'home', 'core', 'cardio', 'mobility'];
window.LIBRARY = [
  {
    id: 'lower-strength', cat: 'lower', level: 'intermediate', equip: 'gym',
    name: { en: 'Lower body strength', ar: 'قوة الجزء السفلي' },
    desc: { en: 'Heavy squats and hinges to build strong legs.', ar: 'سكوات وتمارين ورك ثقيلة لبناء أرجل قوية.' },
    notes: { en: 'Warm up 5 minutes on the bike, then 2 light sets of squats.', ar: 'إحماء 5 دقائق على الدراجة، ثم جولتان خفيفتان من السكوات.' },
    ex: [['Back squat', 4, '8', 120, 'Brace your core before every rep. Knees follow your toes.'],
      ['Romanian deadlift', 3, '10', 90, 'Soft knees, push your hips back, keep the bar close to your legs.'],
      ['Bulgarian split squat', 3, '8 each', 90, 'Most of the weight on the front leg.'],
      ['Leg curl', 3, '12', 60, 'Slow on the way back, 3 seconds.'],
      ['Calf raise', 3, '15', 45, 'Pause at the top and the bottom.']]
  },
  {
    id: 'glutes', cat: 'lower', level: 'all', equip: 'gym',
    name: { en: 'Glute builder', ar: 'تقوية الأرداف' },
    desc: { en: 'Glute-focused session with a burnout finish.', ar: 'تمرين يركّز على الأرداف مع ختام مكثف.' },
    notes: { en: 'Warm up with 2 sets of 15 glute bridges.', ar: 'إحماء بجولتين من 15 جسر أرداف.' },
    ex: [['Hip thrust', 4, '10', 90, 'Pause 1 second at the top, chin tucked.'],
      ['Romanian deadlift', 3, '10', 90, 'Feel the stretch in your hamstrings, not your back.'],
      ['Reverse lunge', 3, '10 each', 60, 'Lean slightly forward to work the glutes more.'],
      ['Cable kickback', 3, '12 each', 45, 'Don\'t swing. Squeeze at the top.'],
      ['Glute bridge', 2, '20', 45, 'Burnout: go until you can\'t.']]
  },
  {
    id: 'upper-push', cat: 'upper', level: 'intermediate', equip: 'gym',
    name: { en: 'Upper body push', ar: 'الجزء العلوي: دفع' },
    desc: { en: 'Chest, shoulders and triceps.', ar: 'الصدر والأكتاف والترايسبس.' },
    notes: { en: 'Warm up with arm circles and 1 light set of each press.', ar: 'إحماء بتدوير الذراعين وجولة خفيفة من كل تمرين ضغط.' },
    ex: [['Dumbbell bench press', 4, '10', 90, 'Shoulder blades pulled back and down.'],
      ['Incline dumbbell press', 3, '10', 90, ''],
      ['Seated shoulder press', 3, '10', 90, 'Don\'t arch your lower back.'],
      ['Lateral raise', 3, '12', 45, 'Light weight, lead with your elbows.'],
      ['Triceps rope pushdown', 3, '12', 45, 'Elbows stay at your sides.']]
  },
  {
    id: 'upper-pull', cat: 'upper', level: 'intermediate', equip: 'gym',
    name: { en: 'Upper body pull', ar: 'الجزء العلوي: سحب' },
    desc: { en: 'Back and biceps, great for posture.', ar: 'الظهر والبايسبس، ممتاز لتحسين القوام.' },
    notes: { en: 'Warm up with 2 light sets of band pull-aparts.', ar: 'إحماء بجولتين خفيفتين بالمطاط.' },
    ex: [['Lat pulldown', 4, '10', 90, 'Pull to your upper chest, don\'t lean back too far.'],
      ['Seated cable row', 3, '10', 90, 'Squeeze your shoulder blades together.'],
      ['Dumbbell row', 3, '10 each', 60, 'Flat back, pull to your hip.'],
      ['Face pull', 3, '15', 45, 'Pull to your forehead, elbows high.'],
      ['Biceps curl', 3, '12', 45, 'No swinging.']]
  },
  {
    id: 'full-strength', cat: 'full', level: 'intermediate', equip: 'gym',
    name: { en: 'Full body strength', ar: 'قوة الجسم كامل' },
    desc: { en: 'One session that hits everything. Good for 2–3 days a week.', ar: 'تمرين واحد لكل الجسم. مناسب 2–3 أيام في الأسبوع.' },
    notes: { en: 'Warm up 5 minutes, any cardio machine.', ar: 'إحماء 5 دقائق على أي جهاز كارديو.' },
    ex: [['Goblet squat', 3, '10', 90, 'Chest up, sit between your heels.'],
      ['Dumbbell bench press', 3, '10', 90, ''],
      ['Romanian deadlift', 3, '10', 90, ''],
      ['Lat pulldown', 3, '10', 60, ''],
      ['Plank', 3, '40 s', 45, 'Squeeze your glutes, don\'t let your hips drop.']]
  },
  {
    id: 'beginner-full', cat: 'full', level: 'beginner', equip: 'gym',
    name: { en: 'First week: full body basics', ar: 'الأسبوع الأول: أساسيات الجسم كامل' },
    desc: { en: 'Simple moves to learn good form. For new clients.', ar: 'حركات بسيطة لتعلّم الأداء الصحيح. للمتدربين الجدد.' },
    notes: { en: 'Pick weights that feel easy. Today is about learning the moves.', ar: 'اختاري أوزانًا خفيفة. اليوم لتعلّم الحركات.' },
    ex: [['Goblet squat', 3, '10', 60, 'Sit down to a bench if you need to.'],
      ['Push-up', 3, '8', 60, 'Hands on a bench to make it easier.'],
      ['Glute bridge', 3, '12', 45, 'Push through your heels.'],
      ['Seated cable row', 3, '12', 60, ''],
      ['Dead bug', 3, '8 each', 45, 'Lower back stays on the floor.']]
  },
  {
    id: 'home-bodyweight', cat: 'home', level: 'all', equip: 'none',
    name: { en: 'Home, no equipment', ar: 'في المنزل بدون أدوات' },
    desc: { en: 'Full body with just your bodyweight. About 30 minutes.', ar: 'تمرين لكامل الجسم بوزن الجسم فقط. حوالي 30 دقيقة.' },
    notes: { en: 'Warm up 3 minutes: marching, arm circles, hip circles.', ar: 'إحماء 3 دقائق: مشي في المكان، تدوير الذراعين والورك.' },
    ex: [['Bodyweight squat', 3, '15', 45, ''],
      ['Push-up', 3, 'max', 60, 'Knees down is fine.'],
      ['Reverse lunge', 3, '10 each', 45, ''],
      ['Glute bridge', 3, '15', 45, ''],
      ['Plank', 3, '30 s', 30, ''],
      ['Mountain climber', 3, '30 s', 30, 'Fast but controlled.']]
  },
  {
    id: 'home-dumbbells', cat: 'home', level: 'all', equip: 'dumbbells',
    name: { en: 'Home with dumbbells', ar: 'في المنزل بالدمبل' },
    desc: { en: 'Full body with one pair of dumbbells.', ar: 'تمرين لكامل الجسم بزوج دمبل واحد.' },
    notes: { en: 'Warm up 3 minutes before you start.', ar: 'إحماء 3 دقائق قبل البدء.' },
    ex: [['Goblet squat', 4, '12', 60, ''],
      ['Dumbbell row', 3, '10 each', 60, 'Support yourself on a chair.'],
      ['Dumbbell Romanian deadlift', 3, '12', 60, ''],
      ['Floor press', 3, '10', 60, 'Lie on the floor, press up.'],
      ['Step-up', 3, '10 each', 60, 'Use a sturdy chair or stairs.'],
      ['Russian twist', 3, '20', 30, '']]
  },
  {
    id: 'core-posture', cat: 'core', level: 'all', equip: 'gym',
    name: { en: 'Core & posture', ar: 'البطن والقوام' },
    desc: { en: 'Deep core work for a stronger back and better posture.', ar: 'تمارين عميقة للبطن لظهر أقوى وقوام أفضل.' },
    notes: { en: 'Move slowly and breathe out on the hard part.', ar: 'تحرّكي ببطء وأخرجي النفس عند الجزء الصعب.' },
    ex: [['Dead bug', 3, '10 each', 30, 'Lower back stays on the floor.'],
      ['Bird dog', 3, '10 each', 30, 'Don\'t let your hips rotate.'],
      ['Side plank', 3, '30 s each', 30, ''],
      ['Pallof press', 3, '10 each', 45, 'Resist the cable pulling you around.'],
      ['Plank', 3, '40 s', 30, ''],
      ['Farmer carry', 3, '40 m', 60, 'Tall posture, shoulders down.']]
  },
  {
    id: 'hiit', cat: 'cardio', level: 'intermediate', equip: 'gym',
    name: { en: 'Conditioning circuit (HIIT)', ar: 'دائرة لياقة (HIIT)' },
    desc: { en: 'Short and hard. Burns a lot in 25 minutes.', ar: 'قصير وقوي. يحرق الكثير في 25 دقيقة.' },
    notes: { en: 'Do one round of everything, rest 1–2 minutes, repeat 4 times.', ar: 'نفّذي جولة من كل التمارين، راحة 1–2 دقيقة، كرري 4 مرات.' },
    ex: [['Kettlebell swing', 4, '15', 30, 'Power comes from your hips, not your arms.'],
      ['Burpee', 4, '10', 30, ''],
      ['Mountain climber', 4, '30 s', 30, ''],
      ['Jump rope', 4, '60 s', 30, 'Or jumping jacks.'],
      ['Rowing machine', 4, '250 m', 60, 'Legs, then body, then arms.']]
  },
  {
    id: 'mobility', cat: 'mobility', level: 'all', equip: 'none',
    name: { en: 'Mobility & stretch (recovery day)', ar: 'مرونة وإطالة (يوم تعافٍ)' },
    desc: { en: 'Easy 20 minutes to loosen up on rest days.', ar: '20 دقيقة سهلة للتليين في أيام الراحة.' },
    notes: { en: 'Slow and relaxed. No pain, just a stretch.', ar: 'ببطء واسترخاء. شدّ خفيف بدون ألم.' },
    ex: [['Cat-cow', 2, '10', 0, ''],
      ["World's greatest stretch", 2, '5 each', 0, ''],
      ['90/90 hip switch', 2, '8 each', 0, ''],
      ['Hip flexor stretch', 2, '45 s each', 0, ''],
      ["Child's pose", 2, '60 s', 0, 'Breathe slowly into your back.']]
  },
  // ── by phase: one ready-made session for each of the five training phases ──
  {
    id: 'phase1-stab', cat: 'phases', level: 'beginner', equip: 'gym',
    name: { en: 'Phase 1: Stabilization endurance', ar: 'المرحلة 1: تحمّل الثبات' },
    desc: { en: 'Slow, controlled full body work on balance and posture. High reps, light load.', ar: 'تمرين كامل للجسم ببطء وتحكم للتوازن والقوام. تكرارات عالية ووزن خفيف.' },
    notes: { en: 'Tempo 4-2-1: 4 seconds down, 2 seconds hold, 1 second up. Rest 0–90 seconds.', ar: 'الإيقاع 4-2-1: 4 ثوانٍ نزول، ثانيتان ثبات، ثانية صعود. راحة 0–90 ثانية.' },
    ex: [['Ball wall squat', 2, '15', 60, 'Slow on the way down.', 6],
      ['Single-leg balance reach', 2, '10 each', 60, 'Hips level, knee over your toes.', 6],
      ['Push-up on a bench', 2, '12', 60, 'Body in one straight line.', 6],
      ['Standing cable row', 2, '15', 60, 'Squeeze your shoulder blades together.', 6],
      ['Single-leg dumbbell scaption', 2, '12', 60, 'Thumbs up, arms at 45 degrees.', 6],
      ['Plank', 2, '30 s', 45, '', 6]]
  },
  {
    id: 'phase2-strend', cat: 'phases', level: 'intermediate', equip: 'gym',
    name: { en: 'Phase 2: Strength endurance', ar: 'المرحلة 2: تحمّل القوة' },
    desc: { en: 'Supersets: a strength move straight into a balance move for the same muscles.', ar: 'جولات مزدوجة: تمرين قوة يليه مباشرة تمرين توازن لنفس العضلات.' },
    notes: { en: 'Do each pair back to back, then rest 60 seconds. Tempo 2-0-2 on the strength move, slow on the balance move.', ar: 'نفّذي كل زوج متتاليًا ثم راحة 60 ثانية. الإيقاع 2-0-2 لتمرين القوة، وببطء لتمرين التوازن.' },
    ex: [['Bench press (pair A)', 3, '10', 0, 'Go straight into the push-up.', 7],
      ['Push-up (pair A)', 3, '10', 60, 'Slow and controlled.', 7],
      ['Lat pulldown (pair B)', 3, '10', 0, 'Go straight into the cable row.', 7],
      ['Single-leg cable row (pair B)', 3, '10 each', 60, 'Stand tall on one leg.', 7],
      ['Leg press (pair C)', 3, '10', 0, 'Go straight into the step-up.', 7],
      ['Step-up to balance (pair C)', 3, '10 each', 60, 'Hold the top for 2 seconds.', 7]]
  },
  {
    id: 'phase3-hyper', cat: 'phases', level: 'intermediate', equip: 'gym',
    name: { en: 'Phase 3: Muscular development', ar: 'المرحلة 3: بناء العضلات' },
    desc: { en: 'Moderate to heavy weights, more sets, to build muscle.', ar: 'أوزان متوسطة إلى ثقيلة وجولات أكثر لبناء العضلات.' },
    notes: { en: 'Tempo 2-0-2. Pick a weight where the last 2 reps are hard.', ar: 'الإيقاع 2-0-2. اختاري وزنًا تكون فيه آخر تكرارتين صعبتين.' },
    ex: [['Barbell squat', 4, '10', 75, '', 8],
      ['Dumbbell bench press', 4, '10', 75, '', 8],
      ['Seated cable row', 4, '10', 75, '', 8],
      ['Romanian deadlift', 3, '10', 75, '', 8],
      ['Dumbbell shoulder press', 3, '12', 60, '', 8],
      ['Leg curl', 3, '12', 60, '', 8]]
  },
  {
    id: 'phase4-max', cat: 'phases', level: 'advanced', equip: 'gym',
    name: { en: 'Phase 4: Maximal strength', ar: 'المرحلة 4: القوة القصوى' },
    desc: { en: 'Heavy, low reps, long rests. For experienced clients only.', ar: 'أوزان ثقيلة وتكرارات قليلة وراحة طويلة. للمتدربات ذوات الخبرة فقط.' },
    notes: { en: 'Warm up well with 2–3 lighter sets of the first lift. Move the weight as fast as you can with good form.', ar: 'أحمي جيدًا بـ 2–3 جولات أخف للتمرين الأول. حرّكي الوزن بأسرع ما يمكن مع أداء صحيح.' },
    ex: [['Back squat', 5, '5', 180, 'Brace hard before every rep.', 9],
      ['Bench press', 5, '5', 180, '', 9],
      ['Deadlift', 4, '4', 180, 'Bar close to your legs, back flat.', 9],
      ['Weighted pull-up', 4, '5', 150, 'Or heavy lat pulldown.', 9]]
  },
  {
    id: 'phase5-power', cat: 'phases', level: 'advanced', equip: 'gym',
    name: { en: 'Phase 5: Power', ar: 'المرحلة 5: القدرة' },
    desc: { en: 'Supersets: a heavy lift straight into a fast, explosive move.', ar: 'جولات مزدوجة: رفعة ثقيلة يليها مباشرة تمرين سريع وانفجاري.' },
    notes: { en: 'Do each pair back to back, then rest 2–3 minutes. Explosive moves should be fast and crisp; stop before you get slow.', ar: 'نفّذي كل زوج متتاليًا ثم راحة 2–3 دقائق. التمارين الانفجارية سريعة وحادة؛ توقفي قبل أن تبطئي.' },
    ex: [['Back squat (pair A)', 4, '5', 0, 'Go straight into the jumps.', 8.5],
      ['Box jump (pair A)', 4, '6', 150, 'Land softly.', 8.5],
      ['Bench press (pair B)', 4, '5', 0, 'Go straight into the throws.', 8.5],
      ['Medicine ball chest pass (pair B)', 4, '8', 150, 'Throw as hard as you can.', 8.5],
      ['Romanian deadlift (pair C)', 3, '6', 0, 'Go straight into the swings.', 8.5],
      ['Kettlebell swing (pair C)', 3, '10', 120, 'Snap your hips.', 8.5]]
  },
  // ── more sessions ──
  {
    id: 'beginner-lower', cat: 'lower', level: 'beginner', equip: 'gym',
    name: { en: 'Beginner lower body', ar: 'الجزء السفلي للمبتدئات' },
    desc: { en: 'Learn the basic leg moves with machines and light weights.', ar: 'تعلّمي تمارين الأرجل الأساسية بالأجهزة وأوزان خفيفة.' },
    notes: { en: 'Focus on form. Stop each set with 2–3 reps left in the tank.', ar: 'ركّزي على الأداء. أنهي كل جولة وبإمكانك 2–3 تكرارات إضافية.' },
    ex: [['Goblet squat', 3, '10', 60, 'Sit between your heels, chest up.', 6],
      ['Leg press', 3, '12', 60, 'Don\'t lock your knees at the top.', 6],
      ['Glute bridge', 3, '12', 45, 'Squeeze at the top.', 6],
      ['Leg curl', 2, '12', 45, '', 6],
      ['Calf raise', 2, '15', 30, '', 6]]
  },
  {
    id: 'beginner-upper', cat: 'upper', level: 'beginner', equip: 'gym',
    name: { en: 'Beginner upper body', ar: 'الجزء العلوي للمبتدئات' },
    desc: { en: 'Chest, back and shoulders on machines. Simple and safe.', ar: 'الصدر والظهر والأكتاف على الأجهزة. بسيط وآمن.' },
    notes: { en: 'Light weights to start. Slow and controlled on every rep.', ar: 'ابدئي بأوزان خفيفة. ببطء وتحكم في كل تكرار.' },
    ex: [['Chest press machine', 3, '12', 60, '', 6],
      ['Lat pulldown', 3, '12', 60, 'Pull to your upper chest.', 6],
      ['Seated row machine', 3, '12', 60, '', 6],
      ['Dumbbell shoulder press', 2, '10', 60, '', 6],
      ['Biceps curl', 2, '12', 45, '', 6]]
  },
  {
    id: 'shoulders-arms', cat: 'upper', level: 'intermediate', equip: 'gym',
    name: { en: 'Shoulders & arms', ar: 'الأكتاف والذراعان' },
    desc: { en: 'Toned shoulders, biceps and triceps.', ar: 'أكتاف وبايسبس وترايسبس مشدودة.' },
    notes: { en: 'Pair the biceps and triceps moves to save time if you like.', ar: 'يمكنك دمج تمارين البايسبس والترايسبس لتوفير الوقت.' },
    ex: [['Seated dumbbell shoulder press', 3, '10', 75, '', 7.5],
      ['Lateral raise', 3, '12', 45, 'Lead with your elbows.', 8],
      ['Rear delt fly', 3, '15', 45, '', 8],
      ['Hammer curl', 3, '12', 45, '', 8],
      ['Overhead triceps extension', 3, '12', 45, 'Elbows point forward.', 8],
      ['Cable curl', 2, '15', 30, '', 8]]
  },
  {
    id: 'posterior-chain', cat: 'lower', level: 'intermediate', equip: 'gym',
    name: { en: 'Posterior chain', ar: 'السلسلة الخلفية' },
    desc: { en: 'Back of the body: glutes, hamstrings and back. Great for posture.', ar: 'الجهة الخلفية: الأرداف والأوتار والظهر. ممتاز للقوام.' },
    notes: { en: 'Warm up with 2 sets of glute bridges and band pull-aparts.', ar: 'إحماء بجولتين من جسر الأرداف وسحب الحبل المطاطي.' },
    ex: [['Deadlift', 4, '6', 120, 'Flat back, push the floor away.', 8],
      ['Hip thrust', 3, '10', 90, '', 8],
      ['Single-leg Romanian deadlift', 3, '8 each', 60, 'Reach your back leg long.', 7.5],
      ['Back extension', 3, '12', 60, '', 7.5],
      ['Face pull', 3, '15', 45, 'Pull to your forehead, thumbs back.', 7.5]]
  },
  {
    id: 'kettlebell-full', cat: 'full', level: 'intermediate', equip: 'kettlebell',
    name: { en: 'Kettlebell full body', ar: 'الجسم كامل بالكيتل بل' },
    desc: { en: 'One kettlebell, whole body, strength and sweat.', ar: 'كيتل بل واحد، للجسم كامل، قوة وتعرّق.' },
    notes: { en: 'Do it as a circuit: one set of each, rest 90 seconds, repeat 3–4 times.', ar: 'نفّذيه كدائرة: جولة من كل تمرين، راحة 90 ثانية، كرري 3–4 مرات.' },
    ex: [['Kettlebell swing', 4, '15', 0, 'Hips drive the bell.', 7.5],
      ['Goblet squat', 4, '10', 0, '', 7.5],
      ['Single-arm row', 4, '10 each', 0, '', 7.5],
      ['Kettlebell deadlift', 4, '10', 0, '', 7.5],
      ['Half-kneeling press', 4, '8 each', 0, '', 7.5],
      ['Suitcase carry', 4, '30 m each', 90, 'Don\'t lean to the side.', 7]]
  },
  {
    id: 'home-bands', cat: 'home', level: 'all', equip: 'bands',
    name: { en: 'Home with resistance bands', ar: 'في المنزل بالحبال المطاطية' },
    desc: { en: 'Full body with just a set of bands. Easy to take anywhere.', ar: 'الجسم كامل بمجموعة حبال مطاطية فقط. سهل أخذها لأي مكان.' },
    notes: { en: 'Pick a band that makes the last 3 reps hard.', ar: 'اختاري حبلًا تكون فيه آخر 3 تكرارات صعبة.' },
    ex: [['Band squat', 3, '15', 45, '', 7],
      ['Band row', 3, '15', 45, 'Squeeze your shoulder blades.', 7],
      ['Band glute bridge', 3, '15', 45, 'Push your knees out.', 7],
      ['Band chest press', 3, '12', 45, '', 7],
      ['Lateral band walk', 3, '12 each', 30, 'Stay low.', 7],
      ['Band pull-apart', 3, '15', 30, '', 7]]
  },
  {
    id: 'core-antirotation', cat: 'core', level: 'intermediate', equip: 'gym',
    name: { en: 'Core strength (anti-rotation)', ar: 'قوة البطن (مقاومة الدوران)' },
    desc: { en: 'Train your core to stay still under load. Protects your back.', ar: 'درّبي البطن على الثبات تحت الحمل. يحمي ظهرك.' },
    notes: { en: 'Slow breathing. If your lower back takes over, make it easier.', ar: 'تنفّس بطيء. إذا شعرتِ بأسفل الظهر يعمل، خففي التمرين.' },
    ex: [['Pallof press', 3, '10 each', 45, 'Don\'t let the cable turn you.', 7],
      ['Half-kneeling cable chop', 3, '10 each', 45, '', 7],
      ['Ab wheel rollout', 3, '8', 60, 'Ribs down, don\'t sag.', 8],
      ['Side plank with reach', 3, '8 each', 45, '', 7],
      ['Suitcase carry', 3, '30 m each', 60, 'Stand tall.', 7]]
  },
  {
    id: 'cardio-steady', cat: 'cardio', level: 'all', equip: 'gym',
    name: { en: 'Steady cardio (zone 2)', ar: 'كارديو ثابت (المنطقة 2)' },
    desc: { en: 'Easy, steady pace you can talk at. Builds fitness and helps recovery.', ar: 'وتيرة سهلة وثابتة تستطيعين الكلام خلالها. يبني اللياقة ويساعد على التعافي.' },
    notes: { en: 'You should be able to speak in full sentences the whole time.', ar: 'يجب أن تستطيعي التحدث بجمل كاملة طوال الوقت.' },
    ex: [['Incline treadmill walk', 1, '20 min', 0, 'Incline 6–10%, hands off the rails.', 5],
      ['Bike', 1, '15 min', 0, 'Easy steady pace.', 5],
      ['Cool-down walk', 1, '5 min', 0, '', 3]]
  },
  {
    id: 'mobility-hips-back', cat: 'mobility', level: 'all', equip: 'none',
    name: { en: 'Hips & lower back mobility', ar: 'مرونة الورك وأسفل الظهر' },
    desc: { en: 'Loosen tight hips and an achy lower back. Good after long days sitting.', ar: 'لتليين الورك المشدود وأسفل الظهر المتعب. مفيد بعد الجلوس الطويل.' },
    notes: { en: 'Gentle stretches only. Breathe out as you go deeper.', ar: 'إطالات لطيفة فقط. أخرجي النفس كلما تعمقتِ.' },
    ex: [['Supine knee-to-chest', 2, '30 s each', 0, ''],
      ['Figure-four stretch', 2, '45 s each', 0, ''],
      ['Half-kneeling hip flexor stretch', 2, '45 s each', 0, 'Squeeze the glute of the back leg.'],
      ['Thread the needle', 2, '8 each', 0, ''],
      ['Cat-cow', 2, '10', 0, ''],
      ['Supine twist', 2, '30 s each', 0, '']]
  }
];
