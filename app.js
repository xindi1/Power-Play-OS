const STORAGE_KEY = 'power_play_os_v2_opportunities';
const THEME_KEY = 'power_play_os_theme';

const sections = {
  problem: { label:'Problem', signal:'What hurts', icon:'!', color:'#fee2e2', prompts:['What is happening?','Why does it hurt?','What breaks?','Root cause','Customer pain'] },
  audience: { label:'Audience', signal:'Who cares', icon:'◌', color:'#ffedd5', prompts:['Founder','Executive','Operator','Coach','Knowledge worker'] },
  evidence: { label:'Evidence', signal:'Proof', icon:'★', color:'#ede9fe', prompts:['Observed behavior','Customer quote','Personal evidence','Existing spend','Repeated complaint'] },
  opportunity: { label:'Opportunity', signal:'Why it matters', icon:'◆', color:'#dcfce7', prompts:['Commercial angle','Market gap','Existing spend','Why now','Strategic value'] },
  action: { label:'Action', signal:'Next move', icon:'↗', color:'#dbeafe', prompts:['Interview users','Research spend','Map competitors','Build prototype','Create brief'] }
};

let opportunities = load();
let activeDate = todayKey();
let activeId = opportunities[0]?.id || null;

function seed(){
  if(opportunities.length) return;
  opportunities = [
    makeOpp('Insight-to-Action Gap', 'Active'),
    makeOpp('Executive Overload', 'Research'),
    makeOpp('Knowledge Fragmentation', 'Research')
  ];
  opportunities[0].entries.push(
    makeEntry('problem','Valuable observations, ideas, and insights are generated but rarely converted into consistent decisions or action.'),
    makeEntry('audience','Founders, executives, knowledge workers, coaches, and high-agency individuals.'),
    makeEntry('evidence','I repeatedly built tools because existing systems were not converting my observations into action.'),
    makeEntry('opportunity','Existing tools capture information, but the gap appears to be conversion into decisions, momentum, and usable briefs.'),
    makeEntry('action','Collect more evidence from founders, executives, and operators before building a solution.')
  );
  persist();
  activeId = opportunities[0].id;
}

function makeOpp(name,status='Emerging'){ return {id:uid(), name, status, createdAt:new Date().toISOString(), entries:[]}; }
function makeEntry(section,text){ return {id:uid(), section, text, date:activeDate, createdAt:new Date().toISOString()}; }
function uid(){ return (crypto && crypto.randomUUID) ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(16).slice(2)}`; }
function todayKey(d=new Date()){ return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
function parseKey(key){ return new Date(`${key}T12:00:00`); }
function shiftDate(key, delta){ const d=parseKey(key); d.setDate(d.getDate()+delta); return todayKey(d); }
function dateLabel(key){ if(key===todayKey()) return 'Today'; return parseKey(key).toLocaleDateString([], {weekday:'short', month:'short', day:'numeric'}); }
function fullDateLabel(key){ return parseKey(key).toLocaleDateString([], {weekday:'short', month:'short', day:'numeric', year:'numeric'}); }
function timeText(iso){ return new Date(iso).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit', hour12:false}); }
function greetingText(){ const h=new Date().getHours(); if(h<12) return 'Good morning, Rob.'; if(h<17) return 'Good afternoon, Rob.'; return 'Good evening, Rob.'; }
function load(){ try{return JSON.parse(localStorage.getItem(STORAGE_KEY))||[]}catch{return[]} }
function persist(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(opportunities)); }
function activeOpp(){ return opportunities.find(o=>o.id===activeId) || opportunities[0]; }
function entriesFor(section,key=activeDate,opp=activeOpp()){ return (opp?.entries||[]).filter(e=>e.date===key && (!section || e.section===section)); }
function allEntries(section,opp=activeOpp()){ return (opp?.entries||[]).filter(e=>!section || e.section===section); }
function esc(s=''){ return String(s).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c])); }
function setText(id,val){ const el=document.getElementById(id); if(el) el.textContent=val; }

function init(){
  seed();
  const saved=localStorage.getItem(THEME_KEY); if(saved==='dark') document.documentElement.classList.add('dark');
  document.querySelectorAll('.nav-btn').forEach(b=>b.addEventListener('click',()=>switchView(b.dataset.view)));
  document.querySelectorAll('.quick-form').forEach(f=>f.addEventListener('submit',handleSubmit));
  document.getElementById('themeBtn')?.addEventListener('click',toggleTheme);
  document.getElementById('newOppBtn')?.addEventListener('click',newOpportunity);
  document.getElementById('exportBtn')?.addEventListener('click',exportData);
  document.getElementById('importFile')?.addEventListener('change',importData);
  document.getElementById('clearBtn')?.addEventListener('click',clearAll);
  document.getElementById('briefBtn')?.addEventListener('click',exportBrief);
  document.querySelectorAll('.date-pill').forEach(p=>{const [prev,next]=p.querySelectorAll('button');prev?.addEventListener('click',()=>changeDate(-1));next?.addEventListener('click',()=>changeDate(1));});
  document.querySelectorAll('.type-option').forEach(b=>b.addEventListener('click',()=>selectCaptureType(b.dataset.type)));
  renderChips(); render();
}
function switchView(id){ document.querySelectorAll('.view').forEach(v=>v.classList.remove('active')); document.getElementById(id)?.classList.add('active'); document.querySelectorAll('.nav-btn').forEach(b=>b.classList.toggle('active',b.dataset.view===id)); window.scrollTo({top:0,behavior:'smooth'}); }
function changeDate(delta){ activeDate=shiftDate(activeDate,delta); render(); }
function selectOpp(id){ activeId=id; render(); switchView('opportunity'); }
function selectCaptureType(type){ document.querySelectorAll('.type-option').forEach(b=>b.classList.toggle('active',b.dataset.type===type)); const h=document.getElementById('captureType'); if(h) h.value=type; }

function newOpportunity(){
  const name=prompt('Opportunity name');
  if(!name || !name.trim()) return;
  const opp=makeOpp(name.trim());
  opportunities.unshift(opp); activeId=opp.id; persist(); render(); switchView('opportunity');
}
function handleSubmit(e){
  e.preventDefault();
  const form=e.currentTarget;
  const opp=activeOpp(); if(!opp) return;
  const section=form.dataset.section === 'capture' ? form.querySelector('input[name="section"]')?.value : form.dataset.section;
  const ta=form.querySelector('textarea');
  const text=ta?.value.trim();
  if(!section || !sections[section]) return;
  if(!text){ ta.focus(); return; }
  opp.entries.unshift(makeEntry(section,text));
  persist(); form.reset(); if(form.dataset.section==='capture') selectCaptureType(section); render();
}
function sectionScore(section,opp=activeOpp()){ return Math.min(100, allEntries(section,opp).length*20); }
function evidenceCount(opp=activeOpp()){ return allEntries('evidence',opp).length; }
function strength(opp){
  const ev=evidenceCount(opp);
  const filled=Object.keys(sections).filter(s=>allEntries(s,opp).length>0).length;
  if(ev>=12 && filled>=5) return 'Power Play';
  if(ev>=7 && filled>=4) return 'Compelling';
  if(ev>=3 && filled>=3) return 'Validated';
  return 'Emerging';
}

function render(){ renderDates(); renderDashboard(); renderOpportunity(); renderSectionViews(); renderMetrics(); }
function renderDates(){ setText('todayDate',fullDateLabel(activeDate)); document.querySelectorAll('.date-pill span').forEach(s=>s.textContent=dateLabel(activeDate)); }
function renderDashboard(){
  setText('greeting',greetingText());
  const wrap=document.getElementById('oppCards');
  if(wrap) wrap.innerHTML=opportunities.map(o=>{
    const st=strength(o), ev=evidenceCount(o), total=o.entries.length;
    return `<article class="summary-row opp-row" onclick="selectOpp('${o.id}')"><div class="summary-icon" style="background:#ede9fe">♟</div><div><div class="summary-title">${esc(o.name)}</div><div class="summary-meta">${st} · Evidence ${ev} · ${total} total</div></div><div class="summary-score">${ev}<div class="small muted">proof</div></div><div class="chev">›</div></article>`;
  }).join('');
  const all=opportunities.flatMap(o=>o.entries.map(e=>({...e,oppName:o.name}))).filter(e=>e.date===activeDate);
  setText('entryCount',`${all.length} ${all.length===1?'entry':'entries'}`);
  const list=document.getElementById('todayEntries');
  if(list) list.innerHTML=all.length?all.map(e=>`<article class="entry"><div class="entry-top"><span>${esc(e.oppName)} · ${sections[e.section].label}</span><span>${timeText(e.createdAt)}</span></div><div class="entry-main">${esc(e.text)}</div></article>`).join(''):'No power play entries yet.';
  renderWeekBars();
}
function renderWeekBars(){
  const wrap=document.getElementById('weekBars'); if(!wrap) return;
  const now=parseKey(activeDate); const days=[];
  for(let i=6;i>=0;i--){ const d=new Date(now); d.setDate(now.getDate()-i); const key=todayKey(d); const count=opportunities.flatMap(o=>o.entries).filter(e=>e.date===key).length; days.push({key,count}); }
  const max=Math.max(1,...days.map(d=>d.count));
  wrap.innerHTML=days.map(day=>`<div class="bar-wrap"><div class="bar" style="height:${Math.max(6,day.count/max*78)}px"></div><span>${dateLabel(day.key).split(' ')[0]}</span></div>`).join('');
  setText('trendLabel', days.at(-1).count>=3?'Power building':'Building signal');
}
function renderOpportunity(){
  const opp=activeOpp(); if(!opp) return;
  setText('oppName',opp.name); setText('oppStatus',strength(opp)); setText('oppEvidence',evidenceCount(opp)); setText('oppTotal',opp.entries.length);
  const wrap=document.getElementById('sectionCards');
  if(wrap) wrap.innerHTML=Object.keys(sections).map(k=>{
    const sec=sections[k], n=allEntries(k,opp).length, sc=sectionScore(k,opp);
    return `<article class="summary-row ${k==='evidence'?'evidence-row':''}" onclick="switchView('${k}')"><div class="summary-icon" style="background:${sec.color}">${sec.icon}</div><div><div class="summary-title">${sec.label}${k==='evidence'?' ⭐':''}</div><div class="summary-meta">${n} entr${n===1?'y':'ies'} · ${sec.signal}</div></div><div class="summary-score">${sc}<div class="small muted">/100</div></div><div class="chev">›</div></article>`;
  }).join('');
}
function renderMetrics(){
  const opp=activeOpp(); if(!opp) return;
  Object.keys(sections).forEach(k=>{ const n=allEntries(k,opp).length; setText(`${k}Metric`,`${n} entr${n===1?'y':'ies'}`); setText(`${k}Sub`, n?`${n} captured`:'Not logged'); setText(`${k}Score`,sectionScore(k,opp)); });
}
function renderSectionViews(){
  const opp=activeOpp(); if(!opp) return;
  document.querySelectorAll('.domain-view').forEach(v=>{
    const k=v.dataset.section, target=v.querySelector('.domain-entries'); if(!target) return;
    const items=allEntries(k,opp);
    target.innerHTML=items.length?items.map(entryHtml).join(''):`<div class="empty-card muted">No ${sections[k].label.toLowerCase()} entries yet.</div>`;
  });
}
function entryHtml(e){ return `<article class="entry"><div class="entry-top"><span>${sections[e.section].label}</span><span>${e.date===todayKey()?timeText(e.createdAt):dateLabel(e.date)}</span></div><div class="entry-main">${esc(e.text)}</div><div class="entry-actions"><button class="delete" type="button" onclick="deleteEntry('${e.id}')">Delete</button></div></article>`; }
function deleteEntry(id){ const opp=activeOpp(); opp.entries=opp.entries.filter(e=>e.id!==id); persist(); render(); }
function renderChips(){
  document.querySelectorAll('.chips').forEach(w=>{const s=w.dataset.target; w.innerHTML=sections[s].prompts.map(p=>`<button type="button">${p}</button>`).join(''); w.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>fillPrompt(s,b.textContent)));});
}
function fillPrompt(section,text){ const v=document.querySelector(`.domain-view[data-section="${section}"]`)||document.getElementById('capture'); const ta=v?.querySelector('textarea'); if(!ta) return; ta.value=ta.value?`${ta.value}\n${text}`:text; if(v.id==='capture') selectCaptureType(section); ta.focus(); }
function buildBrief(opp=activeOpp()){
  const collect=s=>allEntries(s,opp).map(e=>`- ${e.text}`).join('\n') || '- Not yet captured';
  return `POWER PLAY BRIEF

Opportunity: ${opp.name}
Status: ${strength(opp)}
Evidence Count: ${evidenceCount(opp)}
Generated: ${new Date().toLocaleString()}

EXECUTIVE SUMMARY
${opp.name} is being evaluated as a potential power play based on accumulated problem, audience, evidence, opportunity, and action inputs.

PROBLEM
${collect('problem')}

AUDIENCE
${collect('audience')}

EVIDENCE
${collect('evidence')}

OPPORTUNITY
${collect('opportunity')}

RECOMMENDED NEXT ACTIONS
${collect('action')}

COMMERCIALIZATION PATHS
- SaaS
- Services / consulting
- Licensing
- Coaching or advisory product
- Internal tool / enterprise workflow
`;
}
function exportBrief(){ const opp=activeOpp(); if(!opp) return; const blob=new Blob([buildBrief(opp)],{type:'text/plain'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=`${opp.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')}-power-play-brief.txt`; a.click(); URL.revokeObjectURL(a.href); }
function exportData(){ const blob=new Blob([JSON.stringify({app:'Power Play OS',version:2,exportedAt:new Date().toISOString(),opportunities},null,2)],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=`power-play-os-export-${todayKey()}.json`; a.click(); URL.revokeObjectURL(a.href); }
function importData(ev){ const f=ev.target.files[0]; if(!f) return; const r=new FileReader(); r.onload=()=>{try{const data=JSON.parse(r.result); if(Array.isArray(data.opportunities)){opportunities=[...data.opportunities,...opportunities]; activeId=opportunities[0]?.id; persist(); render(); alert('Import complete.')} else alert('Import file did not contain opportunities.')}catch{alert('Could not import JSON.')}}; r.readAsText(f); ev.target.value='';}
function clearAll(){ if(confirm('Clear all Power Play OS data on this device?')){ opportunities=[]; persist(); seed(); render(); } }
function toggleTheme(){ document.documentElement.classList.toggle('dark'); localStorage.setItem(THEME_KEY,document.documentElement.classList.contains('dark')?'dark':'light'); }

window.selectOpp=selectOpp; window.switchView=switchView; window.deleteEntry=deleteEntry; init();
