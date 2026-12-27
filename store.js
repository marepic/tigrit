// Хранение. Каждая запись: {k, v, ts, del}. В Claude ещё bt и bj: время и текст версии, которую последний раз видели и телефон, и аккаунт.
// Если с тех пор запись поменялась и тут, и на другом телефоне, правки объединяются (mergeRec в core.js).
// Сначала пишем на телефон (IndexedDB), в Claude ещё и в аккаунт.
// Ключи: s/<id> тренировка, p/<id> программа, m/<имя> всё остальное (active, settings, measures, custom, links).
const CL=!window.APP_WEB&&typeof window.claude?.use==='function';
const Store=(()=>{
  const mem=new Map();let idb=null,remote=null,onChange=()=>{},hook={};
  const st={local:'wait',remote:CL?'wait':'off'};
  const open=()=>new Promise((ok,no)=>{let r;try{r=indexedDB.open('podhod',1)}catch(e){return no(e)}r.onupgradeneeded=()=>r.result.createObjectStore('kv',{keyPath:'k'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);r.onblocked=()=>no(new Error('blocked'));setTimeout(()=>no(new Error('timeout')),4000)});
  const wr=rec=>{if(!idb)return;try{const t=idb.transaction('kv','readwrite');t.objectStore('kv').put(rec);t.onerror=t.onabort=()=>{st.local='err';onChange('state')}}catch(e){st.local='err';onChange('state')}};
  async function load(){
    try{idb=await open();const all=await new Promise((ok,no)=>{const r=idb.transaction('kv').objectStore('kv').getAll();r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});all.forEach(r=>mem.set(r.k,r));st.local='ok';idb.onversionchange=()=>idb.close();
      if(!CL)navigator.storage?.persist?.().catch(()=>{})}catch(e){idb=null;st.local='err'}
    if(CL)connect().catch(()=>{st.remote='err';onChange('state')});
  }
  /* --- аккаунт Claude: личный раздел базы, другим не виден --- */
  const ready={s:false,p:false,m:false},busy=new Map(),timers=new Map(),wait=new Set(),prev=new Map(),ME=Math.random().toString(36).slice(2);
  const put_=(k,r)=>{mem.set(k,r);wr(r)};
  async function connect(){
    const[db,user]=await Promise.all([claude.use('db'),claude.use('user')]);const uid=user&&await user.id();
    if(!db||!uid){st.remote='off';onChange('state');return}
    remote=k=>{const i=k.indexOf('/');return db.collection('data/users/'+uid+'/lists/'+k.slice(0,i)).doc(k.slice(i+1))};
    const slow=setTimeout(()=>{if(st.remote==='wait'){st.remote='err';onChange('state')}},12000);
    for(const kind of['s','p','m'])db.collection('data/users/'+uid+'/lists/'+kind).onSnapshot(q=>{
      const seen=new Set();let ch=new Set();
      for(const d of q.docs){const k=kind+'/'+d.id,b=d.data();if(!b||typeof b.ts!=='number')continue;seen.add(k);try{const x=take(k,b);if(x&1)ch.add(k);if(x&2)wait.add(k)}catch(e){console.warn('запись не прочитана',k)}}
      if(!q.metadata.fromCache&&!ready[kind]){ready[kind]=true;for(const k of mem.keys())if(k.startsWith(kind+'/')&&!seen.has(k))wait.add(k);
        if(ready.s&&ready.p&&ready.m){clearTimeout(slow);st.remote='ok';onChange('state')}}
      if(ready[kind])for(const k of[...wait])if(k.startsWith(kind+'/')){wait.delete(k);send(k)}
      if(ch.size)onChange(ch)},()=>{clearTimeout(slow);st.remote='err';onChange('state')});
  }
  // Запись пришла из аккаунта. Ответ: 1 — у нас поменялось, 2 — надо отправить своё.
  // bt и bj — версия, от которой пошли наши правки. Храним текстом: сами записи приложение меняет на месте.
  const val=j=>j==null?undefined:JSON.parse(j),mark=(k,b)=>({bt:b.ts,...(k[0]==='s'||b.del?{}:{bj:b.j})});
  function take(k,b){
    const m=mem.get(k),old=()=>{if(m&&m.bt!=null&&m.bt!==b.ts)prev.set(k,{ts:m.bt,j:m.bj})},theirs=()=>{old();put_(k,{k,v:b.del?null:JSON.parse(b.j),ts:b.ts,del:!!b.del,...mark(k,b)});return 1},
      seen=()=>{old();put_(k,{k,v:m.v,ts:m.ts,del:m.del,...mark(k,b)})};
    if(!m)return theirs();
    if(b.ts===m.ts){if(m.bt!==m.ts)seen();return 0}
    if(m.bt==null){if(b.ts>m.ts)return theirs();seen();return 2} // запись от прежней версии приложения
    if(b.ts<m.ts&&(b.o===ME||b.ts<=m.bt)){if(b.ts>m.bt)seen();return 2}
    if(m.bt!==m.ts)return join(k,m,b,val(m.bj),theirs);
    if(b.ts<m.ts)return 2;
    if(b.pt==null||b.pt>=m.ts)return theirs();
    const p=prev.get(k);return join(k,m,b,p&&p.ts===b.pt?val(p.j):undefined,theirs); // писали одновременно
  }
  function join(k,m,b,base,theirs){
    const v=b.del?null:JSON.parse(b.j),ours=(x,del)=>{put_(k,{k,v:x,ts:Math.max(m.ts,b.ts)+1,del,...mark(k,b)});return 3};
    if(b.del&&m.del)return theirs();
    if(k==='m/active'&&(b.del||m.del)){ // тренировку на одном телефоне закончили, а на другом продолжали
      const live=b.del?m.v:v;if(base&&live.id===base.id){hook.lost?.(live);return b.del?theirs():ours(null,true)}return b.del?ours(m.v,false):theirs()}
    if(b.del||m.del)return b.ts>m.ts?theirs():ours(m.v,m.del);
    const x=mergeRec(k,base,m.v,v,m.ts>b.ts);if(eqv(x,v))return theirs();const n=ours(x,false);hook.merged?.(k);return n;
  }
  function send(k,delay=0){
    if(!CL)return;if(!remote||!ready[k[0]]){wait.add(k);return}
    clearTimeout(timers.get(k));timers.set(k,setTimeout(async()=>{
      if(busy.get(k)){busy.set(k,2);return}busy.set(k,1);const r=mem.get(k);let again=0;
      try{const own={ts:r.ts,o:ME,...(r.bt!=null?{pt:r.bt}:{})};await remote(k).set(r.del?{...own,del:true}:{...own,j:JSON.stringify(r.v)});if(st.remote==='err'){st.remote='ok';onChange('state')}}
      catch(e){if(['unavailable','resource_exhausted'].includes(e.code))again=5000+Math.random()*4000;else{st.remote='err';onChange('state')}}
      const more=busy.get(k)===2;busy.delete(k);if(again)send(k,again);else if(more||mem.get(k).ts>r.ts)send(k,300)},delay));
  }
  const save=(k,rec)=>{const p=mem.get(k);if(CL){if(!p)rec.bt=0;else if(p.bt!=null){rec.bt=p.bt;if(p.bj!=null)rec.bj=p.bj}}mem.set(k,rec);wr(rec);send(k,k==='m/active'?700:0)};
  return{st,load,on:cb=>onChange=cb,hook,all:()=>mem,
    get:k=>{const r=mem.get(k);return r&&!r.del?r.v:null},
    put:(k,v)=>save(k,{k,v,ts:Math.max(Date.now(),(mem.get(k)?.ts||0)+1),del:false}),
    del:k=>{if(mem.has(k))save(k,{k,v:null,ts:Math.max(Date.now(),mem.get(k).ts+1),del:true})},
    list:p=>[...mem.values()].filter(r=>!r.del&&r.k.startsWith(p+'/')).map(r=>r.v),
    dump:()=>[...mem.values()].filter(r=>!r.del).map(({k,v,ts,del})=>({k,v,ts,del}))};
})();
