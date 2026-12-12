"""Compare the site against the original Python engine. No third-party packages."""
import json
import subprocess
import sys
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import ephemeris as ep


class SolarTests(unittest.TestCase):
    def test_browser_engine(self):
        cases = [('2026-12-12', '1995-06-15', '12:00', 8, 8),
                 ('2000-02-29', '1987-10-04', '01:07', -3.5, 5.75),
                 ('2024-03-22', None, '12:00', 0, -10),
                 ('2031-12-28', '2000-02-29', '23:59', 14, 0)]
        js = '''
        const results = CASES.map(([date,birth,time,offset,tz])=>{
          const {frames} = Sky.forecast(date,birth && {date:birth,time,tz:offset},'general',tz);
          return frames.map(f=>[f.date,f.score,f.planets.map(p=>[p.lon,p.retro,p.sign.id]),
            f.aspects.slice(0,10).map(a=>[a.a.name,a.b.name,a.angle,a.orb])]);
        });
        console.log(JSON.stringify(results));
        '''.replace('CASES', json.dumps(cases))
        actual = json.loads(js_eval(js))
        for result, (date,birth,time,offset,tz) in zip(actual,cases):
            h, m = map(int,time.split(':'))
            natal = ep.build_chart(birth,h+m/60,offset) if birth else None
            frames, _ = ep.build_timeline(date,28,12,tz,natal)
            self.assertEqual(len(result),28)
            for row, f in zip(result,frames):
                self.assertEqual(row, [f['date'],f['score'],
                    [[p['longitude'],p['retrograde'],p['sign_id']] for p in f['planets']],
                    [[a['transit_planet'],a['natal_planet'],a['angle'],a['orb']] for a in f['aspects']]])

    def test_question_is_plain_text(self):
        self.assertNotIn('</script><em>', ep.render_html({'question':'</script><em>'}))
        self.assertIn('textContent = DATA.question', ep.render_html({}))

    def test_records(self):
        js_eval((ROOT / 'tests/records.cjs').read_text('utf-8'))


def js_eval(code):
    src = '\n'.join((ROOT / 'docs' / f).read_text('utf-8')
                    for f in ('tables.js','sky.js','records.js'))
    return subprocess.run(['node','-'],input=(src+'\n'+code).encode(),stdout=subprocess.PIPE,
                          check=True,cwd=ROOT).stdout


if __name__ == '__main__':
    unittest.main()
