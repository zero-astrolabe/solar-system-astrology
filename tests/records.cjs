const assert = require('node:assert/strict');
const store = new Map();
Object.defineProperty(globalThis, 'localStorage', {value:{
  getItem: key=>store.get(key),setItem:(key,value)=>store.set(key,value)
}});
(async()=>{
  const p = {id:crypto.randomUUID(),name:'Example',date:'1998-01-01',time:'',
    tz:8,topic:'general',note:'<em>plain</em>',pins:['2026-12-12']};
  const q = {...p,id:crypto.randomUUID(),name:'Example 2',time:'23:59'};
  assert.equal(Records.read().list.length,0);
  Records.save([p,q],q.id);
  assert.deepEqual(Records.read(),{list:[p,q],active:q.id});
  const pass = crypto.randomUUID();
  const file = await Records.pack([p,q],pass);
  assert(!Buffer.from(await file.arrayBuffer()).includes('Example'));
  assert.deepEqual(await Records.unpack(file,pass),[p,q]);
  await assert.rejects(Records.unpack(file,pass+'!'));
  const bad = new Uint8Array(await file.arrayBuffer());
  bad[43]^=1;
  await assert.rejects(Records.unpack(new Blob([bad]),pass));
  assert.equal(Records.merge([p],[p,q]).length,2);
  assert.equal(Records.merge([p],[{...p,time:'09:00'}]).length,2);
  for(const props of [{date:'2001-02-29'},{time:'24:01'},{tz:null},{topic:'__proto__'},{pins:['bad']}])
    assert.throws(()=>Records.save([{...q,...props}],null));
  assert.deepEqual(Records.read().list,[p,q]);
  assert.equal(Sky.forecast('2050-12-31',null,'general',0).frames.length,1);
  assert.equal(Sky.validDate('1900-02-29'),false);
  assert.equal(Sky.validDate('2000-02-29'),true);
  assert.equal(Sky.shift('2024-02-28',1),'2024-02-29');
  const chart = Sky.forecast('2026-01-01',p,'love',8);
  assert.equal(chart.natal.date,p.date);
  assert.deepEqual(chart.natal,Sky.chart(p.date,'12:00',8));
  assert(chart.frames.every(f=>f.aspects.every((a,i,as)=>!i || as[i-1].relevance>=a.relevance)));
})().catch(err=>{console.error(err);process.exitCode=1;});
