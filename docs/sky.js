// Browser port of the original geocentric ephemeris. Dates are local calendar
// dates, never parsed using the host browser's implicit daylight saving rules.
const Sky = (() => {
  const rad = Math.PI / 180;
  const { sin, cos, atan2, sqrt, abs } = Math;
  const mod = v => (v % 360 + 360) % 360;
  const round = v => Number(v.toFixed(2));
  const shift = (date, days) => new Date(Date.parse(date + 'T00:00Z') + days * 86400000).toISOString().slice(0,10);
  const today = () => {
    const d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0,10);
  };
  function validDate(s) {
    return typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && s >= '1800-01-01' &&
      s <= '2050-12-31' && isFinite(Date.parse(s)) && shift(s,0) === s;
  }

  function helio(body, t) {
    const el = JPL_ELEMENTS[body];
    const at = i => el[i] + t * el[i+1];
    const a = at(0), e = at(2), inc = at(4)*rad;
    const w = (at(8)-at(10))*rad, node = at(10)*rad;
    const m = mod(at(6)-at(8))*rad;
    let E = m + e*sin(m)*(1+e*cos(m));
    for (let i=0; i<12; i++) {
      const delta = (E - e*sin(E) - m)/(1-e*cos(E));
      E -= delta;
      if (abs(delta) < 1e-9) break;
    }
    const x = a*(cos(E)-e), y = a*sqrt(1-e*e)*sin(E);
    const u = x*cos(w) - y*sin(w), v = (x*sin(w)+y*cos(w))*cos(inc);
    return [u*cos(node)-v*sin(node), u*sin(node)+v*cos(node)];
  }

  function moon(t) {
    const arg = (a,b,c) => mod(a+b*t+c*t*t)*rad;
    const L = mod(218.3164477+481267.88123421*t-0.0015786*t*t);
    const D = arg(297.8501921,445267.1114034,-0.0018819);
    const M = arg(357.5291092,35999.0502909,-0.0001536);
    const P = arg(134.9633964,477198.8675055,0.0087414);
    const F = arg(93.272095,483202.0175233,-0.0036539);
    return mod(L + 6.288774*sin(P) + 1.274027*sin(2*D-P) + 0.658314*sin(2*D)
      + 0.213618*sin(2*P) - 0.185116*sin(M) - 0.114332*sin(2*F)
      + 0.058793*sin(2*D-2*P) + 0.057066*sin(2*D-M-P) + 0.053322*sin(2*D+P)
      + 0.045758*sin(2*D-M) - 0.040923*sin(M-P) - 0.034720*sin(D) - 0.030383*sin(M+P));
  }

  function positions(jd) {
    const t = (jd-2451545)/36525;
    const [x,y] = helio('Earth',t);
    return Object.keys(PLANET_META).map(body => {
      if (body === 'Moon') return moon(t);
      const [px,py] = body === 'Sun' ? [0,0] : helio(body,t);
      return mod(atan2(py-y,px-x)/rad);
    });
  }

  function chart(date, time = '12:00', tz = 8) {
    if (!validDate(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) || !Number.isInteger(tz*4) || tz < -12 || tz > 14)
      throw Error('請檢查日期、時間同時區。');
    const stamp = Date.parse(date+'T'+time+'Z');
    const jd = 2440587.5 + stamp/86400000 - tz/24;
    const current = positions(jd), prev = positions(jd-.5), next = positions(jd+.5);
    const planets = Object.entries(PLANET_META).map(([name,meta],i) => ({
      ...meta, name, i, lon:round(current[i]), sign:SIGNS[Math.floor(current[i]/30)],
      degree:round(current[i]%30), retro:i>1 && mod(next[i]-prev[i]+180)<180
    }));
    return {date, planets, weekday:WEEKDAYS[(new Date(stamp).getUTCDay()+6)%7]};
  }

  function frame(date, natal, tz, topic='general') {
    const data = chart(date,'12:00',tz);
    const aspects = [];
    const target = (natal || data).planets;
    const focus = FOCUS_MAP[topic];
    for (const a of data.planets) for (const b of target) {
      if (!natal && a.i >= b.i) continue;
      const diff = abs(a.lon-b.lon);
      for (const def of ASPECT_DEFS) {
        const gap = abs(Math.min(diff,360-diff)-def.angle);
        if (gap > def.orb) continue;
        const relevance = topic === 'general' ? 0 : Number(focus.planets.includes(a.name))
          + Number(focus.planets.includes(b.name)) + Number(focus.houses.includes(a.sign.id));
        aspects.push({...def, a, b, orb:round(gap), relevance});
        break;
      }
    }
    aspects.sort((p,q) => q.relevance-p.relevance || p.orb-q.orb);
    const count = type => aspects.filter(a => a.nature === type && a.orb <= 3).length;
    const harm = count('harmonious'), tense = count('tense'), conj = count('focus');
    const phase = mod(data.planets[1].lon-data.planets[0].lon);
    const phases = ['新月','眉月','上弦月','盈凸月','滿月','虧凸月','下弦月','殘月'];
    return {...data, phase, moon:phases[Math.round(phase/45)%8], aspects, harm, tense, conj,
      score:harm + conj*.5 - tense};
  }

  function forecast(start, profile, topic, tz) {
    const natal = profile ? chart(profile.date,profile.time || '12:00',profile.tz) : null;
    const frames = [];
    for (let i=0; i<28; i++) {
      const date = shift(start,i);
      if (!validDate(date)) break;
      frames.push(frame(date,natal,tz,topic));
    }
    return {natal,frames};
  }
  function dayScore(date, profile, tz) {
    const natal = profile ? chart(profile.date,profile.time || '12:00',profile.tz) : null;
    return frame(date,natal,tz,'general').score;
  }
  return {today,shift,validDate,chart,forecast,dayScore,mod};
})();
