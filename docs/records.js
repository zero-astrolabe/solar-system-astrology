// Only deliberate saves go to localStorage. Backups are always encrypted.
const Records = (() => {
  const key = 'solar-system-astrology.records.v1';
  const invalid = () => { throw Error('紀錄格式有誤。未有改動原有資料。'); };
  const text = (s,n) => {
    if (typeof s !== 'string' || s.length>n || /[\u0000-\u001f]/.test(s)) invalid();
    return s.trim();
  };
  function clean(p) {
    if (!p || !/^[\da-f-]{36}$/.test(p.id) || typeof p.id !== 'string' ||
      !Sky.validDate(p.date) || p.date > Sky.today() || typeof p.time !== 'string' ||
      typeof p.tz !== 'number' || !Object.hasOwn(FOCUS_MAP,p.topic) || typeof p.topic !== 'string' ||
      !Array.isArray(p.pins) || p.pins.length > 150 || !p.pins.every(Sky.validDate)) invalid();
    Sky.chart(p.date,p.time || '12:00',p.tz);
    const name = text(p.name,24);
    if (!name) invalid();
    if (p.self !== undefined && typeof p.self !== 'boolean') invalid();
    const relation = p.relation === undefined ? '' : text(p.relation,12);
    const out = {id:p.id,name,date:p.date,time:p.time,tz:p.tz,topic:p.topic,note:text(p.note,120),
      pins:[...new Set(p.pins)].sort()};
    if (p.self === true) out.self = true;
    if (relation) out.relation = relation;
    return out;
  }
  function validate(list) {
    if (!Array.isArray(list) || list.length>100 || new Set(list.map(p=>p.id)).size!==list.length) invalid();
    return list.map(clean);
  }

  function read() {
    const raw = localStorage.getItem(key);
    if (!raw) return {list:[],active:null};
    const {list,active} = JSON.parse(raw);
    return {list:validate(list),active};
  }
  function save(list,active) {
    const checked = validate(list);
    localStorage.setItem(key,JSON.stringify({list:checked,active}));
    return checked;
  }
  function merge(list, incoming) {
    const result = list.slice();
    for (const p of validate(incoming)) {
      const same = result.find(item => item.id === p.id);
      if (same && JSON.stringify(same) === JSON.stringify(p)) continue;
      result.push(same ? {...p,id:crypto.randomUUID()} : p);
    }
    return validate(result);
  }

  const bytes = new TextEncoder();
  const random = n => crypto.getRandomValues(new Uint8Array(n));
  const magic = bytes.encode('ASTRA01');
  async function derive(pass,salt) {
    const seed = await crypto.subtle.importKey('raw',bytes.encode(pass),'PBKDF2',false,['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},
      seed,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  }
  async function pack(list,pass) {
    if (pass.trim().length < 10) throw Error('備份密碼最少需要 10 個字元。');
    const salt = random(16), iv = random(12);
    const encrypted = await crypto.subtle.encrypt({name:'AES-GCM',iv},await derive(pass,salt),
      bytes.encode(JSON.stringify(validate(list))));
    return new Blob([magic,salt,iv,encrypted],{type:'application/octet-stream'});
  }
  async function unpack(file,pass) {
    if (!file || file.size>1048576 || file.size<53) invalid();
    const data = new Uint8Array(await file.arrayBuffer());
    if (magic.some((v,i)=>data[i]!==v)) invalid();
    const aes = await derive(pass,data.slice(7,23));
    const raw = await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(23,35)},aes,data.slice(35));
    return validate(JSON.parse(new TextDecoder().decode(raw)));
  }
  return {read,save,merge,pack,unpack,validate,clean,key};
})();
