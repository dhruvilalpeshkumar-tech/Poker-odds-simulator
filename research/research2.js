const PK=require('./engine.js'),K=require('./classify.js'),pre=require('./pre.json');
const combos=i=>{const r=Math.floor(i/13),c=i%13;return r===c?6:(r>c?4:12)};
const order=[...Array(169).keys()].sort((a,b)=>pre[2][b]-pre[2][a]);const top=new Float64Array(169);{let cum=0;for(const i of order){cum+=combos(i);top[i]=cum/1326*100}}
const mask=p=>{const m=new Uint8Array(169);for(const i of order)if(top[i]-combos(i)/13.26<p)m[i]=1;return m};
const hm=mask(35),om=mask(40),N=+process.argv[2];
const rndHand=(m,dead)=>{for(;;){const a=(Math.random()*52)|0,b=(Math.random()*52)|0;if(a===b||dead.has(a)||dead.has(b))continue;if(m[PK.cls(a,b)])return[a,b];}};
const rv=c=>c; const agg={};
const add=(k,v)=>{const o=agg[k]||={n:0,s:0};o.n++;o.s+=v};
const riverCat=(h,b)=>{const c=K.classify(h,b);return c>=5&&c<=9?(c===5?4:11):c}; // on the river draws are gone
for(let s=0;s<N;s++){
  const dead=new Set();const h=rndHand(hm,dead);h.forEach(c=>dead.add(c));
  const b=[];while(b.length<5){const c=(Math.random()*52)|0;if(!dead.has(c)){dead.add(c);b.push(c)}}
  const f=b.slice(0,3),t=b.slice(0,4);
  // opponent pools: top 40% preflop, then filtered by what they would continue with
  const pool0=[],pF=[],pT=[],pR=[];
  for(let a=0;a<52;a++)if(!dead.has(a))for(let c=a+1;c<52;c++)if(!dead.has(c)&&om[PK.cls(a,c)]){
    const o=[a,c];pool0.push(o);
    const cf=K.classify(o,f);if(cf<=9){pF.push(o);const ct=K.classify(o,t);if(ct<=8){pT.push(o);if(K.classify(o,b)<=3)pR.push(o)}}}
  // equity vs a pool by sampling runouts from the given board length
  const eqv=(pool,k,it)=>{if(!pool.length)return null;let w=0;const hh=[h[0],h[1],0,0,0,0,0],oo=[0,0,0,0,0,0,0];
    for(let i=0;i<it;i++){const o=pool[(Math.random()*pool.length)|0];const used=new Set([...h,...o,...b.slice(0,k)]);
      const bb=b.slice(0,k);while(bb.length<5){const c=(Math.random()*52)|0;if(!used.has(c)){used.add(c);bb.push(c)}}
      for(let j=0;j<5;j++){hh[2+j]=bb[j];oo[2+j]=bb[j]}oo[0]=o[0];oo[1]=o[1];const x=PK.ev(hh,7),y=PK.ev(oo,7);w+=x>y?1:x===y?.5:0}
    return w/it};
  const cf=K.classify(h,f),ct=K.classify(h,t),cr=riverCat(h,b);
  const e0=eqv(pool0,3,300),e1=eqv(pF,3,300);add('f0_'+cf,e0);if(e1!=null)add('f1_'+cf,e1);
  const e2=eqv(pT,4,300);if(e2!=null)add('t_'+ct,e2);
  const e3=eqv(pR,5,200);if(e3!=null)add('r_'+cr,e3);
  add('poolF',pF.length/pool0.length);add('poolT',pT.length/pool0.length);add('poolR',pR.length/pool0.length);
}
console.log(JSON.stringify(agg));
