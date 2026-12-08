const sb=supabase.createClient('https://inkvfvfujwzsddycdgxy.supabase.co','sb_publishable_yC3vsSTyM2BZ65LdrpDokA_uDdeaPmj',{auth:{storage:window.sessionStorage}});
const TABLES=['clients','stock','flex','tx','pay','wb','staff','sal','bills','log'],META=['sizes','sz2','inv','biz','bizOwner','bizPhone','bizAddr','bizPtcl','bizEmail','logo','logoAR'];
const FILES={Dashboard:'dashboard',Stock:'stock','Bill Entry':'bill-entry','Weekly Bills':'weekly-bills',Clients:'clients',Reports:'reports','Salaries & Bills':'salaries',Settings:'settings'};
let snap={},queue=Promise.resolve(),pending=0,failed=false;
const meta=()=>Object.fromEntries(Object.keys(db).filter(k=>!TABLES.includes(k)&&!['users','secret','pw2'].includes(k)).map(k=>[k,db[k]]));
function fail(e){failed=true;alert('ERROR: Data database me save / load NAHI hua.\n\n'+(e.message||e)+'\n\nInternet check karein aur dobara entry karein.')}
function check(r){if(r.error)throw r.error;return r.data}
async function readAll(t){let out=[];for(let i=0;;i+=1000){const d=check(await sb.from(t).select('id,data').order('seq').range(i,i+999));out=out.concat(d);if(d.length<1000)return out}}
async function pull(){const next={clients:[],sizes:NEWSZ.slice(),sz2:1,inv:0,biz:'Flex & CTP House'};snap={};
 for(const t of TABLES){const rows=await readAll(t);next[t]=rows.map(r=>r.data);snap[t]=new Map(rows.map(r=>[r.id,JSON.stringify(r.data)]))}
 const s=await readAll('settings');if(s[0])Object.assign(next,s[0].data);db=next;snap.meta=JSON.stringify(meta())}
function save(){const jobs=[];
 for(const t of TABLES){const now=new Map((db[t]||[]).map(o=>{o.id=o.id||uid(t);return[o.id,JSON.stringify(o)]}));
  const ch=[...now].filter(([id,j])=>snap[t].get(id)!==j).map(([id,j])=>({id,data:JSON.parse(j),updated_at:new Date().toISOString()}));
  const del=t=='log'?[]:[...snap[t].keys()].filter(id=>!now.has(id));
  if(ch.length)jobs.push(async()=>check(await(t=='log'?sb.from(t).insert(ch):sb.from(t).upsert(ch))));
  for(let i=0;i<del.length;i+=100){const part=del.slice(i,i+100);jobs.push(async()=>{if(check(await sb.from(t).delete().in('id',part).select('id')).length<part.length)throw Error('Delete ki ijazat nahi ya record maujood nahi')})}
  snap[t]=now}
 const m=JSON.stringify(meta());if(m!==snap.meta){snap.meta=m;const data=JSON.parse(m);jobs.push(async()=>check(await sb.from('settings').upsert({id:'main',data})))}
 if(!jobs.length)return;pending++;
 queue=queue.then(async()=>{if(failed)return;for(const j of jobs)await j()}).catch(async e=>{fail(e);try{await pull();PAGES[cur]()}catch(x){}}).finally(()=>{if(!--pending)failed=false})}
const toast0=window.toast;
window.toast=(m,bad)=>{if(bad||!pending)return toast0(m,bad);const q=queue;toast0('Saving…');q.then(()=>{if(!failed)toast0(m)})};
window.onbeforeunload=()=>pending?true:undefined;
window.logAct=m=>{db.log.push({id:uid('l'),t:new Date().toISOString(),u:sess?sess.username:'-',m});save()};
window.ensureUsers=()=>{for(const t of TABLES)db[t]=db[t]||[]};
window.go=async p=>{if(p!==cur){await queue;sessionStorage.setItem('selC',selC||'');location.href=FILES[p]+'.html';return}show()};
function show(){$('#ttl').textContent=cur;side.classList.remove('open');$('#nav').innerHTML=Object.keys(PAGES).map(k=>`<a class="${k==cur?'on':''}" onclick="go('${k}')">${k}</a>`).join('');
 if(PROT.includes(cur)&&unlocked!==cur&&!(cur=='Settings'&&sess.role!='owner'))return lockPg();PAGES[cur]()}
async function secretOk(p){const r=await sb.rpc('verify_secret',{p});if(r.error)fail(r.error);return r.data===true}
window.authOk=async()=>{if(sess.role!='owner'||!await secretOk($('#ap').value)){$('#aerr').textContent='Wrong password / sirf owner';return}unlocked=cur;closeM();PAGES[cur]()};
window.pwOk=async()=>{if(!await secretOk($('#pw').value))return toast('Wrong password',1);const f=pwFn;pwFn=null;closeM();f&&f()};
PAGES.Settings=window.settings=()=>{const acct=`<div class="card" style="margin-top:12px"><h3>My account</h3><p class="mut">Signed in as <b>${esc(sess.username)}</b> (${sess.role})</p><button onclick="chPw()">Change my password</button></div>`;
 if(sess.role!='owner'){$('#pg').innerHTML='<h1>Settings</h1>'+acct;return}settingsData();
 $('#pg').insertAdjacentHTML('beforeend',acct+`<div class="card scroll" style="margin-top:12px"><h3>Activity log (latest 40)</h3><table>${db.log.slice(-40).reverse().map(l=>`<tr><td>${esc(l.t.slice(0,16))}</td><td>${esc(l.u)}</td><td>${esc(l.m)}</td></tr>`).join('')}</table></div>`)};
window.chPw=()=>modal('<h3>New password</h3><input type="password" id="np" autocomplete="new-password" placeholder="Kam az kam 8 characters"><button onclick="svPw()">Save password</button>');
window.svPw=async()=>{const password=$('#np').value;if(password.length<8)return toast('8+ characters likhein',1);const r=await sb.auth.updateUser({password});if(r.error)return alert('ERROR: '+r.error.message);closeM();toast('Password changed')};
window.logout=async()=>{await queue;await sb.auth.signOut();location.href='../index.html'};
async function boot(page){try{const{data:{session}}=await sb.auth.getSession();if(!session)return location.replace('../index.html');
  const p=check(await sb.from('profiles').select('*').eq('id',session.user.id).single());if(!p.active)throw Error('Account disabled');
  sess=p;cur=page;await pull();selC=sessionStorage.getItem('selC')||'';
  let n='Purple';try{n=localStorage.getItem('ctpflex_clr')||n}catch(e){}setClr(n);$('#clr').innerHTML=Object.keys(CLR).map(k=>`<option ${k==n?'selected':''}>${k}</option>`).join('');
  $('#who').textContent=p.name+' · '+p.role;show()}catch(e){fail(e)}}
