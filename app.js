
const STAGES=['New','Contacted','Qualified','Proposal','Negotiation','Won','Lost'];
const STAGE_LABEL={Proposal:'Proposal Sent'};
const PRIOS=['Low','Medium','High'];
const SERVICES=['Website Development','Website Design','IT Solutions','IT Consulting','Mobile App Development','CRM Solutions','Hosting','E-commerce Development','Web App Development','Website Solutions','Website Management','Digital Marketing','Other'];
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const TODAY=iso(new Date());
const inr=n=>'₹'+Number(n||0).toLocaleString('en-IN');
let base=[],ov={},view='dash',F={q:'',status:'',svc:'',area:'',email:false,sort:'recent',page:0},db=null,sel=null;
const toast=m=>{const t=$('#st');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),2200)};

/* ---------- data ---------- */
function L(b){const o=ov[b.id]||{};const m=Object.assign({status:'New',priority:'Medium',owner:'',value:0,next:'',notes:[]},b,o);m.service=o.service||(b.enq[b.enq.length-1]||{}).s||'Other';m.last=b.enq.length?b.enq.map(e=>e.d).sort().pop():(o.created||'');return m}
let cache=[];function rebuild(){cache=base.map(L)}
function save(id){
  const o=ov[id];
  if(db){db.doc('leads/'+id).set(o).catch(()=>toast('Save failed'))}
  try{localStorage.setItem('gsm_ov',JSON.stringify(ov))}catch(e){}
}
function upd(id,patch,silent){ov[id]=Object.assign({},ov[id]||{},patch);const i=cache.findIndex(x=>x.id===id);const b=base.find(x=>x.id===id);if(i>=0&&b)cache[i]=L(b);save(id);if(!silent)render()}
function addNote(id,text,type){const cur=(ov[id]&&ov[id].notes)||[];upd(id,{notes:[{t:new Date().toISOString(),text,type:type||'note'}].concat(cur)},true)}

/* ---------- nav ---------- */
function dueCount(){return cache.filter(x=>x.next&&x.next<=TODAY&&x.status!=='Won'&&x.status!=='Lost').length}
function nav(){const tabs=[['dash','Dashboard'],['leads','Leads'],['pipe','Pipeline'],['fu','Follow-ups']];
 $('#nav').innerHTML=tabs.map(([k,l])=>`<button data-v="${k}" class="${view===k?'on':''}">${l}${k==='fu'&&dueCount()?`<span class="b">${dueCount()}</span>`:''}</button>`).join('');
 $('#nav').onclick=e=>{const b=e.target.closest('button');if(b){view=b.dataset.v;render()}}}
function render(){nav();const m=$('#main');({dash,leads,pipe,fu})[view](m);if(sel&&$('#ovD').classList.contains('on'))drawer(sel,true)}

/* ---------- dashboard ---------- */
function bars(rows,max){const mx=max||Math.max(1,...rows.map(r=>r[1]));return rows.map(([l,v])=>`<div class="bar"><span class="lb" title="${esc(l)}">${esc(l)}</span><span class="tr"><b style="width:${v/mx*100}%"></b></span><span class="v">${v}</span></div>`).join('')}
function count(arr,f){const m={};arr.forEach(x=>{const k=f(x);if(k)m[k]=(m[k]||0)+1});return Object.entries(m).sort((a,b)=>b[1]-a[1])}
function dash(m){
 const hero=`<section class="hero"><span class="chip"><i></i>LEAD COMMAND CENTER</span><h1>Leads That Move <span class="gr">Your Business Forward</span></h1><p>Every enquiry from the directory feed — tracked from first call to closed deal.</p></section>`;
 const A=cache,won=A.filter(x=>x.status==='Won'),open=A.filter(x=>!['Won','Lost'].includes(x.status)&&x.value>0);
 const act=A.filter(x=>!['New','Won','Lost'].includes(x.status)).length;
 const conv=A.length?(won.length/A.length*100).toFixed(1):0;
 const months={};base.forEach(b=>b.enq.forEach(e=>{const k=e.d.slice(0,7);months[k]=(months[k]||0)+1}));
 const mk=Object.keys(months).sort(),mmax=Math.max(1,...mk.map(k=>months[k]));
 const mn=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
 m.innerHTML=hero+`<div class="grid kpis">
 <div class="card kpi"><div class="l">Total leads</div><div class="n">${A.length}</div><div class="s">${base.reduce((a,b)=>a+b.enq.length,0)} enquiries received</div></div>
 <div class="card kpi"><div class="l">Not yet contacted</div><div class="n">${A.filter(x=>x.status==='New').length}</div><div class="s">status: New</div></div>
 <div class="card kpi"><div class="l">In progress</div><div class="n">${act}</div><div class="s">contacted → negotiation</div></div>
 <div class="card kpi"><div class="l">Open pipeline</div><div class="n">${inr(open.reduce((a,x)=>a+Number(x.value),0))}</div><div class="s">${open.length} deals with value</div></div>
 <div class="card kpi"><div class="l">Won</div><div class="n">${won.length}</div><div class="s">${inr(won.reduce((a,x)=>a+Number(x.value),0))} · ${conv}% conv.</div></div>
 <div class="card kpi"><div class="l">Follow-ups due</div><div class="n" style="color:${dueCount()?'var(--bad)':'inherit'}">${dueCount()}</div><div class="s">today or overdue</div></div></div>
 <div class="grid two">
 <div class="card"><h3>Enquiries per month</h3><div class="cols">${mk.map(k=>`<div title="${months[k]}"><span>${months[k]}</span><b style="height:${months[k]/mmax*130}px"></b><span>${mn[+k.slice(5)-1]}</span></div>`).join('')}</div></div>
 <div class="card"><h3>Pipeline by stage</h3>${bars(STAGES.map(s=>[STAGE_LABEL[s]||s,A.filter(x=>x.status===s).length]))}</div>
 <div class="card"><h3>Enquiries by service</h3>${bars(count(base.flatMap(b=>b.enq),e=>e.s).slice(0,10))}</div>
 <div class="card"><h3>Top areas</h3>${bars(count(A,x=>x.area).slice(0,10))}</div></div>`}

/* ---------- leads ---------- */
function filtered(){let r=cache.filter(x=>{
  if(F.status&&x.status!==F.status)return false;if(F.svc&&x.service!==F.svc)return false;if(F.area&&x.area!==F.area)return false;if(F.email&&!x.email)return false;
  if(F.q){const q=F.q.toLowerCase();if(!(x.name+' '+x.mobile+' '+x.email+' '+x.company+' '+x.area+' '+x.service).toLowerCase().includes(q))return false}return true});
 const s={recent:(a,b)=>b.last.localeCompare(a.last),old:(a,b)=>a.last.localeCompare(b.last),name:(a,b)=>(a.name||'~').localeCompare(b.name||'~'),fu:(a,b)=>(a.next||'9').localeCompare(b.next||'9'),enq:(a,b)=>b.enq.length-a.enq.length}[F.sort];return r.sort(s)}
const PS=50;
function leads(m){
 const areas=count(cache,x=>x.area).slice(0,40).map(a=>a[0]);const rows=filtered();const pages=Math.max(1,Math.ceil(rows.length/PS));if(F.page>=pages)F.page=0;
 m.innerHTML=`<div class="filters"><input type="search" id="q" placeholder="Search name, phone, email, area…" value="${esc(F.q)}">
 <select id="fs"><option value="">All stages</option>${STAGES.map(s=>`<option ${F.status===s?'selected':''} value="${s}">${STAGE_LABEL[s]||s}</option>`).join('')}</select>
 <select id="fv"><option value="">All services</option>${SERVICES.filter(s=>cache.some(x=>x.service===s)).map(s=>`<option ${F.svc===s?'selected':''}>${s}</option>`).join('')}</select>
 <select id="fa"><option value="">All areas</option>${areas.map(s=>`<option ${F.area===s?'selected':''}>${esc(s)}</option>`).join('')}</select>
 <label><input type="checkbox" id="fe" ${F.email?'checked':''}> Has email</label>
 <select id="so"><option value="recent">Newest enquiry</option><option value="old" ${F.sort==='old'?'selected':''}>Oldest enquiry</option><option value="name" ${F.sort==='name'?'selected':''}>Name A–Z</option><option value="fu" ${F.sort==='fu'?'selected':''}>Next follow-up</option><option value="enq" ${F.sort==='enq'?'selected':''}>Most enquiries</option></select>
 <span class="sub">${rows.length} leads</span></div>
 <div class="tw"><table><thead><tr><th>Lead</th><th>Service</th><th>Area</th><th>Last enquiry</th><th>Stage</th><th>Priority</th><th>Next follow-up</th><th>Owner</th></tr></thead><tbody>
 ${rows.slice(F.page*PS,F.page*PS+PS).map(x=>`<tr data-id="${x.id}"><td><b>${esc(x.name||'Unnamed')}</b>${x.enq.length>1?`<span class="tag">${x.enq.length}×</span>`:''}<div class="sub">${esc(x.mobile)}${x.email?' · '+esc(x.email):''}</div></td><td>${esc(x.service)}</td><td>${esc(x.area||'—')}</td><td>${esc(x.last)}</td><td><span class="pill s-${x.status}">${STAGE_LABEL[x.status]||x.status}</span></td><td>${x.priority}</td><td style="color:${x.next&&x.next<=TODAY&&!['Won','Lost'].includes(x.status)?'var(--bad)':'inherit'}">${esc(x.next||'—')}</td><td>${esc(x.owner||'—')}</td></tr>`).join('')||'<tr><td colspan="8" class="empty">No leads match.</td></tr>'}
 </tbody></table></div>
 <div class="pg"><button class="btn sm" id="pp" ${F.page?'':'disabled'}>‹ Prev</button> Page ${F.page+1} / ${pages} <button class="btn sm" id="pn" ${F.page+1>=pages?'disabled':''}>Next ›</button></div>`;
 const rr=()=>{F.page=0;const p=m.querySelector('#q'),pos=p.selectionStart;render()};
 let t;$('#q').oninput=e=>{F.q=e.target.value;clearTimeout(t);t=setTimeout(()=>{F.page=0;render();const q=$('#q');q.focus();q.setSelectionRange(F.q.length,F.q.length)},250)};
 $('#fs').onchange=e=>{F.status=e.target.value;rr()};$('#fv').onchange=e=>{F.svc=e.target.value;rr()};$('#fa').onchange=e=>{F.area=e.target.value;rr()};$('#fe').onchange=e=>{F.email=e.target.checked;rr()};$('#so').onchange=e=>{F.sort=e.target.value;rr()};
 $('#pp').onclick=()=>{F.page--;render()};$('#pn').onclick=()=>{F.page++;render()};
 m.querySelector('tbody').onclick=e=>{const r=e.target.closest('tr');if(r&&r.dataset.id)drawer(r.dataset.id)}}

/* ---------- pipeline ---------- */
const CAP=40;
function pipe(m){
 m.innerHTML=`<p class="sub" style="margin-top:0">Drag a card to another column to change its stage. Click a card to open it. Columns show the ${CAP} most recent leads; use the Leads tab for the rest.</p><div class="board">${STAGES.map(s=>{const a=cache.filter(x=>x.status===s).sort((p,q)=>q.last.localeCompare(p.last));
  return `<div class="col" data-s="${s}"><h4><span>${STAGE_LABEL[s]||s}</span><span class="sub">${a.length}${s!=='New'&&a.length?' · '+inr(a.reduce((t,x)=>t+Number(x.value||0),0)):''}</span></h4>${a.slice(0,CAP).map(x=>`<div class="kc" draggable="true" data-id="${x.id}"><b>${esc(x.name||x.mobile)}</b><div class="sub">${esc(x.service)}${x.area?' · '+esc(x.area):''}</div>${x.value?`<div>${inr(x.value)}</div>`:''}${x.next?`<div class="sub" style="color:${x.next<=TODAY?'var(--bad)':'var(--mut)'}">⏰ ${x.next}</div>`:''}</div>`).join('')}${a.length>CAP?`<div class="more">+${a.length-CAP} more</div>`:''}</div>`}).join('')}</div>`;
 let drag=null;
 m.querySelectorAll('.kc').forEach(c=>{c.ondragstart=e=>{drag=c.dataset.id;e.dataTransfer.setData('text/plain',drag)};c.onclick=()=>drawer(c.dataset.id)});
 m.querySelectorAll('.col').forEach(c=>{c.ondragover=e=>{e.preventDefault();c.classList.add('over')};c.ondragleave=()=>c.classList.remove('over');
  c.ondrop=e=>{e.preventDefault();c.classList.remove('over');const id=drag||e.dataTransfer.getData('text/plain');const x=cache.find(l=>l.id===id);if(x&&x.status!==c.dataset.s){setStatus(id,c.dataset.s)}drag=null}})}
function setStatus(id,s){addNote(id,'Stage changed to '+(STAGE_LABEL[s]||s),'stage');upd(id,{status:s});toast('Moved to '+(STAGE_LABEL[s]||s))}

/* ---------- follow-ups ---------- */
function fu(m){
 const a=cache.filter(x=>x.next&&!['Won','Lost'].includes(x.status)).sort((p,q)=>p.next.localeCompare(q.next));
 const wk=iso(new Date(Date.now()+7*864e5));
 const g=[['Overdue',a.filter(x=>x.next<TODAY)],['Today',a.filter(x=>x.next===TODAY)],['Next 7 days',a.filter(x=>x.next>TODAY&&x.next<=wk)],['Later',a.filter(x=>x.next>wk)]];
 m.innerHTML=a.length?g.filter(x=>x[1].length).map(([t,r])=>`<div class="card" style="margin-bottom:14px"><h3>${t} (${r.length})</h3>${r.map(x=>`<div class="fu"><div class="m" data-id="${x.id}"><b>${esc(x.name||x.mobile)}</b> <span class="sub">${esc(x.service)} · ${esc(x.mobile)}</span><div class="sub">Due ${x.next}${x.notes[0]?' — '+esc(x.notes[0].text.slice(0,80)):''}</div></div><button class="btn sm" data-done="${x.id}">Mark done</button><button class="btn sm" data-snz="${x.id}">+1 day</button></div>`).join('')}</div>`).join('')
 :`<div class="card empty">No follow-ups scheduled. Open a lead and set a “Next follow-up” date.</div>`;
 m.onclick=e=>{const d=e.target.closest('[data-done]'),s=e.target.closest('[data-snz]'),r=e.target.closest('.m');
  if(d){addNote(d.dataset.done,'Follow-up completed','follow-up');upd(d.dataset.done,{next:''});toast('Done')}
  else if(s){const x=cache.find(l=>l.id===s.dataset.snz);const dt=new Date(Math.max(Date.parse(x.next),Date.parse(TODAY))+864e5);upd(x.id,{next:iso(dt)})}
  else if(r)drawer(r.dataset.id)}}

/* ---------- drawer ---------- */
function opts(arr,v,lab){return arr.map(o=>`<option value="${esc(o)}" ${o===v?'selected':''}>${esc((lab&&lab[o])||o)}</option>`).join('')}
function drawer(id,keep){
 sel=id;const x=cache.find(l=>l.id===id);if(!x)return;const b=base.find(l=>l.id===id);
 const wa='https://wa.me/91'+x.mobile.replace(/\D/g,'').slice(-10);
 if(keep&&document.activeElement&&$('#dr').contains(document.activeElement))return;
 $('#dr').innerHTML=`<div style="display:flex;justify-content:space-between;align-items:start"><div><h2 style="margin:0">${esc(x.name||'Unnamed lead')}</h2><div class="sub">${esc(x.id)} · ${esc(x.mobile)} · <a href="${wa}" target="_blank" rel="noopener">WhatsApp</a>${x.email?' · '+esc(x.email):''}</div></div><button class="btn sm" id="dx">✕</button></div>
 <div class="f" style="margin:14px 0">
 <label>Stage<select data-k="status">${opts(STAGES,x.status,STAGE_LABEL)}</select></label>
 <label>Priority<select data-k="priority">${opts(PRIOS,x.priority)}</select></label>
 <label>Service interest<select data-k="service">${opts(SERVICES.includes(x.service)?SERVICES:SERVICES.concat(x.service),x.service)}</select></label>
 <label>Deal value (₹)<input type="number" min="0" data-k="value" value="${x.value||''}"></label>
 <label>Next follow-up<input type="date" data-k="next" value="${esc(x.next)}"></label>
 <label>Owner<input data-k="owner" list="team" value="${esc(x.owner)}" placeholder="Assigned to"></label>
 <label>Name<input data-k="name" value="${esc(x.name)}"></label>
 <label>Company<input data-k="company" value="${esc(x.company)}"></label>
 <label>Email<input data-k="email" value="${esc(x.email)}"></label>
 <label>Area<input data-k="area" value="${esc(x.area)}"></label></div>
 <datalist id="team">${[...new Set(cache.map(l=>l.owner).filter(Boolean))].map(o=>`<option value="${esc(o)}">`).join('')}</datalist>
 <h3>Add note / call log</h3><textarea id="nt" rows="3" style="width:100%" placeholder="What was discussed?"></textarea>
 <div style="margin:6px 0 14px;display:flex;gap:6px"><button class="btn p sm" id="na">Add note</button><button class="btn sm" id="nc">Log call</button></div>
 ${x.notes.map(n=>`<div class="note"><div class="sub">${new Date(n.t).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'})} · ${esc(n.type)}</div>${esc(n.text)}</div>`).join('')}
 <h3 style="margin-top:16px">Enquiry history (${x.enq.length})</h3>${x.enq.map(e=>`<div class="hist">${e.d} ${e.t} — ${esc(e.s)}</div>`).join('')||'<div class="hist">Added manually</div>'}
 ${x.custom?`<div style="margin-top:16px"><button class="btn sm" id="del" style="color:var(--bad)">Delete lead</button></div>`:''}`;
 $('#ovD').classList.add('on');
 $('#dx').onclick=closeD;
 $('#dr').querySelectorAll('[data-k]').forEach(el=>el.onchange=()=>{const k=el.dataset.k;let v=el.value;if(k==='value')v=Number(v)||0;
   if(k==='status'){setStatus(id,v);return}upd(id,{[k]:v},k!=='next'&&k!=='priority');if(['next','priority'].includes(k))drawer(id)});
 const add=t=>{const v=$('#nt').value.trim();if(!v)return;addNote(id,v,t);if(t==='call'&&x.status==='New')upd(id,{status:'Contacted'},true);render();drawer(id)};
 $('#na').onclick=()=>add('note');$('#nc').onclick=()=>add('call');
 const d=$('#del');if(d)d.onclick=()=>{if(!d.dataset.c){d.dataset.c=1;d.textContent='Click again to confirm';return}
   base=base.filter(l=>l.id!==id);delete ov[id];if(db)db.doc('leads/'+id).delete();try{localStorage.setItem('gsm_ov',JSON.stringify(ov))}catch(e){}rebuild();closeD();render()}}
function closeD(){$('#ovD').classList.remove('on');sel=null;render()}
$('#ovD').onclick=e=>{if(e.target.id==='ovD')closeD()};$('#ovM').onclick=e=>{if(e.target.id==='ovM')$('#ovM').classList.remove('on')};
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if($('#ovM').classList.contains('on'))$('#ovM').classList.remove('on');else if($('#ovD').classList.contains('on'))closeD()}});

/* ---------- add / import / export ---------- */
function modal(h){$('#md').innerHTML=h;$('#ovM').classList.add('on')}
function newId(){let n=base.length+1,id;do{id='L'+String(n++).padStart(4,'0')}while(base.some(b=>b.id===id));return id}
function addLead(d){const id=newId();const b={id,name:d.name||'',mobile:d.mobile,email:(d.email||'').toLowerCase(),company:d.company||'',area:d.area||'',pin:'',enq:[],custom:true};base.push(b);ov[id]={custom:true,created:TODAY,name:b.name,mobile:b.mobile,email:b.email,company:b.company,area:b.area,service:d.service||'Other',status:'New',notes:[{t:new Date().toISOString(),text:'Lead added manually'+(d.source?' — source: '+d.source:''),type:'note'}]};
 b.enq=[];save(id);rebuild();return id}
$('#bAdd').onclick=()=>{modal(`<h2 style="margin-top:0">Add lead</h2><div class="f"><label>Name<input id="a1"></label><label>Mobile *<input id="a2" inputmode="numeric"></label><label>Email<input id="a3"></label><label>Company<input id="a4"></label><label>Area<input id="a5"></label><label>Service<select id="a6">${opts(SERVICES,'Website Development')}</select></label><label class="w">Source<input id="a7" placeholder="Referral, website, LinkedIn…"></label></div><div style="margin-top:14px;display:flex;gap:8px;justify-content:flex-end"><button class="btn" id="ac">Cancel</button><button class="btn p" id="as">Save lead</button></div><div id="ae" class="sub" style="color:var(--bad)"></div>`);
 $('#ac').onclick=()=>$('#ovM').classList.remove('on');
 $('#as').onclick=()=>{const m=$('#a2').value.replace(/\D/g,'').slice(-10);if(m.length!==10){$('#ae').textContent='Enter a valid 10-digit mobile number.';return}
  if(base.some(b=>b.mobile===m)){$('#ae').textContent='A lead with this mobile already exists.';return}
  const id=addLead({name:$('#a1').value.trim(),mobile:m,email:$('#a3').value.trim(),company:$('#a4').value.trim(),area:$('#a5').value.trim(),service:$('#a6').value,source:$('#a7').value.trim()});$('#ovM').classList.remove('on');view='leads';F={q:'',status:'',svc:'',area:'',email:false,sort:'recent',page:0};render();drawer(id);toast('Lead added')}};
$('#bImp').onclick=()=>{modal(`<h2 style="margin-top:0">Import leads from CSV</h2><p class="sub">Choose a CSV with a header row. Recognised columns: name, mobile, email, company, area, service. Existing mobile numbers are skipped.</p><input type="file" id="fi" accept=".csv,.tsv,.txt"><div id="ir" class="sub" style="margin-top:10px"></div>`);
 $('#fi').onchange=async e=>{const f=e.target.files[0];if(!f)return;const t=await f.text();const sep=t.split('\n')[0].includes('\t')?'\t':',';const rows=parseCSV(t,sep);const h=rows.shift().map(s=>s.trim().toLowerCase());
  const ix=k=>h.findIndex(c=>k.some(w=>c.includes(w)));const c={name:ix(['name','caller']),mobile:ix(['mobile','phone']),email:ix(['email']),company:ix(['company']),area:ix(['area']),service:ix(['service','category'])};
  if(c.mobile<0){$('#ir').textContent='No mobile/phone column found.';return}let n=0,s=0;
  rows.forEach(r=>{const m=(r[c.mobile]||'').replace(/\D/g,'').slice(-10);if(m.length!==10||base.some(b=>b.mobile===m)){s++;return}
   const g=i=>i>=0?(r[i]||'').trim():'';addLead({name:g(c.name),mobile:m,email:g(c.email),company:g(c.company),area:g(c.area),service:SERVICES.includes(g(c.service))?g(c.service):'Other',source:'CSV import'});n++});
  $('#ir').textContent=`Imported ${n} leads, skipped ${s}.`;render()}};
function parseCSV(t,sep){const out=[];let r=[],f='',q=false;for(let i=0;i<t.length;i++){const ch=t[i];if(q){if(ch==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=ch}else if(ch==='"')q=true;else if(ch===sep){r.push(f);f=''}else if(ch==='\n'){r.push(f.replace(/\r$/,''));out.push(r);r=[];f=''}else f+=ch}if(f||r.length){r.push(f);out.push(r)}return out.filter(r=>r.some(x=>x.trim()))}
$('#bExp').onclick=async()=>{
 const q=s=>'"'+String(s==null?'':s).replace(/"/g,'""')+'"';
 const rows=[['ID','Name','Mobile','Email','Company','Area','Service','Stage','Priority','Owner','Deal value','Next follow-up','Last enquiry','Enquiries','Latest note']].concat(filtered().map(x=>[x.id,x.name,x.mobile,x.email,x.company,x.area,x.service,x.status,x.priority,x.owner,x.value,x.next,x.last,x.enq.length,(x.notes[0]||{}).text||'']));
 const csv=rows.map(r=>r.map(q).join(',')).join('\n');
 try{if(typeof claude!=='undefined'){const d=await claude.use('downloads');if(d){await d.save({filename:'gearshift-leads-'+TODAY+'.csv',data:new Blob([csv],{type:'text/csv'})});toast('Exported '+(rows.length-1)+' leads');return}}else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='gearshift-leads-'+TODAY+'.csv';a.click();toast('Exported '+(rows.length-1)+' leads');return}}catch(e){}
 modal(`<h2 style="margin-top:0">Export (${rows.length-1} leads)</h2><p class="sub">Downloads aren't available here — copy the CSV below.</p><textarea id="ex" rows="10" style="width:100%" readonly></textarea><div style="margin-top:10px;text-align:right"><button class="btn p" id="cp">Copy</button></div>`);
 $('#ex').value=csv;$('#cp').onclick=()=>{$('#ex').select();try{navigator.clipboard.writeText(csv).then(()=>toast('Copied'))}catch(e){document.execCommand&&document.execCommand('copy')}}};

/* ---------- boot ---------- */
async function boot(){
 base=window.LEADS||[];
 try{ov=JSON.parse(localStorage.getItem('gsm_ov')||'{}')}catch(e){ov={}}
 const addCustom=()=>Object.keys(ov).forEach(id=>{const o=ov[id];if(o&&o.custom&&!base.some(b=>b.id===id))base.push({id,name:o.name||'',mobile:o.mobile||'',email:o.email||'',company:o.company||'',area:o.area||'',pin:'',enq:[],custom:true})});
 rebuild();render();
 try{db=typeof claude!=='undefined'?await claude.use('db'):null}catch(e){db=null}
 if(db){let t=setTimeout(()=>{},10000);
  db.collection('leads').onSnapshot(s=>{clearTimeout(t);const m={};s.docs.forEach(d=>{m[d.id]=d.data()});
   if(!s.metadata||!s.metadata.fromCache||Object.keys(m).length){ov=Object.assign({},ov,m)}
   addCustom();rebuild();if(!document.activeElement||!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)||view==='dash')render()},()=>{})}
 else{addCustom();rebuild();render()}
}

/* ---------- login ---------- */
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function unlock(user,pass){
 const e=window.LEADS_ENC;const km=await crypto.subtle.importKey('raw',new TextEncoder().encode(user+':'+pass),'PBKDF2',false,['deriveKey']);
 const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:b64(e.s),iterations:200000,hash:'SHA-256'},km,{name:'AES-GCM',length:256},false,['decrypt']);
 const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64(e.i)},key,b64(e.c));
 window.LEADS=JSON.parse(new TextDecoder().decode(pt));
}
async function tryLogin(u,p,remember){
 await unlock(u.trim().toLowerCase(),p);
 if(remember){try{sessionStorage.setItem('gsm_sess',JSON.stringify([u.trim().toLowerCase(),p]))}catch(e){}}
 $('#login').style.display='none';$('#app').style.display='block';boot();
}
$('#lf').onsubmit=async e=>{e.preventDefault();const b=$('#lb');b.disabled=true;b.textContent='Signing in…';$('#le').textContent='';
 try{await tryLogin($('#lu').value,$('#lp').value,true)}catch(x){$('#le').textContent='Incorrect username or password.';b.disabled=false;b.textContent='Sign in'}};
$('#bOut').onclick=()=>{try{sessionStorage.removeItem('gsm_sess')}catch(e){}location.reload()};
(async()=>{try{const s=JSON.parse(sessionStorage.getItem('gsm_sess')||'null');if(s)await tryLogin(s[0],s[1],false)}catch(e){}})();
