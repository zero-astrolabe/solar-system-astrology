"""Compare the site against the original Python engine. No third-party packages."""
import base64
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import ephemeris as ep
import offline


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

    def test_offline_builds(self):
        source = (ROOT / 'docs' / 'index.html').read_text('utf-8')
        js_names = re.findall(r'<script src="([^"]+)"></script>',source)
        self.assertEqual(len(js_names),5)
        for duo in (False,True):
            html = offline.build(duo)
            self.assertEqual('<body data-duo>' in html, duo)
            self.assertNotIn('<script src=',html)
            self.assertNotIn('href="style.css"',html)
            self.assertNotIn('https://github.com/',html)
            self.assertNotIn('1995-06-15',html)
            self.assertNotIn('unsafe-inline',html)
            self.assertIn("connect-src 'none'",html)
            scripts = re.findall(r'<script>(.*?)</script>',html,re.S)
            self.assertEqual(scripts,[(ROOT / 'docs' / s).read_text('utf-8') for s in js_names])
            styles = re.findall(r'<style>(.*?)</style>',html,re.S)
            self.assertEqual(styles,[(ROOT / 'docs/style.css').read_text('utf-8')])
            for part in scripts+styles:
                digest=base64.b64encode(hashlib.sha256(part.encode()).digest()).decode()
                self.assertIn("'sha256-"+digest+"'",html)
            subprocess.run(['node','--check','-'],input='\n'.join(scripts).encode(),check=True)


def js_eval(code):
    src = '\n'.join((ROOT / 'docs' / f).read_text('utf-8')
                    for f in ('tables.js','sky.js','records.js'))
    return subprocess.run(['node','-'],input=(src+'\n'+code).encode(),stdout=subprocess.PIPE,
                          check=True,cwd=ROOT).stdout


if __name__ == '__main__':
    unittest.main()
