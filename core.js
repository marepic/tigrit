// Логика без интерфейса: разбор программ, план подходов, прогрессия, рекорды, отчёты.
const EXM=Object.fromEntries(EX.map(e=>[e.id,e]));
const TN={w:'weight_reps',r:'reps',t:'time',c:'cardio'},NT={weight_reps:'w',weight:'w',reps:'r',bodyweight:'r',time:'t',duration:'t',cardio:'c',distance_time:'c',distance:'c'};
const f=n=>n==null?'':String(+(+n).toFixed(2)).replace('.',',');
const pl=(n,a,b,c)=>{const m=n%100,k=n%10;return m>10&&m<20?c:k===1?a:k>1&&k<5?b:c};
const pad=n=>String(n).padStart(2,'0');
const ymd=t=>{const d=new Date(t);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const mmss=s=>{s=Math.max(0,Math.round(s));return s>=3600?Math.floor(s/3600)+':'+pad(Math.floor(s%3600/60))+':'+pad(s%60):Math.floor(s/60)+':'+pad(s%60)};
const norm=s=>String(s||'').toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]+/g,' ').trim();
const num=v=>{if(v==null||v==='')return null;if(typeof v==='string'){const m=v.replace(/(\d)[\s\u00a0\u202f](?=\d{3}(?!\d))/g,'$1').replace(',','.').match(/-?\d+(\.\d+)?/);v=m?+m[0]:NaN}return typeof v==='number'&&isFinite(v)?v:NaN};

/* ---------- разбор текста ---------- */
// Свой разбор нужен только для понятной ошибки: Safari не сообщает место поломки.
function jsonError(s){
  let i=0;const E=m=>{throw{i,m}},ws=()=>{while(/\s/.test(s[i]||''))i++};
  const str=()=>{const st=i++;while(i<s.length&&s[i]!=='"'){if(s[i]==='\n'){i=st;E('не закрыта кавычка')}if(s[i]==='\\')i++;i++}if(i>=s.length){i=st;E('не закрыта кавычка')}i++};
  const val=()=>{ws();const c=s[i];if(c===undefined)E('текст обрывается, скопирован не до конца');
    if(c==='"')return str();
    if(c==='{'){i++;ws();if(s[i]==='}'){i++;return}for(;;){ws();if(s[i]===undefined)E('текст обрывается, скопирован не до конца');if(s[i]!=='"')E('здесь должно быть название поля в кавычках');str();ws();if(s[i]!==':')E('после названия поля нужно двоеточие');i++;val();ws();if(s[i]===','){i++;continue}if(s[i]==='}'){i++;return}E(s[i]===undefined?'текст обрывается, не хватает закрывающей скобки }':'пропущена запятая или скобка }')}}
    if(c==='['){i++;ws();if(s[i]===']'){i++;return}for(;;){val();ws();if(s[i]===','){i++;continue}if(s[i]===']'){i++;return}E(s[i]===undefined?'текст обрывается, не хватает закрывающей скобки ]':'пропущена запятая или скобка ]')}}
    const m=/^(-?\d+(\.\d+)?([eE][-+]?\d+)?|true|false|null)/.exec(s.slice(i,i+40));if(!m)E('непонятное значение, текст должен быть в кавычках');i+=m[0].length};
  try{val();return null}catch(e){if(e.m===undefined)throw e;const line=s.slice(0,e.i).split('\n').length;return{line,msg:e.m,near:s.slice(Math.max(0,e.i-30),e.i+30).replace(/\s+/g,' ').trim()}}
}
function parseText(text){
  const t=String(text||''),a=t.indexOf('{'),b=t.lastIndexOf('}');
  if(!t.trim())return{err:'Поле пустое. Вставь текст программы.'};
  if(a<0)return{err:'Не вижу программы: в тексте нет фигурной скобки {. Скопируй ответ ИИ целиком, вместе с блоком кода.'};
  let s=t.slice(a,b>a?b+1:undefined);
  try{return{obj:JSON.parse(s)}}catch(e){}
  s=s.replace(/[\u201c\u201d\u201e\u00ab\u00bb]/g,'"').replace(/\u00a0/g,' ').replace(/^\s*\/\/.*$/gm,'').replace(/,(\s*[}\]])/g,'$1');
  try{return{obj:JSON.parse(s)}}catch(e){}
  const e=jsonError(s),off=t.slice(0,a).split('\n').length-1;
  return{err:e?`Строка ${e.line+off}: ${e.msg}. Рядом с: «${e.near}»`:'После программы есть лишний текст со скобками. Оставь только саму программу.'};
}

/* ---------- проверка программы ---------- */
function suggest(name){
  const q=norm(name).split(' ').filter(w=>w.length>2).map(w=>w.slice(0,5));if(!q.length)return[];
  return EX.map(e=>{const n=norm(e.n+' '+e.id);return[q.filter(w=>n.includes(w)).length/q.length-Math.abs(norm(e.n).split(' ').length-q.length)*.02,e]}).filter(a=>a[0]>=.45).sort((a,b)=>b[0]-a[0]).slice(0,4).map(a=>a[1].id);
}
const byName=n=>{const q=norm(n);return EX.find(e=>norm(e.n)===q||norm(e.id)===q)};
const findEx=v=>EXM[v]||byName(v);
function weeksOf(v,max){
  if(v==null)return null;if(typeof v==='number')return[v];
  if(typeof v==='string'){const m=v.match(/(\d+)\s*[-–]\s*(\d+)/);if(m){const r=[];for(let i=+m[1];i<=Math.min(+m[2],60);i++)r.push(i);return r}return(v.match(/\d+/g)||[]).map(Number)}
  return Array.isArray(v)?v.map(num).filter(n=>n>0):null;
}
function validate(o){
  const errs=[],warns=[],unk=[];
  if(o&&o.program&&!o.days)o=o.program;
  if(!o||typeof o!=='object'||Array.isArray(o))return{errs:['Это не программа: нужен объект с полями name и days.'],warns,unk};
  if(o.format&&o.format!=='workout-v1')warns.push(`Формат «${o.format}» незнаком, читаю как workout-v1.`);
  if(!Array.isArray(o.days)||!o.days.length)return{errs:['Нет списка тренировок: поле days пустое или отсутствует.'],warns,unk};
  const p={format:'workout-v1',name:String(o.name||'Программа без названия').slice(0,80)};if(o.author)p.author=String(o.author).slice(0,60);
  let mw=1;for(const d of o.days)for(const x of(d&&Array.isArray(d.exercises)?d.exercises:[]))if(x&&Array.isArray(x.sets))for(const s of x.sets)for(const w of weeksOf(s&&s.weeks)||[])mw=Math.max(mw,w);
  let W=num(o.weeks);if(W==null||isNaN(W)||W<1)W=mw;p.weeks=Math.min(52,Math.round(W));
  if(mw>p.weeks)warns.push(`В подходах есть неделя ${mw}, а в программе недель ${p.weeks}. Лишнее не покажу.`);
  if(o.repeat)p.repeat=true;
  if(Array.isArray(o.weekNotes))p.weekNotes=o.weekNotes.map(s=>String(s||'').slice(0,400));
  p.days=o.days.map((d,di)=>{
    d=d||{};const dn=String(d.name||'Тренировка '+(di+1)).slice(0,60),D={name:dn};if(d.focus)D.focus=String(d.focus).slice(0,100);
    if(!Array.isArray(d.exercises)||!d.exercises.length){errs.push(`«${dn}»: нет упражнений (поле exercises).`);D.exercises=[];return D}
    D.exercises=d.exercises.map((x,xi)=>{
      x=x||{};const at=`«${dn}», упражнение ${xi+1}${x.name?' «'+x.name+'»':''}`;
      let db=EXM[x.dbId]||(x.name&&byName(x.name))||null;
      if(!x.name&&!db){errs.push(`${at}: нет названия (поле name).`);return{name:'?',sets:[]}}
      const r={name:String(x.name||db.n).slice(0,80),dbId:db?db.id:null};r.name=r.name.replace(/\|/g,'/');
      if(!db)unk.push({d:di,e:xi,name:r.name,sug:suggest(r.name+' '+(x.dbId||''))});
      let S=x.sets;if(typeof S==='number'||typeof S==='string')S=[{count:S,reps:x.reps,weight:x.weight,sec:x.sec,rpe:x.rpe}];
      if(!Array.isArray(S)||!S.length){errs.push(`${at}: нет подходов (поле sets).`);S=[]}
      let t=NT[x.type]||(db&&db.t)||null;if(x.type&&!NT[x.type])warns.push(`${at}: тип «${x.type}» незнаком, определяю сам.`);
      if(!t)t=S.some(s=>s&&(s.sec!=null||s.time!=null))?'t':S.some(s=>s&&num(s.weight)>0)?'w':'r';
      if(t==='r'&&S.some(s=>s&&num(s.weight)>0))t='w';
      if(t==='t'&&S.length&&S.every(s=>s&&s.sec==null&&s.time==null&&s.reps!=null))t='r';
      r.type=TN[t];const side=x.side??x.perSide;r.side=side==null?!!(db&&db.s):!!side;
      r.superset=x.superset==null||x.superset===''||x.superset===false?null:String(x.superset);
      const rest=num(x.restSec??x.rest);r.restSec=rest==null||isNaN(rest)?90:Math.max(0,Math.min(900,rest));
      if(x.warmup===true)r.warmup=true;else if(Array.isArray(x.warmup))r.warmup=x.warmup.map(w=>({weight:num(w.weight)||0,reps:num(w.reps)||8}));
      if(x.notes)r.notes=String(x.notes).slice(0,600);
      if(typeof x.videoUrl==='string'&&/^https:\/\//.test(x.videoUrl))r.videoUrl=x.videoUrl;
      if(Array.isArray(x.alternatives)&&x.alternatives.length)r.alternatives=x.alternatives.map(v=>(findEx(v)||{id:String(v)}).id);
      const g=x.progression;if(g&&typeof g==='object'){const q={};for(const k of['addWeight','addReps','addSec','maxReps','maxSec','failAfter','dropPct']){const v=num(g[k]);if(v>0)q[k]=v}if(Object.keys(q).length)r.progression=q}
      r.sets=S.map((s,si)=>{
        s=s||{};const a=`${at}, строка подходов ${si+1}`,q={},w=weeksOf(s.weeks);if(w&&w.length)q.weeks=w;
        const c=num(s.count??s.sets);q.count=c==null?1:c;if(isNaN(q.count)||q.count<1||q.count>30){errs.push(`${a}: число подходов (count) должно быть от 1 до 30.`);q.count=1}q.count=Math.round(q.count);
        if(t==='w'||t==='r'){
          let R=s.reps;if(typeof R==='string'){const m=R.match(/(\d+)\s*[-–]\s*(\d+)/);if(/max|макс|amrap|\+/i.test(R))q.amrap=true;if(m){q.reps=+m[1];q.repsTo=+m[2]}else R=num(R)}
          if(q.reps==null){const n=num(R);if(n==null||isNaN(n)){if(s.amrap||q.amrap)q.reps=1;else errs.push(`${a}: не указаны повторы (reps).`)}else q.reps=n}
          if(q.reps!=null&&(q.reps<1||q.reps>1000))errs.push(`${a}: повторов ${q.reps}, так не бывает.`);
          const rt=num(s.repsTo);if(rt>q.reps)q.repsTo=rt;if(s.amrap)q.amrap=true;
          if(t==='w'){const v=num(s.weight);if(isNaN(v))errs.push(`${a}: вес «${s.weight}» не число.`);if(v<0||v>1000)errs.push(`${a}: вес ${v} кг, так не бывает.`);q.weight=v==null||isNaN(v)?null:v}
        }else{
          let v=num(s.sec??s.time);if(v==null&&s.min!=null)v=num(s.min)*60;
          if(v==null&&t==='c'&&num(s.meters)>0)v=0;
          if(v==null||isNaN(v))errs.push(`${a}: не указано время в секундах (sec).`);else q.sec=v;
          const m=num(s.meters??s.distance);if(m>0)q.meters=m;
          const kg=num(s.weight);if(kg>0)q.weight=kg;
        }
        const e=num(s.rpe);if(e!=null){if(isNaN(e)||e<1||e>10)warns.push(`${a}: RPE должен быть от 1 до 10, пропускаю.`);else q.rpe=e}
        return q});
      if(S.length)for(let w=1;w<=p.weeks;w++)if(!r.sets.some(s=>!s.weeks||s.weeks.includes(w))){warns.push(`${at}: на неделю ${w} нет подходов, в этот день упражнения не будет.`);break}
      return r});
    return D});
  return{errs,warns,unk,data:p};
}

/* ---------- план и тренировка ---------- */
const keyOf=x=>x.dbId||x.id||'n:'+norm(x.name);
const exT=x=>NT[x.type]||'w';
// Прибавки закреплены за упражнением дня, а не за его местом: «упражнение#какое по счёту@день». Перестановка их не сбивает.
const kx=(D,i,d)=>{const X=D.exercises,k=keyOf(X[i]);let n=0;for(let j=0;j<i;j++)if(keyOf(X[j])===k)n++;return k+'#'+n+'@'+d};
const adjOf=(rec,d,i)=>(rec.adj||{})[kx(rec.data.days[d],i,d)];
const migAdj=(adj,data)=>{const o={};for(const[k,v]of Object.entries(adj||{})){const m=/^(\d+)@(\d+)$/.exec(k);if(!m)o[k]=v;else if(data.days[m[2]]?.exercises[m[1]])o[kx(data.days[m[2]],+m[1],+m[2])]=v}return o};
const oldAdj=a=>Object.keys(a||{}).some(k=>/^\d+@\d+$/.test(k));
// Вписать накопленные прибавки в сами подходы: дальше план виден таким, какой он есть.
function bakeX(x,a){
  if(!a)return x;const g=x.progression||{};
  return{...x,sets:x.sets.map(s=>{const q={...s};if(q.weight!=null&&exT(x)==='w'&&a.w)q.weight=Math.max(0,+(q.weight+a.w).toFixed(2));if(q.reps!=null&&a.r){q.reps=Math.max(q.reps,Math.min(q.reps+a.r,g.maxReps||1e3));if(q.repsTo<=q.reps)delete q.repsTo}if(q.sec!=null&&a.s)q.sec=Math.max(q.sec,Math.min(q.sec+a.s,g.maxSec||1e5));return q})};
}
const bakeData=r=>({...r.data,days:r.data.days.map((D,d)=>({...D,exercises:D.exercises.map((x,i)=>bakeX(x,adjOf(r,d,i)))}))});
// Новая версия программы: где подходы не менялись, прибавки остаются, где поменялись, верны новые числа.
function carryAdj(old,data){
  const o={},used=new Set();
  data.days.forEach((D,d)=>{let od=old.data.days.findIndex((q,i)=>q.name===D.name&&!used.has(i));if(od<0)od=old.data.days[d]&&!used.has(d)?d:-1;if(od<0)return;used.add(od);
    const Q=old.data.days[od],K=Q.exercises.map((_,i)=>kx(Q,i,od));
    D.exercises.forEach((x,i)=>{const k=kx(D,i,d),j=K.indexOf(k.replace(/@\d+$/,'@'+od)),a=j<0?null:(old.adj||{})[K[j]];if(!a)return;
      if(JSON.stringify(Q.exercises[j].sets)===JSON.stringify(x.sets))o[k]=a;else if(a.b!=null&&x.sets.some(s=>s.weight===null))o[k]={b:a.b}})});
  return o;
}
// Шаг, которым реально меняется вес снаряда. Приложение передаёт шаг из настроек.
const stepD=e=>({штанга:2.5,Смит:2.5,гантели:1,гиря:4,блок:2.5,тренажёр:2.5})[eq(e)]||1;
// Сколько снять с веса w: доля q, кратно шагу, но не меньше одного шага
const cutW=(w,q,st)=>w<=st?0:Math.min(w,Math.max(st,Math.round(w*q/st)*st));
function planSets(x,week,adj){
  const a=adj||{},g=x.progression||{},o=[];
  for(const s of x.sets){if(s.weeks&&!s.weeks.includes(week))continue;
    for(let i=0;i<s.count;i++){const p={};
      if(s.reps!=null){p.r=s.reps+(a.r||0);if(g.maxReps)p.r=Math.max(s.reps,Math.min(p.r,g.maxReps));if(s.repsTo)p.rt=s.repsTo}
      if(exT(x)==='w'){p.w=s.weight==null?(a.b??null):Math.max(0,+(s.weight+(a.w||0)).toFixed(2))}else if(s.weight)p.w=s.weight;
      if(s.sec!=null){p.sec=s.sec+(a.s||0);if(g.maxSec)p.sec=Math.max(s.sec,Math.min(p.sec,g.maxSec))}
      if(s.meters)p.m=s.meters;if(s.rpe)p.e=s.rpe;if(s.amrap)p.am=1;o.push(p)}}
  return o;
}
const eq=x=>(EXM[x.id||x.dbId]||{}).q||'';
function warmups(x,work,bar){
  if(Array.isArray(x.warmup))return x.warmup.map(w=>({w:w.weight,r:w.reps}));
  const W=work&&work.w;if(!x.warmup||!W||W<10)return[];
  const st=eq(x)==='гантели'?1:2.5,min=eq(x)==='штанга'?bar:0,seen=new Set();
  return(W>=80?[[.4,10],[.6,6],[.8,3]]:W>=40?[[.5,10],[.75,5]]:[[.6,8]]).map(([k,r])=>({w:Math.max(min,Math.round(W*k/st)*st),r})).filter(p=>p.w<W&&!seen.has(p.w)&&seen.add(p.w));
}
// ez: лёгкая тренировка после перерыва, рабочие веса и повторы примерно на 10% ниже
function makeSession(rec,d,week,bar=20,ez=0,step=stepD){
  const D=rec.data.days[d];
  return{...(ez?{ez:1}:{}),id:'s'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),pid:rec.id,pn:rec.data.name,cy:rec.cycle||1,d,dn:D.name,week,start:Date.now(),
    ex:D.exercises.map((x,pi)=>{const ps=planSets(x,week,adjOf(rec,d,pi));if(!ps.length)return null;
      const why=adjOf(rec,d,pi)?.t;if(ez)for(const p of ps){if(p.w)p.w=+(p.w-cutW(p.w,.1,step({id:x.dbId}))).toFixed(2);else if(p.r){p.r=Math.max(1,Math.round(p.r*.9));delete p.rt}if(p.sec)p.sec=Math.max(5,Math.round(p.sec*.18)*5)}
      const e={pi,ak:kx(D,pi,d),name:x.name,id:x.dbId,t:exT(x),rest:x.restSec};if(why&&!ez)e.why=why;if(x.side)e.side=1;if(x.superset)e.ss=x.superset;if(x.notes)e.tip=x.notes;if(x.alternatives)e.alt=x.alternatives;if(x.videoUrl)e.url=x.videoUrl;
      e.sets=[...warmups(x,ps[0],bar).map(p=>({u:1,p})),...ps.map(p=>({p}))];return e}).filter(Boolean)};
}
const groups=S=>{const g=[];S.ex.forEach((e,i)=>{const l=g[g.length-1];if(l&&e.ss&&S.ex[l[0]].ss===e.ss)l.push(i);else g.push([i])});return g};
function order(S){
  const o=[];for(const g of groups(S)){
    for(const i of g)S.ex[i].sets.forEach((s,j)=>s.u&&o.push([i,j]));
    const W=g.map(i=>S.ex[i].sets.map((s,j)=>s.u?-1:j).filter(j=>j>=0));
    for(let r=0;r<Math.max(...W.map(a=>a.length));r++)g.forEach((i,k)=>W[k][r]!=null&&o.push([i,W[k][r]]))}
  return o.filter(([i])=>!S.ex[i].skip);
}
function nextSet(S,from){
  const o=order(S),k=from?o.findIndex(a=>a[0]===from[0]&&a[1]===from[1]):-1,und=a=>!S.ex[a[0]].sets[a[1]].at;
  return o.slice(k+1).find(und)||o.find(und)||null;
}
const labels=S=>{const L=[];groups(S).forEach((g,n)=>g.forEach((i,k)=>L[i]=(n+1)+(g.length>1?'абвгде'[k]:'')));return L};
const work=e=>e.sets.filter(s=>!s.u&&s.at);
const doneN=S=>S.ex.reduce((a,e)=>a+work(e).length,0),planN=S=>S.ex.reduce((a,e)=>a+(e.skip?0:e.sets.filter(s=>!s.u).length),0);
const volE=e=>work(e).reduce((a,s)=>a+(s.w||0)*(s.r||0)*(e.side?2:1),0),volume=S=>S.ex.reduce((a,e)=>a+volE(e),0);
const e1=(w,r)=>w&&r?r===1?w:w*(1+Math.min(r,15)/30):0;
function lastFor(key,ses,skip){for(const S of ses){if(S.id===skip)continue;const e=S.ex.find(e=>keyOf(e)===key&&work(e).length);if(e)return{S,e}}return null}
function best(key,ses){const b={w:0,wr:0,e:0,r:0,sec:0,m:0,n:0};for(const S of ses)for(const e of S.ex)if(keyOf(e)===key)for(const s of work(e)){b.n++;if((s.w||0)>b.w||(s.w||0)===b.w&&(s.r||0)>b.wr){b.w=s.w||0;b.wr=s.r||0}b.e=Math.max(b.e,e1(s.w,s.r));b.r=Math.max(b.r,s.r||0);b.sec=Math.max(b.sec,s.sec||0);b.m=Math.max(b.m,s.m||0)}return b}
function prs(S,ses,was){
  const old=ses.filter(x=>x.id!==S.id&&x.start<S.start),o=[],seen=new Set();
  for(const e of S.ex){const k=keyOf(e);if(seen.has(k)||!work(e).length)continue;seen.add(k);const a=was?was(k)||{n:0}:best(k,old),b=best(k,[S]);if(!a.n)continue;
    if(e.t==='w'&&b.w>a.w)o.push(`${e.name}: ${f(b.w)} кг × ${b.wr}, было ${f(a.w)} кг`);
    else if(e.t==='w'&&b.e>a.e+.4&&b.w)o.push(`${e.name}: ${f(b.w)} кг × ${b.wr}, лучший максимум на 1 раз (${f(Math.round(b.e))} кг)`);
    else if(e.t==='r'&&b.r>a.r)o.push(`${e.name}: ${b.r} ${pl(b.r,'повтор','повтора','повторов')}, было ${a.r}`);
    else if(e.t==='t'&&b.sec>a.sec)o.push(`${e.name}: ${mmss(b.sec)}, было ${mmss(a.sec)}`)}
  return o;
}
// То же для всей истории за один проход: Map id тренировки → рекорды
function prsAll(ses){
  const B=new Map(),out=new Map();
  for(const S of[...ses].sort((a,b)=>a.start-b.start)){const ks=[...new Set(S.ex.map(keyOf))];out.set(S.id,prs(S,[],k=>B.get(k)));
    for(const k of ks){const b=best(k,[S]);if(!b.n)continue;const a=B.get(k);if(!a){B.set(k,b);continue}if(b.w>a.w||b.w===a.w&&b.wr>a.wr){a.w=b.w;a.wr=b.wr}for(const q of['e','r','sec','m'])a[q]=Math.max(a[q],b[q]);a.n+=b.n}}
  return out;
}
// Подходы по мышцам: основная (первая в списке) — целый подход, вспомогательная — половина.
const MG=[['Грудь',/груд/],['Бицепс бедра',/бицепс бедра/],['Бицепс',/^бицепс$|плечевая/],['Трицепс',/трицепс/],['Предплечья',/предплеч/],['Трапеции',/трапец/],['Поясница',/разгибател/],['Спина',/широчайш|спин/],['Плечи',/дельт|^плечи$/],['Квадрицепс',/квадрицепс|^ноги$/],['Ягодицы',/ягод/],['Приводящие',/приводящ/],['Икры',/икры|камбал/],['Кор',/пресс|кор|косые|сгибател/]];
function muscles(S){const o={};for(const e of S.ex){const n=work(e).length;if(!n||e.t==='c'||(EXM[e.id]||{}).g==='Растяжка')continue;const g=[...new Set(((EXM[e.id]||{}).m||'').toLowerCase().split(',').map(t=>(MG.find(m=>m[1].test(t.trim()))||[])[0]).filter(Boolean))];g.forEach((k,i)=>o[k]=(o[k]||0)+(i?n/2:n))}return Object.entries(o).sort((a,b)=>b[1]-a[1])}
const reps=S=>S.ex.reduce((a,e)=>a+work(e).reduce((x,s)=>x+(s.r||0),0)*(e.side?2:1),0);
// Факт одной строкой: подряд с одним весом вместе, «3 × 12 · 40 кг» или «12, 7, 12 · 4 кг».
function factLine(e){const g=[],v=s=>e.t==='w'||e.t==='r'?String(s.r):mmss(s.sec||0)+(s.m?', '+s.m+' м':'');
  for(const s of work(e)){const l=g[g.length-1];if(l&&(l.w||0)===(s.w||0))l.v.push(v(s));else g.push({w:s.w||0,v:[v(s)]})}
  return g.map(({w,v})=>(v.every(x=>x===v[0])?(v.length>1||e.t!=='c'?v.length+' × ':'')+v[0]:v.join(', '))+(e.t==='w'?' · '+(w?f(w)+' кг':'без веса'):w?' · '+f(w)+' кг':'')).join('; ')}
function verdict(e){
  if(e.skip)return['no','пропущено'];const all=e.sets.filter(s=>!s.u),d=all.filter(s=>s.at);if(!d.length)return['no','не сделано'];
  let up=0,dn=0;for(const s of d)for(const[a,b]of e.t==='w'?[[s.w,s.p.w],[s.r,s.p.r]]:e.t==='r'?[[s.r,s.p.r]]:[[s.sec,s.p.sec]])if(b!=null){if((a||0)>b)up=1;if((a||0)<b)dn=1}
  if(d.length<all.length)return['dn',`${d.length} из ${all.length} ${pl(all.length,'подхода','подходов','подходов')}`];
  return up&&dn?['mix','отличается от плана']:up?['up','выше плана']:dn?['dn','ниже плана']:['ok','по плану'];
}
// Прогрессия. Прибавка: сделаны все подходы и было не тяжелее, чем задумано. Снижение: повторы не добраны два раза.
// Ушёл раньше — это не провал. Считаем от веса, который был на деле. Возвращает и прежнее значение, чтобы прибавку можно было отменить.
function progress(rec,S,step=stepD){
  const adj={...(rec.adj||{})},log=[],pg={},D=rec.data.days[S.d];if(!D)return{adj,log,pg};
  if(S.ez)return{adj,log:['Лёгкая тренировка после перерыва: дальше веса снова по плану'],pg};
  const at=new Map(D.exercises.map((x,i)=>[kx(D,i,S.d),x])),un=(n)=>n+' '+pl(n,'повтор','повтора','повторов');
  for(const e of S.ex){
    if(e.pi==null||e.from||e.skip)continue;let k=e.ak;if(!k){const x=D.exercises[e.pi];if(!x||keyOf(x)!==keyOf(e))continue;k=kx(D,e.pi,S.d)}
    const x=at.get(k);if(!x)continue;const g=x.progression,was=adj[k],a={...(was||{})};delete a.t;
    const all=e.sets.filter(s=>!s.u),dn=all.filter(s=>s.at),free=x.sets.some(s=>s.weight===null),st=step(e);if(!dn.length)continue;
    if(free){const m=Math.max(...dn.map(s=>s.w||0));if(m>0)a.b=m}
    let t='',ch=0;
    if(g){
      const T=s=>s.p.sec!=null,full=dn.length===all.length,lo=s=>T(s)?(s.sec||0)<s.p.sec:(s.r||0)<s.p.r,done=dn.every(s=>T(s)?(s.sec||0)>=s.p.sec:(s.r||0)>=(s.p.rt||s.p.r)),
        // Недобор с весом выше плана провалом не считаем
        low=dn.some(s=>lo(s)&&(s.p.w==null||(s.w||0)<=s.p.w)),df=dn.filter(s=>s.p.w!=null).map(s=>(s.w||0)-s.p.w),less=df.length>0&&df.some(v=>v<0),
        R=dn.map(s=>s.e).filter(Boolean),top=R.length?Math.max(...R):null,want=Math.max(0,...dn.map(s=>s.p.e||0)),hard=top!=null&&top>(want?Math.min(9.5,want+1):9),rp=top!=null?', RPE '+f(top):'',same=g.addWeight?'вес тот же':'план тот же';
      const add=g.addWeight?Math.max(st,Math.round(g.addWeight/st)*st):0;
      if(low){a.f=(a.f||0)+1;if(a.f>=(g.failAfter||2)){a.f=0;const q=(g.dropPct||10)/100,no=`повторы не добраны ${g.failAfter||2} ${pl(g.failAfter||2,'раз','раза','раз')} подряд`;
          if(g.addWeight){const w=free?a.b||0:Math.max(...all.map(s=>s.p.w||0)),c=cutW(w,q,st);if(c){if(free)a.b=+(a.b-c).toFixed(2);else a.w=+((a.w||0)-c).toFixed(2);t=`−${f(c)} кг: ${no}`;ch=1}}
          else if(g.addReps&&(a.r||0)>0){const c=Math.min(a.r,g.addReps*2);a.r-=c;t=`−${un(c)}: ${no}`;ch=1}
          else if(g.addSec&&(a.s||0)>0){const c=Math.min(a.s,g.addSec*2);a.s-=c;t=`−${c} с: ${T(dn[0])?'время не выдержано':no}`;ch=1}
        }else t=`${same}: ${T(dn[0])?'время не выдержано':'не хватило повторов'}`}
      else if(!full)t=`${same}: сделано ${dn.length} из ${all.length} ${pl(all.length,'подхода','подходов','подходов')}`;
      else if(!done){a.f=0;t=`${same}, пока не выйдешь на ${un(Math.max(...all.map(s=>s.p.rt||0)))}`}
      else if(less){a.f=(a.f||0)+1;if(a.f>=(g.failAfter||2)){a.f=0;const c=Math.max(...df);if(c<0){a.w=+((a.w||0)+c).toFixed(2);t=`−${f(-c)} кг: второй раз берёшь меньше плана`;ch=1}}else t=`${same}: в этот раз вес был меньше`}
      else if(hard){a.f=0;t=`${same}: было тяжело${rp}`}
      else{a.f=0;const ex=df.length?Math.min(...df):0,why=`все подходы сделаны${ex>0?` с ${f(Math.min(...dn.map(s=>s.w)))} кг`:''}${rp}`;
        if(g.addWeight){if(free)a.b=+((a.b||0)+add).toFixed(2);else a.w=+((a.w||0)+ex+add).toFixed(2);t=`+${f(ex+add)} кг: ${why}`;ch=1}
        else if(g.addReps){const c=Math.max(...all.map(s=>s.p.r||0));if(!g.maxReps||c<g.maxReps){const n=Math.min(g.addReps,(g.maxReps||1e3)-c);a.r=(a.r||0)+n;t=`+${un(n)}: ${why}`;ch=1}else t='верхняя граница повторов, пора усложнять'}
        else if(g.addSec){const c=Math.max(...all.map(s=>s.p.sec||0));if(!g.maxSec||c<g.maxSec){const n=Math.min(g.addSec,(g.maxSec||1e5)-c);a.s=(a.s||0)+n;t=`+${n} с: ${why}`;ch=1}else t='верхняя граница времени, пора усложнять'}}}
    if(ch)a.t=t;if(!a.f)delete a.f;if(Object.keys(a).length)adj[k]=a;else delete adj[k];
    pg[k]=[was||null,adj[k]||null,ch,e.name,t];if(t)log.push(`${e.name}: ${t}`)}
  return{adj,log,pg};
}
const same_=(a,b)=>JSON.stringify(a||null)===JSON.stringify(b||null);
// Вернуть прибавки, какими они были до тренировки S. То, что с тех пор поменяли руками, не трогаем.
function unprog(rec,S){const adj={...(rec.adj||{})};for(const[k,[b,a]]of Object.entries(S.pg||{}))if(same_(adj[k],a)){if(b)adj[k]=b;else delete adj[k]}return adj}
// Тренировку исправили: пересчитать следующий вес. Пятое поле pg: 1, если прибавку отклонили руками.
function recalc(rec,S,step=stepD){
  const hand=Object.entries(S.pg||{}).filter(([k,p])=>p[5]||!same_((rec.adj||{})[k],p[1])).map(x=>x[0]),q=progress({...rec,adj:unprog(rec,S)},S,step);
  for(const k of hand){if(rec.adj?.[k])q.adj[k]=rec.adj[k];else delete q.adj[k];q.pg[k]=S.pg[k]}
  return q;
}
function advance(rec,S){
  const n=rec.data.days.length,w=rec.data.weeks;let{w:cw,d}=rec.pos||{w:1,d:0},cy=rec.cycle||1,fin=false;
  if(S.week===cw&&S.d===d||S.week>cw||S.week===cw&&S.d>d){d=S.d+1;cw=S.week;if(d>=n){d=0;cw++}if(cw>w){if(rec.data.repeat){cw=1;cy++}else{cw=w;d=n-1;fin=true}}}
  return{pos:{w:cw,d},cycle:cy,fin};
}
function minutes(rec,d,w){let s=300;for(const x of rec.data.days[d].exercises)for(const p of planSets(x,w,adjOf(rec,d,rec.data.days[d].exercises.indexOf(x))))s+=(p.sec!=null?p.sec*(x.side?2:1)+10:x.side?60:40)+x.restSec;return Math.round(s/300)*5}

/* ---------- тексты ---------- */
function fset(t,s,side){
  const w=s.w;if(t==='w'&&w==null)return(s.r??'?')+(s.rt?'–'+s.rt:'')+(s.am?'+':'')+' повт., вес подбери';if(t==='w')return(w?f(w)+' кг':'без веса')+' × '+(s.r??'?')+(s.rt?'–'+s.rt:'')+(s.am?'+':'');
  if(t==='r')return(s.r??'?')+(s.rt?'–'+s.rt:'')+(s.am?'+':'')+(w?' с '+f(w)+' кг':'');
  if(t==='t')return mmss(s.sec||0)+(w?' с '+f(w)+' кг':'');
  return mmss(s.sec||0)+(s.m?', '+s.m+' м':'');
}
function planLine(t,ps,side){
  if(!ps.length)return'';const g=[];for(const p of ps){const k=fset(t,p),l=g[g.length-1];if(l&&l.k===k)l.n++;else g.push({k,n:1,p})}
  const sd=side?' на сторону':'';
  const one=x=>{const p=x.p;if(t==='w')return`${x.n}×${p.r}${p.rt?'–'+p.rt:''}${p.am?'+':''}${sd} · ${p.w==null?'вес подбери':p.w?f(p.w)+' кг':'без веса'}`;if(t==='r')return`${x.n}×${p.r}${p.rt?'–'+p.rt:''}${p.am?'+':''}`;if(t==='t')return`${x.n}×${p.sec>=120?mmss(p.sec):p.sec+' с'}`;return p.sec?Math.round(p.sec/60)+' мин':p.m+' м'};
  const e=[...new Set(ps.map(p=>p.e).filter(Boolean))];
  return g.map(one).join(', ')+(t==='w'?'':sd)+(e.length?' · RPE '+e.map(f).join('–'):'');
}
const cell=s=>String(s??'').replace(/\|/g,'/').replace(/\s*\n\s*/g,' ');
function delta(e,key,ses,S){
  const p=lastFor(key,ses.filter(x=>x.start<S.start),S.id);if(!p)return'первый раз';
  const a=work(p.e),b=work(e),mx=(q,k)=>Math.max(0,...q.map(s=>s[k]||0)),sm=(q,k)=>q.reduce((x,s)=>x+(s[k]||0),0),o=[],sg=n=>(n>0?'+':'−')+f(Math.abs(n));
  if(e.t==='w'){const d=mx(b,'w')-mx(a,'w');if(d)o.push(sg(d)+' кг')}
  if(e.t==='w'||e.t==='r'){const d=sm(b,'r')-sm(a,'r');if(d)o.push(sg(d)+' повт.')}else{const d=sm(b,'sec')-sm(a,'sec');if(d)o.push(sg(d)+' с')}
  return o.join(', ')||'без изменений';
}
function sessionMd(S,ses,R){
  const min=Math.round(((S.end||Date.now())-S.start)/6e4),L=[`## ${ymd(S.start)} · ${S.pn}${S.pid?` · неделя ${S.week}${S.cy>1?', круг '+S.cy:''}`:''} · ${S.dn}${S.ez?' · лёгкая после перерыва':''}`,'',`Длительность ${min} мин, рабочих подходов ${doneN(S)} из ${planN(S)}, повторов ${reps(S)}, объём ${f(Math.round(volume(S)))} кг.`,'','| Упражнение | dbId | План | Факт по подходам | RPE факт | Отдых план / между подходами | К прошлому разу |','|---|---|---|---|---|---|---|'];
  const lb=labels(S);
  S.ex.forEach((e,i)=>{const w=work(e),ps=e.sets.filter(s=>!s.u).map(s=>s.p),iv=w.map(s=>s.iv).filter(v=>v&&v<1800),r=w.map(s=>s.e).filter(Boolean);
    L.push('| '+[lb[i]+'. '+e.name+(e.side?' (на сторону)':'')+(e.from?` (вместо: ${e.from})`:''),e.id||'нет в базе',planLine(e.t,ps),e.skip?'пропущено':w.length?w.map(s=>fset(e.t,s)).join('; '):'не сделано',r.length?w.map(s=>s.e?f(s.e):'–').join('; '):'не указан',`${e.rest} с / ${iv.length?Math.round(iv.reduce((a,b)=>a+b)/iv.length)+' с':'–'}`,w.length?delta(e,keyOf(e),ses,S):'–'].map(cell).join(' | ')+' |')});
  const nt=[];S.ex.forEach(e=>{if(e.pain)nt.push(`- ${e.name}: была боль или дискомфорт.`+(e.note?' '+e.note:''));else if(e.note)nt.push(`- ${e.name}: ${e.note}`)});if(S.note)nt.push('- Общее: '+S.note);
  const mu=muscles(S);if(mu.length)L.push('','Подходы по мышцам (вспомогательная за половину): '+mu.map(([k,v])=>k.toLowerCase()+' '+f(v)).join(', ')+'.');if(nt.length)L.push('','Заметки:',...nt);const r=R||prs(S,ses);if(r.length)L.push('','Рекорды:',...r.map(x=>'- '+x));
  return L.join('\n');
}
const FORMAT=`Формат workout-v1 (JSON):
- name, author, weeks (число недель), repeat (true, если программа идёт по кругу), weekNotes (заметка к каждой неделе), days.
- day: name, focus, exercises.
- exercise: name (по-русски), dbId (из списка, иначе null), type: weight_reps | reps | time | cardio, side (true, если повторы или время на каждую сторону), superset ("1", "2"… одинаковая метка у соседних упражнений, которые чередуются), restSec (отдых после подхода), warmup (true или [{"weight":20,"reps":10}]), notes (подсказка до 200 знаков), alternatives (список dbId на замену), sets, progression.
- sets: список строк {"weeks":[1,2],"count":3,"reps":10,"repsTo":12,"weight":45,"rpe":7,"amrap":true}. Без weeks строка действует на все недели. weight в кг, у гантелей вес одной; null, если вес подбирается; 0, если без веса. Для time и cardio вместо reps пиши sec, для cardio можно meters.
- progression (необязательно): {"addWeight":2.5} или {"addReps":1,"maxReps":15} или {"addSec":5,"maxSec":90}. Прибавка срабатывает, когда сделаны все подходы. Не ставь её, если веса расписаны по неделям.
Ответь одним блоком кода с корректным JSON, без комментариев внутри.`;
const EXAMPLE={format:'workout-v1',name:'Блок 3',weeks:2,days:[{name:'Тренировка А',exercises:[{name:'Жим штанги лёжа',dbId:'Barbell_Bench_Press_-_Medium_Grip',type:'weight_reps',superset:'1',restSec:90,warmup:true,notes:'Лопатки сведены',alternatives:['Dumbbell_Bench_Press'],sets:[{weeks:[1],count:3,reps:10,weight:45,rpe:7},{weeks:[2],count:3,reps:8,weight:50,rpe:7.5}]},{name:'Тяга гантели одной рукой',dbId:'One-Arm_Dumbbell_Row',type:'weight_reps',side:true,superset:'1',restSec:120,sets:[{count:3,reps:10,weight:16,rpe:7}]},{name:'Планка на предплечьях',dbId:'Plank',type:'time',restSec:60,sets:[{count:3,sec:40}]}]}]};
function aiSpec(){const g={};for(const e of EX)(g[e.g]=g[e.g]||[]).push(`${e.n} = ${e.id}`);
  return`Составь мне программу тренировок для приложения TIGRIT. Сначала спроси про цель, опыт, оборудование, число тренировок в неделю, травмы и ограничения. Потом выдай программу в формате ниже, чтобы я вставил её в приложение.\n\n${FORMAT}\n\nПример:\n\`\`\`json\n${JSON.stringify(EXAMPLE,null,1)}\n\`\`\`\n\nУпражнения (название = dbId):\n${Object.entries(g).map(([k,v])=>k+': '+v.join('; ')).join('\n')}\n`}
function report({list,ses,rec,meas,title,withProg}){
  const a=[...list].sort((x,y)=>x.start-y.start),pain=a.some(S=>S.ex.some(e=>e.pain));
  const L=[`# ${title}`,'',withProg?'Разбери результаты, сравни с планом, отметь риски и дай следующую неделю в формате workout-v1 (описание в конце).':'Разбери тренировку: сравни с планом, отметь риски и скажи, что поменять в следующий раз.'];
  if(pain)L.push('Обрати внимание: в заметках отмечена боль.');
  L.push('',`Тренировок ${a.length}${a.length>1?`, с ${ymd(a[0].start)} по ${ymd(a[a.length-1].start)}`:''}. Вес у гантелей указан на одну, объём считается как вес × повторы.`,'');
  const RA=prsAll(ses);for(const S of a)L.push(sessionMd(S,ses,RA.get(S.id)),'');
  if(meas&&meas.length){const ks=MEAS.filter(m=>meas.some(r=>r[m[0]]!=null));L.push('## Замеры','','| Дата | '+ks.map(m=>m[1]+', '+m[2]).join(' | ')+' |','|---|'+ks.map(()=>'---|').join(''),...meas.map(r=>'| '+r.date+' | '+ks.map(m=>r[m[0]]!=null?f(r[m[0]]):'–').join(' | ')+' |'),'')}
  if(withProg&&rec){L.push('## Текущая программа','','```json',JSON.stringify(rec.data),'```','');const ad=Object.entries(rec.adj||{}).filter(([,v])=>v.w||v.r||v.s||v.b);if(ad.length)L.push('Накопленная прогрессия (упражнение: изменение): '+ad.map(([k,v])=>{const d=+k.slice(k.lastIndexOf('@')+1),D=rec.data.days[d],x=D?.exercises.find((_,i)=>kx(D,i,d)===k);return x?`${rec.data.days[d].name}, ${x.name}: ${[v.b?'рабочий вес '+f(v.b)+' кг':'',v.w?(v.w>0?'+':'')+f(v.w)+' кг':'',v.r?'+'+v.r+' повт.':'',v.s?'+'+v.s+' с':''].filter(Boolean).join(', ')}`:''}).filter(Boolean).join('; ')+'.','')}
  if(withProg)L.push('## Формат ответа','',FORMAT,'');
  return L.join('\n');
}
function csv(ses){
  const q=v=>{v=v==null?'':typeof v==='number'?f(v):String(v);if(/^[=+@-]/.test(v)&&!/^-?\d+([,.]\d+)?$/.test(v))v="'"+v;return/[;"\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v},R=[['Дата','Программа','Неделя','Тренировка','Упражнение','dbId','Подход','Вид','План вес','План повторы','План сек','Вес','Повторы','Сек','Метры','RPE','Между подходами, с','Боль','Заметка']];
  for(const S of[...ses].sort((a,b)=>a.start-b.start))for(const e of S.ex)e.sets.forEach((s,j)=>{if(s.at)R.push([ymd(S.start),S.pn,S.week,S.dn,e.name,e.id,j+1,s.u?'разминка':'рабочий',s.p?.w,s.p?.r,s.p?.sec,s.w,s.r,s.sec,s.m,s.e,s.iv,e.pain?'да':'',e.note])});
  return'\ufeff'+R.map(r=>r.map(q).join(';')).join('\r\n');
}
/* ---------- два телефона и копия ---------- */
const eqv=(a,b)=>a===b||JSON.stringify(a)===JSON.stringify(b),isO=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
// Трёхстороннее объединение: b — что было у обоих, a и c — что стало. an: a новее. Поменялось с одной стороны — берём её, с двух — новее.
function m3(b,a,c,an){
  if(eqv(a,c)||eqv(c,b))return a;if(eqv(a,b))return c;
  if(isO(a)&&isO(c)){const B=isO(b)?b:{},o={};for(const k of new Set([...Object.keys(a),...Object.keys(c)])){const v=m3(B[k],a[k],c[k],an);if(v!==undefined)o[k]=v}return o}
  if(Array.isArray(a)&&Array.isArray(c)&&[...a,...c].every(isO)){const B=Array.isArray(b)?b:[],o=[];for(let i=0;i<Math.max(a.length,c.length);i++){const v=m3(B[i],a[i],c[i],an);if(v!==undefined)o.push(v)}return o}
  return an?a:c;
}
const flat3=(b,a,c,an)=>{const o={};for(const k of new Set([...Object.keys(a||{}),...Object.keys(c||{})])){const B=(b||{})[k],x=(a||{})[k],y=(c||{})[k],v=eqv(y,B)?x:eqv(x,B)?y:an?x:y;if(v!==undefined)o[k]=v}return o};
const by=(L,k)=>Object.fromEntries((Array.isArray(L)?L:[]).filter(isO).map(x=>[x[k],x]));
function mergeRec(k,b,a,c,an){
  if(k==='m/measures')return Object.values(flat3(by(b,'date'),by(a,'date'),by(c,'date'),an));
  if(k==='m/custom')return Object.values(flat3(by(b,'id'),by(a,'id'),by(c,'id'),an));
  if(k==='m/hidden'){const s=L=>Object.fromEntries((L||[]).map(x=>[x,1]));return Object.keys(flat3(s(b),s(a),s(c),an))}
  if(k==='m/links'||k==='m/settings')return flat3(b,a,c,an);
  if(k.startsWith('p/')&&!b){const z=x=>(x.cycle||1)===1&&x.pos?.w===1&&!x.pos?.d&&!Object.keys(x.adj||{}).length;if(z(a)!==z(c))return z(a)?c:a} // только что выбранная программа не затирает начатую
  if(k.startsWith('p/'))return{...flat3(b,a,c,an),adj:flat3(b?.adj,a.adj,c.adj,an)};
  if((k==='m/active'||k.startsWith('s/'))&&a?.id===c?.id)return m3(b,a,c,an);
  return an?a:c;
}
// Годится ли запись, чтобы её показывать
const okS=v=>isO(v)&&typeof v.id==='string'&&Number.isFinite(v.start)&&Array.isArray(v.ex)&&v.ex.every(e=>isO(e)&&Array.isArray(e.sets)&&e.sets.every(isO));
const okP=v=>isO(v)&&typeof v.id==='string'&&isO(v.data)&&Array.isArray(v.data.days)&&v.data.days.length>0&&v.data.days.every(d=>isO(d)&&Array.isArray(d.exercises)&&d.exercises.every(x=>isO(x)&&Array.isArray(x.sets)))&&v.data.weeks>0;
// Что взять из копии. loc: Map ключ → {v,ts,del}. Свежие данные телефона не откатываем, пустые заполняем.
function planRestore(recs,loc){
  const put=[];let bad=0;const L=k=>{const r=loc.get(k);return r&&!r.del?r.v:null},inc=new Set(recs.filter(r=>r&&/^s\//.test(r.k)).map(r=>r.k)),S=[...loc.values()].filter(r=>!r.del&&r.k.startsWith('s/')),mine=S.filter(r=>!inc.has(r.k));
  for(const r of recs){
    if(!r||!/^[spm]\/[\w.-]+$/.test(r.k||'')||r.v==null||typeof r.ts!=='number'){bad++;continue}
    const k=r.k,l=loc.get(k),v=L(k);let n=null;
    if(k.startsWith('s/')){if(!okS(r.v)){bad++;continue}if(!v||r.ts>l.ts)n={...r.v,ex:r.v.ex.map(e=>({...e,sets:e.sets.map(s=>isO(s.p)?s:{...s,p:{}})})),end:r.v.end||r.v.start}}
    else if(k.startsWith('p/')){if(!okP(r.v)){bad++;continue}
      const q=r.v,pos={w:Math.min(q.data.weeks,Math.max(1,q.pos?.w||1)),d:Math.min(q.data.days.length-1,Math.max(0,q.pos?.d||0))},p={...q,pos,adj:oldAdj(q.adj)?migAdj(q.adj,q.data):q.adj||{}},
        fresh=v&&(v.cycle||1)===1&&v.pos?.w===1&&!v.pos?.d&&!Object.keys(v.adj||{}).length&&!mine.some(x=>x.v.pid===v.id);
      if(!v||fresh||r.ts>l.ts)n=p}
    else if(k==='m/active'){if(!okS(r.v)){bad++;continue}if(!v&&!(l&&l.del&&l.ts>r.ts)&&!L('s/'+r.v.id)&&!inc.has('s/'+r.v.id))n=r.v}
    else if(k==='m/measures'||k==='m/custom')n=mergeRec(k,[],v||[],r.v,!v||l.ts>r.ts);
    else if(k==='m/links')n={...r.v,...(v||{})};
    else if(k==='m/settings'){if(!v||!S.length)n={...(v||{}),...r.v,safe:v?.safe||r.v.safe}}
    else if(!v&&k!=='m/hidden')n=r.v;
    if(n&&!eqv(n,v))put.push([k,n])}
  return{put,bad};
}
const MEAS=[['kg','Вес','кг'],['waist','Талия','см'],['chest','Грудь','см'],['hips','Бёдра','см'],['armR','Бицепс правый','см'],['armL','Бицепс левый','см'],['legR','Бедро правое','см'],['legL','Бедро левое','см'],['fat','Жир','%'],['pulse','Пульс покоя','уд/мин']];
if(typeof module!=='undefined')module.exports={parseText,validate,planSets,makeSession,order,nextSet,progress,advance,report,csv,aiSpec,prs,planLine,labels,minutes,volume,EXAMPLE,kx,migAdj,adjOf,recalc,unprog,bakeX,carryAdj,planRestore,mergeRec};
