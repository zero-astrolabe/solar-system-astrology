// Canvas is a longitude diagram. Track radii and the decorative central sun
// are for legibility. Every longitude, including the Sun's, has a marker.
const Dial = (() => {
  const canvas = document.getElementById('sky'), ctx = canvas.getContext('2d');
  const stage = document.getElementById('stage');
  const tip = document.getElementById('tip');
  const TAU = Math.PI*2, {sin,cos,abs,sqrt,min,max,round} = Math;
  const mobile = matchMedia('(max-width:920px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const colors = {harmonious:'#82d6bc',tense:'#ed9487',focus:'#ebc17d'};
  const hues = ['#ffcb69','#cacad1','#b5a18c','#eeb975','#d57754','#e1b080','#e7cb93','#82d8d2','#6999dd','#c7a68a'];
  const radii = [10,11,8,11,10,17,14,12,12,7];
  let W,H,dpr,background,current,natal,focus,aspect,spots=[],lons=[];
  let x=0,y=0,zoom=1,flat=false,tilt=0,showNatal=true,raf=0,hover=null;
  const pointers = new Map();
  const clamp = (v,lo,hi) => min(hi,max(lo,v));
  const rand = seed => () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0)/4294967296);
  function layer(w,h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c.getContext('2d');
  }
  function glow(c,x,y,r,col,alpha) {
    const g = c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col); g.addColorStop(1,col+'00');
    c.globalAlpha=alpha; c.fillStyle=g; c.fillRect(x-r,y-r,2*r,2*r); c.globalAlpha=1;
  }
  function field() {
    const bg=layer(canvas.width,canvas.height), random=rand(531);
    bg.scale(dpr,dpr); bg.fillStyle='#080c13'; bg.fillRect(0,0,W,H);
    glow(bg,W*.53,H*.6,W*.6,'#1c3346',.48);
    glow(bg,W*.25,H*.32,W*.42,'#5b4735',.16);
    // A fixed sky texture is cached and never re-randomised when seeking.
    for (let i=0;i<180;i++){
      const u=random(),v=.9-.82*u+(random()+random()-1)*.44;
      glow(bg,u*W,v*H,(.018+random()*.14)*W,random()>.55?'#70899c':'#927655',random()*.046);
    }
    for(let i=0;i<W*H/105;i++){
      const a=random()*W,b=random()*H;
      const k=random(),r=k>.994?1.1:random()*.67+.15;
      const color=random()>.58?'#f5d9ac':'#c1d5e6';
      if(k>.994){
        glow(bg,a,b,r*7,color,.22);
        bg.fillStyle='#ffebcd77';
        bg.fillRect(a-.3,b-3,.6,6);bg.fillRect(a-3,b-.3,6,.6);
      }
      bg.fillStyle=color; bg.globalAlpha=k>.994?.92:.1+random()**3*.54;
      bg.beginPath();bg.arc(a,b,r,0,TAU);bg.fill();
    }
    return bg.canvas;
  }

  // Orthographic shaded spheres. The Moon uses the calculated Sun-Moon angle.
  function sphere(i,phase) {
    const s=156, c=layer(s,s), im=c.createImageData(s,s), random=rand(i+99);
    const base = hues[i].slice(1).match(/../g).map(h=>parseInt(h,16));
    const lunar = phase!=null, p=lunar?phase*Math.PI/180:0;
    const craters=Array.from({length:42},()=>[random()*2-1,random()*2-1,.015+random()**4*.18]);
    for(let j=0;j<s*s;j++){
      const u=(j%s+.5)*2/s-1,v=(Math.floor(j/s)+.5)*2/s-1;
      const z2=1-u*u-v*v;
      if(z2<0)continue;
      const z=sqrt(z2);
      const light=lunar?u*sin(p)-z*cos(p):-.72*u-.38*v+.57*z;
      let a=.13+.88*max(0,light)**.73;
      const t=v+.16*u+.04*z+.014*sin(9*u+v);
      if(i===5 || i===6) a*=.98+.13*sin(26*t)+.08*cos(60*t)+.08*sin(109*t);
      if(i===1){
        for(const [cx,cy,r] of craters){
          const d=((cx-u)**2+(cy-v)**2)/(r*r);
          if(d<1) a*=d>.78?1.08:.8;
        }
        a*=.99+.06*sin(13*u+sin(15*v))+.04*sin(24*v+sin(10*u));
      }
      if(i===0) a=1.05+.18*z+.06*sin(24*u+sin(37*v))-.31*(1-z);
      a+=(random()-.5)*(i===1||i===0?.19:.075);
      for(let k=0;k<3;k++) im.data[j*4+k]=base[k]*a+(i===0?32*max(0,z):12)+25*(1-z)**4;
      im.data[j*4+3]=255;
    }
    c.putImageData(im,0,0);
    return c.canvas;
  }
  const textures=hues.map((_,i)=>sphere(i));
  function moon(phase){
    const c=document.getElementById('moon').getContext('2d');
    c.clearRect(0,0,260,260);
    glow(c,130,130,128,'#e3cba9',.15);
    c.strokeStyle='#dcbc834b';c.lineWidth=1.5;
    c.beginPath();c.arc(130,130,97,0,TAU);c.stroke();
    for(let i=0;i<60;i++){
      const a=i*TAU/60,r=i%5===0?113:107;
      c.beginPath();c.moveTo(130+102*cos(a),130+102*sin(a));c.lineTo(130+r*cos(a),130+r*sin(a));c.stroke();
    }
    c.drawImage(sphere(1,phase),47,47,166,166);
  }
  function line(x1,y1,x2,y2,color,width=1) {
    ctx.strokeStyle=color;ctx.lineWidth=width;
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  }
  function ring(X,Y,R,ratio,color,width=1) {
    ctx.beginPath();ctx.ellipse(X,Y,R,R*ratio,0,0,TAU);
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  function sun(X,Y,r) {
    glow(ctx,X,Y,r*4.8,'#f49833',.25);
    glow(ctx,X,Y,r*2.45,'#ff9b20',.68);
    const random=rand(21);
    for(let i=0;i<430;i++) {
      const t=random()*TAU, d=r*(1+random()**4*1.08);
      line(X+r*.95*cos(t),Y+r*.95*sin(t),X+d*cos(t),Y+d*sin(t),'#ffb45329',random()*1.4);
    }
    ring(X,Y,r*1.06,1,'#ffdc93a1',1.3);
    ctx.drawImage(textures[0],X-r,Y-r,2*r,2*r);
    glow(ctx,X,Y,r*.99,'#fffaca',.62);
  }

  function draw() {
    raf=0;
    if(!current||!W)return;
    const small=W<520;
    const target=flat?1:0;
    const blend=reduced.matches?1:.24;
    tilt+=(target-tilt)*blend;
    let moving=abs(target-tilt)>.003;
    lons=current.planets.map((p,i)=>{
      const lon=lons[i]??p.lon, delta=Sky.mod(p.lon-lon+180)-180;
      if(abs(delta)>.03 && blend<1) moving=true;
      return abs(delta)<.03?p.lon:lon+delta*blend;
    });
    const room=H-(small?143:94);
    const ratio=clamp(room/(W-45),.57,.83)*(1-tilt)+tilt;
    const R=min(W*.46,room/ratio/2)*zoom;
    const X=W*.5+x, Y=H*.515+y+(small?4:0);
    const size=clamp(R/315,.63,1.42);
    const point=(r,deg)=>{
      const t=(195-deg)*Math.PI/180;
      return [X+R*r*cos(t),Y+R*r*sin(t)*ratio];
    };
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.drawImage(background,0,0,W,H);
    ctx.textAlign='center';ctx.textBaseline='middle';
    ring(X,Y,R*1.016,ratio,'#dfbd774c',.8);
    ring(X,Y,R,ratio,'#e4c2869e',1);
    ring(X,Y,R*.844,ratio,'#e4c286aa',1);
    ring(X,Y,R*.833,ratio,'#e4c2864a',.8);
    const compact=R<220;
    for(let i=0;i<360;i++) {
      if(compact && i%2)continue;
      const a=point(1,i),b=point(i%30===0?.844:i%5===0?.968:.985,i);
      line(...a,...b,i%30===0?'#dbb7807a':i%5===0?'#efd3a688':'#e7cf9e55',.85);
    }
    SIGNS.forEach((s,i)=>{
      const [a,b]=point(.91,i*30+15);
      const bright=focus!=='general' && FOCUS_MAP[focus].houses.includes(s.id);
      ctx.fillStyle=bright?'#ffe2a0':'#d0b481';
      ctx.font=`${clamp(17*size,12,22)}px "Segoe UI Symbol","Apple Symbols",serif`;
      if(compact)ctx.fillText(s.symbol+'\ufe0e',a,b);
      else {
        const vertical=abs(a-X)>.73*R;
        ctx.fillText(s.symbol+'\ufe0e',a-(vertical?0:17*size),b-(vertical?10*size:0));
        ctx.font=`${clamp(13*size,11,16)}px "Microsoft JhengHei",sans-serif`;
        ctx.fillText(s.short,a+(vertical?0:10*size),b+(vertical?10*size:0));
      }
    });
    const track=i=>.205+i*.061;
    for(let i=0;i<10;i++) ring(X,Y,R*track(i),ratio,i%2?'#b6bdc542':'#e0bf842f',.75);
    const marker=(i,birth)=>point(track(i)-(birth?.029:0),birth?natal.planets[i].lon:lons[i]);
    const transits=current.planets.map(p=>({p,xy:marker(p.i,false),r:radii[p.i]*size}));
    // Preserve the angular data even when adjacent tracks converge in perspective.
    for(let i=0;i<transits.length;i++)for(const other of transits.slice(i+1)){
      const a=transits[i], b=other;
      const gap=Math.hypot(a.xy[0]-b.xy[0],a.xy[1]-b.xy[1]);
      const fit=clamp((gap-2)/(a.r+b.r),.4,1);
      a.r*=fit;b.r*=fit;
    }
    const births=natal&&showNatal?natal.planets.map(p=>({p,xy:marker(p.i,true),r:5*size,birth:true})):[];
    const arcs=aspect?[aspect]:current.aspects.slice(0,6);
    if(!natal||showNatal)for(const a of arcs){
      const [ax,ay]=marker(a.a.i,false),[bx,by]=marker(a.b.i,!!natal);
      const cy=(ay+by)*.5-(1-tilt)*min(68,Math.hypot(ax-bx,ay-by)*.35);
      ctx.beginPath();ctx.moveTo(ax,ay);ctx.quadraticCurveTo((ax+bx)/2,cy,bx,by);
      ctx.strokeStyle=colors[a.nature]+(aspect?'ff':'b5');
      ctx.lineWidth=aspect?2.4:1.35;
      if(a.nature==='tense')ctx.setLineDash([5,4]);
      ctx.stroke();ctx.setLineDash([]);
    }
    sun(X,Y,26*size);
    spots=[...births,...transits];
    for(const item of spots){
      const {p,xy:[a,b],r,birth}=item;
      const active=hover===item.p.name || (aspect && (aspect.a.i===p.i||aspect.b.i===p.i));
      if(active)ring(a,b,r+4,1,'#fce1ac',1.2);
      if(birth){
        ring(a,b,r,1,'#eed2a6',1.25);ctx.fillStyle='#151922';ctx.fill();
        continue;
      }
      glow(ctx,a,b,r*2.1,hues[p.i],.22);
      if(p.i===6){
        ctx.save();ctx.translate(a,b);ctx.rotate(-.4);
        ring(0,0,r*1.56,.29,'#d4bc8ca6',r*.38);ctx.restore();
      }
      if(p.i===0){
        ring(a,b,r*.75,1,'#ffdc85',1.5);
        ctx.beginPath();ctx.arc(a,b,r*.32,0,TAU);ctx.fillStyle='#ffdb81';ctx.fill();
      }else ctx.drawImage(textures[p.i],a-r,b-r,2*r,2*r);
      if(p.i===6){
        ctx.beginPath();ctx.ellipse(a,b,r*1.56,r*.29,-.4,0,Math.PI);
        ctx.lineWidth=r*.32;ctx.strokeStyle='#e3c894cc';ctx.stroke();
      }
    }
    const occupied=spots.map(({xy:[a,b],r,p})=>[a,b,r*(p.i===6?1.8:1)+3,r+3]);
    occupied.push([X,Y,28*size,28*size]);
    const fs=clamp(12.8*size,11,16);
    ctx.font=`500 ${fs}px "Microsoft JhengHei",sans-serif`;
    ctx.shadowColor='#020406';ctx.shadowBlur=4;
    for(const {p,xy:[a,b],r} of transits){
      const label=compact?p.short:p.zh;
      const w=ctx.measureText(label).width/2;
      for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,-1],[-1,1],[1,-1]]){
        const tx=a+dx*(r+5+w),ty=b+dy*(r+4+fs/2);
        if(Math.hypot((abs(tx-X)+w)/R,(abs(ty-Y)+fs/2)/(R*ratio))>.876)continue;
        if(occupied.some(([cx,cy,cw,ch])=>abs(tx-cx)<w+cw+.6&&abs(ty-cy)<fs/2+ch+.6))continue;
        occupied.push([tx,ty,w,fs/2]);
        ctx.fillStyle='#ece3d3';ctx.fillText(label,tx,ty);break;
      }
    }
    ctx.shadowBlur=0;
    if(moving)request();
  }
  function request(){if(!raf)raf=requestAnimationFrame(draw)}
  function resize(){
    W=stage.clientWidth;H=stage.clientHeight;dpr=min(2,devicePixelRatio||1);
    canvas.width=round(W*dpr);canvas.height=round(H*dpr);
    background=field();request();
  }
  function describe(e){
    const rect=canvas.getBoundingClientRect();
    const dist=item=>Math.hypot(item.xy[0]-e.clientX+rect.left,item.xy[1]-e.clientY+rect.top);
    const item=spots.filter(s=>dist(s)<=max(14,s.r+3)).sort((a,b)=>dist(a)-dist(b))[0];
    tip.hidden=!item;
    if(item){
      const {p,birth}=item;
      tip.textContent=`${birth?'本命':'行運'}${p.zh} · ${p.sign.name} ${p.degree}°${p.retro?' 逆行':''}`;
    }
    const value=item?.p.name;
    if(value!==hover){hover=value;request()}
  }
  function magnify(by){
    zoom=clamp(zoom*by,.75,3.5);stage.classList.toggle('zoomed',zoom>1.01);
    if(zoom<=1){x=0;y=0}
    tip.hidden=true;request();
  }
  const distance=()=>{const [a,b]=pointers.values();return Math.hypot(a[0]-b[0],a[1]-b[1])};
  canvas.onpointerdown=e=>{
    pointers.set(e.pointerId,[e.clientX,e.clientY]);canvas.setPointerCapture(e.pointerId);describe(e);
  };
  canvas.onpointermove=e=>{
    if(!pointers.has(e.pointerId))return describe(e);
    const [a,b]=pointers.get(e.pointerId),prev=pointers.size===2?distance():0;
    pointers.set(e.pointerId,[e.clientX,e.clientY]);
    if(prev>5)magnify(distance()/prev);
    else if(!mobile.matches||zoom>1){
      x=clamp(x+e.clientX-a,-W*.45*zoom,W*.45*zoom);y=clamp(y+e.clientY-b,-H*.45*zoom,H*.45*zoom);
      tip.hidden=true;request();
    }
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
  canvas.onpointerleave=e=>{if(e.pointerType==='mouse'){tip.hidden=true;hover=null;request()}};
  canvas.addEventListener('wheel',e=>{
    if(e.ctrlKey || mobile.matches)return;
    e.preventDefault();magnify(e.deltaY<0?1.12:.89);
  },{passive:false});
  document.getElementById('in').onclick=()=>magnify(1.23);
  document.getElementById('out').onclick=()=>magnify(1/1.23);
  document.getElementById('reset').onclick=()=>{x=y=0;zoom=1;magnify(1)};
  for(const mode of ['tilt','flat'])document.getElementById(mode).onclick=()=>{
    flat=mode==='flat';document.getElementById('tilt').setAttribute('aria-pressed',!flat);
    document.getElementById('flat').setAttribute('aria-pressed',flat);
    x=y=0;zoom=1;magnify(1);
  };
  const toggle=document.getElementById('natal');
  toggle.onclick=()=>{showNatal=!showNatal;toggle.setAttribute('aria-pressed',showNatal);request()};
  new ResizeObserver(resize).observe(stage);
  return {
    update(frame,profile,topic){
      if(profile!==natal)showNatal=true;
      current=frame;natal=profile;focus=topic;aspect=null;hover=null;tip.hidden=true;
      toggle.hidden=!natal;toggle.setAttribute('aria-pressed',showNatal);moon(frame.phase);request();
    },
    select(item){
      aspect=item;
      if(item&&natal&&!showNatal)toggle.click();
      request();
    }
  };
})();
