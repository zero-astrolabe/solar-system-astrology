---
name: solar-system-astrology
description: Universal Solar System astrology and transit reading system using real astronomical ephemeris. Use when the user asks a fortune, luck, timing, or life-decision question (career, love, wealth, study, health, or general luck), asks how celestial bodies or planets affect their fortune on a specific year/month/day/weekday, wants a natal vs. transit reading, or invokes the solar system astrology system.
---

# Solar System Astrology

A universal, visual Solar System astrology system powered by real astronomical ephemeris calculations (pure Python, zero dependencies). Whenever the user asks any question, it computes real planetary positions across a configurable multi-day timeline (`--days`, default 28 days) with an optional natal birth date overlay, maps each of the 12 zodiac houses to its question domain, renders an interactive 2.5D Time-Travel Solar System astrolabe with plain-Cantonese aspect cards, and delivers a grounded, intuitive reading.

## When to Use

- The user asks a fortune, timing, or decision question using astrology (for example: "今日適唔適合傾合作？", "下個月財運點？", "未來幾星期幾時轉好？").
- The user wants to see how real planetary transits interact with their natal chart on a specific year, month, day, weekday, and local hour.
- The user wants an intuitive 2.5D visual map showing what each of the 12 zodiac signs and houses represents alongside current planetary influences and upcoming trend milestones.

## Workflow

### Step 1: Identify Parameters

Extract inputs from the user's message or known context:

1. **Question (`--question`)**: The user's specific question (universal across career, wealth, love, decisions, study, health, or general luck).
2. **Target Date & Hour (`--date`, `--hour`)**: Resolve relative dates (today, tomorrow, next Friday) to `YYYY-MM-DD`. Default to the current local date and hour `12.0` if unspecified.
3. **Timeline Span (`--days`)**: Number of days to compute for the interactive timeline and energy recovery curve (default `28`).
4. **Natal Birth Date & Hour (`--natal`, `--natal-hour`)**: Check if the user provided their birth date (`YYYY-MM-DD`, optional local hour `0-24`, default `12.0`). If missing, do not block the reading: run in universal transit mode first and briefly invite them to share their birth date for a personalized natal-vs-transit overlay.
5. **Timezone (`--tz`)**: UTC offset in hours (default `8.0`).
6. **Question Focus (`--focus`)**: Let the script auto-detect from the question, or pass one of `general`, `career`, `wealth`, `love`, `decision`, `study`, `health`.

### Step 2: Run the Real Ephemeris & Visualization Script

Never guess or fabricate planetary positions, zodiac signs, retrograde status, or aspects. Run the bundled `scripts/ephemeris.py` script and save the interactive HTML chart to a local output path (for example, `output/solar_astrology_<YYYYMMDD>.html`).

Example command:

```bash
python3 scripts/ephemeris.py \
  --date 2026-12-12 \
  --days 28 \
  --hour 12 \
  --natal 1995-06-15 \
  --natal-hour 14.5 \
  --tz 8 \
  --question "下星期適唔適合傾新合作？" \
  --html output/solar_astrology_20261212.html
```

Inspect the JSON summary printed to stdout (`question`, `focus`, `start_date`, `days`, `milestones`, `today_score`, and `today_top_aspects`).

### Step 3: Present the Interactive 2.5D Solar System Chart

Present or open the generated standalone HTML file so the user can interact with the 2.5D/2D Solar System astrolabe, scrub or play/pause the multi-day timeline and energy curve, jump to detected milestones, toggle natal overlays, zoom/pan (including mobile pinch-zoom and inertial drag), and browse the four reading tabs (**點解影響你**, **行運×本命**, **十二星宮**, and **點解差咁遠**).

### Step 4: Deliver the Structured Reading

Match the user's language (default to natural Hong Kong Cantonese when the prompt is in Cantonese). Keep the reading plain, direct, intuitive, and strictly grounded in the script output from Step 2. Consult `references/zodiac-houses-guide.md` if needed.

Structure the response concisely:

1. **時間與星象座標**: State the exact **年、月、日、星期**, its **星期主宰星** energy, timeline milestones, and whether natal comparison is active.
2. **焦點星宮與代表意義**: Highlight the 2 to 4 zodiac houses (`星宮`) most relevant to the user's question, stating what each house represents and which planets activate it.
3. **星體點樣影響你嘅運程**: Summarize the top 3 to 5 tightest relevant aspects from the script output in everyday plain language, clearly distinguishing **順流助力 (60°/120°)**, **強烈聚焦 (0°)**, **張力考驗 (90°/180°)**, and any **逆行 (Retrograde)** planets.
4. **具體行動建議**: Give 2 to 3 practical suggestions tailored to the user's question.

## Gotchas

- Never invent planetary degrees, zodiac signs, or retrograde states from memory. Always rely on `scripts/ephemeris.py`.
- If the user has not provided a birth date yet, still generate the full Solar System chart and reading using universal transits, then invite them to add a birth date (`YYYY-MM-DD`) to unlock the natal-vs-transit overlay.
- Always keep the 12 zodiac houses' question-domain meanings visible on the wheel so the system stays self-explanatory.
- Treat astrology as a cultural and reflective framework rather than absolute fatalism.
