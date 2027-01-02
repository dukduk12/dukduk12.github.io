const root=document.querySelector('#pk-model'), ko=root.dataset.lang==='ko';
const words=ko?[
 ['흡수 · Absorption','소장','장 안에서 녹은 분자가 장벽을 통과하면 대부분 문맥을 거쳐 간으로 간다.','정제가 다 녹아도 장벽을 통과한 양은 다를 수 있다.'],
 ['분포 · Distribution','전신 순환','혈류에 들어온 약물은 여러 조직과 혈액 사이를 오간다. 조직마다 혈류량과 결합 정도가 다르다.','혈장 농도와 표적 조직의 유리 약물 농도는 다를 수 있다.'],
 ['대사 · Metabolism','간','간 효소는 아세트아미노펜 대부분을 글루쿠론산이나 황산과 결합시킨다.','소량은 다른 경로로 반응성이 큰 NAPQI가 된다.'],
 ['배설 · Excretion','신장','신장은 혈액에서 약물이나 그 대사체를 걸러 내고, 분비와 재흡수를 거쳐 소변으로 내보낸다.','담즙을 통한 배설도 있다. 여기서는 신장 경로를 표시했다.'],
 ['독성 · Toxicity','간 손상 사례','아세트아미노펜 대사 중 생기는 NAPQI는 보통 글루타티온과 결합한다. 이 방어 능력을 넘으면 간세포가 손상될 수 있다.','독성은 여러 장기에서 노출량과 시간에 따라 나타날 수 있다.']
]:[
 ['Absorption','Small intestine','Dissolved molecules cross the gut wall. Most then travel to the liver through the portal vein.','Even complete dissolution does not guarantee passage across the gut wall.'],
 ['Distribution','Circulation','Blood carries drug to tissues. Molecules move both ways, depending on perfusion and binding.','Plasma concentration may differ from free drug concentration at the target.'],
 ['Metabolism','Liver','Liver enzymes conjugate most acetaminophen with glucuronic acid or sulfate.','A small fraction forms reactive NAPQI.'],
 ['Excretion','Kidneys','Filtration, secretion and reabsorption determine how much drug or metabolite leaves in urine.','The model highlights renal clearance. Biliary excretion is another route.'],
 ['Toxicity','Liver injury','Glutathione normally captures NAPQI formed during acetaminophen metabolism. Liver cells can be injured when this protection is overwhelmed.','Toxicity depends on exposure and time and may affect different organs.']
];
const find=s=>root.querySelector(s), tabs=[...root.querySelectorAll('.pk-tabs button')];
let update=()=>{},step=0;
const drugs=[...root.querySelectorAll('.pk-drugs button')];
const species=find('.pk-species');
const fraction=(pka,pH)=>100/(1+10**(pka-pH));
const percent=v=>(v<.01?'<0.01':v>99.99?'>99.99':v.toFixed(2))+'%';
const sites=[
 ['위액','Gastric fluid',2],['십이지장','Duodenum',6],
 ['소장','Small intestine',6.5],['혈액','Blood',7.4],['소변 예시','Urine example',6]
];
let drug='asa',site=2;
function showForms(index){
 site=index;
 const [kr,en,pH]=sites[index], aspirin=drug==='asa';
 const ion=fraction(aspirin?3.41:9.46,pH);
 find('.pk-sample').textContent=(ko?kr:en)+'  ·  pH '+pH.toFixed(1);
 const files=aspirin?['asa','anion']:['apap','apap-anion'];
 species.querySelectorAll('.pk-forms>div').forEach((box,i)=>{
  const img=box.querySelector('img'),src=species.dataset.path+files[i]+'.svg';
  if(img.getAttribute('src')!==src)img.src=src;
  box.querySelector('b').textContent=percent(i?ion:100-ion);
 });
 species.style.setProperty('--neutral',(100-ion)+'%');
}
const asaMetabolism=ko?
 ['대사 · Metabolism','혈액과 간','아스피린은 에스터 결합이 가수분해되어 살리실산으로 바뀔 수 있다.','위 비율은 분해 전 아스피린만 계산한 값이다.']:
 ['Metabolism','Blood and liver','Hydrolysis of the ester in aspirin produces salicylic acid.','The fractions above refer only to intact aspirin.'];
function explain(i){
 const [title,organ,body,note]=drug==='asa'&&i===2?asaMetabolism:words[i];
 find('.pk-copy').innerHTML='<strong>'+title+'</strong><small>'+organ+'</small>'+body+'<div>'+note+'</div>';
 find('.pk-label').textContent=organ;
}
drugs.forEach(btn=>btn.onclick=()=>{
 if(step===4)tabs[2].click();
 drug=btn.dataset.drug;
 drugs.forEach(b=>b.setAttribute('aria-pressed',String(btn===b)));
 showForms(site);explain(step);
});
function select(i){
 step=i;
 tabs.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
 if(i===4){
  drug='apap';
  drugs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.drug===drug)));
 }
 showForms([2,3,3,4,3][i]);
 explain(i);update();
}
tabs.forEach((b,i)=>{b.onclick=()=>select(i);b.setAttribute('aria-label',words[i][0])});
select(0);
const ph=document.querySelector('#ad-ph');
if(ph){
 const slider=ph.querySelector('input');
 slider.oninput=()=>{
  ph.querySelector('output').textContent=(+slider.value).toFixed(2);
  ph.querySelectorAll('.ad-row').forEach(el=>{
   const pct=fraction(+el.dataset.pka,+slider.value);
   el.querySelector('b').style.width=pct+'%';
   el.querySelector('strong').textContent=percent(pct);
  });
 };
 const presets=document.createElement('div');
 presets.className='ad-presets';
 const labels=ko?['위액','아스피린 pKa','혈액','아세트아미노펜 pKa']:['Stomach','Aspirin pKa','Blood','Acetaminophen pKa'];
 [2,3.41,7.4,9.46].forEach((n,i)=>{
  const button=document.createElement('button');
  button.type='button';button.textContent=labels[i]+' '+n.toFixed(2);
  button.onclick=()=>{slider.value=n;slider.oninput()};
  presets.append(button);
 });
 slider.after(presets);
 slider.oninput();
}
import('./vendor/three-160.module.js').then(build).catch(()=>{find('canvas').hidden=true;find('img').hidden=false});
function build(T){
 const canvas=find('canvas'), stage=find('.pk-stage'),label=find('.pk-label');
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true});
 renderer.setPixelRatio(Math.min(2,window.devicePixelRatio));
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-4,4,5,-5,.1,50);
 cam.position.set(0,0,14);
 const torso=new T.Group(); scene.add(torso);
 scene.add(new T.HemisphereLight(0xe9fcff,0x89819c,1.7));
 const sun=new T.DirectionalLight(0xfff7eb,2.3);sun.position.set(-4,7,6);scene.add(sun);
 const rim=new T.DirectionalLight(0x7bdcff,2);rim.position.set(5,4,-4);scene.add(rim);
 const parts=[];
 function mesh(g,color,id=-1,opacity=1){
  const mat=new T.MeshStandardMaterial({color,roughness:.48,transparent:opacity<1,opacity,depthWrite:opacity===1});
  const m=new T.Mesh(g,mat);torso.add(m);parts.push({m,id,color,opacity});return m;
 }
 function oval(x,y,z,w,h,d,c,id,rot=0,opacity=1){
  const m=mesh(new T.SphereGeometry(1,36,26),c,id,opacity);
  m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.z=rot;return m;
 }
 function tube(path,r,c,id=-1,opacity=1){
  const curve=new T.CatmullRomCurve3(path.map(v=>new T.Vector3(...v)));
  return mesh(new T.TubeGeometry(curve,path.length*9,r,12,false),c,id,opacity);
 }
 // Cross-sections of the translucent body, from pelvis to cranial vault.
 const skin=0x87c5dd;
 function shell(rows,side=1,opacity=.14){
  const pos=[],idx=[],N=48;
  rows.forEach(([y,w,d,x=0,z=0],i)=>{
   for(let j=0;j<N;j++){
    const a=j*2*Math.PI/N;
    pos.push(side*x+w*Math.cos(a),y,z+d*Math.sin(a));
    if(i){const k=(i-1)*N+j,l=(i-1)*N+(j+1)%N;idx.push(k,k+N,l,l,k+N,l+N)}
   }
  });
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  const m=mesh(g,skin,-1,opacity);m.material.side=T.DoubleSide;
 }
 shell([[-4.05,.65,.52],[-3.8,1.33,.79],[-3.3,1.52,.9],[-2.8,1.49,.85],[-2.2,1.33,.78],[-1.7,1.29,.77],[-1,1.42,.87],[.1,1.7,1.02],[.8,1.76,1.03],[1.4,1.66,.91],[1.86,1.88,.74],[2.12,1.61,.65],[2.25,1.04,.57],[2.46,.52,.44],[2.92,.46,.44]]);
 shell([[2.66,.13,.18,0,.31],[2.78,.39,.5,0,.14],[3.1,.58,.65],[3.5,.68,.73],[3.99,.67,.7],[4.26,.53,.55],[4.41,.32,.35],[4.46,.01,.01]],1,.21);
 for(const s of [-1,1]){
  shell([[-3.8,.21,.23,2.58],[-3,.28,.3,2.51],[-2.2,.36,.41,2.36],[-1.4,.29,.35,2.21],[-.4,.36,.42,2.07],[.5,.43,.48,1.96],[1.35,.52,.54,1.85],[1.76,.47,.49,1.82],[2,.3,.36,1.73],[2.09,.05,.06,1.65]],s,.12);
  oval(s*.67,3.46,0,.09,.18,.09,skin,-1,0,.26);
  oval(s*.85,.83,-.04,.65,1.04,.52,0x89bacc,-1,s*.21,.29);
  tube([[s*.26,2.8,-.21],[s*.35,2,-.22],[s*1.37,1.78,-.24],[s*1.94,1.1,-.23],[s*2.12,-.45,0],[s*2.4,-2.57,.12]],.04,0xef6967,1);
  tube([[.1,.8,-.3],[.12,-1,-.45],[s*.53,-2.72,-.37],[s*.81,-3.85,-.32]],.065,0xe0675b,1);
  tube([[.09,-1.23,-.4],[s*.72,-1.14,-.43]],.06,0xd6494a,3);
  oval(s*.94,-1.18+s*.11,-.37,.33,.56,.31,0xb84049,3,s*.25);
  tube([[s*.83,-1.21,-.3],[s*.7,-2.16,-.37],[s*.46,-3.1,-.12],[s*.14,-3.55,.03]],.035,0xeab661,3);
 }
 oval(0,-3.54,.1,.38,.32,.28,0xeab666,3);
 tube([[0,3.18,.32],[0,2.74,.1],[0,1.8,0],[.05,.2,-.13],[.56,-.33,.31]],.094,0xe9ac84);
 oval(.24,.66,.47,.47,.62,.39,0xca3e50,1,.48);
 oval(-.04,.91,.41,.32,.31,.34,0xe66666,1);
 tube([[.17,.79,.37],[.08,1.42,.29],[.42,1.49,.01],[.47,1.14,-.26],[.11,.46,-.35]],.105,0xd64a4c,1);
 tube([[.78,-.35,.3],[.84,-.72,.3],[.49,-1.02,.36],[.12,-.93,.24]],.279,0xe9a17c);
 oval(.79,-.45,.33,.41,.51,.38,0xe9a17c,-1,-.2);
 oval(-.58,-.34,.49,.84,.53,.42,0xb34d36,2,.13);
 oval(-.05,-.24,.5,.58,.325,.31,0xb34d36,2,.16);
 const gut=[];
 for(let j=0;j<5;j++)for(let k=0;k<=8;k++){
  const x=(j%2?-1:1)*(k/8*1.48-.74);
  gut.push([x,-1.38-j*.34+.08*Math.sin(x*6+j),.36+.07*Math.sin(j*3+x*4)]);
 }
 tube(gut,.147,0xf3af77,0);
 tube([[-1.03,-2.67,.33],[-1.07,-1.23,.27],[-.25,-1.17,.64],[.38,-1.25,.68],[1.06,-1.06,.38],[.99,-2.82,.31],[.32,-3.02,.3],[0,-3.31,-.1]],.16,0xc57e62);
 tube([[.12,-2.13,.57],[.19,-1.57,.62],[-.23,-1.1,.81],[-.49,-.65,.8]],.052,0x32a9bc,0);
 const anchor=[[0,-2.58,.62],[.19,.27,.56],[-.6,-.78,.74],[.87,-1.67,-.4],[-.6,-.78,.74]];
 let angle=0;
 function render(){
  torso.rotation.y=angle;renderer.render(scene,cam);
  const p=new T.Vector3(...anchor[step]).applyMatrix4(torso.matrixWorld).project(cam);
  label.style.left=Math.max(22,Math.min(78,(p.x+1)*50))+'%';label.style.top=(1-p.y)*50+'%';
 }
 function resize(){
  const w=stage.clientWidth,h=stage.clientHeight,half=Math.max(5.1,3.05*h/w);
  cam.top=half;cam.bottom=-half;cam.right=half*w/h;cam.left=-cam.right;cam.updateProjectionMatrix();
  renderer.setSize(w,h,false);render();
 }
 update=()=>{
  for(const {m,id,color,opacity} of parts){
   const active=id===(step===4?2:step),mat=m.material;
   mat.color.setHex(active?(step===4?0xff3047:0xffbb48):color);
   mat.emissive.setHex(active?(step===4?0x7c0910:0x87470c):0x000000);
   const fade=step===3&&id!==3&&opacity===1;
   mat.opacity=fade ? .16 : opacity;
   if (mat.transparent !== (mat.opacity<1)) {
    mat.transparent=mat.opacity<1;mat.depthWrite=!mat.transparent;mat.needsUpdate=true;
   }
  }
  angle=step===3?Math.PI-.18:0;render();
 };
 resize();update();new ResizeObserver(resize).observe(stage);
 canvas.hidden=false;find('img').hidden=true;label.hidden=false;
 const reset=find('.pk-reset');reset.hidden=false;reset.onclick=()=>{angle=0;render()};
 canvas.tabIndex=0;canvas.setAttribute('role','img');canvas.removeAttribute('aria-hidden');canvas.setAttribute('aria-label',find('img').alt);
 canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();angle+=e.key==='ArrowLeft'?-.23:.23;render()}};
 let x;
 canvas.onpointerdown=e=>{x=e.clientX;canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){angle+=(e.clientX-x)*.014;x=e.clientX;render()}};
 // One illustrative route. Metabolism and excretion are possible fates,
 // while toxicity is deliberately kept out of the timeline.
 const trip=find('.pk-trip'),play=find('.pk-play'),bar=find('.pk-trip input');
 const stages=[
  [0,0,'입 → 식도 → 위','Mouth → esophagus → stomach',[[0,3.18,.32],[0,2.74,.1],[0,1.8,0],[.05,.2,-.13],[.56,-.33,.31],[.83,-.65,.41]]],
  [.16,0,'위 → 소장','Stomach → small intestine',[[.49,-1.02,.36],[.12,-.93,.24],[-.58,-1.33,.4],...gut.slice(1,24)]],
  [.35,0,'장벽 통과 → 문맥','Gut wall → portal vein',[[.12,-2.13,.57],[.19,-1.57,.62],[-.23,-1.1,.81],[-.49,-.65,.8]]],
  [.47,2,'간 · 일부가 대사됨','Liver · metabolism',[[-.83,-.45,.61],[-.7,-.17,.54],[-.29,-.16,.37]]],
  [.59,1,'간 → 심장 → 전신 순환','Liver → heart → circulation',[[-.17,.18,-.12],[.02,.74,.38],[.17,.79,.37],[.08,1.42,.29],[.42,1.49,.01],[.47,1.14,-.26],[.11,.46,-.35],[.1,-.85,-.43]]],
  [.76,3,'혈류 → 신장','Blood → kidney',[[.12,-1.2,-.45],[.7,-1.14,-.43],[1.05,-.91,-.37],[.94,-1.16,-.37]]],
  [.87,3,'요관 → 방광','Ureter → bladder',[[.83,-1.21,-.3],[.7,-2.16,-.37],[.46,-3.1,-.12],[.14,-3.55,.03],[0,-3.55,.06]]]
 ];
 let last;
 const curves=stages.map(s=>{
  const path=s[4].map(v=>new T.Vector3(...v));
  if(last)path.unshift(last);
  last=path.at(-1);
  return new T.CatmullRomCurve3(path);
 });
 // X-ray overlay: keep the tracer legible when the selected path is behind an organ.
 const marker=new T.Group();torso.add(marker);
 function dot(radius,color,opacity,order){
  const m=new T.Mesh(new T.SphereGeometry(radius,16,12),new T.MeshBasicMaterial({color,opacity,transparent:true,depthTest:false,depthWrite:false}));
  m.renderOrder=order;marker.add(m);return m;
 }
 const core=dot(.098,0xffffff,1,40),edge=dot(.145,0x007f8b,1,39),glow=dot(.235,0x63fffa,.34,38);
 const trail=Array.from({length:15},(_,i)=>dot(.06-i*.0025,0x7efff1,1-i/16,37-i));
 const segment=t=>stages.reduce((k,s,i)=>t>=s[0]?i:k,0);
 function point(t,target){
  const k=segment(t),start=stages[k][0],end=stages[k+1]?.[0]??1;
  curves[k].getPointAt((t-start)/(end-start),target);
 }
 let position=0,playing=false,frame,stamp,active=-1;
 const text=(a,b)=>ko?a:b;
 function paint(t){
  position=Math.max(0,Math.min(t,1));
  const k=segment(position),s=stages[k];
  marker.visible=true;label.hidden=true;
  if(k!==active){
   const view=angle;
   select(s[1]);angle=view;
   active=k;
   const caption=(k+1)+' / 7　'+s[ko?2:3];
   find('.pk-position').textContent=caption;
   bar.setAttribute('aria-valuetext',caption);
  }
  // The comparison uses the surrounding fluid, never an intracellular pH.
  const nextSite=position<.20?0:position<.25?1:position<.39?2:position<.87?3:4;
  if(site!==nextSite)showForms(nextSite);
  bar.value=Math.round(position*1000);
  point(position,core.position);edge.position.copy(core.position);glow.position.copy(core.position);
  trail.forEach((dot,i)=>{
   const tp=position-(i+1)*.0024;
   dot.visible=tp>=0;if(dot.visible)point(tp,dot.position);
  });
  render();
 }
 function controls(){
  play.textContent=playing?text('Ⅱ 일시정지','Ⅱ Pause'):position===1?text('▶ 다시 재생','▶ Replay'):position>0?text('▶ 이어보기','▶ Resume'):text('▶ 이동 재생','▶ Play route');
 }
 function pause(){playing=false;cancelAnimationFrame(frame);controls()}
 function tick(now){
  if(!playing)return;
  if(now-stamp>=32){
   paint(position+Math.min(now-stamp,120)/21000);stamp=now;
  }
  if(position>=1){pause();return}
  frame=requestAnimationFrame(tick);
 }
 function start(){
  if(position>=1)position=0;
  playing=true;stamp=performance.now();paint(position);controls();frame=requestAnimationFrame(tick);
 }
 play.onclick=()=>playing?pause():start();
 find('.pk-start').onclick=()=>{pause();angle=0;paint(0);controls()};
 bar.oninput=()=>{pause();paint(bar.value/1000);controls()};
 tabs.forEach((btn,i)=>btn.onclick=()=>{
  pause();active=-1;position=0;bar.value=0;marker.visible=false;label.hidden=false;
  bar.removeAttribute('aria-valuetext');controls();select(i);
  find('.pk-position').textContent=text('장기별 보기 · ','Organ view · ')+words[i][1];
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 trip.hidden=false;controls();marker.visible=false;find('.pk-position').textContent=text('입에서 방광까지 · 21초','Mouth to bladder · 21 s');
 resize();
}
