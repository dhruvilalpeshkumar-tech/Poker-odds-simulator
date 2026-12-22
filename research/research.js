const PK=require('./engine.js'),K=require('./classify.js'),pre=require('./pre.json');
const combos=i=>{const r=Math.floor(i/13),c=i%13;return r===c?6:(r>c?4:12)};
const order=[...Array(169).keys()].sort((a,b)=>pre[2][b]-pre[2][a]);const top=new Float64Array(169);{let cum=0;for(const i of order){cum+=combos(i);top[i]=cum/1326*100}}
const mask=p=>{const m=new Uint8Array(169);for(const i of order)if(top[i]-combos(i)/13.26<p)m[i]=1;return m};
const name=i=>{const R='23456789TJQKA',r=Math.floor(i/13),c=i%13;return r===c?R[r]+R[r]:r>c?R[r]+R[c]+'s':R[c]+R[r]+'o'};
const which=process.argv[2], out={};
const rndHand=(m,dead)=>{for(;;){const a=(Math.random()*52)|0,b=(Math.random()*52)|0;if(a===b||dead.has(a)||dead.has(b))continue;if(!m||m[PK.cls(a,b)])return[a,b];}};
const rndCards=(n,dead)=>{const o=[];while(o.length<n){const c=(Math.random()*52)|0;if(!dead.has(c)){dead.add(c);o.push(c)}}return o};
if(which==='pre'){
  const m15=[mask(15)],m40=[mask(40)];
  out.pre=[...Array(169).keys()].map(i=>{const hi=Math.floor(i/13),lo=i%13;const h=hi===lo?[hi*4,hi*4+1]:hi>lo?[hi*4,lo*4]:[lo*4,hi*4+1];
    return {h:name(i),top:+top[i].toFixed(1),vsRaise:+PK.sim(h,[],1,4000,m15).eq.toFixed(3),vsCall:+PK.sim(h,[],1,4000,m40).eq.toFixed(3),vs2call:+PK.sim(h,[],2,3000,m40).eq.toFixed(3)}});
}
if(which==='flop'){
  const hm=mask(35),om=[mask(40)],N=+process.argv[3]||6000;const agg={};
  for(let s=0;s<N;s++){const dead=new Set();const h=rndHand(hm,dead);h.forEach(c=>dead.add(c));const f=rndCards(3,dead);const t=rndCards(1,dead)[0];
    const c=K.classify(h,f),ct=K.classify(h,f.concat([t]));
    const e1=PK.sim(h,f,1,700,om).eq,e2=PK.sim(h,f,2,500,om).eq,et=PK.sim(h,f.concat([t]),1,700,om).eq;
    const a=agg[c]||={n:0,hu:0,mw:0,turn:0};a.n++;a.hu+=e1;a.mw+=e2;
    const b=agg['t'+ct]||={n:0,hu:0};b.n++;b.hu+=et;}
  out.flop=agg;
}
if(which==='info'){
  const om=[mask(40)],N=+process.argv[3]||2500;const d=[[],[],[]];let flips=[0,0,0];
  for(let s=0;s<N;s++){const dead=new Set();const h=rndHand(null,dead);h.forEach(c=>dead.add(c));const b=rndCards(5,dead);
    const e=[0,3,4,5].map(k=>PK.sim(h,b.slice(0,k),1,600,om).eq);
    for(let j=0;j<3;j++){d[j].push(e[j+1]-e[j]);if((e[j]-.5)*(e[j+1]-.5)<0)flips[j]++;}}
  out.info=d.map((x,j)=>({meanAbs:+(x.reduce((s,v)=>s+Math.abs(v),0)/x.length).toFixed(3),sd:+Math.sqrt(x.reduce((s,v)=>s+v*v,0)/x.length).toFixed(3),big:+(x.filter(v=>Math.abs(v)>.2).length/x.length).toFixed(3),flips:+(flips[j]/N).toFixed(3)}));
}
console.log(JSON.stringify(out));
