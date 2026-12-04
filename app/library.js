// Ready-made workouts the coach can use as they are, or copy and adjust.
// Each exercise: [name, sets, reps, rest in seconds, coaching tip]
window.LIBRARY_CATS = ['lower', 'upper', 'full', 'home', 'core', 'cardio', 'mobility'];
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
  }
];
