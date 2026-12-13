globalThis.FTClubTactics = [
  {
    club: "Real Madrid",
    opponent: "Bayern Munich",
    name: "Real Madrid · Counter-attack",
    context: "2014 Champions League semi-final, Madrid 1–0 Bayern. Ancelotti's Madrid punished Bayern's advanced shape: Fábio Coentrão raced forward to supply Benzema's winner.",
    carrier: 6,
    press: 1.1,
    objective: "goal",
    score: "Transition drill",
    pattern: "counter",
    date: "2014-04-23",
    source: "https://totalfootballanalysis.com/match-analysis/uefa-champions-league-201314-real-madrid-vs-bayern-munich-tactical-analysis-tactics",
    lesson: "Bayern had pushed forward. Madrid attacked the space behind them before they could recover.",
    a: [[4, 306, 135], [5, 312, 239], [2, 350, 37], [3, 355, 311], [6, 405, 205], [8, 414, 106], [10, 441, 162], [7, 460, 54], [9, 471, 199], [11, 441, 305]],
    instruction: "Release a runner before the defence recovers. Finish when the chance opens up.",
    defense: {"line": 482, "gap": 89, "behavior": "recover", "interval": 68, "slide": 0.23, "track": 0.36, "rows": [4, 3, 3]}
  },
  {
    club: "Barcelona",
    opponent: "Real Madrid",
    name: "Barcelona · False nine",
    context: "2009 Clásico, Madrid 2–6 Barcelona. Guardiola moved Messi into the middle as a false nine. Messi dropped towards Xavi and Iniesta, while Henry and Eto'o ran behind the defence. Messi's chipped pass set up Henry's first goal.",
    carrier: 8,
    press: 1.02,
    objective: "goal",
    score: "Combination drill",
    pattern: "false9",
    date: "2009-05-02",
    source: "https://blogarchive.statsbomb.com/articles/soccer/messi-moments-with-alex-delmas-real-madrid-2-6-barcelona-may-2009/",
    lesson: "Messi dropped deep to receive. If a centre-back followed him, Henry and Eto'o could run into the space he left.",
    a: [[4, 306, 135], [5, 312, 239], [2, 369, 37], [3, 355, 311], [6, 371, 207], [8, 396, 91], [10, 432, 252], [7, 481, 48], [9, 474, 189], [11, 474, 317]],
    instruction: "Play into No. 9's feet or find the space behind a centre-back who follows him.",
    defense: {"line": 501, "gap": 48, "interval": 62, "slide": 0.29, "track": 0.7, "rows": [4, 2, 3, 1]}
  },
  {
    club: "Arsenal",
    opponent: "Paris Saint-Germain",
    name: "Arsenal · Blind-side run",
    context: "2024 Champions League, Arsenal 2–0 PSG. Trossard supplied a diagonal cross and Havertz timed a run between defenders to reach it before the goalkeeper.",
    carrier: 10,
    press: 1,
    objective: "goal",
    score: "Crossing drill",
    pattern: "cross",
    date: "2024-10-01",
    source: "https://www.arsenal.com/news/highlights-arsenal-2-0-psg-asp1R6F7XmKa",
    lesson: "Width draws defenders towards the ball. A well-timed blind-side run can catch them out.",
    a: [[4, 306, 135], [5, 312, 239], [2, 374, 37], [3, 355, 311], [6, 381, 179], [8, 438, 115], [10, 438, 278], [7, 485, 64], [9, 505, 181], [11, 483, 337]],
    instruction: "Find a runner between the defenders. Cross or play inside when the gap opens.",
    defense: {"line": 527, "gap": 46, "interval": 53, "slide": 0.27, "track": 0.59, "rows": [5, 4, 1]}
  },
  {
    club: "Manchester City",
    opponent: "Arsenal",
    name: "Manchester City · Cutback",
    context: "2019 Premier League, Arsenal 0–3 Man City. Gabriel Jesus sent the ball back from the flank for Kevin De Bruyne, who finished first time.",
    carrier: 3,
    press: 1.05,
    objective: "goal",
    score: "High regain drill",
    pattern: "cutback",
    date: "2019-12-15",
    source: "https://www.premierleague.com/en/news/1530784",
    lesson: "As defenders retreat towards goal, a cutback finds a teammate arriving behind them.",
    a: [[4, 306, 135], [5, 312, 239], [2, 376, 37], [3, 463, 311], [6, 390, 187], [8, 452, 101], [10, 455, 248], [7, 497, 58], [9, 503, 177], [11, 513, 341]],
    instruction: "Get down the flank, then cut the ball back to a teammate arriving centrally.",
    defense: {"line": 523, "gap": 42, "behavior": "regain", "interval": 59, "slide": 0.36, "track": 0.48, "rows": [4, 4, 2]}
  },
  {
    club: "Paris Saint-Germain",
    opponent: "Barcelona",
    name: "PSG · Overlapping runs",
    context: "2025 Champions League, Barcelona 1–2 PSG. Nuno Mendes surged forward after combining with Ibrahim Mbaye, whose movement opened the route for the full-back in the build-up to Senny Mayulu's equaliser.",
    carrier: 6,
    press: 0.9,
    objective: "goal",
    score: "Rotation drill",
    pattern: "rotate",
    date: "2025-10-01",
    source: "https://www.uefa.com/uefachampionsleague/news/029e-1edd1db351e1-a79875daf816-1000--in-the-zone-how-paris-forward-runs-exposed-barcelona/",
    lesson: "When the winger comes short, the full-back can overlap. Changing positions makes marking difficult.",
    a: [[4, 306, 135], [5, 312, 239], [2, 435, 37], [3, 355, 311], [6, 403, 135], [8, 444, 95], [10, 433, 245], [7, 483, 47], [9, 492, 184], [11, 463, 312]],
    instruction: "Combine with the winger and full-back, then find a teammate inside.",
    defense: {"line": 508, "gap": 50, "interval": 49, "slide": 0.32, "track": 0.65, "rows": [5, 3, 2]}
  },
  {
    club: "Bayern Munich",
    opponent: "Inter Milan",
    name: "Bayern · Breaking a low block",
    context: "2025 Champions League quarter-final, Bayern 1–2 Inter. Bayern tried to move Inter's deep block side to side; their goal came from a diagonal delivery towards the far-post area.",
    carrier: 8,
    press: 1,
    objective: "goal",
    score: "Wide combination drill",
    pattern: "overload",
    date: "2025-04-08",
    source: "https://www.uefa.com/uefachampionsleague/news/0298-1d7f721fd5f0-045ad88f651d-1000--champions-league-performance-insights-how-bayern-looked-t/",
    lesson: "Draw defenders towards one flank to open space inside or on the opposite side.",
    a: [[4, 306, 135], [5, 312, 239], [2, 365, 34], [3, 355, 311], [6, 376, 209], [8, 405, 63], [10, 448, 232], [7, 485, 38], [9, 480, 169], [11, 474, 301]],
    instruction: "Combine out wide. If the flank closes, switch play or find a gap inside.",
    defense: {"line": 530, "gap": 32, "interval": 48, "slide": 0.27, "track": 0.22, "rows": [5, 4, 1], "behavior": "low"}
  }
];

// Scenario objectives describe observable actions; scoring does not require a scripted receiver.
const FTGoals={"counter":["Break the defensive line","Release a runner behind the defence near goal, then score."],"false9":["Use the false nine","Find a runner through No. 9, or exploit the gap left by his marker. Score."],"cross":["Find a runner in the box","Play in from wide to a central teammate near goal, then score."],"cutback":["Score from a cutback","Play back or square from an advanced wide position to a central teammate. Score."],"rotate":["Combine out wide","Link the winger and full-back, then play inside and score."],"overload":["Break down the low block","Combine on one flank, then play inside or switch play and score."]};
for(const f of FTClubTactics){[f.goalTitle,f.goalDetail]=FTGoals[f.pattern]}

// Authored starting alternatives, not just mirrored coordinates. Same lesson, different entry route.
const FTContexts=[
 {situation:'Open counterattack',defenseCue:"The opposition are recovering. Space will close quickly.",decisionCue:"The defence is retreating.",alternate:{carrier:8,positions:{8:[416,106],6:[370,200]}}},
 {situation:'False nine against tracking defenders',defenseCue:"The centre-backs may follow the striker when he drops deep.",decisionCue:"Watch the centre-backs.",alternate:{carrier:6,positions:{6:[389,201],8:[420,95]}}},
 {situation:'Settled defence',defenseCue:"A back five track runners and shift towards the ball.",decisionCue:"The defenders are watching the ball.",alternate:{carrier:11,positions:{11:[448,330],10:[424,252]}}},
 {situation:'High regain',defenseCue:"The nearest defender presses immediately before the block settles.",decisionCue:"You have won the ball high up the pitch.",alternate:{carrier:11,positions:{11:[477,324],3:[436,311]}}},
 {situation:'Man-oriented defence',defenseCue:"The defenders follow runners and shift with the ball.",decisionCue:"The opposition are tracking runners.",alternate:{carrier:8,positions:{8:[409,87],6:[379,170]}}},
 {situation:'Low block',defenseCue:"Two compact defensive lines protect the middle.",decisionCue:"The opposition are sitting deep.",alternate:{carrier:6,positions:{6:[405,185],8:[423,63]}}}
];
FTClubTactics.forEach((f,i)=>Object.assign(f,FTContexts[i]));
