// Aran's 2027 goals. Each goal carries a few small actions that can be done in
// one day, so Home can show one concrete step instead of the whole list.
//
// Home rotates through every goal, one per day, in a fixed order. When the
// rotation comes back around to a goal, it shows that goal's next action, so the
// same step does not repeat every 17 days.

export const GOALS_YEAR = 2027;

export const goalGroups2027 = [
  { key: "ai", title: "AI & Career", icon: "cpu", accent: "#3e9cff", goals: [
    { text: "Earn $100 a month in recurring client income by June 30, 2027 (give Dad 2 mockups a month to pitch)",
      actions: [
        "Pick one local business and build the first screen of a homepage mockup for it.",
        "Finish one mockup and send it to Dad with a 2-line pitch he can read out.",
        "Write down 5 local businesses with weak websites. That's next month's mockup list.",
        "Price a simple monthly plan (hosting + 1 update a month) so Dad has a number to quote.",
      ] },
    { text: "Cover all tool costs with business income in 2027",
      actions: [
        "List every tool you pay for and its monthly cost. Write the total at the top.",
        "Cancel or downgrade one tool you didn't use in the last 2 weeks.",
        "Log this month's business income next to this month's tool costs. Which is bigger?",
      ] },
  ] },
  { key: "edu", title: "Education", icon: "graduation-cap", accent: "#9171ef", goals: [
    { text: "Keep a 90%+ school average every semester",
      actions: [
        "Open your marks and find the one subject pulling your average down. Spend 20 minutes on it tonight.",
        "Write down every test and due date for the next 2 weeks.",
        "Redo the 3 questions you got wrong on your last test until you can do them cold.",
        "Ask one teacher: \"What's the one thing that would raise my mark?\"",
      ] },
    { text: "Raise French from 88 to 90+",
      actions: [
        "Learn 10 new French words and use each one in a sentence out loud.",
        "Write 5 French sentences about your day, then check the verb endings.",
        "Watch 10 minutes of a French YouTube video with French subtitles on.",
        "Review one verb tense (passé composé or imparfait) and do 10 practice lines.",
      ] },
    { text: "Practise English grammar and essays 30 minutes a week",
      actions: [
        "Write one strong thesis statement on any topic, then cut it to one clear sentence.",
        "Fix 10 comma or run-on sentence questions.",
        "Write one body paragraph using Point, Evidence, Explain, Link.",
        "Reread your last essay and circle every sentence that could be shorter.",
      ] },
    { text: "Qualify for DECA provincials (if I can't join this season, join in September 2027 and aim for provincials in 2028)",
      actions: [
        "Find out who runs DECA at your school and when sign-up closes.",
        "Read one DECA case study and write how you'd solve it in 5 bullet points.",
        "Pick the DECA event that fits you best (marketing, entrepreneurship, finance) and read its rules.",
        "Practise a 2-minute pitch out loud as if a judge is listening.",
      ] },
  ] },
  { key: "fit", title: "Fitness & Health", icon: "dumbbell", accent: "#27c78a", goals: [
    { text: "Make the high school basketball team (train 3 times a week)",
      actions: [
        "Do 100 form shots from close range, then 50 free throws. Count your makes.",
        "10 minutes of ball handling: crossovers, between the legs, behind the back.",
        "Do 5 sets of defensive slides, 30 seconds each.",
        "Find out when tryouts are and put the date in your calendar.",
      ] },
    { text: "Make the OFSAA championship for 200m in the spring 2027 season",
      actions: [
        "Look up the 200m time you need to qualify and write it next to your current best.",
        "Do 6 x 30m acceleration sprints with full rest between each one.",
        "10 minutes of mobility: hips, hamstrings, ankles.",
        "Practise your curve running: 4 x 60m on a bend, staying relaxed.",
      ] },
    { text: "Do 50 push-ups in a row by February 2027",
      actions: [
        "Max set of push-ups. Write the number down so you can beat it.",
        "Do 5 sets of push-ups at 60% of your max with 1 minute rest.",
        "Do 3 sets of slow push-ups: 3 seconds down, 1 second up.",
      ] },
    { text: "Hold an 8-minute plank by February 2027",
      actions: [
        "Hold your longest plank and write down the time.",
        "Do 3 planks at 70% of your max with 1 minute rest.",
        "Add 15 seconds to today's plank compared to last time.",
      ] },
    { text: "Average 8 hours of sleep on school nights by March 2027 and 8.5 hours by June 2027",
      actions: [
        "Set a bedtime alarm for 30 minutes before you need to be asleep.",
        "Phone out of your room (or across the room) tonight.",
        "Log last night's sleep in the Sleep tab.",
        "No screens for the last 20 minutes before bed. Read instead.",
      ] },
  ] },
  { key: "money", title: "Finance & Work", icon: "wallet", accent: "#ebbd45", goals: [
    { text: "Get a part-time job by July 2027 (start applying in April)",
      actions: [
        "Write a list of 10 places near you that hire 15 and 16 year olds.",
        "Update one line on your resume with a result (a number, a win, a skill).",
        "Practise your answer to \"Tell me about yourself\" out loud in under 45 seconds.",
        "Ask one adult you know if their workplace hires students.",
      ] },
  ] },
  { key: "growth", title: "Personal Growth & Service", icon: "heart-handshake", accent: "#ff9738", goals: [
    { text: "Complete Duke of Edinburgh Bronze by June 2027",
      actions: [
        "Log this week's hours for your Duke of Ed activities.",
        "Check which section (physical, skill, volunteering, adventure) is furthest behind.",
        "Message your Duke of Ed leader with one question about the adventure journey.",
      ] },
    { text: "Hold a 5-minute conversation in Tamil by December 2027 (practise 10 minutes, 3 times a week)",
      actions: [
        "Learn 5 Tamil phrases you'd use at dinner and say them to a family member.",
        "10 minutes of Tamil practice: listen, then repeat out loud.",
        "Ask a parent or grandparent one question in Tamil and listen to the answer.",
        "Describe your day in Tamil in 5 short sentences.",
      ] },
    { text: "Practise presentation techniques in front of a mirror to give good presentations by December 2027",
      actions: [
        "Give a 1-minute talk to the mirror. Watch your hands and posture, not your face.",
        "Record a 60-second talk on your phone and count every \"um\".",
        "Practise the power pause: say one sentence, hold 2 seconds of silence, then continue.",
        "Open a talk with a question instead of \"Today I'm going to talk about…\"",
      ] },
    { text: "Read 10 personal growth books by December 2027, including Atomic Habits, The Psychology of Money, Think and Grow Rich, and How to Win Friends and Influence People",
      actions: [
        "Read 10 pages of your current book.",
        "Write down one idea from your book and one way to use it this week.",
        "Pick your next book from the list so there's no gap when you finish this one.",
      ] },
  ] },
];

export const allGoals2027 = goalGroups2027.flatMap((group) =>
  group.goals.map((goal, index) => ({ ...goal, id: `${GOALS_YEAR}-${group.key}-${index}`, group })),
);

// Rotation starts on Jan 1, 2027 with the first goal. Dates before that still
// work (the index wraps), so the card is useful from today.
const STEP_EPOCH_UTC = Date.UTC(2027, 0, 1);

function dayNumber(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return Math.round((Date.UTC(year, month - 1, day) - STEP_EPOCH_UTC) / 86400000);
}

const wrap = (value, length) => ((value % length) + length) % length;

// The goal and the one action to show for a given day (YYYY-MM-DD).
export function goalStepForDate(dateKey) {
  const days = dayNumber(dateKey);
  const total = allGoals2027.length;
  const goal = allGoals2027[wrap(days, total)];
  const lap = Math.floor(days / total);
  return { goal, action: goal.actions[wrap(lap, goal.actions.length)], position: wrap(days, total) + 1, total };
}
