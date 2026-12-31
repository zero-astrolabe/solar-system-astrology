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
  assert.equal(Sky.dayScore('2026-01-01',p,8),chart.frames[0].score);
  assert.equal(Sky.dayScore('2026-01-01',null,8),Sky.forecast('2026-01-01',null,'general',8).frames[0].score);
  const group = [
    {...p,id:crypto.randomUUID(),name:'Self',self:true,relation:'自己'},
    {...p,id:crypto.randomUUID(),name:'Partner',relation:'伴侶',date:'1999-05-05'},
    {...p,id:crypto.randomUUID(),name:'Mom',relation:'家人',date:'1970-03-08'},
    {...p,id:crypto.randomUUID(),name:'Friend',relation:'朋友',date:'1997-11-11'},
    {...p,id:crypto.randomUUID(),name:'Peer',self:false,relation:'   ',date:'1995-08-20'}
  ];
  Records.save(group,group[0].id);
  const savedGroup = Records.read().list;
  assert.equal(savedGroup.length,5);
  assert.equal(savedGroup[0].self,true);
  assert.equal(savedGroup[0].relation,'自己');
  assert.equal(savedGroup[2].relation,'家人');
  assert.equal(Object.hasOwn(savedGroup[4],'self'),false);
  assert.equal(Object.hasOwn(savedGroup[4],'relation'),false);
  const groupFile = await Records.pack(group,pass);
  assert.deepEqual(await Records.unpack(groupFile,pass),savedGroup);
  assert.equal(Records.merge([savedGroup[0]],savedGroup).length,5);
  for(const props of [{self:'yes'},{self:1},{relation:'一二三四五六七八九十一二三'}])
    assert.throws(()=>Records.save([{...q,...props}],null));
})().catch(err=>{console.error(err);process.exitCode=1;});
