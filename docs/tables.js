// Shared tables from scripts/ephemeris.py. Orbital elements: JPL, 1800 to 2050.
const JPL_ELEMENTS = {
  "Mercury": [
    0.38709927,
    3.7e-07,
    0.20563593,
    1.906e-05,
    7.00497902,
    -0.00594749,
    252.2503235,
    149472.67411175,
    77.45779628,
    0.16047689,
    48.33076593,
    -0.12534081
  ],
  "Venus": [
    0.72333566,
    3.9e-06,
    0.00677672,
    -4.107e-05,
    3.39467605,
    -0.0007889,
    181.9790995,
    58517.81538729,
    131.60246718,
    0.00268329,
    76.67984255,
    -0.27769418
  ],
  "Earth": [
    1.00000261,
    5.62e-06,
    0.01671123,
    -4.392e-05,
    -1.531e-05,
    -0.01294668,
    100.46457166,
    35999.37244981,
    102.93768193,
    0.32327364,
    0.0,
    0.0
  ],
  "Mars": [
    1.52371034,
    1.847e-05,
    0.0933941,
    7.882e-05,
    1.84969142,
    -0.00813131,
    -4.55343205,
    19140.30268499,
    -23.94362959,
    0.44441088,
    49.55953891,
    -0.29257343
  ],
  "Jupiter": [
    5.202887,
    -0.00011607,
    0.04838624,
    -0.00013253,
    1.30439695,
    -0.00183714,
    34.39644051,
    3034.74612775,
    14.72847983,
    0.21252668,
    100.47390909,
    0.20469106
  ],
  "Saturn": [
    9.53667594,
    -0.0012506,
    0.05386179,
    -0.00050991,
    2.48599187,
    0.00193609,
    49.95424423,
    1222.49362201,
    92.59887831,
    -0.41897216,
    113.66242448,
    -0.28867794
  ],
  "Uranus": [
    19.18916464,
    -0.00196176,
    0.04725744,
    -4.397e-05,
    0.77263783,
    -0.00242939,
    313.23810451,
    428.48202785,
    170.9542763,
    0.40805281,
    74.01692503,
    0.04240589
  ],
  "Neptune": [
    30.06992276,
    0.00026291,
    0.00859048,
    5.105e-05,
    1.77004347,
    0.00035372,
    -55.12002969,
    218.45945325,
    44.96476227,
    -0.32241464,
    131.78422574,
    -0.00508664
  ],
  "Pluto": [
    39.48211675,
    -0.00031596,
    0.2488273,
    5.17e-05,
    17.14001206,
    4.818e-05,
    238.92903833,
    145.20780515,
    224.06891629,
    -0.04062942,
    110.30393684,
    -0.01183482
  ]
};
const SIGNS = [
  {
    "id": 1,
    "name": "白羊座",
    "short": "白羊",
    "en": "Aries",
    "symbol": "♈",
    "element": "火",
    "house": "第一宮・命宮",
    "short_domain": "自我行動",
    "domain": "自我行動、新開始、衝勁、個人決定"
  },
  {
    "id": 2,
    "name": "金牛座",
    "short": "金牛",
    "en": "Taurus",
    "symbol": "♉",
    "element": "土",
    "house": "第二宮・財帛宮",
    "short_domain": "正財資源",
    "domain": "財運、正財收入、資源累積、物質安全感"
  },
  {
    "id": 3,
    "name": "雙子座",
    "short": "雙子",
    "en": "Gemini",
    "symbol": "♊",
    "element": "風",
    "house": "第三宮・溝通宮",
    "short_domain": "溝通學習",
    "domain": "溝通傾談、合約資訊、學習考試、短途出行"
  },
  {
    "id": 4,
    "name": "巨蟹座",
    "short": "巨蟹",
    "en": "Cancer",
    "symbol": "♋",
    "element": "水",
    "house": "第四宮・田宅宮",
    "short_domain": "家庭情緒",
    "domain": "家庭關係、居住環境、內在情緒、根基安全"
  },
  {
    "id": 5,
    "name": "獅子座",
    "short": "獅子",
    "en": "Leo",
    "symbol": "♌",
    "element": "火",
    "house": "第五宮・創意宮",
    "short_domain": "戀愛創意",
    "domain": "戀愛桃花、創意表現、興趣投資、自信光芒"
  },
  {
    "id": 6,
    "name": "處女座",
    "short": "處女",
    "en": "Virgo",
    "symbol": "♍",
    "element": "土",
    "house": "第六宮・工作宮",
    "short_domain": "工作健康",
    "domain": "日常工作、執行細節、身心健康、習慣效率"
  },
  {
    "id": 7,
    "name": "天秤座",
    "short": "天秤",
    "en": "Libra",
    "symbol": "♎",
    "element": "風",
    "house": "第七宮・合作宮",
    "short_domain": "伴侶合作",
    "domain": "親密伴侶、商業合作、簽約談判、人際平衡"
  },
  {
    "id": 8,
    "name": "天蠍座",
    "short": "天蠍",
    "en": "Scorpio",
    "symbol": "♏",
    "element": "水",
    "house": "第八宮・轉化宮",
    "short_domain": "偏財轉化",
    "domain": "偏財投資、共同資源、深層心理、危機轉機"
  },
  {
    "id": 9,
    "name": "射手座",
    "short": "射手",
    "en": "Sagittarius",
    "symbol": "♐",
    "element": "火",
    "house": "第九宮・遠景宮",
    "short_domain": "遠景進修",
    "domain": "長遠願景、海外發展、高等教育、法律理念"
  },
  {
    "id": 10,
    "name": "摩羯座",
    "short": "摩羯",
    "en": "Capricorn",
    "symbol": "♑",
    "element": "土",
    "house": "第十宮・事業宮",
    "short_domain": "事業成就",
    "domain": "事業成就、升職轉工、社會地位、長期目標"
  },
  {
    "id": 11,
    "name": "水瓶座",
    "short": "水瓶",
    "en": "Aquarius",
    "symbol": "♒",
    "element": "風",
    "house": "第十一宮・人脈宮",
    "short_domain": "人脈願景",
    "domain": "人脈貴人、團隊社群、創新科技、未來理想"
  },
  {
    "id": 12,
    "name": "雙魚座",
    "short": "雙魚",
    "en": "Pisces",
    "symbol": "♓",
    "element": "水",
    "house": "第十二宮・靈性宮",
    "short_domain": "直覺休息",
    "domain": "潛意識直覺、休息沉澱、隱性阻礙、靈感療癒"
  }
];
const WEEKDAYS = [
  {
    "zh": "星期一",
    "en": "Monday",
    "ruler": "Moon",
    "ruler_zh": "月亮",
    "theme": "情緒直覺、內在安全感與生活節奏"
  },
  {
    "zh": "星期二",
    "en": "Tuesday",
    "ruler": "Mars",
    "ruler_zh": "火星",
    "theme": "行動推進、果斷突破與執行力"
  },
  {
    "zh": "星期三",
    "en": "Wednesday",
    "ruler": "Mercury",
    "ruler_zh": "水星",
    "theme": "溝通協商、資訊整理與思考分析"
  },
  {
    "zh": "星期四",
    "en": "Thursday",
    "ruler": "Jupiter",
    "ruler_zh": "木星",
    "theme": "擴張機遇、貴人助力與長遠視野"
  },
  {
    "zh": "星期五",
    "en": "Friday",
    "ruler": "Venus",
    "ruler_zh": "金星",
    "theme": "人緣魅力、情感交流與財務美感"
  },
  {
    "zh": "星期六",
    "en": "Saturday",
    "ruler": "Saturn",
    "ruler_zh": "土星",
    "theme": "務實收斂、責任考驗與結構整理"
  },
  {
    "zh": "星期日",
    "en": "Sunday",
    "ruler": "Sun",
    "ruler_zh": "太陽",
    "theme": "核心意志、自我展現與生命活力"
  }
];
const PLANET_META = {
  "Sun": {
    "zh": "太陽",
    "short": "日",
    "symbol": "☉",
    "role": "核心意志與人生主線"
  },
  "Moon": {
    "zh": "月亮",
    "short": "月",
    "symbol": "☽",
    "role": "即時情緒與直覺反應"
  },
  "Mercury": {
    "zh": "水星",
    "short": "水",
    "symbol": "☿",
    "role": "思維溝通、合約與決策"
  },
  "Venus": {
    "zh": "金星",
    "short": "金",
    "symbol": "♀",
    "role": "感情關係、人緣與正財"
  },
  "Mars": {
    "zh": "火星",
    "short": "火",
    "symbol": "♂",
    "role": "行動衝勁、執行與張力"
  },
  "Jupiter": {
    "zh": "木星",
    "short": "木",
    "symbol": "♃",
    "role": "擴張幸運、機會與野心"
  },
  "Saturn": {
    "zh": "土星",
    "short": "土",
    "symbol": "♄",
    "role": "責任考驗、限制與落地"
  },
  "Uranus": {
    "zh": "天王星",
    "short": "天",
    "symbol": "♅",
    "role": "突發變數、革新與打破常規"
  },
  "Neptune": {
    "zh": "海王星",
    "short": "海",
    "symbol": "♆",
    "role": "靈感直覺、理想與模糊感"
  },
  "Pluto": {
    "zh": "冥王星",
    "short": "冥",
    "symbol": "♇",
    "role": "深層轉化、執念與重組"
  }
};
const ASPECT_DEFS = [
  {
    "name": "合相",
    "angle": 0,
    "orb": 7.0,
    "nature": "focus"
  },
  {
    "name": "六分相",
    "angle": 60,
    "orb": 5.0,
    "nature": "harmonious"
  },
  {
    "name": "四分相",
    "angle": 90,
    "orb": 6.0,
    "nature": "tense"
  },
  {
    "name": "三分相",
    "angle": 120,
    "orb": 6.0,
    "nature": "harmonious"
  },
  {
    "name": "對沖相",
    "angle": 180,
    "orb": 7.0,
    "nature": "tense"
  }
];
const FOCUS_MAP = {
  "general": {
    "zh": "綜合運程",
    "planets": [
      "Sun",
      "Moon",
      "Jupiter",
      "Saturn"
    ],
    "houses": [
      1,
      10,
      11
    ]
  },
  "career": {
    "zh": "事業工作",
    "planets": [
      "Sun",
      "Saturn",
      "Mars",
      "Mercury",
      "Jupiter"
    ],
    "houses": [
      6,
      10,
      1,
      11
    ]
  },
  "wealth": {
    "zh": "財運投資",
    "planets": [
      "Venus",
      "Jupiter",
      "Saturn",
      "Pluto"
    ],
    "houses": [
      2,
      8,
      5
    ]
  },
  "love": {
    "zh": "感情人際",
    "planets": [
      "Venus",
      "Moon",
      "Mars",
      "Sun"
    ],
    "houses": [
      5,
      7,
      4,
      8
    ]
  },
  "decision": {
    "zh": "行動決策",
    "planets": [
      "Mercury",
      "Mars",
      "Sun",
      "Uranus",
      "Saturn"
    ],
    "houses": [
      1,
      3,
      9,
      10
    ]
  },
  "study": {
    "zh": "學習進修",
    "planets": [
      "Mercury",
      "Jupiter",
      "Sun",
      "Saturn"
    ],
    "houses": [
      3,
      9,
      6
    ]
  },
  "health": {
    "zh": "身心狀態",
    "planets": [
      "Moon",
      "Sun",
      "Mars",
      "Saturn",
      "Neptune"
    ],
    "houses": [
      6,
      12,
      1,
      4
    ]
  }
};
