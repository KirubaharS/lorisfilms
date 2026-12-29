{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion:reduce)');
let paused=calm.matches;
const play=v=>v.play().catch(()=>{});

/* background clips run only while they are on screen */
const loops=$$('video[data-loop]'),seen=new Set();
const sync=v=>{const hidden=v.closest('.kit')&&!v.classList.contains('on');(!paused&&!hidden&&seen.has(v))?play(v):v.pause()};
const io=new IntersectionObserver(es=>es.forEach(e=>{e.isIntersecting?seen.add(e.target):seen.delete(e.target);sync(e.target)}),{rootMargin:'15% 0px'});
loops.forEach(v=>io.observe(v));

/* opening: the eyes open once, then a held shot loops with a blink. A still of the open eyes covers both while zooming */
const ident=$('#ident'),idle=$('#idle'),stare=$('#stare'),PUPIL={x:735/1280,y:397/720,r:41/1280,ar:16/9,py:.4};
let woke=false,zoomed=false;
const wake=()=>{
  stare.hidden=!(paused||zoomed);
  if(paused||zoomed||!hero.offsetHeight){woke=true;ident.hidden=true;ident.pause();idle.pause()}
  else if(woke){ident.hidden=true;play(idle)}
  else play(ident);
};
ident.addEventListener('ended',()=>{woke=true;wake()});
ident.addEventListener('error',()=>{woke=true;wake()});

/* scrolling moves the camera into the pupil, where the film is playing */
const hero=$('.hero'),eye=$('.eye'),copy=$('.hero-copy'),reveal=$('.reveal'),top_=$('.top');
let queued=false;
const setZoom=()=>document.documentElement.classList.toggle('zoom',!calm.matches);
const draw=()=>{
  queued=false;
  const home=hero.offsetHeight>0;top_.classList.toggle('on',scrollY>(home?hero.offsetHeight-80:innerHeight*.6));
  if(calm.matches||!home)return;
  const W=innerWidth,H=$('.pin').offsetHeight,p=Math.min(1,Math.max(0,scrollY/(hero.offsetHeight-H))/.72);
  const vw=idle.offsetWidth,vh=idle.offsetHeight,h=vw/vh>PUPIL.ar?vw/PUPIL.ar:vh,w=h*PUPIL.ar;
  const x=(vw-w)/2+PUPIL.x*w,y=(vh-h)*PUPIL.py+PUPIL.y*h,r=PUPIL.r*w;
  const far=Math.hypot(Math.max(x,W-x),Math.max(y,H-y))+4,e=p*p*(3-2*p),k=Math.exp(e*Math.log(far/r));
  const was=zoomed;zoomed=p>.01;if(was!==zoomed)wake();
  eye.style.transformOrigin=`${x}px ${y}px`;eye.style.transform=zoomed?`scale(${k})`:'none';
  eye.style.visibility=p>=1?'hidden':'visible';
  const c=Math.max(0,1-p/.22);copy.style.opacity=c;copy.style.visibility=c?'visible':'hidden';
  reveal.style.visibility=zoomed?'visible':'hidden';
  reveal.style.opacity=Math.min(1,p/.12);
  reveal.style.clipPath=p>=1?'none':`circle(${r*k}px at ${x}px ${y}px)`;
};
const ask=()=>{if(!queued){queued=true;requestAnimationFrame(draw)}};
setZoom();draw();wake();
addEventListener('scroll',ask,{passive:true});addEventListener('resize',ask);
calm.addEventListener('change',()=>{setZoom();if(calm.matches){[eye,copy,reveal].forEach(n=>n.removeAttribute('style'));setPaused(true)}draw()});

/* pause control */
const still=$('#still');
function setPaused(v){paused=v;still.setAttribute('aria-pressed',v);still.textContent=v?'Play background video':'Pause background video';loops.forEach(sync);wake()}
if(paused)setPaused(true);
still.addEventListener('click',()=>setPaused(!paused));

/* menu */
const menu=$('.menu'),shut=()=>{top_.classList.remove('open');menu.setAttribute('aria-expanded','false')};
menu.addEventListener('click',()=>menu.setAttribute('aria-expanded',top_.classList.toggle('open')));
addEventListener('keydown',e=>{if(e.key==='Escape'&&top_.classList.contains('open')){shut();menu.focus()}});

/* showreel */
const reel=$('#reel'),film=$('video',reel);
$$('[data-reel]').forEach(b=>b.addEventListener('click',()=>{reel.showModal();play(film)}));
reel.addEventListener('close',()=>film.pause());
reel.addEventListener('click',e=>{if(e.target===reel)reel.close()});

/* camera tabs */
const tabs=$$('[role=tab]'),clips=$$('.kit .media'),kp=$('#kp');
const pick=i=>{tabs.forEach((t,j)=>{t.setAttribute('aria-selected',i===j);t.tabIndex=i===j?0:-1});clips.forEach((v,j)=>{v.classList.toggle('on',i===j);sync(v)});kp.textContent=tabs[i].dataset.text;kp.setAttribute('aria-labelledby','t'+i)};
tabs.forEach((t,i)=>{t.addEventListener('click',()=>pick(i));t.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){const n=(i+d+tabs.length)%tabs.length;pick(n);tabs[n].focus()}})});

/* sideways strip */
const strip=$('.strip'),go=$$('[data-go]');
const ends=()=>{go[0].disabled=strip.scrollLeft<8;go[1].disabled=strip.scrollLeft>strip.scrollWidth-strip.clientWidth-8;go.forEach(b=>b.style.opacity=b.disabled?.35:1)};
const slide=d=>strip.scrollBy({left:d*strip.clientWidth*.7,behavior:calm.matches?'auto':'smooth'});
go.forEach(b=>b.addEventListener('click',()=>slide(+b.dataset.go)));
strip.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){e.preventDefault();slide(d)}});
strip.addEventListener('scroll',ends,{passive:true});

/* a soft change between states, where the browser has it */
const morph=fn=>document.startViewTransition&&!calm.matches?document.startViewTransition(fn):(fn(),null);

/* gallery: filters, and a page colour taken from the photograph in the middle of the screen */
const figs=$$('.wall figure'),filters=$$('[data-f]');
filters.forEach(b=>b.addEventListener('click',()=>morph(()=>{
  filters.forEach(x=>x.setAttribute('aria-pressed',x===b));
  let n=0;figs.forEach(f=>{f.hidden=b.dataset.f!=='all'&&f.dataset.g!==b.dataset.f;n+=!f.hidden});
  $('#gs').textContent=`${n} photographs shown`;
})));
const mid=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)document.body.style.backgroundColor=e.target.dataset.t}),{rootMargin:'-45% 0px -45%'});
figs.forEach(f=>mid.observe(f));

/* full-size viewer */
const box=$('#box'),bi=$('#bi'),bc=$('#bc');let set=[],at=0;
const name=b=>b.dataset.n;
const show=()=>{const n=set[at],[c,s,j]=PHOTOS[n];
  bi.src=`g/${n}.jpg`;bi.alt=c;bc.textContent=c;
  const x=document.createElement('span');if(s){const i=document.createElement('i');i.textContent=s;x.append(i)}
  if(j)x.append((s?'. ':'')+'Photograph by Jude D');bc.append(x);
  [1,-1].forEach(d=>{new Image().src=`g/${set[(at+d+set.length)%set.length]}.jpg`})};
$$('.ph').forEach(b=>b.addEventListener('click',()=>{
  const wrap=b.closest('.wall,.strip');
  set=wrap?$$('.ph',wrap).filter(x=>!x.closest('figure')?.hidden).map(name):[name(b)];at=set.indexOf(name(b));
  $('.arrows',box).classList.toggle('one',set.length<2);
  const t=$('img',b);t.style.viewTransitionName='shot';
  const v=morph(()=>{t.style.viewTransitionName='';bi.style.viewTransitionName='shot';show();box.showModal()});
  v?v.finished.finally(()=>{bi.style.viewTransitionName=''}):(bi.style.viewTransitionName='',t.style.viewTransitionName='');
}));
const step=d=>{at=(at+d+set.length)%set.length;show()};
$$('[data-b]').forEach(b=>b.addEventListener('click',()=>+b.dataset.b?step(+b.dataset.b):box.close()));
box.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d&&set.length>1)step(d)});
let sx=null;bi.addEventListener('pointerdown',e=>{sx=e.clientX});
bi.addEventListener('pointerup',e=>{if(sx===null)return;const d=e.clientX-sx;sx=null;if(Math.abs(d)>50&&set.length>1)step(d<0?1:-1)});
bi.addEventListener('dragstart',e=>e.preventDefault());

/* pages: each has its own address (#films, #gallery and so on) */
const views=$$('.view'),names=views.map(v=>v.dataset.view),kept={};let here='home',clicked=false;
if('scrollRestoration' in history)history.scrollRestoration='manual';
const open=(id,first)=>{
  const el=views[names.indexOf(id)],title=el.dataset.title;
  views.forEach(v=>v.hidden=v!==el);here=id;
  document.title=(title?title+' | ':'')+'Loris Films and Productions';
  $$('nav a').forEach(a=>a.hash==='#'+id?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  document.body.style.backgroundColor='';document.body.dataset.here=id;shut();
  scrollTo({top:clicked||first?0:kept[id]||0,behavior:'instant'});
  if(!first)$('h1',el).focus({preventScroll:true});
  clicked=false;draw();wake();ends();
};
const route=first=>{const id=location.hash.slice(1),to=names.includes(id)?id:'home';if(first)open(to,true);else if(to!==here)morph(()=>open(to))};
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;clicked=true;if(a.hash==='#'+here){e.preventDefault();shut();clicked=false;scrollTo({top:0,behavior:calm.matches?'auto':'smooth'})}});
let kq=0;addEventListener('scroll',()=>{clearTimeout(kq);const v=here;kq=setTimeout(()=>{if(v===here)kept[v]=scrollY},120)},{passive:true});
addEventListener('hashchange',()=>route());
$('.skip').addEventListener('click',()=>$('.view:not([hidden]) h1').focus());

/* contact: builds an email, nothing is sent from the page */
const ask_=$('#ask'),fr=$('#fr'),val=i=>$(i).value.trim();
const text=()=>[val('#fm'),[val('#fn'),val('#fe')].filter(Boolean).join('\n')].filter(Boolean).join('\n\n');
ask_.addEventListener('submit',e=>{e.preventDefault();
  const a=document.createElement('a');a.href=`mailto:judedegal@gmail.com?subject=${encodeURIComponent(val('#fs')||'Film enquiry from '+val('#fn'))}&body=${encodeURIComponent(text())}`;a.click();
  fr.textContent='Your email app should open now. If it does not, copy the message and send it to judedegal@gmail.com.'});
$('#copy').addEventListener('click',()=>navigator.clipboard.writeText(text()).then(()=>{fr.textContent='Copied. Paste it into an email to judedegal@gmail.com.'},()=>{fr.textContent='Copying is blocked here. Please write to judedegal@gmail.com.'}));

/* the loris in the footer: its eyes follow the pointer, and it blinks now and then */
const night=$('.night'),peek=$('#peek'),looks=$$('.pu,.gl',peek);let near=false;
const look=(x,y)=>looks.forEach(n=>{n.style.transform=`translate(${x}px,${y}px)`});
new IntersectionObserver(es=>{near=es[0].isIntersecting}).observe(night);
addEventListener('pointermove',e=>{if(!near||calm.matches)return;
  const m=peek.getBoundingClientRect(),dx=e.clientX-(m.left+m.width/2),dy=e.clientY-(m.top+m.height/2),d=Math.hypot(dx,dy)||1,k=Math.min(1,d/260)*27;
  look(dx/d*k,dy/d*k)},{passive:true});
const blink=()=>{if(near&&!paused){peek.classList.add('shut');setTimeout(()=>peek.classList.remove('shut'),150);
  if(matchMedia('(hover:none)').matches)look((Math.random()-.5)*44,-Math.random()*18)}
  setTimeout(blink,2600+Math.random()*3200)};
setTimeout(blink,2200);

route(true);
}
