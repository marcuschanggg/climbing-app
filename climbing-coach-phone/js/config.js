// Made by tests/export_config.py from the laptop app. Cautious defaults, not proven thresholds.
export default {
 "DAYS": [
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
  "Sun"
 ],
 "EASY_WEEK_EVERY": 4,
 "EASY_WEEK_FACTOR": 0.6,
 "EQUIPMENT": [
  "Barbell",
  "Dumbbells",
  "Box or bench",
  "Resistance band",
  "Dip bars",
  "Lifting straps"
 ],
 "FINGER_CUT": 0.2,
 "FINGER_INCREASE": 0.05,
 "GOOD_IN_A_ROW": 2,
 "GRADES": {
  "V scale (boulder)": [
   "VB",
   "V0",
   "V1",
   "V2",
   "V3",
   "V4",
   "V5",
   "V6",
   "V7",
   "V8",
   "V9",
   "V10",
   "V11",
   "V12",
   "V13",
   "V14",
   "V15",
   "V16",
   "V17"
  ],
  "Font (boulder)": [
   "3",
   "4",
   "4+",
   "5",
   "5+",
   "6A",
   "6A+",
   "6B",
   "6B+",
   "6C",
   "6C+",
   "7A",
   "7A+",
   "7B",
   "7B+",
   "7C",
   "7C+",
   "8A",
   "8A+",
   "8B",
   "8B+",
   "8C",
   "8C+",
   "9A"
  ],
  "French (routes)": [
   "4a",
   "4b",
   "4c",
   "5a",
   "5b",
   "5c",
   "6a",
   "6a+",
   "6b",
   "6b+",
   "6c",
   "6c+",
   "7a",
   "7a+",
   "7b",
   "7b+",
   "7c",
   "7c+",
   "8a",
   "8a+",
   "8b",
   "8b+",
   "8c",
   "8c+",
   "9a",
   "9a+",
   "9b",
   "9b+",
   "9c"
  ]
 },
 "HARD_CLIMB_EFFORT": 7,
 "HARD_FINGER_GAP_DAYS": 2,
 "HOLD_TYPES": [
  "Crimp",
  "Sloper",
  "Pinch",
  "Jug",
  "Pocket",
  "Volume / mixed"
 ],
 "INTRO_DAYS": 14,
 "INTRO_REPS": 8,
 "INTRO_REPS_LEFT": 4,
 "INTRO_SETS": 2,
 "MIN_REST_DAYS": 2,
 "MORNING_WORSE_BY": 1,
 "PAIN_CUT_MIN": 5,
 "PAIN_GOOD_MAX": 2,
 "REPS_LEFT": 2,
 "REPS_RANGE_TOP": 4,
 "SET_REST": 90,
 "SHORT_WEEK_MAX_DAYS": 3,
 "SMALLER_EDGE_CUT": 0.2,
 "STAGES": {
  "1": {
   "name": "Easy loading",
   "effort": [
    3,
    4
   ],
   "sessions_needed": 4,
   "exercises": [
    {
     "name": "Block lift, open hand, large edge",
     "sets": 2,
     "reps": 4,
     "hold": 10,
     "rest": 20,
     "per_hand": true,
     "measured": true
    },
    {
     "name": "Block lift, half crimp, large edge",
     "sets": 2,
     "reps": 4,
     "hold": 10,
     "rest": 20,
     "per_hand": true,
     "measured": true
    }
   ]
  },
  "2": {
   "name": "Build",
   "effort": [
    5,
    6
   ],
   "sessions_needed": 6,
   "exercises": [
    {
     "name": "Block lift, half crimp, large edge",
     "sets": 3,
     "reps": 3,
     "hold": 10,
     "rest": 30,
     "per_hand": true,
     "measured": true
    },
    {
     "name": "Hang, open hand, feet on the floor",
     "sets": 1,
     "reps": 5,
     "hold": 10,
     "rest": 45,
     "per_hand": false,
     "measured": false
    }
   ]
  },
  "3": {
   "name": "Strengthen",
   "effort": [
    7,
    8
   ],
   "sessions_needed": null,
   "exercises": [
    {
     "name": "Block lift, half crimp, about 20 mm edge",
     "sets": 1,
     "reps": 5,
     "hold": 10,
     "rest": 60,
     "per_hand": true,
     "measured": true
    },
    {
     "name": "Hang, half crimp, about 20 mm, feet helping as needed",
     "sets": 1,
     "reps": 3,
     "hold": 10,
     "rest": 120,
     "per_hand": false,
     "measured": false
    }
   ]
  }
 },
 "STEP_KG": {
  "legs": 5.0,
  "push": 2.5
 },
 "STRENGTH": {
  "A": [
   {
    "slot": "Climbing extra (do first, fresh)",
    "area": "legs",
    "sets": 3,
    "reps": 3,
    "variants": [
     {
      "name": "Low box jump",
      "kind": "fixed",
      "needs": [
       "Box or bench"
      ],
      "grip": false
     },
     {
      "name": "Squat jump, soft landing",
      "kind": "fixed",
      "needs": [],
      "grip": false
     },
     {
      "name": "Bodyweight calf raise",
      "kind": "fixed",
      "needs": [],
      "grip": false
     }
    ]
   },
   {
    "slot": "Main leg lift",
    "area": "legs",
    "sets": 3,
    "reps": 5,
    "variants": [
     {
      "name": "Barbell back squat",
      "kind": "weight",
      "needs": [
       "Barbell"
      ],
      "grip": false
     },
     {
      "name": "Goblet squat",
      "kind": "weight",
      "needs": [
       "Dumbbells"
      ],
      "grip": false
     },
     {
      "name": "Slow bodyweight squat",
      "kind": "reps",
      "needs": [],
      "grip": false
     },
     {
      "name": "Glute bridge",
      "kind": "reps",
      "needs": [],
      "grip": false
     }
    ]
   },
   {
    "slot": "Main push",
    "area": "push",
    "sets": 3,
    "reps": 5,
    "variants": [
     {
      "name": "Barbell bench press",
      "kind": "weight",
      "needs": [
       "Barbell",
       "Box or bench"
      ],
      "grip": true
     },
     {
      "name": "Dumbbell floor press",
      "kind": "weight",
      "needs": [
       "Dumbbells"
      ],
      "grip": true
     },
     {
      "name": "Slow push-up",
      "kind": "reps",
      "needs": [],
      "grip": false
     },
     {
      "name": "Wall push-up",
      "kind": "reps",
      "needs": [],
      "grip": false
     }
    ]
   },
   {
    "slot": "Single leg",
    "area": "legs",
    "sets": 2,
    "reps": 8,
    "each_side": true,
    "second": true,
    "variants": [
     {
      "name": "Dumbbell step-up",
      "kind": "weight",
      "needs": [
       "Box or bench",
       "Dumbbells"
      ],
      "grip": true
     },
     {
      "name": "Bodyweight step-up",
      "kind": "reps",
      "needs": [
       "Box or bench"
      ],
      "grip": false
     },
     {
      "name": "Bodyweight reverse lunge",
      "kind": "reps",
      "needs": [],
      "grip": false
     },
     {
      "name": "Single-leg glute bridge",
      "kind": "reps",
      "needs": [],
      "grip": false
     }
    ]
   },
   {
    "slot": "Second push",
    "area": "push",
    "sets": 2,
    "reps": 8,
    "second": true,
    "variants": [
     {
      "name": "Push-up",
      "kind": "reps",
      "needs": [],
      "grip": false
     },
     {
      "name": "Knee push-up",
      "kind": "reps",
      "needs": [],
      "grip": false
     },
     {
      "name": "Wall push-up",
      "kind": "reps",
      "needs": [],
      "grip": false
     }
    ]
   },
   {
    "slot": "Shoulders",
    "area": "push",
    "sets": 2,
    "reps": 12,
    "each_side": true,
    "variants": [
     {
      "name": "Band external rotation",
      "kind": "fixed",
      "needs": [
       "Resistance band"
      ],
      "grip": false
     },
     {
      "name": "Side-lying external rotation, light or no weight",
      "kind": "fixed",
      "needs": [],
      "grip": false
     }
    ]
   }
  ],
  "B": [
   {
    "slot": "Main leg lift",
    "area": "legs",
    "sets": 3,
    "reps": 6,
    "variants": [
     {
      "name": "Barbell Romanian deadlift",
      "kind": "weight",
      "needs": [
       "Barbell"
      ],
      "grip": true
     },
     {
      "name": "Romanian deadlift with lifting straps",
      "kind": "weight",
      "needs": [
       "Barbell",
       "Lifting straps"
      ],
      "grip": false
     },
     {
      "name": "Dumbbell Romanian deadlift",
      "kind": "weight",
      "needs": [
       "Dumbbells"
      ],
      "grip": true
     },
     {
      "name": "Bodyweight hip hinge",
      "kind": "reps",
      "needs": [],
      "grip": false
     },
     {
      "name": "Glute bridge",
      "kind": "reps",
      "needs": [],
      "grip": false
     }
    ]
   },
   {
    "slot": "Main push",
    "area": "push",
    "sets": 3,
    "reps": 6,
    "variants": [
     {
      "name": "Barbell overhead press",
      "kind": "weight",
      "needs": [
       "Barbell"
      ],
      "grip": true
     },
     {
      "name": "Dumbbell overhead press",
      "kind": "weight",
      "needs": [
       "Dumbbells"
      ],
      "grip": true
     },
     {
      "name": "Pike push-up",
      "kind": "reps",
      "needs": [],
      "grip": false
     },
     {
      "name": "Incline push-up",
      "kind": "reps",
      "needs": [],
      "grip": false
     }
    ]
   },
   {
    "slot": "Single leg",
    "area": "legs",
    "sets": 2,
    "reps": 8,
    "each_side": true,
    "second": true,
    "variants": [
     {
      "name": "Dumbbell split squat",
      "kind": "weight",
      "needs": [
       "Dumbbells"
      ],
      "grip": true
     },
     {
      "name": "Bodyweight split squat",
      "kind": "reps",
      "needs": [],
      "grip": false
     },
     {
      "name": "Single-leg glute bridge",
      "kind": "reps",
      "needs": [],
      "grip": false
     }
    ]
   },
   {
    "slot": "Second push",
    "area": "push",
    "sets": 2,
    "reps": 8,
    "second": true,
    "variants": [
     {
      "name": "Dip",
      "kind": "reps",
      "needs": [
       "Dip bars"
      ],
      "grip": true
     },
     {
      "name": "Incline push-up",
      "kind": "reps",
      "needs": [],
      "grip": false
     },
     {
      "name": "Wall push-up",
      "kind": "reps",
      "needs": [],
      "grip": false
     }
    ]
   },
   {
    "slot": "Climbing extra (heel hooks)",
    "area": "legs",
    "sets": 2,
    "reps": 8,
    "variants": [
     {
      "name": "Sliding hamstring curl (towel or sliders)",
      "kind": "reps",
      "needs": [],
      "grip": false
     },
     {
      "name": "Glute bridge",
      "kind": "reps",
      "needs": [],
      "grip": false
     }
    ]
   },
   {
    "slot": "Shoulders",
    "area": "push",
    "sets": 2,
    "reps": 12,
    "each_side": true,
    "variants": [
     {
      "name": "Band external rotation",
      "kind": "fixed",
      "needs": [
       "Resistance band"
      ],
      "grip": false
     },
     {
      "name": "Side-lying external rotation, light or no weight",
      "kind": "fixed",
      "needs": [],
      "grip": false
     }
    ]
   }
  ]
 },
 "STRENGTH_DROP": 0.1,
 "STRENGTH_IN_A_ROW": 2,
 "STYLES": [
  "Slab",
  "Vertical",
  "Overhang",
  "Roof",
  "Dynamic",
  "Technical"
 ],
 "WARM_UP": [
  "5 minutes of easy movement until you feel warm",
  "20 slow fist-to-open-hand movements",
  "10 shoulder circles and 10 wrist circles each way",
  "3 very light 10-second holds per hand, at about half of today's load"
 ],
 "WARNING_SIGNS": [
  "Heard or felt a pop",
  "New swelling",
  "Bowing (tendon lifting away from the bone)",
  "Numbness or tingling",
  "Can't fully bend or straighten a finger"
 ],
 "LABELS": {
  "hard": "Hard climb",
  "easy": "Easy technique climb",
  "fingers": "Finger session",
  "A": "Legs and push A",
  "B": "Legs and push B"
 }
};
