'use strict';
const APP_VERSION='24.15.0';
window.PRF_APP_VERSION=APP_VERSION;
function showVersionFailure(details){
 document.body.innerHTML=`<main class="version-error"><h1>Application update incomplete</h1><p>The application files do not belong to the same release. No clinical form has been opened.</p><pre>${details}</pre><button onclick="location.reload()">Reload application</button></main>`;
 throw new Error(details);
}
function verifyReleaseVersions(){
 const htmlVersion=document.body?.dataset.appVersion||'missing';
 const cssVersion=getComputedStyle(document.documentElement).getPropertyValue('--prf-css-version').replace(/["']/g,'').trim()||'missing';
 if(htmlVersion!==APP_VERSION||cssVersion!==APP_VERSION)showVersionFailure(`HTML: ${htmlVersion}\nJavaScript: ${APP_VERSION}\nCSS: ${cssVersion}`);
 const badge=document.getElementById('versionBadge');if(badge)badge.textContent=`v${APP_VERSION}`;
}


// v15 startup controller: registered before the main PRF initialisation.
(() => {
  const onReady=()=>{
    const gate=document.getElementById('startupGate'),ready=document.getElementById('readyPanel'),loading=document.getElementById('loadingPanel'),yes=document.getElementById('readyYes'),no=document.getElementById('readyNo'),newCase=document.getElementById('startupNewCase'),openJson=document.getElementById('startupOpenJson'),stop=document.getElementById('startupStopEffects'),message=document.getElementById('startupMessage'),audio=document.getElementById('newIncidentAudio'),caseFile=document.getElementById('caseFile');
    if(!gate||!yes||!loading)return;
    const stopEffects=(text='')=>{audio.pause();audio.currentTime=0;gate.classList.add('effects-off');message.textContent=text;};
    const closeGate=()=>{stopEffects();gate.classList.add('is-closed');};
    yes.addEventListener('click',async()=>{ready.hidden=true;loading.hidden=false;gate.classList.remove('effects-off');message.textContent='Loading case options…';audio.loop=true;audio.currentTime=0;try{await audio.play();message.textContent='New Incident alert active';}catch(e){message.textContent='Audio file unavailable or blocked. Red and blue lights remain active.';}});
    no.addEventListener('click',()=>{ready.querySelector('p').textContent='The form remains locked until Yes is selected.';});
    stop.addEventListener('click',()=>stopEffects('Audio and lights stopped. Choose an option to continue.'));
    newCase.addEventListener('click',()=>{localStorage.removeItem('prf_current');localStorage.removeItem('prf_priority');localStorage.removeItem('prf_case_id');sessionStorage.setItem('prf_new_case_start','1');closeGate();location.reload();});
    openJson.addEventListener('click',()=>caseFile.click());
    caseFile.addEventListener('change',()=>{if(caseFile.files.length)closeGate();});
    if(sessionStorage.getItem('prf_new_case_start')==='1'){sessionStorage.removeItem('prf_new_case_start');closeGate();}
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',onReady,{once:true});else onReady();
})();

const $=id=>document.getElementById(id);
const pages=['incident','patient','history','primary','secondary','observations','coi','impression','trauma','interventions','drugs','als','careplan','disposition'];
const labels={incident:'Incident',patient:'Patient',primary:'Primary',secondary:'Secondary',history:'History',observations:'Observ.',consent:'Consent',coi:'COI',impression:'Impressions',aqi:'Ambulance Quality Indicators',updatesPage:'Updates',trauma:'Trauma',interventions:'Intervent.',drugs:'Drugs',als:'ALS',careplan:'Care plan',disposition:'Disposition',nextOfKinPage:'Next of kin',socialPage:'Social',consentLanding:'Consent',overview:'Case overview',clinicianSignoffPage:'Clinicians sign-off',clinicalListPage:'Clinical history',legalStatusPage:'DoLS / LPA / ReSPECT',digitalVnr:'Digital discharge letter'};
function showPage(id){document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id===id));document.querySelectorAll('.nav-button').forEach(b=>b.classList.toggle('active',b.dataset.page===id));$('pageTitle').textContent=labels[id];localStorage.setItem('prf_page',id);growAll();}
pages.forEach(id=>{const b=document.createElement('button');b.className='nav-button';b.dataset.page=id;b.textContent=labels[id];$('nav').appendChild(b);});
document.addEventListener('click',e=>{if(e.target.dataset.page)showPage(e.target.dataset.page);if(e.target.dataset.close)$(e.target.dataset.close).classList.remove('open');});
function grow(el){if(el?.tagName==='TEXTAREA'){el.style.height='auto';el.style.height=Math.max(34,el.scrollHeight)+'px';}}
function growAll(root=document){root.querySelectorAll('textarea').forEach(grow);}
new MutationObserver(records=>records.forEach(r=>r.addedNodes.forEach(n=>{if(n.nodeType===1)growAll(n);}))).observe(document.body,{childList:true,subtree:true});
document.addEventListener('input',e=>{grow(e.target);updatePrimary();updateAlert();clearTimeout(window.saveTimer);window.saveTimer=setTimeout(saveDraft,250);});
window.addEventListener('beforeprint',growAll);
const schemas={incident:['Surge level','CAD Daily ID','Type','CAD ID','Call type','Building number / name','CAD call sign','Road name','Scene contact number','District','Reported condition','Town','Post-dispatch instructions','Postcode','Alerts','Incident notes'],patient:['Patient name','NHS number','Date of birth','Age','Address','Allergies','RESPECT / DNAR','Hoarding status'],secondary:['Neurological','Respiratory','Cardiology / ECG','Gastrointestinal','Genitourinary','Integumentary','Musculoskeletal','Mental health','Working diagnosis'],history:['History of Presenting Complaint','Medical History','Social History','Any Other History'],outcome:['Outcome','Destination','ATMIST','SBAR','Pre-alert details','Persons accompanying patient'],sign:['Clinician name','Role','Professional PIN','Date','Time'],timings:['Call received','Mobile','At scene','Patient contact','Leave scene','At hospital','Handover complete']};
const key=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'_');
function buildGrid(id,items){items.forEach((label,i)=>{const d=document.createElement('div');d.className='field '+((i===items.length-1||/notes|ATMIST|SBAR/.test(label))?'span-2':'');d.innerHTML=`<label>${label}</label><textarea data-key="${key(label)}"></textarea>`;$(id).appendChild(d);});}
buildGrid('incidentGrid',schemas.incident);buildGrid('patientGrid',['Patient name','NHS number','Date of birth','Age','Home Address','Preferred name']);buildGrid('patientAdditional',['Gender']);$('patientAdditional').querySelector('.field')?.classList.remove('span-2');const homeAddress=document.querySelector('#patientGrid [data-key="home_address"]');if(homeAddress)homeAddress.dataset.key='address';buildGrid('historyGrid',['Presenting Complaint',...schemas.history.filter(x=>!['Social History','Medical History'].includes(x))]);buildGrid('timingsGrid',schemas.timings);document.querySelectorAll('#timingsGrid textarea').forEach(old=>{const input=document.createElement('input');input.type='time';input.step='60';input.dataset.key=old.dataset.key;input.value=old.value||'';input.className='timing-picker';input.addEventListener('click',()=>{if(!input.value){const now=new Date();input.value=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');input.dispatchEvent(new Event('input',{bubbles:true}));}if(typeof input.showPicker==='function'){try{input.showPicker();}catch{}}});old.replaceWith(input);});
[['Category 1','category-1'],['Category 2','category-2'],['Category 3','category-3'],['Category 4','category-4']].forEach(([name,cls])=>{const b=document.createElement('button');b.className=`priority-option ${cls}`;b.textContent=name;b.onclick=()=>{document.querySelectorAll('.priority-option').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');localStorage.setItem('prf_priority',name);saveDraft();};$('priorityGrid').appendChild(b);});
const primaryItems=[['D','Danger'],['R','Response'],['C','Catastrophic haemorrhage / C-spine'],['A','Airway'],['B','Breathing'],['C','Circulation'],['D','Disability'],['E','Exposure']];
primaryItems.forEach(([letter,label],i)=>{const row=document.createElement('div');row.className='primary-row';row.innerHTML=`<div class="primary-letter red" data-primary-status="${i}" role="button" tabindex="0" aria-label="${label}: click to toggle assessment status">${letter}<input type="checkbox" data-key="primary_status_${i}"></div><div class="field"><label>${label}</label><textarea data-key="primary_${i}"></textarea></div>`;$('primaryRows').appendChild(row);});
function updatePrimary(){document.querySelectorAll('[data-primary-status]').forEach((box,i)=>{const checked=!!box.closest('.primary-row')?.querySelector(`[data-key="primary_status_${i}"]`)?.checked;box.classList.toggle('red',!checked);box.classList.toggle('green',checked);box.setAttribute('aria-pressed',String(checked));});}
document.addEventListener('click',event=>{const box=event.target.closest('[data-primary-status]');if(!box)return;const input=box.querySelector('input[type="checkbox"]');if(!input)return;input.checked=!input.checked;updatePrimary();saveDraft();});
document.addEventListener('keydown',event=>{if((event.key==='Enter'||event.key===' ')&&event.target.matches('[data-primary-status]')){event.preventDefault();event.target.click();}});

const traumaSteps=[['Step 1 - Vital signs',['RR under 10 or over 29','Systolic BP under 90','GCS motor 5 or less']],['Step 2 - Anatomy',['Chest injury with new oxygen requirement','Major pelvic fracture','Penetrating injury above knee or elbow','Suspected skull fracture','Spinal injury with paralysis','Multiple long-bone fractures','Amputation / mangled limb','Open fracture','Burns over 20%']],['Step 3 - Mechanism',['High-speed collision','Pedestrian or cyclist struck','Ejection','Death in same compartment','Significant fall','Crush, blast or penetrating mechanism']],['Step 4 - Special factors',['Older or frail patient','Pregnancy','Anticoagulant / antiplatelet use','Bleeding disorder','Significant clinical concern']],['Silver Trauma - Entry and indicators',['Age 65+ with low-energy fall','SBP under 110','HR over 100','RR over 30','GCS under 15','Injury to more than two areas','Unable to straight-leg raise','Pain prevents cough or deep breath','Severe uncontrolled pain','Bleeding disorder or anticoagulants']],['Silver Trauma - Actions',['Senior clinician / trauma desk contacted','Destination selected','Pre-alert completed','Analgesia documented','Medication history documented']]];
traumaSteps.forEach((step,i)=>{const d=document.createElement('div');d.className='trauma-step';d.innerHTML=`<h3>${step[0]}</h3>`;step[1].forEach((text,j)=>d.insertAdjacentHTML('beforeend',`<label><input type="checkbox" data-key="trauma_${i}_${j}">${text}</label>`));(i<4?$('standardTraumaTool'):$('silverTraumaTool')).appendChild(d);});
function updateAlert(){const area=document.querySelector('[data-key="alerts"]');const has=!!area?.value.trim();$('alertBanner').textContent=has?'Alert':'No alerts';$('alertBanner').style.background=has?'#b11122':'#14833b';}
$('alertBanner').onclick=()=>{showPage('incident');setTimeout(()=>{const a=document.querySelector('[data-key="alerts"]');a.scrollIntoView({behavior:'smooth',block:'center'});a.focus();},60);};
function createTextCell(row,keyName,value='',type='text'){const td=row.insertCell();if(type==='time'){const i=document.createElement('input');i.type='time';i.dataset.col=keyName;i.value=value;td.appendChild(i);}else{const t=document.createElement('textarea');t.dataset.col=keyName;t.value=value;td.appendChild(t);grow(t);}return td;}
function deleteCell(row){const td=row.insertCell();const b=document.createElement('button');b.className='row-delete';b.textContent='×';b.onclick=()=>{row.remove();saveDraft();};td.appendChild(b);}
let activePickerButton=null;
function openPicker(title,options,button,multi=false){activePickerButton=button;$('pickerTitle').textContent=title;$('pickerChoices').innerHTML='';const current=new Set(button.dataset.values?JSON.parse(button.dataset.values):[]);options.forEach(value=>{const b=document.createElement('button');b.className='choice-button';b.textContent=value;b.classList.toggle('selected',current.has(value));b.onclick=()=>{if(multi){if(current.has(value))current.delete(value);else if(current.size<2)current.add(value);b.classList.toggle('selected',current.has(value));button.dataset.values=JSON.stringify([...current]);button.textContent=[...current].join(' / ')||'-';}else{button.textContent=value;button.dataset.values=JSON.stringify([value]);$('pickerModal').classList.remove('open');}saveDraft();};$('pickerChoices').appendChild(b);});$('pickerModal').classList.add('open');}
let activeGcs=null,activeNews=null;
let activePupil23=null;
function parsePupil23(text,side){const m=String(text||'').match(new RegExp('(10|[0-9])\\s*'+side,'i'));return m?m[1]:'4';}
function controlCell23(row,className,text,handler){const td=row.insertCell(),button=document.createElement('button');button.type='button';button.className=`table-button ${className}`;button.textContent=text??'-';button.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();handler(button);});td.appendChild(button);return button;}
window.addObs=function(v={}){
 const row=$('obsTable').tBodies[0].insertRow();
 ['time','rr','spo2','bp','hr','temp','etco2','bm','ketones'].forEach(k=>createTextCell(row,k,v[k]||'',k==='time'?'time':'text'));
 const avpuButton=controlCell23(row,'avpu-button',v.avpu||'-',button=>openPicker('AVPU',['A - Alert','C - New confusion','V - Voice','P - Pain','U - Unresponsive'],button,false));
 const pupilButton=controlCell23(row,'pupil-button',v.pupils||'4L 4R',button=>window.openPupil23(button));
 pupilButton.dataset.left=String(v.pupilLeft??parsePupil23(v.pupils,'L'));pupilButton.dataset.right=String(v.pupilRight??parsePupil23(v.pupils,'R'));pupilButton.dataset.leftReaction=v.pupilLeftReaction||'Not assessed';pupilButton.dataset.rightReaction=v.pupilRightReaction||'Not assessed';pupilButton.dataset.values=JSON.stringify([`${pupilButton.dataset.left}L`,`${pupilButton.dataset.right}R`]);pupilButton.textContent=`${pupilButton.dataset.left}L ${pupilButton.dataset.right}R`;
 const gcsButton=controlCell23(row,'gcs-button',v.gcs||'-',button=>{activeGcs=button;$('gcsModal').classList.add('open');refreshGcs();});
 const newsButton=controlCell23(row,'news-button',v.news2??'-',button=>window.openNews23(button));
 if(v.news2!==undefined&&v.news2!=='-')paintNews(newsButton,Number(v.news2),Boolean(v.newsRed));
 deleteCell(row);if(window.updateSepsis23)window.updateSepsis23();
};
const gcsData=[['Eye Opening',[['4: Spontaneous',4],['3: To verbal',3],['2: To pain',2],['1: No response',1]]],['Verbal Response',[['5: Oriented',5],['4: Confused',4],['3: Inappropriate',3],['2: Incomprehensible',2],['1: No response',1]]],['Motor Response',[['6: Obeys commands',6],['5: Localises pain',5],['4: Withdraws',4],['3: Flexion',3],['2: Extension',2],['1: No response',1]]]],gcsSelections={0:4,1:5,2:6};
gcsData.forEach((group,i)=>{const row=document.createElement('div');row.className='gcs-row';row.innerHTML=`<h3>${group[0]}</h3><div></div>`;group[1].forEach(([label,score])=>{const b=document.createElement('button');b.className='calc-choice';b.textContent=label;b.dataset.group=i;b.dataset.score=score;b.onclick=()=>{gcsSelections[i]=score;refreshGcs();};row.lastChild.appendChild(b);});$('gcsRows').appendChild(row);});
function refreshGcs(){document.querySelectorAll('[data-score]').forEach(b=>b.classList.toggle('selected',gcsSelections[b.dataset.group]===Number(b.dataset.score)));$('gcsTotal').textContent=Object.values(gcsSelections).reduce((a,b)=>a+b,0);}
$('gcsDone').onclick=()=>{activeGcs.textContent=$('gcsTotal').textContent;$('gcsModal').classList.remove('open');saveDraft();};
const newsRows=[['Respiration',[['8',3],['-',null],['9-11',1],['12-20',0],['-',null],['21-24',2],['25',3]]],['SpO2 Scale 1',[['91',3],['92-93',2],['94-95',1],['96',0],['-',null],['-',null],['-',null]]],['SpO2 Scale 2',[['83',3],['84-85',2],['86-87',1],['88-92 air',0],['93-94 O',1],['95-96 O',2],['97 O',3]]],['Air / oxygen',[['-',null],['-',null],['-',null],['Air',0],['-',null],['Oxygen',2],['-',null]]],['Systolic BP',[['90',3],['91-100',2],['101-110',1],['111-219',0],['-',null],['-',null],['220',3]]],['Heart rate',[['40',3],['-',null],['41-50',1],['51-90',0],['91-110',1],['111-130',2],['131',3]]],['Temperature',[['35.0',3],['-',null],['35.1-36.0',1],['36.1-38.0',0],['38.1-39.0',1],['39.1',2],['-',null]]],['Consciousness',[['-',null],['-',null],['-',null],['Alert',0],['-',null],['-',null],['CVPU',3]]]],newsSelections={};
newsRows.forEach((group,i)=>{const row=$('newsTable').tBodies[0].insertRow();row.insertCell().textContent=group[0];group[1].forEach(([label,score])=>{const td=row.insertCell();td.textContent=label;if(score!==null){td.className=`news-score-${score}`;td.onclick=()=>{newsSelections[i]=score;[...row.cells].forEach(c=>c.classList.remove('selected'));td.classList.add('selected');refreshNews();};}});});
function refreshNews(){$('newsTotal').textContent=Object.values(newsSelections).reduce((a,b)=>a+b,0);}
function paintNews(button,total,redScore=false){button.classList.remove('news-low','news-low-medium','news-medium','news-high');button.classList.add(total>=7?'news-high':total>=5?'news-medium':redScore?'news-low-medium':'news-low');}
$('newsDone').onclick=()=>{const total=Number($('newsTotal').textContent),red=Object.values(newsSelections).includes(3);activeNews.textContent=total;activeNews.dataset.redScore=red;paintNews(activeNews,total,red);$('newsModal').classList.remove('open');saveDraft();};
const tableColumns={interventions:['time','type','location','outcome','clinician','reason'],drugs:['time','drug','dose','route','location','outcome','reaction','clinician'],als:['time','event','shock','drug','clinician']};
window.addTableRow=function(name,v={}){const table=$(name+'Table'),row=table.tBodies[0].insertRow();tableColumns[name].forEach(k=>createTextCell(row,k,v[k]||'',k==='time'?'time':'text'));deleteCell(row);};
$('addObs').onclick=()=>addObs();$('addIntervention').onclick=()=>addTableRow('interventions');$('addAls').onclick=()=>addTableRow('als');
function previewFiles(input,output){output.innerHTML='';[...input.files].forEach(file=>{const r=new FileReader();r.onload=()=>{if(file.type.startsWith('image/')){const img=document.createElement('img');img.src=r.result;img.alt=file.name;output.appendChild(img);}else{const d=document.createElement('div');d.className='file-preview';d.textContent=file.name;output.appendChild(d);}};r.readAsDataURL(file);});}
$('secondaryUpload').onchange=()=>previewFiles($('secondaryUpload'),$('secondaryPreview'));$('careUpload').onchange=()=>previewFiles($('careUpload'),$('carePreview'));
$('timings').onclick=()=>$('timingsModal').classList.add('open');$('timingsDone').onclick=()=>{$('timingsModal').classList.remove('open');saveDraft();};$('printPdf').onclick=()=>{growAll();document.body.classList.add('prf-printing');setTimeout(()=>window.print(),50);};window.addEventListener('afterprint',()=>document.body.classList.remove('prf-printing'));
let timerInterval=null,timerStart=null,audioContext=null,metronomeInterval=null,metronomeSounding=false;
function formatElapsed(ms){const s=Math.floor(ms/1000),h=String(Math.floor(s/3600)).padStart(2,'0'),m=String(Math.floor((s%3600)/60)).padStart(2,'0'),sec=String(s%60).padStart(2,'0');return `${h}:${m}:${sec}`;}
function metronomeClick(){
  if(!audioContext||audioContext.state!=='running')return;
  const oscillator=audioContext.createOscillator(),gain=audioContext.createGain(),now=audioContext.currentTime;
  oscillator.frequency.setValueAtTime(950,now);gain.gain.setValueAtTime(0.22,now);gain.gain.exponentialRampToValueAtTime(0.001,now+0.045);
  oscillator.connect(gain);gain.connect(audioContext.destination);oscillator.start(now);oscillator.stop(now+0.05);
}
async function startMetronome(){
  audioContext=audioContext||new (window.AudioContext||window.webkitAudioContext)();
  if(audioContext.state==='suspended')await audioContext.resume();
  clearInterval(metronomeInterval);metronomeSounding=true;
  const bpm=Number($('metronomeRate').value)||120,period=60000/bpm;
  metronomeClick();metronomeInterval=setInterval(metronomeClick,period);
  $('metronomeToggle').textContent='Pause sound';localStorage.setItem('prf_metronome_bpm',String(bpm));
}
function pauseMetronome(){clearInterval(metronomeInterval);metronomeInterval=null;metronomeSounding=false;$('metronomeToggle').textContent='Resume sound';}
function startTimer(start=Date.now(),withSound=true){timerStart=start;clearInterval(timerInterval);$('cprTimer').classList.remove('hidden');const tick=()=>$('timerValue').textContent=formatElapsed(Date.now()-timerStart);tick();timerInterval=setInterval(tick,1000);localStorage.setItem('prf_cpr_timer_start',String(start));if(withSound)startMetronome();}
$('metronomeRate').onchange=()=>{localStorage.setItem('prf_metronome_bpm',$('metronomeRate').value);if(metronomeSounding)startMetronome();};
$('metronomeToggle').onclick=()=>metronomeSounding?pauseMetronome():startMetronome();
$('startCpr').onclick=()=>{const now=new Date(),time=now.toTimeString().slice(0,5);$('cprStarted').value=time;addTableRow('als',{time,event:'CPR started'});showPage('als');startTimer(now.getTime(),true);saveDraft();};
$('closeTimer').onclick=()=>{$('cprTimer').classList.add('hidden');clearInterval(timerInterval);pauseMetronome();localStorage.removeItem('prf_cpr_timer_start');};
const clinicianCanvases=new Map();let clinicianCounter=0;
function setupClinicianCanvas(canvas){
  const ctx=canvas.getContext('2d');ctx.lineWidth=3;ctx.lineCap='round';let drawing=false;
  const point=e=>{const r=canvas.getBoundingClientRect();return[(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height];};
  canvas.addEventListener('pointerdown',e=>{drawing=true;canvas.setPointerCapture(e.pointerId);ctx.beginPath();ctx.moveTo(...point(e));e.preventDefault();});
  canvas.addEventListener('pointermove',e=>{if(!drawing)return;ctx.lineTo(...point(e));ctx.stroke();e.preventDefault();});
  canvas.addEventListener('pointerup',e=>{drawing=false;saveDraft();e.preventDefault();});
  canvas.addEventListener('pointercancel',()=>drawing=false);clinicianCanvases.set(canvas.dataset.clinicianId,canvas);
}
function addClinicianCard(data={}){
  const id=data.id||`clinician_${++clinicianCounter}`;const card=document.createElement('div');card.className='clinician-card';card.dataset.clinicianId=id;
  card.innerHTML=`<div class="clinician-card-header"><h2>Clinician sign-off</h2><button type="button" class="remove-clinician">Remove clinician</button></div><div class="form-grid"><div class="field"><label>Clinician name</label><textarea data-clinician-field="name"></textarea></div><div class="field"><label>Role</label><textarea data-clinician-field="role"></textarea></div><div class="field"><label>Professional PIN</label><textarea data-clinician-field="pin"></textarea></div><div class="field"><label>Date</label><input type="date" data-clinician-field="date"></div><div class="field"><label>Time</label><input type="time" data-clinician-field="time"></div></div><canvas class="signature-canvas" width="800" height="180" data-clinician-id="${id}"></canvas><div class="clinician-controls"><button type="button" class="clear-clinician-signature">Clear signature</button></div>`;
  $('clinicianSignoffs').appendChild(card);Object.entries(data).forEach(([k,v])=>{const el=card.querySelector(`[data-clinician-field="${k}"]`);if(el)el.value=v||'';});
  const canvas=card.querySelector('canvas');setupClinicianCanvas(canvas);if(data.signature){const img=new Image();img.onload=()=>canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);img.src=data.signature;}
  card.querySelector('.clear-clinician-signature').onclick=()=>{canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);saveDraft();};
  card.querySelector('.remove-clinician').onclick=()=>{if(document.querySelectorAll('.clinician-card').length<=2){alert('At least two clinician sign-off forms must remain.');return;}clinicianCanvases.delete(id);card.remove();renumberClinicians();saveDraft();};
  growAll(card);renumberClinicians();return card;
}
function renumberClinicians(){document.querySelectorAll('.clinician-card').forEach((card,i)=>card.querySelector('h2').textContent=`Clinician ${i+1} sign-off`);}
function collectClinicians(){return [...document.querySelectorAll('.clinician-card')].map(card=>{const out={id:card.dataset.clinicianId};card.querySelectorAll('[data-clinician-field]').forEach(el=>out[el.dataset.clinicianField]=el.value);out.signature=card.querySelector('canvas').toDataURL();return out;});}
function restoreClinicians(items=[]){$('clinicianSignoffs').innerHTML='';clinicianCanvases.clear();clinicianCounter=0;(items.length?items:[{},{}]).forEach(addClinicianCard);while(document.querySelectorAll('.clinician-card').length<2)addClinicianCard();}
$('addClinician').onclick=()=>{addClinicianCard();saveDraft();};
$('showAlsGuidelines').onclick=()=>showAlsDocument('assets/WMAS ALS Checklist.pdf','WMAS ALS Guidelines');
$('showUniAlsGuide').onclick=()=>showAlsDocument('assets/university-als-guide.pdf','University ALS Guide');
$('caseId').textContent=localStorage.getItem('prf_case_id')||`PRF-${Date.now().toString().slice(-8)}`;localStorage.setItem('prf_case_id',$('caseId').textContent);
function serializeRows(name){return [...$(name+'Table').tBodies[0].rows].map(row=>{const out={};row.querySelectorAll('[data-col]').forEach(x=>out[x.dataset.col]=x.value);if(name==='obs'){const av=row.querySelector('.avpu-button'),pu=row.querySelector('.pupil-button'),gc=row.querySelector('.gcs-button'),ne=row.querySelector('.news-button');out.avpu=av.textContent;out.pupils=pu.textContent;out.pupilLeft=pu.dataset.left;out.pupilRight=pu.dataset.right;out.pupilLeftReaction=pu.dataset.leftReaction||'Not assessed';out.pupilRightReaction=pu.dataset.rightReaction||'Not assessed';out.pupilValues=JSON.parse(pu.dataset.values||'[]');out.gcs=gc.textContent;out.news2=ne.textContent;out.newsRed=ne.dataset.redScore==='true';}return out;});}
function collectGpHistory(){const tbody=document.querySelector('#gpHistoryTable tbody');if(!tbody)return [];return [...tbody.rows].map(row=>({date:row.querySelector('.gp-history-input')?.value||'',context:row.querySelector('[aria-label="Context"]')?.value||'',information:row.querySelector('[aria-label="Information"]')?.value||'',clinician:row.querySelector('[aria-label="Clinician"]')?.value||''}));}
function collect(){const data={version:7,caseId:$('caseId').textContent,savedAt:new Date().toISOString(),priority:localStorage.getItem('prf_priority'),fields:{},obs:serializeRows('obs'),interventions:serializeRows('interventions'),drugs:serializeRows('drugs'),als:serializeRows('als'),clinicians:collectClinicians(),gpHistory:collectGpHistory()};document.querySelectorAll('[data-key]').forEach(x=>data.fields[x.dataset.key]=x.type==='checkbox'?x.checked:x.type==='radio'?x.checked:x.value);return data;}
function saveDraft(){localStorage.setItem('prf_current',JSON.stringify(collect()));}
function populate(data){document.querySelectorAll('[data-key]').forEach(x=>{const v=data.fields?.[x.dataset.key] ?? (x.dataset.key==='extra_hoarding_status'?data.fields?.hoarding_status:undefined);if(v!==undefined)x.type==='checkbox'?x.checked=!!v:x.type==='radio'?x.checked=!!v:x.value=v;});['obs','interventions','drugs','als'].forEach(n=>$(n+'Table').tBodies[0].innerHTML='');(data.obs||[]).forEach(addObs);(data.interventions||[]).forEach(v=>addTableRow('interventions',v));(data.drugs||[]).forEach(v=>addTableRow('drugs',v));(data.als||[]).forEach(v=>addTableRow('als',v));window.__pendingGpHistory=Array.isArray(data.gpHistory)?data.gpHistory:[];window.dispatchEvent(new CustomEvent('gp-history-loaded'));restoreClinicians(data.clinicians||[]);growAll();updatePrimary();updateAlert();}
$('saveCase').onclick=()=>{const data=collect(),name=prompt('Case name',data.fields.patient_name||data.caseId);if(!name)return;data.name=name;localStorage.setItem('prf_saved_'+Date.now(),JSON.stringify(data));alert('Case saved');};
$('openCase').onclick=()=>{const cases=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k?.startsWith('prf_saved_'))try{cases.push(JSON.parse(localStorage.getItem(k)));}catch{}}if(!cases.length){$('caseFile').click();return;}const n=Number(prompt(cases.map((c,i)=>`${i+1}. ${c.name||c.caseId}`).join('\n')));if(cases[n-1])populate(cases[n-1]);};
$('caseFile').onchange=e=>{const file=e.target.files[0];if(!file)return;const r=new FileReader();r.onload=()=>{try{populate(JSON.parse(r.result));}catch{alert('Invalid case file');}};r.readAsText(file);};
$('exportJson').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(collect(),null,2)],{type:'application/json'}));a.download=$('caseId').textContent+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
restoreClinicians();try{const current=localStorage.getItem('prf_current');if(current)populate(JSON.parse(current));}catch{}
if(!$('obsTable').tBodies[0].rows.length)addObs();if(!$('interventionsTable').tBodies[0].rows.length)addTableRow('interventions');if(!$('alsTable').tBodies[0].rows.length)addTableRow('als');
const savedPriority=localStorage.getItem('prf_priority');if(savedPriority)[...document.querySelectorAll('.priority-option')].find(b=>b.textContent===savedPriority)?.classList.add('selected');const savedBpm=localStorage.getItem('prf_metronome_bpm');if(savedBpm)$('metronomeRate').value=savedBpm;const savedTimer=Number(localStorage.getItem('prf_cpr_timer_start'));if(savedTimer)startTimer(savedTimer,false);showPage(localStorage.getItem('prf_page')||'incident');updatePrimary();updateAlert();growAll();


// v23 self-contained iPad-compatible NEWS2 and pupil overlays.
(() => {
 const onReady=()=>{
  const newsOverlay=$('news23Overlay'),newsRowsHolder=$('news23Rows'),newsTotal=$('news23Total');
  const pupilOverlay=$('pupil23Modal'),left=$('pupil23Left'),right=$('pupil23Right');
  let newsTarget=null,pupilTarget=null,scores={};
  const reveal=el=>{el.hidden=false;el.style.display='flex';document.body.style.overflow='hidden';};
  const conceal=el=>{el.hidden=true;el.style.display='none';document.body.style.overflow='';};
  for(let n=0;n<=10;n++){left.add(new Option(`${n} mm`,String(n)));right.add(new Option(`${n} mm`,String(n)));}
  window.openPupil23=button=>{pupilTarget=button;left.value=button.dataset.left||parsePupil23(button.textContent,'L');right.value=button.dataset.right||parsePupil23(button.textContent,'R');$('pupilLeftReaction').value=button.dataset.leftReaction||'Not assessed';$('pupilRightReaction').value=button.dataset.rightReaction||'Not assessed';reveal(pupilOverlay);renderPupilDots();};
  $('pupil23Done').onclick=()=>{if(!pupilTarget)return;const l=left.value,r=right.value;pupilTarget.dataset.left=l;pupilTarget.dataset.right=r;pupilTarget.dataset.leftReaction=$('pupilLeftReaction').value;pupilTarget.dataset.rightReaction=$('pupilRightReaction').value;pupilTarget.title=`Left ${l} mm: ${$('pupilLeftReaction').value}; Right ${r} mm: ${$('pupilRightReaction').value}`;pupilTarget.dataset.values=JSON.stringify([`${l}L`,`${r}R`]);pupilTarget.textContent=`${l}L ${r}R`;conceal(pupilOverlay);saveDraft();};
  $('pupil23Close').onclick=$('pupil23Cancel').onclick=()=>conceal(pupilOverlay);
  const newsRows=[
   ['Respiration rate',[['8 or less',3],['9–11',1],['12–20',0],['21–24',2],['25 or more',3]]],
   ['SpO2 Scale 1',[['91 or less',3],['92–93',2],['94–95',1],['96 or more',0]]],
   ['SpO2 Scale 2',[['83 or less',3],['84–85',2],['86–87',1],['88–92 on air',0],['93–94 on oxygen',1],['95–96 on oxygen',2],['97 or more on oxygen',3]]],
   ['Air or oxygen',[['Air',0],['Supplemental oxygen',2]]],
   ['Systolic BP',[['90 or less',3],['91–100',2],['101–110',1],['111–219',0],['220 or more',3]]],
   ['Heart rate',[['40 or less',3],['41–50',1],['51–90',0],['91–110',1],['111–130',2],['131 or more',3]]],
   ['Temperature',[['35.0 or less',3],['35.1–36.0',1],['36.1–38.0',0],['38.1–39.0',1],['39.1 or more',2]]],
   ['Consciousness',[['Alert',0],['New confusion / V / P / U',3]]]
  ];
  newsRows.forEach((entry,index)=>{const section=document.createElement('section');section.className='v23-news-row';section.innerHTML=`<h3>${entry[0]}</h3>`;const choices=document.createElement('div');choices.className='v23-news-choices';entry[1].forEach(([label,score])=>{const b=document.createElement('button');b.type='button';b.className=`v23-score v23-score-${score}`;b.textContent=`${label} (${score})`;b.onclick=()=>{choices.querySelectorAll('button').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');scores[index]=score;newsTotal.textContent=String(Object.values(scores).reduce((a,v)=>a+v,0));};choices.appendChild(b);});section.appendChild(choices);newsRowsHolder.appendChild(section);});
  window.openNews23=button=>{newsTarget=button;scores={};newsRowsHolder.querySelectorAll('.selected').forEach(x=>x.classList.remove('selected'));newsTotal.textContent='0';reveal(newsOverlay);};
  window.updateSepsis23=()=>{const panel=$('sepsisToolPanel');if(panel)panel.hidden=![...document.querySelectorAll('#obsTable .news-button')].some(b=>Number(b.textContent)>=5);};
  $('news23Done').onclick=()=>{if(!newsTarget)return;const total=Number(newsTotal.textContent),red=Object.values(scores).includes(3);newsTarget.textContent=String(total);newsTarget.dataset.redScore=String(red);paintNews(newsTarget,total,red);conceal(newsOverlay);window.updateSepsis23();saveDraft();};
  $('news23Close').onclick=$('news23Cancel').onclick=()=>conceal(newsOverlay);
  newsOverlay.onclick=e=>{if(e.target===newsOverlay)conceal(newsOverlay);};pupilOverlay.onclick=e=>{if(e.target===pupilOverlay)conceal(pupilOverlay);};
  window.updateSepsis23();
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',onReady,{once:true});else onReady();
})();

window.addEventListener('load',()=>{
 verifyReleaseVersions();
 const checks=()=>{
  const requiredElements=['obsTable','news23Overlay','news23Rows','pupil23Modal','gcsModal','clinicianSignoffs','startupGate','exitCaseModal','sepsisToolPanel'];
  const requiredFunctions=['addObs','openNews23','openPupil23','showPage'];
  const results=[];
  requiredElements.forEach(id=>results.push({label:`Element: ${id}`,ok:!!document.getElementById(id)}));
  requiredFunctions.forEach(name=>results.push({label:`Function: ${name}()`,ok:typeof window[name]==='function'}));
  results.push({label:'HTML version',ok:document.body.dataset.appVersion===APP_VERSION,value:document.body.dataset.appVersion});
  const css=getComputedStyle(document.documentElement).getPropertyValue('--prf-css-version').replace(/["']/g,'').trim();
  results.push({label:'CSS version',ok:css===APP_VERSION,value:css});
  results.push({label:'JavaScript version',ok:true,value:APP_VERSION});
  results.push({label:'Browser storage',ok:(()=>{try{localStorage.setItem('prf_test','1');localStorage.removeItem('prf_test');return true;}catch{return false;}})()});
  return results;
 };
 window.runPrfSystemCheck=()=>{
  const rows=checks();const holder=document.getElementById('healthResults');
  holder.innerHTML=`<div class="health-list">${rows.map(r=>`<div class="health-item"><span>${r.label}${r.value?`: ${r.value}`:''}</span><span class="${r.ok?'health-ok':'health-fail'}">${r.ok?'Ready':'Missing'}</span></div>`).join('')}</div>`;
  document.getElementById('healthModal').classList.add('open');
  return rows.every(r=>r.ok);
 };
 document.getElementById('systemCheck')?.addEventListener('click',window.runPrfSystemCheck);
 const ok=checks().every(r=>r.ok);
 if(!ok)showVersionFailure('Startup self-test failed. Open the System Check in a complete release or re-upload the full release package.');
});

document.addEventListener('DOMContentLoaded',()=>{document.getElementById('closeSepsisTool')?.addEventListener('click',()=>{document.getElementById('sepsisToolPanel').hidden=true;});});


// v24.0.4 complete exit workflow for iPad/Safari.

const PRF_AUDIO_SOURCES={
 newIncidentAudio:['assets/New Incident.mp3','assets/New Incident.m4a'],
 sepuraNotificationAudio:['assets/Sepura Notification.mp3','assets/Sepura Notification.m4a'],
 sepuraPtpCallAudio:['assets/Sepura PTP Call.mp3','assets/Sepura PTP Call.m4a']
};
function configurePrfAudio(id){const audio=document.getElementById(id),sources=PRF_AUDIO_SOURCES[id]||[];if(!audio||!sources.length)return;let index=0;const load=()=>{audio.src=sources[index];audio.load();};audio.addEventListener('error',()=>{if(index<sources.length-1){index++;load();}},{capture:true});load();}
function playPrfAudio(id,{restart=true}={}){const audio=document.getElementById(id);if(!audio)return Promise.resolve(false);if(restart){audio.pause();audio.currentTime=0;}const result=audio.play();return result&&typeof result.then==='function'?result.then(()=>true).catch(()=>false):Promise.resolve(true);}
function stopPrfAudio(id){const audio=document.getElementById(id);if(audio){audio.pause();audio.currentTime=0;}}
function openLocalPdf(path){const url=new URL(path,window.location.href).href;window.open(url,'_blank','noopener,noreferrer');}
['newIncidentAudio','sepuraNotificationAudio','sepuraPtpCallAudio'].forEach(configurePrfAudio);

window.__prfExitWorkflowReady=false;
window.__prfExitLastAction='Not tested';
function setExitStatus(message){const status=document.getElementById('exitCaseStatus');if(status)status.textContent=message;}
function showExitCaseModal(){
 const modal=document.getElementById('exitCaseModal');if(!modal)return false;
 setExitStatus('');modal.classList.add('open');modal.style.setProperty('display','flex','important');modal.style.setProperty('visibility','visible','important');modal.style.setProperty('opacity','1','important');
 return true;
}
function hideExitCaseModal(){
 const modal=document.getElementById('exitCaseModal');if(!modal)return;
 modal.classList.remove('open');modal.style.removeProperty('display');modal.style.removeProperty('visibility');modal.style.removeProperty('opacity');
}
function returnToReadyScreenV2404(){
 hideExitCaseModal();
 const gate=document.getElementById('startupGate'),ready=document.getElementById('readyPanel'),loading=document.getElementById('loadingPanel'),audio=document.getElementById('newIncidentAudio');
 if(audio){audio.pause();audio.currentTime=0;}
 if(gate){gate.classList.remove('is-closed','effects-off');gate.style.removeProperty('display');}
 if(ready){ready.hidden=false;const p=ready.querySelector('p');if(p)p.textContent='Select Yes to continue.';}
 if(loading)loading.hidden=true;
 document.querySelectorAll('.modal.open').forEach(modal=>{if(modal.id!=='startupGate')modal.classList.remove('open');});
 window.scrollTo(0,0);
}

let exitSequenceActive=false;
function beginExitSequence(){
 if(exitSequenceActive)return;exitSequenceActive=true;
 hideExitCaseModal();
 const overlay=document.getElementById('exitLoadingOverlay');if(overlay){overlay.hidden=false;overlay.style.display='flex';}
 playPrfAudio('sepuraNotificationAudio');
 setTimeout(()=>{stopPrfAudio('sepuraNotificationAudio');if(overlay){overlay.hidden=true;overlay.style.display='none';}exitSequenceActive=false;returnToReadyScreenV2404();},5000);
}

function saveCurrentCaseAndExit(){
 try{
  const data=collect();
  const defaultName=(data.fields&&data.fields.patient_name)||data.caseId||'PRF case';
  const entered=window.prompt('Case name',defaultName);
  if(entered===null){setExitStatus('Save cancelled. The case remains open.');return;}
  data.name=entered.trim()||defaultName;data.savedAt=new Date().toISOString();
  localStorage.setItem('prf_saved_'+Date.now(),JSON.stringify(data));
  localStorage.setItem('prf_current',JSON.stringify(data));
  window.__prfExitLastAction='Save and exit completed';
  beginExitSequence();
 }catch(error){setExitStatus('Unable to save: '+error.message);window.__prfExitLastAction='Save failed';}
}
function exitWithoutSavingV2404(){
 localStorage.removeItem('prf_current');window.__prfExitLastAction='Exit without saving completed';beginExitSequence();
}
window.addEventListener('load',()=>{
 const required=['exitCase','exitCaseModal','exitSave','exitWithoutSave'];
 window.__prfExitWorkflowReady=required.every(id=>document.getElementById(id));
 // Capture phase prevents older bubbling handlers from blocking these controls.
 document.addEventListener('click',event=>{
  const button=event.target.closest('button');if(!button)return;
  if(button.id==='exitCase'){event.preventDefault();event.stopImmediatePropagation();showExitCaseModal();return;}
  if(button.id==='exitSave'){event.preventDefault();event.stopImmediatePropagation();saveCurrentCaseAndExit();return;}
  if(button.id==='exitWithoutSave'){event.preventDefault();event.stopImmediatePropagation();exitWithoutSavingV2404();return;}
  if(button.dataset.close==='exitCaseModal'){event.preventDefault();event.stopImmediatePropagation();hideExitCaseModal();window.__prfExitLastAction='Continue editing selected';}
 },true);
 const previous=window.runPrfSystemCheck;
 if(previous)window.runPrfSystemCheck=()=>{
  const base=previous();const holder=document.getElementById('healthResults')?.querySelector('.health-list');
  if(holder){
   const row=document.createElement('div');row.className='health-item';row.innerHTML=`<span>Function: Exit workflow</span><span class="${window.__prfExitWorkflowReady?'health-ok':'health-fail'}">${window.__prfExitWorkflowReady?'Ready':'Missing'}</span>`;holder.appendChild(row);
   const action=document.createElement('div');action.className='health-item';action.innerHTML=`<span>Exit workflow last action</span><span>${window.__prfExitLastAction}</span>`;holder.appendChild(action);
  }
  return base&&window.__prfExitWorkflowReady;
 };
});


// v24.0.5 persistent light/dark theme controller.
window.__prfThemeReady=false;
function applyPrfTheme(theme){
  const dark=theme==='dark';
  document.documentElement.dataset.theme=dark?'dark':'light';
  document.body.classList.toggle('dark-mode',dark);
  const toggle=document.getElementById('themeToggle');
  if(toggle){
    toggle.textContent=dark?'Light mode':'Dark mode';
    toggle.setAttribute('aria-pressed',String(dark));
    toggle.setAttribute('aria-label',dark?'Switch to light mode':'Switch to dark mode');
  }
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark?'#080c11':'#1769aa');
  try{localStorage.setItem('prf_theme',dark?'dark':'light');}catch{}
}
function preferredPrfTheme(){
  try{
    const saved=localStorage.getItem('prf_theme');
    if(saved==='dark'||saved==='light')return saved;
  }catch{}
  return window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
}
window.addEventListener('DOMContentLoaded',()=>{
  if(!document.querySelector('meta[name="theme-color"]')){
    const meta=document.createElement('meta');meta.name='theme-color';document.head.appendChild(meta);
  }
  const toggle=document.getElementById('themeToggle');
  window.__prfThemeReady=Boolean(toggle);
  applyPrfTheme(preferredPrfTheme());
  if(toggle){
    toggle.addEventListener('click',event=>{
      event.preventDefault();event.stopImmediatePropagation();
      applyPrfTheme(document.body.classList.contains('dark-mode')?'light':'dark');
    },true);
  }
});

window.addEventListener('load',()=>{
  const previousThemeCheck=window.runPrfSystemCheck;
  if(previousThemeCheck){
    window.runPrfSystemCheck=()=>{
      const base=previousThemeCheck();
      const holder=document.getElementById('healthResults')?.querySelector('.health-list');
      if(holder){
        const row=document.createElement('div');row.className='health-item';
        row.innerHTML=`<span>Function: Light/dark mode</span><span class="${window.__prfThemeReady?'health-ok':'health-fail'}">${window.__prfThemeReady?'Ready':'Missing'}</span>`;
        holder.appendChild(row);
      }
      return base&&window.__prfThemeReady;
    };
  }
});


// v24.0.7 official-chart-style NEWS2 interface, DRCABCDE toggles and trauma workspace.
window.addEventListener('DOMContentLoaded',()=>{
  // Rebuild the active NEWS2 overlay as a chart matching the official NEWS2 scoring bands.
  const holder=document.getElementById('news23Rows');
  const totalEl=document.getElementById('news23Total');
  const overlay=document.getElementById('news23Overlay');
  const done=document.getElementById('news23Done');
  if(holder&&totalEl&&overlay&&done){
    const columns=[3,2,1,0,1,2,3];
    const chart=[
      ['Respiration rate',['≤8','', '9–11','12–20','', '21–24','≥25'],[3,null,1,0,null,2,3]],
      ['SpO₂ Scale 1 (%)',['≤91','92–93','94–95','≥96','','',''],[3,2,1,0,null,null,null]],
      ['SpO₂ Scale 2 (%)',['≤83','84–85','86–87','88–92 / ≥93 air','93–94 oxygen','95–96 oxygen','≥97 oxygen'],[3,2,1,0,1,2,3]],
      ['Air or oxygen?',['','Oxygen','','Air','','',''],[null,2,null,0,null,null,null]],
      ['Systolic BP (mmHg)',['≤90','91–100','101–110','111–219','','','≥220'],[3,2,1,0,null,null,3]],
      ['Pulse (per minute)',['≤40','','41–50','51–90','91–110','111–130','≥131'],[3,null,1,0,1,2,3]],
      ['Consciousness',['','','','Alert','','','C / V / P / U'],[null,null,null,0,null,null,3]],
      ['Temperature (°C)',['≤35.0','','35.1–36.0','36.1–38.0','38.1–39.0','≥39.1',''],[3,null,1,0,1,2,null]]
    ];
    holder.innerHTML='';
    const scroll=document.createElement('div');scroll.className='news-chart-scroll';
    const table=document.createElement('table');table.className='news-chart';
    table.innerHTML=`<thead><tr><th>Physiological parameter</th>${columns.map(s=>`<th>${s}</th>`).join('')}</tr></thead><tbody></tbody>`;
    scroll.appendChild(table);holder.appendChild(scroll);
    let target=null,scores={};
    chart.forEach((row,rowIndex)=>{
      const tr=document.createElement('tr');
      const label=document.createElement('th');label.scope='row';label.textContent=row[0];tr.appendChild(label);
      row[1].forEach((text,colIndex)=>{
        const td=document.createElement('td');const score=row[2][colIndex];td.textContent=text;
        if(score!==null&&text){td.className=`news-chart-score score-${score}`;td.tabIndex=0;td.setAttribute('role','button');td.onclick=()=>{const rows=[...tr.parentElement.rows];if(rowIndex===2&&!scale2Confirmed){if(!confirm('This is only for patients diagnosed with COPD or known requirement for Scale 2, continue?\n\nScale 2 must be clinically indicated or prescribed; COPD alone does not automatically qualify.'))return;scale2Confirmed=true;}if(rowIndex===1&&scale2Confirmed)scale2Confirmed=false;if(rowIndex===1||rowIndex===2){const other=rowIndex===1?2:1;rows[other]?.querySelectorAll('td').forEach(c=>c.classList.remove('selected'));delete scores[other];}const was=td.classList.contains('selected');tr.querySelectorAll('td').forEach(c=>c.classList.remove('selected'));if(was)delete scores[rowIndex];else{td.classList.add('selected');scores[rowIndex]=score;}applyScale();totalEl.textContent=String(Object.values(scores).reduce((a,b)=>a+b,0));};td.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();td.click();}};}else td.className='news-chart-empty';
        tr.appendChild(td);
      });table.tBodies[0].appendChild(tr);
    });
    window.openNews23=button=>{target=button;scores={};table.querySelectorAll('.selected').forEach(c=>c.classList.remove('selected'));totalEl.textContent='0';overlay.hidden=false;overlay.style.display='flex';document.body.style.overflow='hidden';};
    done.onclick=()=>{if(!target)return;const total=Number(totalEl.textContent||0),red=Object.values(scores).includes(3);target.textContent=String(total);target.dataset.redScore=String(red);paintNews(target,total,red);overlay.hidden=true;overlay.style.display='none';document.body.style.overflow='';if(window.updateSepsis23)window.updateSepsis23();saveDraft();};
  }

});


// v24.0.8 automatic full-page text editor for all clinical pages except Incident and Patient.
(() => {
  const onReady=()=>{
    const overlay=document.getElementById('textEditorOverlay');
    const host=document.getElementById('textEditorHost');
    const close=document.getElementById('textEditorClose');
    const title=document.getElementById('textEditorLabel');
    let active=null,originalParent=null,originalNext=null,placeholder=null;

    const eligible=textarea=>{
      const page=textarea.closest('.page');
      return Boolean(page && page.id!=='incident' && page.id!=='patient' && !textarea.classList.contains('no-auto-expand') && !textarea.closest('.modal,.v23-overlay,.text-editor-overlay,.gp-history-page'));
    };
    const fieldLabel=textarea=>{
      const field=textarea.closest('.field');
      const label=field?.querySelector('label');
      if(label?.textContent.trim())return label.textContent.trim();
      const cell=textarea.closest('td');
      if(cell){
        const row=cell.parentElement,index=[...row.cells].indexOf(cell);
        const table=textarea.closest('table');
        return table?.tHead?.rows?.[0]?.cells?.[index]?.textContent?.trim()||'Expanded text box';
      }
      return 'Expanded text box';
    };
    const openEditor=textarea=>{
      if(active===textarea||!eligible(textarea))return;
      if(active)closeEditor();
      active=textarea;originalParent=textarea.parentNode;originalNext=textarea.nextSibling;
      placeholder=document.createElement('div');placeholder.className='expanded-text-placeholder';placeholder.textContent='Text box open in expanded view';
      originalParent.insertBefore(placeholder,textarea);
      title.textContent=fieldLabel(textarea);
      host.appendChild(textarea);textarea.classList.add('is-full-page-textarea');
      overlay.hidden=false;overlay.style.display='flex';document.body.classList.add('text-editor-open');
      requestAnimationFrame(()=>{textarea.focus({preventScroll:true});textarea.setSelectionRange?.(textarea.value.length,textarea.value.length);});
    };
    function closeEditor(){
      if(!active)return;
      active.classList.remove('is-full-page-textarea');
      if(originalNext&&originalNext.parentNode===originalParent)originalParent.insertBefore(active,originalNext);else originalParent.appendChild(active);
      placeholder?.remove();overlay.hidden=true;overlay.style.display='none';document.body.classList.remove('text-editor-open');
      const restored=active;active=null;originalParent=null;originalNext=null;placeholder=null;
      grow(restored);saveDraft();
    }
    document.addEventListener('focusin',event=>{if(event.target instanceof HTMLTextAreaElement)openEditor(event.target);});
    document.addEventListener('click',event=>{
      const textarea=event.target.closest?.('textarea');
      if(textarea)openEditor(textarea);
    },true);
    close.addEventListener('click',event=>{event.preventDefault();event.stopImmediatePropagation();closeEditor();},true);
    document.addEventListener('keydown',event=>{if(event.key==='Escape'&&active){event.preventDefault();closeEditor();}});
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',onReady,{once:true});else onReady();
})();


// v24.1.2 GP History saved in JSON, print-excluded, consent-gated and password-locked for editing.
(() => {
  const init=()=>{
    const open=document.getElementById('openGpHistory'),consent=document.getElementById('gpConsentModal');
    const yes=document.getElementById('gpConsentYes'),no=document.getElementById('gpConsentNo');
    const loading=document.getElementById('gpLoadingOverlay'),page=document.getElementById('gpHistoryPage');
    const close=document.getElementById('closeGpHistory'),add=document.getElementById('addGpHistoryRow');
    const unlock=document.getElementById('unlockGpHistory'),lock=document.getElementById('lockGpHistory');
    const status=document.getElementById('gpEditStatus'),tbody=document.querySelector('#gpHistoryTable tbody'),message=document.getElementById('gpHistoryMessage');
    if(!open||!consent||!yes||!no||!loading||!page||!tbody)return;
    const PASSWORD='NeeNaw999';let editing=false;
    const showMessage=text=>{message.textContent=text;clearTimeout(showMessage.timer);showMessage.timer=setTimeout(()=>message.textContent='',3500);};
    const checkPassword=()=>{const entered=window.prompt('Enter password');if(entered===null)return false;if(entered!==PASSWORD){showMessage('Incorrect password');return false;}return true;};
    const applyLock=()=>{tbody.querySelectorAll('input,textarea').forEach(el=>el.disabled=!editing);tbody.querySelectorAll('.gp-delete-row').forEach(el=>el.disabled=!editing);add.disabled=!editing;unlock.hidden=editing;lock.hidden=!editing;status.textContent=editing?'Editing enabled':'Read only';};
    const addRow=(data={})=>{
      const row=tbody.insertRow();
      const date=row.insertCell(),dateInput=document.createElement('input');dateInput.type='date';dateInput.className='gp-history-input';dateInput.dataset.transientGpHistory='true';dateInput.value=data.date||'';date.appendChild(dateInput);
      [['Context',data.context],['Information',data.information],['Clinician',data.clinician]].forEach(([label,value])=>{const cell=row.insertCell(),area=document.createElement('textarea');area.className='gp-history-entry no-auto-expand';area.dataset.transientGpHistory='true';area.rows=3;area.setAttribute('aria-label',label);area.value=value||'';cell.appendChild(area);});
      const action=row.insertCell(),del=document.createElement('button');del.type='button';del.className='gp-delete-row';del.textContent='Delete row';del.onclick=()=>{if(!checkPassword())return;row.remove();saveDraft();};action.appendChild(del);applyLock();
    };
    const renderPending=()=>{tbody.innerHTML='';const rows=Array.isArray(window.__pendingGpHistory)?window.__pendingGpHistory:[];rows.forEach(addRow);if(!rows.length)addRow();editing=false;applyLock();};
    window.addEventListener('gp-history-loaded',renderPending);
    open.onclick=()=>consent.classList.add('open');no.onclick=()=>consent.classList.remove('open');
    yes.onclick=()=>{consent.classList.remove('open');loading.hidden=false;loading.style.display='flex';playPrfAudio('sepuraPtpCallAudio');setTimeout(()=>{stopPrfAudio('sepuraPtpCallAudio');loading.hidden=true;loading.style.display='none';renderPending();page.hidden=false;page.style.display='block';document.body.classList.add('gp-history-open');},7000);};
    close.onclick=()=>{editing=false;applyLock();page.hidden=true;page.style.display='none';document.body.classList.remove('gp-history-open');saveDraft();};
    unlock.onclick=()=>{if(!checkPassword())return;editing=true;applyLock();};lock.onclick=()=>{editing=false;applyLock();saveDraft();};
    add.onclick=()=>{if(!editing){showMessage('Enable editing first');return;}if(!checkPassword())return;addRow();saveDraft();};
    renderPending();
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

window.addEventListener('DOMContentLoaded',()=>{
 const open=$('audioControls'),modal=$('audioControlsModal'),slider=$('audioVolume'),value=$('audioVolumeValue'),mute=$('audioMute'),preload=$('preloadAudio'),test=$('testNotificationAudio'),stop=$('stopAllAudio'),status=$('audioControlStatus');if(!open||!modal)return;
 const all=()=>[...document.querySelectorAll('audio')],message=t=>status.textContent=t;
 const apply=()=>{const v=Number(slider.value)/100;all().forEach(a=>{a.volume=v;a.muted=mute.checked;});value.textContent=`${slider.value}%`;try{localStorage.setItem('prf_audio_volume',slider.value);localStorage.setItem('prf_audio_muted',String(mute.checked));}catch{}};
 try{slider.value=localStorage.getItem('prf_audio_volume')||'100';mute.checked=localStorage.getItem('prf_audio_muted')==='true';}catch{}apply();
 open.onclick=()=>modal.classList.add('open');slider.oninput=apply;mute.onchange=apply;
 preload.onclick=()=>{all().forEach(a=>a.load());message('Audio preload requested. Each sound will try MP3, then M4A.');};
 test.onclick=async()=>{apply();const ok=await playPrfAudio('sepuraNotificationAudio');message(ok?'Notification audio played.':'Notification audio could not be played. Check the exact filename and assets folder.');};
 stop.onclick=()=>{all().forEach(a=>{a.pause();a.currentTime=0;});message('All application audio stopped.');};
});

// v24.3 workflow extensions

// Clinical documentation workflow additions for training use.
const prfExtra={contacts:[],medications:[],images:{secondary:[],care:[],vnr:[]},disposition:'',patientCount:1};
function extraField(host,label,kind='text',options=[]){const wrap=document.createElement('div');wrap.className='field';const lab=document.createElement('label');lab.textContent=label;wrap.append(lab);let el;if(kind==='select'){el=document.createElement('select');el.append(new Option('Select…',''));options.forEach(o=>el.add(new Option(o,o)));}else if(kind==='textarea'){el=document.createElement('textarea');}else{el=document.createElement('input');el.type=kind;}el.dataset.key='extra_'+key(label);wrap.append(el);$(host).append(wrap);return el;}
const fieldGroups={
legacyCoiFields:[['COI category','select',['Sepsis','Cardiac arrest','Trauma','Stroke / TIA','STEMI / cardiac','Respiratory','Mental health','Other','Not applicable']],['COI pathway / criteria','textarea'],['COI outcome','select',['Met','Not met','Not assessed','Not applicable']]],
socialFields:[['Hoarding status','select',['No concerns identified','Suspected hoarding','Mild hoarding','Moderate hoarding','Severe hoarding','Unable to assess']],['Living arrangements','select',['Lives alone','Lives with family / partner','Residential care','Nursing care','Supported accommodation','No fixed abode','Other']],['Frailty level','select',['1 Very fit','2 Well','3 Managing well','4 Vulnerable','5 Mildly frail','6 Moderately frail','7 Severely frail','8 Very severely frail','9 Terminally ill','Not assessed']],['Support level','select',['Independent','Occasional assistance','Daily assistance','Continuous assistance','Unknown']],['Support packages','select',['None','Informal family / friends','Domiciliary care','Community nursing','Social services','Residential care','Multiple packages','Unknown']]],
ediFields:[['Ethnicity','select',['White - British','White - Irish','White - Other','Mixed - White and Black Caribbean','Mixed - White and Black African','Mixed - White and Asian','Mixed - Other','Asian - Indian','Asian - Pakistani','Asian - Bangladeshi','Asian - Chinese','Asian - Other','Black - African','Black - Caribbean','Black - Other','Other ethnic group','Prefer not to say','Not known']],['Marital status','select',['Single','Married','Civil partnership','Cohabiting','Divorced','Separated','Widowed','Prefer not to say','Other']],['Sexual orientation','select',['Heterosexual / straight','Gay / lesbian','Bisexual','Other','Prefer not to say','Not known']],['Gender identity','select',['Man','Woman','Non-binary','Other','Prefer not to say','Not known']],['Employment status','select',['Employed','Self-employed','Unemployed','Student','Retired','Unable to work','Other','Unknown']],['Accommodation type','select',['Owner-occupied','Private rental','Social housing','Supported housing','Care home','Temporary accommodation','No fixed abode','Other','Unknown']],['Preferred language','text'],['Interpreter required','select',['Yes','No','Unknown']],['Communication needs','textarea'],['Disability / reasonable adjustments','textarea']],
safeguardingFields:[['Safeguarding concern','select',['No concern identified','Adult safeguarding concern','Child safeguarding concern','Domestic abuse concern','Requires further assessment']],['Safeguarding details / actions','textarea']],
supportFields:[['Existing support / referral','textarea'],['Referral destination','text'],['Follow-up plan','textarea']],
capacityFields:[['Decision-specific capacity assessment','textarea'],['Understand information','select',['Yes','No','Unable to assess']],['Retain information','select',['Yes','No','Unable to assess']],['Use or weigh information','select',['Yes','No','Unable to assess']],['Communicate decision','select',['Yes','No','Unable to assess']],['Best interests rationale / consultation','textarea']],
destinationFields:[['Receiving service / hospital','text'],['Ward / department','text'],['Pre-alert / referral','textarea']],
handoverFields:[['Handover name','text'],['Handover role','text'],['Handover PIN (simulation reference)','text'],['Handover date','date'],['Handover time','time'],['ATMIST / SBAR handover','textarea']],
nonconveyanceFields:[['Non-conveyance outcome','select',['Discharged at scene','Referred to GP','Referred to urgent community response','Referred to other service','Patient declined conveyance','Other']],['Capacity / refusal rationale','textarea'],['Safety-net advice','textarea'],['Referral / follow-up','textarea']],
drugFields:[['Drug name','text'],['JRCALC consulted','select',['Yes','No','Not applicable']],['Date administered','date'],['Time administered','time'],['Dose','text'],['Dose value','select',['mg','micrograms (mcg)','g','mL','units','mmol','other']],['Repeated dose','select',['No','Yes']],['Repeat dose details','text'],['Route','text'],['Who administered','text'],['Reactions / adverse effects','textarea']]
};
Object.entries(fieldGroups).filter(([id])=>id!=='legacyCoiFields').forEach(([id,fields])=>fields.forEach(([label,type,opts])=>extraField(id,label,type,opts||[])));
function toggleExtra(id){const el=$(id);if(el)el.hidden=!el.hidden;}
$('nokToggle').onclick=()=>showPage('nextOfKinPage');$('socialToggle').onclick=()=>showPage('socialPage');$('consentToggle').onclick=()=>showPage('consentLanding');
document.querySelectorAll('[data-toggle-panel]').forEach(b=>b.onclick=()=>toggleExtra(b.dataset.togglePanel));
function renderContacts(){const host=$('nokEntries');host.innerHTML='';prfExtra.contacts.forEach((c,i)=>{const card=document.createElement('div');card.className='contact-card';[['Name','name'],['Relationship','relationship'],['Telephone','telephone'],['Notes','notes']].forEach(([label,k])=>{const box=document.createElement('label');box.textContent=label;const input=document.createElement('input');input.value=c[k]||'';input.oninput=()=>{c[k]=input.value;saveDraft();};box.append(input);card.append(box);});const del=document.createElement('button');del.type='button';del.textContent='Remove contact';del.onclick=()=>{prfExtra.contacts.splice(i,1);renderContacts();saveDraft();};card.append(del);host.append(card);});}
$('addNok').onclick=()=>{prfExtra.contacts.push({});renderContacts();saveDraft();};

function renderDisposition(){document.querySelectorAll('[data-disposition]').forEach(b=>b.classList.toggle('selected',b.dataset.disposition===prfExtra.disposition));$('dispositionStatus').textContent=prfExtra.disposition?`Selected: ${prfExtra.disposition}`:'No disposition selected.';}
document.querySelectorAll('[data-disposition]').forEach(b=>b.onclick=()=>{prfExtra.disposition=b.dataset.disposition;renderDisposition();saveDraft();});
let activeDrug=-1;
const drugInputs=[...$('drugFields').querySelectorAll('[data-key]')];
function commitDrug(){if(activeDrug<0)return;const d=prfExtra.medications[activeDrug];drugInputs.forEach(x=>d[x.dataset.key]=x.value);}
function renderDrugs(){const host=$('drugList');host.innerHTML='';prfExtra.medications.forEach((d,i)=>{const b=document.createElement('button');b.type='button';b.className='record-button';b.classList.add(drugComplete(d)?'drug-complete':'drug-incomplete');b.innerHTML='';const glass=document.createElement('span');glass.className='drug-glass';glass.textContent='⌕';glass.setAttribute('aria-hidden','true');b.append(glass);const label=document.createElement('span');label.textContent=`${d.extra_date_administered||'Date not entered'} ${d.extra_time_administered||'Time not entered'}  |  ${d.extra_drug_name||'Unnamed drug'}`;b.append(label);if(Object.values(d).some(v=>typeof v==='string'&&v.trim())){const mark=document.createElement('span');mark.className='page-marker';b.append(mark);}b.setAttribute('aria-label','Open drug details: '+label.textContent);b.onclick=()=>{commitDrug();activeDrug=i;drugInputs.forEach(x=>x.value=d[x.dataset.key]||'');$('drugEditor').hidden=false;updateDrugSignatureStatus();};host.append(b);});}
$('addDrug').onclick=()=>{commitDrug();prfExtra.medications.push({});activeDrug=prfExtra.medications.length-1;renderDrugs();drugInputs.forEach(x=>x.value='');$('drugEditor').hidden=false;updateDrugSignatureStatus();saveDraft();};
drugInputs.forEach(x=>x.addEventListener('input',()=>{commitDrug();renderDrugs();saveDraft();}));
$('drugDone').onclick=()=>{commitDrug();activeDrug=-1;$('drugEditor').hidden=true;renderDrugs();saveDraft();};$('drugDelete').onclick=()=>{if(activeDrug<0)return;prfExtra.medications.splice(activeDrug,1);activeDrug=-1;$('drugEditor').hidden=true;renderDrugs();saveDraft();};
// Store small image attachments in the case JSON; browsers may limit local storage.
function setupImages(kind,inputId,previewId){const input=$(inputId),preview=$(previewId);function render(){preview.innerHTML='';prfExtra.images[kind].forEach((f,i)=>{const wrap=document.createElement('div');wrap.className='attachment';const img=document.createElement('img');img.src=f.data;img.alt=f.name;wrap.append(img);const del=document.createElement('button');del.type='button';del.textContent='Remove';del.onclick=()=>{prfExtra.images[kind].splice(i,1);render();saveDraft();};wrap.append(del);preview.append(wrap);});}input.onchange=async()=>{for(const f of [...input.files]){if(!f.type.startsWith('image/'))continue;if(f.size>1200000){alert('For reliable local saving, choose images under 1.2 MB.');continue;}const data=await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(f);});prfExtra.images[kind].push({name:f.name,data});}render();try{saveDraft();}catch(e){alert('Browser storage full. Export the JSON case to preserve your work.');}input.value='';};return render;}
const refreshSecondary=setupImages('secondary','secondaryUpload','secondaryPreview'),refreshCare=setupImages('care','careUpload','carePreview');
// Ensure NEWS2 Scale 2 is selected only where clinically indicated and the alternative is disabled.
let scale2Confirmed=false;
function applyScale(){const rows=[...document.querySelectorAll('#news23Rows .news-chart tbody tr')];if(rows.length<3)return;rows[1].classList.toggle('scale-inactive',scale2Confirmed);rows[2].classList.toggle('scale-inactive',!scale2Confirmed);rows[1].querySelectorAll('td').forEach(td=>td.style.pointerEvents='auto');rows[2].querySelectorAll('td').forEach(td=>td.style.pointerEvents='auto');}
document.addEventListener('DOMContentLoaded',()=>{const previousOpenNews=window.openNews23;window.openNews23=button=>{previousOpenNews(button);scale2Confirmed=false;applyScale();scale2Confirmed=false;applyScale();};});
const newsDoneButton=$('news23Done');newsDoneButton.addEventListener('click',e=>{const rows=[...document.querySelectorAll('#news23Rows .news-chart tbody tr')];const required=[0,scale2Confirmed?2:1,3,4,5,6,7];if(required.some(i=>!rows[i]?.querySelector('.selected'))){e.preventDefault();e.stopImmediatePropagation();alert('Complete every active NEWS2 parameter before saving.');}},true);
function checkCase(){commitDrug();const f=collect().fields;const missing=[];const required=[['Ethnicity','extra_ethnicity'],['Care plan','care_plan'],['Disposition',null],['Drug sign-off',null]];if(!f.extra_ethnicity)missing.push('Ethnicity');if(!f.care_plan?.trim())missing.push('Care plan');if(!prfExtra.disposition)missing.push('Disposition');if(prfExtra.medications.some(d=>!d.signatureImage))missing.push('Drug sign-off');if(prfExtra.disposition==='Conveyance'){if(!f.destination||!f.extra_receiving_service_hospital||!f.extra_ward_department)missing.push('Destination details');if(!f.extra_handover_name||!f.extra_handover_role||!f.extra_handover_date||!f.handover_signed)missing.push('Handover sign-off');if(!prfExtra.handoverSignature)missing.push('Receiving clinician signature');}if(prfExtra.disposition==='Non-conveyance'){if(!prfExtra.patientSignature)missing.push('Patient signature');if(!(prfExtra.images.vnr||[]).length)missing.push('VNR / discharge form');}return missing;}
function showOverview(){const f=collect().fields;const missing=checkCase();$('overviewContents').innerHTML='';const summary=document.createElement('p');summary.textContent=`Case ${$('caseId').textContent} · ${f.patient_name||'Patient not entered'} · ${prfExtra.disposition||'No disposition'} · ${prfExtra.medications.length} drug records · ${prfExtra.patientCount} patient(s)`;$('overviewContents').append(summary);const status=document.createElement('p');status.className=missing.length?'validation-error':'validation-ok';status.textContent=missing.length?'AQI mandatory fields outstanding: '+missing.join(', '):'All configured AQI mandatory fields completed.';$('overviewContents').append(status);}
$('caseOverview').onclick=()=>{showOverview();showPage('overview');};$('validateCase').onclick=showOverview;
$('addPatientToCase').onclick=()=>{alert('This case currently stores one active patient record. To avoid mixing clinical records, create a separate case for another patient.');};
// Generate a simulation handover reference, not a professional registration PIN.
const pin=$('handoverFields').querySelector('[data-key="extra_handover_pin_simulation_reference"]');if(pin){pin.readOnly=true;pin.placeholder='Generated on entry';$('handoverPanel').addEventListener('click',()=>{if(!pin.value){pin.value='SIM-'+Math.random().toString(36).slice(2,8).toUpperCase();saveDraft();}});}
const collectOriginal=collect;collect=function(){commitDrug();const d=collectOriginal();d.extra=JSON.parse(JSON.stringify(prfExtra));return d;};
const populateOriginal=populate;populate=function(d){populateOriginal(d);Object.assign(prfExtra,{contacts:[],medications:[],images:{secondary:[],care:[],vnr:[]},disposition:'',patientCount:1},d.extra||{});prfExtra.images=Object.assign({secondary:[],care:[]},prfExtra.images||{});activeDrug=-1;$('drugEditor').hidden=true;renderContacts();renderDrugs();renderDisposition();refreshSecondary();refreshCare();};
// Legacy local drafts are upgraded without discarding their existing fields.
try{const saved=JSON.parse(localStorage.getItem('prf_current')||'null');if(saved?.extra)populate(saved);}catch{}
renderContacts();renderDrugs();renderDisposition();
// Make a handover confirmation explicit; the generated simulation reference is not an HCPC PIN.

const navSymbols={incident:'⚑',patient:'♟',history:'▤',primary:'✚',secondary:'⌕',observations:'⌕',consent:'✓',trauma:'⚠',interventions:'✦',drugs:'✚',als:'↻',careplan:'▤',disposition:'➜',coi:'▣',impression:'⌕'};
document.querySelectorAll('#nav .nav-button').forEach(b=>{const symbol=document.createElement('span');symbol.className='nav-symbol';symbol.textContent=navSymbols[b.dataset.page]||'•';b.append(symbol);});
const nhsField=document.querySelector('#patientGrid [data-key="nhs_number"]')?.closest('.field');if(nhsField){const gp=$('openGpHistory');nhsField.appendChild(gp);gp.classList.add('gp-under-nhs');}


// v24.15.0 COI category workspaces and dynamic completed-page indicators.
const coiNames=['Sepsis','Cardiac Arrest','Trauma','Stroke / TIA','STEMI / Cardiac','Respiratory','Mental Health','Other'];
const coiRecords={};let selectedCoi=null;
const coiHolder=$('coiCategories'),coiDetail=$('coiDetail');
function coiFilled(name){const d=coiRecords[name]||{};return Boolean((d.criteria||'').trim()||(d.outcome||'').trim()||(d.notes||'').trim()||(d.ppciCriteria||'').trim()||(d.ppciOutcome||'').trim());}
function renderCoi(){coiHolder.innerHTML='';coiNames.forEach(name=>{const button=document.createElement('button');button.type='button';button.className='coi-category';button.textContent=name;if(coiFilled(name)){const marker=document.createElement('span');marker.className='page-marker';marker.title='Information recorded';marker.setAttribute('aria-label','Information recorded');button.append(marker);}button.onclick=()=>{selectedCoi=name;const d=coiRecords[name]||{};$('coiDetailTitle').textContent=name+' pathway';$('coiCriteria').value=d.criteria||'';$('coiOutcome').value=d.outcome||'';$('coiNotes').value=d.notes||'';$('ppciSection').hidden=!name.toLowerCase().includes('stemi');$('ppciFields').hidden=true;coiDetail.hidden=false;renderCoi();};if(selectedCoi===name)button.classList.add('selected');coiHolder.append(button);});updateNavMarkers();}
function updateCoiRecord(){if(!selectedCoi)return;coiRecords[selectedCoi]={criteria:$('coiCriteria').value,outcome:$('coiOutcome').value,notes:$('coiNotes').value};renderCoi();saveDraft();}
['coiCriteria','coiOutcome','coiNotes'].forEach(id=>$(id).addEventListener('input',updateCoiRecord));$('coiClose').onclick=()=>{coiDetail.hidden=true;selectedCoi=null;renderCoi();};
const markerExcluded=new Set(['coiCriteria','coiOutcome','coiNotes']);
function hasContent(page){if(page==='coi')return coiNames.some(coiFilled);const section=$(page);if(!section)return false;return [...section.querySelectorAll('input,textarea,select')].some(el=>{if(el.closest('#coiDetail')||el.type==='file'||el.type==='hidden'||el.disabled)return false;if(el.type==='checkbox'||el.type==='radio')return el.checked;return Boolean((el.value||'').trim());})||(page==='drugs'&&prfExtra.medications.some(d=>Object.values(d).some(v=>String(v||'').trim())))||(page==='patient'&&prfExtra.contacts.some(d=>Object.values(d).some(v=>String(v||'').trim())))||(page==='disposition'&&Boolean(prfExtra.disposition));}
function updateNavMarkers(){document.querySelectorAll('#nav .nav-button').forEach(b=>{let marker=b.querySelector('.page-marker');const filled=hasContent(b.dataset.page);if(filled&&!marker){marker=document.createElement('span');marker.className='page-marker';marker.title='Information recorded';marker.setAttribute('aria-label','Information recorded');b.append(marker);}else if(!filled&&marker)marker.remove();});}
document.addEventListener('input',()=>queueMicrotask(updateNavMarkers));document.addEventListener('change',()=>queueMicrotask(updateNavMarkers));document.addEventListener('click',()=>setTimeout(updateNavMarkers,0));
const originalCollectV243=collect;collect=function(){const d=originalCollectV243();d.coiRecords=JSON.parse(JSON.stringify(coiRecords));return d;};
const originalPopulateV243=populate;populate=function(d){originalPopulateV243(d);Object.keys(coiRecords).forEach(k=>delete coiRecords[k]);Object.assign(coiRecords,d.coiRecords||{});selectedCoi=null;coiDetail.hidden=true;renderCoi();updateNavMarkers();};
try{const last=JSON.parse(localStorage.getItem('prf_current')||'null');if(last?.coiRecords)Object.assign(coiRecords,last.coiRecords);}catch{}
renderCoi();
// A4-style case overview intentionally excludes all GP History records and access details.
function overviewText(parent,title,value){const line=document.createElement('div');line.className='overview-line';const strong=document.createElement('strong');strong.textContent=title;const val=document.createElement('div');val.textContent=value===true?'Yes':value===false?'No':String(value??'')||'Not recorded';line.append(strong,val);parent.append(line);}
function overviewSection(parent,title,entries){const section=document.createElement('section');section.className='overview-section';const heading=document.createElement('h2');heading.textContent=title;section.append(heading);entries.forEach(([label,value])=>overviewText(section,label,value));parent.append(section);}
function overviewFieldEntries(page){const section=$(page);if(!section)return [];return [...section.querySelectorAll('[data-key]')].filter(el=>!el.closest('.gp-history-page')&&!el.dataset.key.startsWith('gp_')&&el.type!=='file'&&el.type!=='radio').map(el=>{const label=el.closest('.field')?.querySelector('label')?.textContent?.trim()||el.dataset.key.replaceAll('_',' ');return [label,el.type==='checkbox'?el.checked:el.value];});}
function buildCaseOverview(){commitDrug();const root=$('overviewContents');root.innerHTML='';const title=document.createElement('header');title.className='overview-title';const h=document.createElement('h1');h.textContent='Patient Report Form';const subtitle=document.createElement('p');subtitle.textContent='Case '+$('caseId').textContent+' | Practice PRF v24.15.0';title.append(h,subtitle);root.append(title);
const sections=[['Incident','incident'],['Patient','patient'],['Next of kin','nextOfKinPage'],['Social','socialPage'],['Impressions','impression'],['History','history'],['Primary survey','primary'],['Secondary survey','secondary'],['Observations','observations'],['Consent and capacity','consent'],['Trauma','trauma'],['Interventions','interventions'],['ALS','als'],['Care plan','careplan'],['Disposition','disposition']];
sections.forEach(([title,id])=>{const entries=overviewFieldEntries(id);if(id==='patient')prfExtra.contacts.forEach((d,i)=>entries.push(['Next of kin '+(i+1),Object.entries(d).map(([k,v])=>k+': '+v).join(' | ')]));if(id==='disposition')entries.unshift(['Selected disposition',prfExtra.disposition]);overviewSection(root,title,entries);});
const coiEntries=coiNames.flatMap(name=>{const d=coiRecords[name];return d&&coiFilled(name)?[[name+' - Pathway / criteria',d.criteria], [name+' - Outcome',d.outcome], [name+' - Notes',d.notes],[name+' - PPCI criteria',d.ppciCriteria],[name+' - PPCI outcome',d.ppciOutcome]]:[];});overviewSection(root,'Clinical Outcome Indicators',coiEntries);
const obs=[...$('obsTable').tBodies[0].rows].map((row,i)=>['Observation '+(i+1),[...row.querySelectorAll('input,textarea,button')].filter(x=>!x.classList.contains('row-delete')).map(x=>x.value||x.textContent).join(' | ')]);overviewSection(root,'Observation records',obs);const reactions=[...$('obsTable').tBodies[0].rows].flatMap((row,i)=>{const b=row.querySelector('.pupil-button');if(!b)return [];return [['Observation '+(i+1)+' - Pupil reactions',`Left: ${b.dataset.leftReaction||'Not assessed'}; Right: ${b.dataset.rightReaction||'Not assessed'}`]];});overviewSection(root,'Pupil reactions',reactions);
const drugs=prfExtra.medications.flatMap((d,i)=>Object.entries(d).filter(([k,v])=>k!=='signatureImage'&&!String(v||'').startsWith('data:image/')).map(([k,v])=>['Drug '+(i+1)+' - '+k.replace(/^extra_/,'').replaceAll('_',' '),v]));overviewSection(root,'Medication administration',drugs);
const clinicians=collectClinicians().flatMap((d,i)=>Object.entries(d).filter(([k])=>k!=='signature'&&k!=='id').map(([k,v])=>['Clinician '+(i+1)+' - '+k,v]));overviewSection(root,'Clinician sign-off',clinicians);
const missing=checkCase();overviewSection(root,'Quality indicators',[['Outstanding mandatory fields',missing.join(', ')||'None']]);
const note=document.createElement('p');note.className='overview-exclusion';note.textContent='GP History records are intentionally excluded from this case overview and printout.';root.append(note);appendOverviewAttachments(root);
}
$('caseOverview').onclick=()=>{buildCaseOverview();showPage('overview');};$('validateCase').onclick=buildCaseOverview;$('overviewBack').onclick=()=>showPage('incident');
$('overviewPrint').onclick=()=>{buildCaseOverview();document.body.classList.add('overview-print');window.print();};window.addEventListener('afterprint',()=>document.body.classList.remove('overview-print'));
// Make a PDF-like view of all available fields without exposing GP History.

window.addEventListener("load",()=>setTimeout(updateNavMarkers,100));

// v24.15.0 workflow and usability enhancements
// Convert the generated free-text DOB field into a native calendar/date-wheel input.
const oldDob=document.querySelector('#patientGrid [data-key="date_of_birth"]');
if(oldDob&&oldDob.tagName==='TEXTAREA'){const dateInput=document.createElement('input');dateInput.type='date';dateInput.dataset.key='date_of_birth';dateInput.id='patientDobPicker';dateInput.value=oldDob.value;oldDob.replaceWith(dateInput);}
// Hoarding status uses the same single-choice tiles as social/EDI fields.
const oldHoard=document.querySelector('#patientGrid [data-key="hoarding_status"]');
if(oldHoard&&oldHoard.tagName==='TEXTAREA'){const select=document.createElement('select');select.dataset.key='hoarding_status';['Select an option','No concerns identified','Suspected hoarding','Mild hoarding','Moderate hoarding','Severe hoarding','Unable to assess'].forEach((label,i)=>select.add(new Option(label,i?label:'')));oldHoard.replaceWith(select);}
const dobControl=document.querySelector('#patientGrid [data-key="date_of_birth"]');
const ageControl=document.querySelector('#patientGrid [data-key="age"]');
if(dobControl&&ageControl){dobControl.type='date';dobControl.setAttribute('aria-label','Date of birth, open date picker');dobControl.classList.add('dob-picker');ageControl.readOnly=true;ageControl.title='Calculated from date of birth';const updateAge=()=>{if(!dobControl.value){ageControl.value='';return;}const parts=dobControl.value.split('-').map(Number);if(parts.length!==3||parts.some(x=>!x))return;const birth=new Date(parts[0],parts[1]-1,parts[2]);const now=new Date();if(birth>now||birth.getFullYear()!==parts[0]||birth.getMonth()!==parts[1]-1||birth.getDate()!==parts[2]){ageControl.value='';return;}let years=now.getFullYear()-parts[0];if(now.getMonth()<birth.getMonth()||(now.getMonth()===birth.getMonth()&&now.getDate()<birth.getDate()))years--;ageControl.value=String(years);};dobControl.addEventListener('change',()=>{updateAge();saveDraft();});dobControl.addEventListener('input',updateAge);window.addEventListener('load',updateAge);document.addEventListener('click',()=>{if(dobControl.value&&!ageControl.value)updateAge();});}
const allergySource=null;
function updateAllergyBanner(){const value=(allergySource?.value||'').trim();$('drugAllergyValue').textContent=value||'Not recorded. Check and document allergy status before administering medication.';$('drugAllergyBanner').classList.toggle('allergy-none',!value);}
allergySource?.addEventListener('input',updateAllergyBanner);updateAllergyBanner();
$('clinicianSignoffOpen').onclick=()=>showPage('clinicianSignoffPage');$('clinicianSignoffBack').onclick=()=>showPage('disposition');
const dispositionColumns=document.querySelector('#disposition .disposition-columns');
function applyDispositionView(){const selection=prfExtra.disposition;dispositionColumns.classList.toggle('decision-made',Boolean(selection));dispositionColumns.querySelectorAll(':scope > .subpanel').forEach(panel=>{const isConvey=panel.querySelector('[data-disposition="Conveyance"]');panel.classList.toggle('disposition-chosen',selection===(isConvey?'Conveyance':'Non-conveyance'));});}
document.querySelectorAll('[data-disposition]').forEach(b=>b.addEventListener('click',()=>setTimeout(applyDispositionView,0)));applyDispositionView();
// Replace eligible dropdowns with a single choice screen with a red close control.
const choiceModal=$('choiceModal'),choiceTitle=$('choiceTitle'),choiceOptions=$('choiceOptions');let choiceOrigin=null;
const eligibleChoiceLabels=['marital status','sexual orientation','gender identity','employment status','accommodation type','ethnicity','hoarding status','frailty level','support level','support packages','living arrangements','interpreter required','safeguarding concern','non-conveyance outcome','coi outcome','capacity outcome','destination','consent','communication needs','jrcalc consulted','jr calc consulted','jrcalc','repeated dose','route','dose value','understand information','retain information','use or weigh information','communicate decision','decision / outcome'];
function enhanceChoices(){document.querySelectorAll('select').forEach(select=>{if(select.dataset.choiceEnhanced)return;const field=select.closest('.field');const label=field?.querySelector('label')?.textContent?.trim()||'';if(!eligibleChoiceLabels.some(x=>label.toLowerCase().includes(x)))return;if(select.options.length<3)return;select.dataset.choiceEnhanced='true';select.classList.add('choice-original');const trigger=document.createElement('button');trigger.type='button';trigger.className='choice-trigger';trigger.textContent=select.selectedOptions[0]?.textContent||'Select an option';trigger.setAttribute('aria-label','Choose '+label);select.insertAdjacentElement('afterend',trigger);const sync=()=>{trigger.textContent=select.selectedOptions[0]?.textContent||'Select an option';trigger.classList.toggle('has-choice',Boolean(select.value));};select.addEventListener('change',sync);trigger.onclick=()=>{choiceOrigin=select;choiceTitle.textContent=label;choiceOptions.innerHTML='';$('choiceFrailtyImage').hidden=!label.toLowerCase().includes('frailty');[...select.options].filter(o=>o.value).forEach(option=>{const b=document.createElement('button');b.type='button';b.className='choice-tile';b.textContent=option.textContent;const description=choiceDescriptions(label,option.textContent);if(description){const detail=document.createElement('small');detail.textContent=description;b.append(detail);}b.classList.toggle('chosen',select.value===option.value);b.onclick=()=>{select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));choiceModal.classList.remove('open');sync();saveDraft();};choiceOptions.append(b);});choiceModal.classList.add('open');choiceOptions.querySelector('button')?.focus();};sync();});}
$('choiceClose').onclick=()=>choiceModal.classList.remove('open');choiceModal.addEventListener('click',e=>{if(e.target===choiceModal)choiceModal.classList.remove('open');});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&choiceModal.classList.contains('open'))choiceModal.classList.remove('open');});enhanceChoices();
// Reconcile derived UI after opening an existing case or clearing it.
const previousPopulateV244=populate;populate=function(data){previousPopulateV244(data);enhanceChoices();document.querySelectorAll('select.choice-original').forEach(s=>s.dispatchEvent(new Event('change')));dobControl?.dispatchEvent(new Event('input'));updateAllergyBanner();applyDispositionView();updateNavMarkers();};
// Ensure the history tile receives the same folded-page marker logic as other sections.
updateNavMarkers();
// v24.15.0 interactive training workflows
function choiceDescriptions(label, option){
 const l=label.toLowerCase(),v=option.toLowerCase();
 if(l.includes('frailty')){const descriptions=['Very fit: robust, active, energetic and motivated.','Well: no active disease symptoms, exercises occasionally.','Managing well: medical problems controlled; not regularly active beyond routine walking.','Vulnerable: independent but symptoms limit activities; often slowed or tired.','Mildly frail: evident slowing; needs help with higher-order activities.','Moderately frail: needs help with outside activities and keeping house.','Severely frail: completely dependent for personal care but generally stable.','Very severely frail: completely dependent and approaching end of life.','Terminally ill: approaching end of life; otherwise not evidently frail.'];const n=parseInt(v,10);return n>=1&&n<=9?descriptions[n-1]:'Use clinical judgement; record why not assessed.';}
 if(l.includes('hoarding'))return {'no concerns identified':'No evidence of accumulation affecting safe use of the home.','suspected hoarding':'Possible accumulation; further assessment needed.','mild hoarding':'Some clutter, essential rooms remain usable.','moderate hoarding':'Clutter restricts access or normal household activities.','severe hoarding':'Significant safety, access, hygiene or fire risk.','unable to assess':'Unable to assess home circumstances.'}[v]||'';
 if(l.includes('support level'))return {'independent':'Manages activities of daily living without routine help.','occasional assistance':'Needs intermittent support for selected tasks.','daily assistance':'Requires help with everyday tasks on most days.','continuous assistance':'Needs sustained support or supervision.','unknown':'Support requirements not established.'}[v]||'';
 if(l.includes('capacity')||['understand information','retain information','use or weigh information','communicate decision'].some(s=>l.includes(s)))return 'Record the decision-specific evidence and any communication support used.';
 return '';
}
function drugComplete(d){return ['extra_drug_name','extra_jrcalc_consulted','extra_date_administered','extra_time_administered','extra_dose','extra_dose_value','extra_route','extra_who_administered','extra_repeated_dose'].every(k=>String(d[k]||'').trim())&&Boolean(d.signatureImage);}
function updateDrugSignatureStatus(){$('drugSignStatus').textContent=activeDrug>=0&&prfExtra.medications[activeDrug]?.signatureImage?'✓ Signature recorded':'No signature recorded';}
$('treatConsent').onclick=()=>{const choice=document.querySelector('[data-key="capacity_outcome"]');if(choice){choice.value='Treat with consent';choice.dispatchEvent(new Event('change',{bubbles:true}));}$('consentLandingStatus').textContent='Treat with consent selected and recorded.';saveDraft();updateSubpageMarkers();};
$('assessConsent').onclick=()=>{showPage('consent');updateSubpageMarkers();};
// Large pen/touch signature surface. Empty strokes do not count as signed.
const sigCanvas=$('signaturePad'),sigCtx=sigCanvas.getContext('2d');let sigTarget='',sigDrawing=false,sigHasInk=false;
sigCtx.lineWidth=4;sigCtx.lineCap='round';sigCtx.strokeStyle='#17202a';
function openSignature(target,title){sigTarget=target;$('signatureTitle').textContent=title;sigCtx.clearRect(0,0,sigCanvas.width,sigCanvas.height);sigHasInk=false;const data=target==='drug'?prfExtra.medications[activeDrug]?.signatureImage:target==='handover'?prfExtra.handoverSignature:prfExtra.patientSignature;if(data){const image=new Image();image.onload=()=>sigCtx.drawImage(image,0,0,sigCanvas.width,sigCanvas.height);image.src=data;sigHasInk=true;}$('signatureModal').classList.add('open');}
function sigPoint(e){const r=sigCanvas.getBoundingClientRect();return [(e.clientX-r.left)*sigCanvas.width/r.width,(e.clientY-r.top)*sigCanvas.height/r.height];}
sigCanvas.addEventListener('pointerdown',e=>{sigDrawing=true;sigCanvas.setPointerCapture(e.pointerId);sigCtx.beginPath();sigCtx.moveTo(...sigPoint(e));e.preventDefault();});
sigCanvas.addEventListener('pointermove',e=>{if(!sigDrawing)return;sigCtx.lineTo(...sigPoint(e));sigCtx.stroke();sigHasInk=true;e.preventDefault();});
sigCanvas.addEventListener('pointerup',()=>sigDrawing=false);sigCanvas.addEventListener('pointercancel',()=>sigDrawing=false);
$('signatureClear').onclick=()=>{sigCtx.clearRect(0,0,sigCanvas.width,sigCanvas.height);sigHasInk=false;};
$('signatureClose').onclick=()=>$('signatureModal').classList.remove('open');
$('signatureSave').onclick=()=>{const value=sigHasInk?sigCanvas.toDataURL('image/png'):'';if(sigTarget==='drug'&&activeDrug>=0)prfExtra.medications[activeDrug].signatureImage=value;else if(sigTarget==='handover')prfExtra.handoverSignature=value;else if(sigTarget==='patient')prfExtra.patientSignature=value;$('signatureModal').classList.remove('open');updateSignatureStatuses();renderDrugs();saveDraft();updateSubpageMarkers();};
$('drugSignOpen').onclick=()=>{if(activeDrug>=0)openSignature('drug','Drug administration signature');};
$('handoverSignOpen').onclick=()=>openSignature('handover','Receiving clinician handover signature');
$('patientSignOpen').onclick=()=>openSignature('patient','Patient non-conveyance signature');
function updateSignatureStatuses(){updateDrugSignatureStatus();$('handoverSignStatus').textContent=prfExtra.handoverSignature?'✓ Signed':'Signature required';$('patientSignStatus').textContent=prfExtra.patientSignature?'✓ Signed':'Signature required';}
function showAlsDocument(path,title){const url=new URL(path,location.href).href;$('alsGuideTitle').textContent=title;$('alsGuideDocument').data=url;$('alsGuideExternal').href=url;$('alsGuideModal').classList.add('open');}
$('alsGuideClose').onclick=()=>{$('alsGuideModal').classList.remove('open');$('alsGuideDocument').removeAttribute('data');showPage('als');};
// Persist discharge-form attachments with the other case images.
function renderVnr(){const host=$('vnrPreview');host.innerHTML='';(prfExtra.images.vnr||[]).forEach((file,index)=>{const card=document.createElement('div');card.className='attachment';if(file.data.startsWith('data:image/')){const image=document.createElement('img');image.src=file.data;image.alt=file.name;card.append(image);}else{const label=document.createElement('p');label.textContent='PDF: '+file.name;card.append(label);}const remove=document.createElement('button');remove.type='button';remove.textContent='Remove';remove.onclick=()=>{prfExtra.images.vnr.splice(index,1);renderVnr();saveDraft();};card.append(remove);host.append(card);});}
$('vnrUpload').addEventListener('change',async e=>{prfExtra.images.vnr=prfExtra.images.vnr||[];for(const file of [...e.target.files]){if(!file.type.startsWith('image/')&&file.type!=='application/pdf')continue;if(file.size>1200000){alert('File too large for local case storage (1.2 MB maximum).');continue;}const data=await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(file);});prfExtra.images.vnr.push({name:file.name,data});}renderVnr();try{saveDraft();}catch{alert('Local storage full. Export case JSON to preserve attachments.');}e.target.value='';updateSubpageMarkers();});
function appendOverviewAttachments(root){const attachments=[['Secondary survey',prfExtra.images.secondary||[]],['Care plan',prfExtra.images.care||[]],['VNR / discharge form',prfExtra.images.vnr||[]]];const signatures=[['Drug administration',...prfExtra.medications.map((d,i)=>({name:'Drug '+(i+1),data:d.signatureImage})).filter(x=>x.data)],['Receiving clinician',prfExtra.handoverSignature],['Patient',prfExtra.patientSignature]];
 for(const [title,files] of attachments){if(!files.length)continue;const section=document.createElement('section');section.className='overview-section';const heading=document.createElement('h2');heading.textContent=title+' attachments';section.append(heading);files.forEach(f=>{const label=document.createElement('p');label.textContent=f.name;section.append(label);if(f.data?.startsWith('data:image/')){const img=document.createElement('img');img.className='overview-attachment';img.src=f.data;img.alt=f.name;section.append(img);}else{const object=document.createElement('object');object.type='application/pdf';object.data=f.data;object.className='overview-pdf';object.setAttribute('aria-label',f.name);const fallback=document.createElement('p');fallback.textContent='PDF preview not supported in this browser; file is retained in the exported case JSON.';object.append(fallback);section.append(object);}});root.append(section);}
 const signed=document.createElement('section');signed.className='overview-section';const heading=document.createElement('h2');heading.textContent='Signatures';signed.append(heading);prfExtra.medications.forEach((d,i)=>{if(d.signatureImage){const label=document.createElement('p');label.textContent='Drug '+(i+1);signed.append(label);const img=document.createElement('img');img.src=d.signatureImage;img.className='overview-signature';signed.append(img);}});for(const [label,data] of [['Receiving clinician',prfExtra.handoverSignature],['Patient',prfExtra.patientSignature]])if(data){const title=document.createElement('p');title.textContent=label;signed.append(title);const img=document.createElement('img');img.src=data;img.className='overview-signature';signed.append(img);}root.append(signed);
}
// Folded-page symbols for patient subpages and records.
function updateSubpageMarkers(){const tests=[['nokToggle',prfExtra.contacts.some(c=>Object.values(c).some(v=>String(v||'').trim()))],['socialToggle',[...$('socialPage').querySelectorAll('[data-key]')].some(x=>String(x.value||'').trim())],['consentToggle',[...$('consent').querySelectorAll('[data-key]')].some(x=>x.type==='checkbox'?x.checked:String(x.value||'').trim())]];tests.forEach(([id,filled])=>{const b=$(id);let marker=b.querySelector('.page-marker');if(filled&&!marker){marker=document.createElement('span');marker.className='page-marker';b.append(marker);}else if(!filled&&marker)marker.remove();});document.querySelectorAll('#drugList .record-button').forEach((b,i)=>{const filled=Object.values(prfExtra.medications[i]||{}).some(v=>typeof v==='string'&&v.trim());let marker=b.querySelector('.page-marker');if(filled&&!marker){marker=document.createElement('span');marker.className='page-marker';b.append(marker);}else if(!filled&&marker)marker.remove();});}
document.addEventListener('input',()=>setTimeout(updateSubpageMarkers,0));document.addEventListener('change',()=>setTimeout(updateSubpageMarkers,0));document.addEventListener('click',()=>setTimeout(updateSubpageMarkers,0));
const originalPopulateV245=populate;populate=function(data){originalPopulateV245(data);prfExtra.images.vnr=prfExtra.images.vnr||[];renderVnr();updateSignatureStatuses();updateSubpageMarkers();};
try{const last=JSON.parse(localStorage.getItem('prf_current')||'null');if(last?.extra){prfExtra.handoverSignature=last.extra.handoverSignature||'';prfExtra.patientSignature=last.extra.patientSignature||'';prfExtra.images.vnr=last.extra.images?.vnr||[];}}catch{}
renderVnr();updateSignatureStatuses();updateSubpageMarkers();
// v24.15.0: quality indicators, impressions, PPCI and selection state.
$('ppciToggle').onclick=()=>{$('ppciModal').classList.add('open');};
let impressions=[];
function renderImpressions(){const host=$('impressionEntries');host.innerHTML='';impressions.forEach((d,i)=>{const row=document.createElement('div');row.className='impression-row';const name=document.createElement('input');name.type='text';name.placeholder='Suspected diagnosis';name.value=d.diagnosis||'';name.oninput=()=>{d.diagnosis=name.value;saveDraft();updateNavMarkers();};const notes=document.createElement('button');notes.type='button';notes.textContent='▤ Notes';notes.className='impression-notes';const detail=document.createElement('div');detail.className='impression-detail';detail.hidden=true;const area=document.createElement('textarea');area.placeholder='Optional clinical rationale / differential diagnoses';area.value=d.rationale||'';area.oninput=()=>{d.rationale=area.value;notes.classList.toggle('has-notes',!!area.value.trim());saveDraft();};notes.classList.toggle('has-notes',!!area.value.trim());notes.onclick=()=>detail.hidden=!detail.hidden;detail.append(area);const remove=document.createElement('button');remove.type='button';remove.textContent='×';remove.setAttribute('aria-label','Remove impression');remove.onclick=()=>{impressions.splice(i,1);renderImpressions();saveDraft();};row.append(name,notes,remove,detail);host.append(row);});}
$('addImpression').onclick=()=>{impressions.push({diagnosis:'',rationale:''});renderImpressions();saveDraft();};
const collect246=collect;collect=function(){const d=collect246();d.impressions=impressions.map(x=>({...x}));return d;};
const populate246=populate;populate=function(d){populate246(d);impressions=(d.impressions||[]).map(x=>({...x}));renderImpressions();updateAqi();};
const hasContent246=hasContent;hasContent=function(page){return page==='impression'?impressions.some(d=>Object.values(d).some(v=>String(v||'').trim())):hasContent246(page);};
function hasValue(k){const el=document.querySelector(`[data-key="${k}"]`);return Boolean(el&&String(el.value||'').trim());}
function filledRows(){return [...$('obsTable').tBodies[0].rows].filter(r=>[...r.querySelectorAll('input,textarea,select')].some(x=>x.type==='checkbox'?x.checked:String(x.value||'').trim())).length;}
function surveyComplete(){const section=$('primary');return [...section.querySelectorAll('input,textarea,select')].some(x=>x.type==='checkbox'?x.checked:String(x.value||'').trim());}
function clinicianComplete(){const cards=[...document.querySelectorAll('.clinician-card')];return cards.length>0&&cards.every(card=>{const fields=[...card.querySelectorAll('[data-clinician-field]')];const identity=fields.filter(el=>/name|role|pin/i.test(el.dataset.clinicianField||''));const identityDone=identity.length>=2&&identity.every(el=>el.value.trim());const canvas=card.querySelector('canvas');let signed=false;if(canvas){const context=canvas.getContext('2d',{willReadFrequently:true});const pixels=context.getImageData(0,0,canvas.width,canvas.height).data;for(let i=3;i<pixels.length;i+=4){if(pixels[i]>0){signed=true;break;}}}return identityDone&&signed;});}
function aqiItems(){const consentChoice=document.querySelector('[data-key="capacity_outcome"]')?.value||'';const consentLanding=($('consentLandingStatus')?.textContent||'').includes('selected');const handover=document.querySelector('[data-key="extra_handover_name"]')?.value?.trim()&&document.querySelector('[data-key="extra_handover_role"]')?.value?.trim();const destination=hasValue('destination')&&hasValue('extra_receiving_service_hospital');const disp=prfExtra.disposition;return [
['Time at patient',hasValue('patient_contact'),'incident',()=>{$('timingsModal').classList.add('open');}],
['Call sign',hasValue('cad_call_sign'),'incident'],
['Patient name',hasValue('patient_name'),'patient'],
['Date of birth',hasValue('date_of_birth'),'patient'],
['Allergies',hasValue('allergies'),'patient'],
['Consent option',Boolean(consentChoice||consentLanding),'consentLanding'],
['Ethnicity',hasValue('extra_ethnicity'),'socialPage',()=>{$('ediPanel').hidden=false;}],
['Presenting complaint',hasValue('presenting_complaint'),'history'],
['Primary survey',surveyComplete(),'primary'],
['Secondary survey notes',hasValue('secondary_findings'),'secondary'],
['At least 2 observation rows',filledRows()>=2,'observations'],
['Care plan',hasValue('care_plan'),'careplan'],
['Conveyance or non-conveyance',Boolean(disp),'disposition'],
['Applicable disposition signature',disp==='Conveyance'?Boolean(destination&&handover&&prfExtra.handoverSignature):disp==='Non-conveyance'?Boolean(prfExtra.patientSignature):false,'disposition'],
['All clinicians sign-off',clinicianComplete(),'clinicianSignoffPage']
];}
function updateAqi(){const list=$('aqiList');list.innerHTML='';const items=aqiItems();items.forEach(([label,done,page,action])=>{const row=document.createElement('div');row.className='aqi-row '+(done?'aqi-done':'aqi-missing');const indicator=document.createElement('span');indicator.className='aqi-indicator';indicator.textContent=done?'✓':'!';indicator.setAttribute('aria-label',done?'Complete':'Incomplete');const text=document.createElement('span');text.textContent=label;const button=document.createElement('button');button.type='button';button.textContent='Go to section';button.onclick=()=>{showPage(page);action?.();};row.append(indicator,text,button);list.append(row);});$('aqiSummary').textContent=`${items.filter(x=>x[1]).length} of ${items.length} indicators complete.`;}
$('aqiButton').onclick=()=>{updateAqi();showPage('aqi');};$('aqiRefresh').onclick=updateAqi;
// Keep the choice selected visibly and persist it in case JSON.
$('treatConsent').onclick=()=>{const choice=document.querySelector('[data-key="capacity_outcome"]');if(choice){choice.value='Treat with consent';choice.dispatchEvent(new Event('change',{bubbles:true}));}$('consentLandingStatus').textContent='Treat with consent selected and recorded.';refreshConsentSelection();saveDraft();updateSubpageMarkers();};
const assess246=$('assessConsent').onclick;$('assessConsent').onclick=()=>{const choice=document.querySelector('[data-key="capacity_outcome"]');if(choice){choice.value='Further assessment required';choice.dispatchEvent(new Event('change',{bubbles:true}));}refreshConsentSelection();assess246();};
function refreshConsentSelection(){const value=document.querySelector('[data-key="capacity_outcome"]')?.value||'';$('treatConsent').classList.toggle('chosen',value==='Treat with consent');$('assessConsent').classList.toggle('chosen',Boolean(value&&value!=='Treat with consent'));}
document.addEventListener('change',refreshConsentSelection);refreshConsentSelection();
// Restore overview printing of additional clinical impressions.
const overview246=buildCaseOverview;buildCaseOverview=function(){overview246();const root=$('overviewContents');const section=document.createElement('section');section.className='overview-section';const title=document.createElement('h2');title.textContent='Working impressions';section.append(title);impressions.forEach((d,i)=>{overviewText(section,'Impression '+(i+1),d.diagnosis||'Not recorded');overviewText(section,'Clinical rationale',d.rationale||'Not recorded');});root.append(section);overviewSection(root,'Additional patient details',overviewFieldEntries('patientAdditional'));};
try{const saved246=JSON.parse(localStorage.getItem('prf_current')||'null');if(saved246?.impressions)impressions=saved246.impressions.map(x=>({...x}));}catch{}renderImpressions();updateAqi();
// v24.15.0 Primary survey: centred controls and conditional abnormal notes.
const primaryContainer=$('primaryRows');
primaryContainer.querySelectorAll('.primary-row').forEach((row,i)=>{
 const status=row.querySelector('[data-primary-status]'),check=status?.querySelector('input'),field=row.querySelector('.field'),area=field?.querySelector('textarea');if(!status||!check||!area)return;
 row.classList.add('primary-compact');
 const label=field.querySelector('label')?.textContent||primaryItems[i]?.[1]||'Assessment';
 const checkLabel=document.createElement('label');checkLabel.className='primary-check';checkLabel.setAttribute('aria-label','Normal '+label);checkLabel.append(check);check.hidden=false;row.insertBefore(checkLabel,status);
 const name=document.createElement('span');name.className='primary-name';name.textContent=label;status.insertAdjacentElement('afterend',name);
 const button=document.createElement('button');button.type='button';button.className='primary-abnormal';button.textContent='Abnormal';const pageMark=document.createElement('span');pageMark.className='page-marker';pageMark.hidden=true;button.append(pageMark);row.insertBefore(button,field);
 field.classList.add('primary-conditional');field.hidden=true;field.querySelector('label').textContent='Abnormal findings';
 const update=()=>{const abnormal=!check.checked||!!area.value.trim();status.classList.toggle('red',abnormal);status.classList.toggle('green',!abnormal);button.classList.toggle('abnormal-active',abnormal);pageMark.hidden=!area.value.trim();/* Abnormal narrative stays collapsed until Abnormal is explicitly opened. */};
 check.addEventListener('change',()=>{if(check.checked){area.value='';field.hidden=true;}else field.hidden=true;update();saveDraft();});
 button.onclick=()=>{check.checked=false;field.hidden=false;update();area.focus();saveDraft();};
 area.addEventListener('input',()=>{update();saveDraft();});row.refreshPrimary248=()=>{update();field.hidden=true;};
});
$('primaryAllNormal').onclick=()=>{primaryContainer.querySelectorAll('.primary-row').forEach(row=>{row.querySelector('.primary-check input').checked=true;row.querySelector('.primary-conditional textarea').value='';row.refreshPrimary248();});saveDraft();};
// Switching conveyance/non-conveyance requires explicit confirmation and erases opposite pathway data.
window.addEventListener('click',event=>{const button=event.target.closest('[data-disposition]');if(!button)return;const next=button.dataset.disposition,old=prfExtra.disposition;if(!old||old===next)return;
 if(!window.confirm('Are you sure you want to continue? Switching disposition will permanently remove the previous pathway details, signatures and attached discharge form.')){event.preventDefault();event.stopImmediatePropagation();return;}
 const previous=old==='Conveyance'?document.querySelector('#disposition .disposition-columns>.subpanel:first-child'):document.querySelector('#disposition .disposition-columns>.subpanel:last-child');
 previous?.querySelectorAll('[data-key]').forEach(el=>{if(el.type==='checkbox')el.checked=false;else el.value='';el.dispatchEvent(new Event('change',{bubbles:true}));});
 if(old==='Conveyance'){prfExtra.handoverSignature='';}else{prfExtra.patientSignature='';prfExtra.images.vnr=[];prfExtra.digitalVnr={};renderVnr();renderDigitalVnr();}
 if(typeof updateSignatureStatuses==='function')updateSignatureStatuses();saveDraft();
},true);
// Digital VNR. Original two-page PDF is retained as page images with editable overlays.
const vnrTemplateFields=[
 ['patientName','Patient name',10.4,21,39,2.4],['nhsNumber','NHS number',12.8,21,39,2.4],['presentingComplaint','Presenting complaint',15.1,28,33,2.4],
 ['date','Date',12.4,75,16,2.4],['time','Time',16.9,75,16,2.4],['caseId','Case ID',21.6,75,16,2.4],
 ['pathway','Alternative pathway',22.2,26,35,2.4],['appointmentDate','Appointment date',30.2,19,26,2.4],['appointmentTime','Appointment time',33.7,19,26,2.4],['appointmentLocation','Appointment location',36.7,21,29,2.4],
 ['adviceDestination','Advised service',52.2,13,47,2.6],['notes','Self-care advice / HCP notes',57.5,9,56,15],['treatment','Treatment given',84.2,24,44,2.5],
 ['respRate','Respiratory rate',44.4,84,9,3.2],['heartRate','Heart rate',47.9,84,9,3.2],['spo2','SpO2',51.4,84,9,4.9],['bloodPressure','Blood pressure',56.5,84,9,5.8],['peakFlow','Peak flow',62.4,84,9,3.4],['bloodGlucose','Blood glucose',66,84,9,3.4],['temperature','Temperature',69.5,84,9,3.4],['gcs','GCS',73,84,9,3.4],['ecg','ECG rhythm',76.6,84,9,3.4],['news','NEWS score',80,84,9,3.4]
];
prfExtra.digitalVnr=prfExtra.digitalVnr||{};
function makeVnrPage(number,editable=true){const page=document.createElement('div');page.className='vnr-document-page';page.dataset.documentPage=String(number);const image=document.createElement('img');image.src='assets/vnr-page-'+number+'.png';image.alt='WMAS discharge letter page '+number;page.append(image);if(number===1){vnrTemplateFields.forEach(([key,label,top,left,width,height])=>{const input=editable?document.createElement(key==='notes'?'textarea':'input'):document.createElement('div');input.className='vnr-overlay-field';input.style.cssText=`top:${top}%;left:${left}%;width:${width}%;min-height:${height}%`;input.setAttribute('aria-label',label);const value=prfExtra.digitalVnr[key]||'';if(editable){input.value=value;input.dataset.vnrField=key;input.addEventListener('input',()=>{prfExtra.digitalVnr[key]=input.value;saveDraft();});}else input.textContent=value;page.append(input);});}return page;}
function renderDigitalVnr(){const host=$('vnrDigitalPages');host.innerHTML='';host.append(makeVnrPage(1),makeVnrPage(2));}
$('digitalVnrOpen').onclick=()=>{renderDigitalVnr();showPage('digitalVnr');};$('digitalVnrBack').onclick=()=>showPage('disposition');$('digitalVnrSave').onclick=()=>{saveDraft();showPage('disposition');};
function addVnrOverview(root){if(!Object.values(prfExtra.digitalVnr||{}).some(v=>String(v||'').trim()))return;const group=document.createElement('section');group.className='overview-document-group';const title=document.createElement('h2');title.textContent='Digital discharge letter';group.append(title,makeVnrPage(1,false),makeVnrPage(2,false));root.append(group);}
// Overview: show only populated data and render attachments as separate print pages.
const originalOverview248=buildCaseOverview;
buildCaseOverview=function(){originalOverview248();const root=$('overviewContents');root.querySelectorAll('.overview-line').forEach(line=>{const value=line.querySelector('div:last-child')?.textContent?.trim()||'';if(!value||/^(not recorded|false|no|0|undefined|null)$/i.test(value))line.remove();});root.querySelectorAll('.overview-section').forEach(section=>{if(!section.querySelector('.overview-line')&&!section.querySelector('img')&&!section.querySelector('object'))section.remove();});
 const existing=root.querySelectorAll('.overview-attachment,.overview-pdf');existing.forEach(el=>{const page=document.createElement('div');page.className='overview-file-page';const title=document.createElement('h3');title.textContent=el.alt||el.getAttribute('aria-label')||'Attached document';page.append(title);el.parentElement?.insertBefore(page,el);page.append(el);});addVnrOverview(root);
};
// Keep digital form in JSON export and local draft without changing other case fields.
const collectVnr248=collect;collect=function(){const data=collectVnr248();data.digitalVnr={...prfExtra.digitalVnr};return data;};
const populateVnr248=populate;populate=function(data){populateVnr248(data);prfExtra.digitalVnr={...(data?.digitalVnr||data?.extra?.digitalVnr||{})};renderDigitalVnr();primaryContainer.querySelectorAll('.primary-row').forEach(row=>row.refreshPrimary248?.());};
renderDigitalVnr();
// Multi-patient incident, maximum six. Closed patients are removed from tabs but retained in export archive.
const incidentStoreKey='prf_multi_incident_248';let patientList=[],closedPatientArchive=[],patientIndex=0,multiBusy=false;
const singleCollect248=collect,singlePopulate248=populate,singleSave248=saveDraft;
function currentPatientSnapshot(){return singleCollect248();}
function snapshotActive(){if(!multiBusy&&patientList[patientIndex])patientList[patientIndex]=currentPatientSnapshot();}
function tabName(record,index){return record?.fields?.patient_name?.trim()||'Patient '+(index+1);}
function drawPatientTabs(){const host=$('patientTabs');host.innerHTML='';patientList.forEach((record,i)=>{const b=document.createElement('button');b.type='button';b.className='patient-tab'+(i===patientIndex?' active':'');b.textContent=tabName(record,i);b.onclick=()=>activatePatient(i);host.append(b);});}
function clearPatientInputs(){prfExtra.handoverSignature='';prfExtra.patientSignature='';prfExtra.digitalVnr={};prfExtra.contacts=[];prfExtra.medications=[];prfExtra.images={secondary:[],care:[],vnr:[]};prfExtra.disposition='';document.querySelectorAll('[data-key]').forEach(el=>{if(el.type==='checkbox'||el.type==='radio')el.checked=false;else if(el.type!=='file'&&!el.readOnly)el.value='';});document.querySelectorAll('.choice-original').forEach(el=>el.dispatchEvent(new Event('change')));}
function activatePatient(index,skipSnapshot=false){if(index<0||index>=patientList.length)return;if(!skipSnapshot)snapshotActive();multiBusy=true;patientIndex=index;clearPatientInputs();singlePopulate248(patientList[index]);multiBusy=false;drawPatientTabs();storePatientBundle();showPage('patient');}
function storePatientBundle(){try{localStorage.setItem(incidentStoreKey,JSON.stringify({caseId:$('caseId').textContent,active:patientIndex,patients:patientList,closed:closedPatientArchive}));}catch(e){console.warn('Multi-patient draft storage is full',e);}}
function blankAdditionalPatient(){const current=currentPatientSnapshot();const fields={};const incidentKeys=new Set([...schemas.incident,...schemas.timings].map(key).filter(k=>k!=='reported_condition'));
 for(const [k,v] of Object.entries(current.fields||{}))if(incidentKeys.has(k))fields[k]=v;
 return {version:current.version,caseId:current.caseId,fields,priority:current.priority,obs:[],interventions:[],drugs:[],als:[],clinicians:[],gpHistory:[],extra:{contacts:[],medications:[],images:{secondary:[],care:[],vnr:[]},disposition:'',digitalVnr:{}},coiRecords:{},impressions:[],digitalVnr:{}};}
$('addPatientToCase').onclick=()=>{snapshotActive();if(patientList.length+closedPatientArchive.length>=6){alert('Maximum six patients per incident.');return;}const next=blankAdditionalPatient();patientList.push(next);activatePatient(patientList.length-1,true);};
collect=function(){const current=singleCollect248();if(!multiBusy&&patientList[patientIndex])patientList[patientIndex]=current;return {...current,multiIncident:{active:patientIndex,patients:patientList.map((p,i)=>i===patientIndex?current:p),closed:closedPatientArchive}};};
populate=function(data){multiBusy=true;if(data?.multiIncident?.patients?.length){patientList=data.multiIncident.patients.slice(0,6);closedPatientArchive=data.multiIncident.closed||[];patientIndex=Math.max(0,Math.min(Number(data.multiIncident.active)||0,patientList.length-1));}else{patientList=[data];closedPatientArchive=[];patientIndex=0;}clearPatientInputs();singlePopulate248(patientList[patientIndex]);multiBusy=false;drawPatientTabs();storePatientBundle();};
saveDraft=function(){if(multiBusy)return;snapshotActive();storePatientBundle();singleSave248();};
function finishPatient248(save){snapshotActive();if(save){try{localStorage.setItem('prf_saved_'+Date.now(),JSON.stringify(collect()));}catch(e){alert('Browser storage full. Export case JSON before exiting.');return;}}
 const closed=patientList.splice(patientIndex,1)[0];closedPatientArchive.push(closed);if(patientList.length){patientIndex=Math.min(patientIndex,patientList.length-1);activatePatient(patientIndex,true);return;}
 drawPatientTabs();localStorage.removeItem(incidentStoreKey);localStorage.removeItem('prf_current');returnToReadyScreenV2404();}
window.addEventListener('click',e=>{const button=e.target.closest('button');if(!button)return;if(button.id==='exitSave'||button.id==='exitWithoutSave'){e.preventDefault();e.stopImmediatePropagation();hideExitCaseModal();finishPatient248(button.id==='exitSave');}},true);
try{const bundle=JSON.parse(localStorage.getItem(incidentStoreKey)||'null');if(bundle?.caseId===$('caseId').textContent&&bundle.patients?.length){patientList=bundle.patients;closedPatientArchive=bundle.closed||[];patientIndex=Math.min(bundle.active||0,patientList.length-1);multiBusy=true;clearPatientInputs();singlePopulate248(patientList[patientIndex]);multiBusy=false;}else patientList=[currentPatientSnapshot()];}catch{patientList=[currentPatientSnapshot()];}
drawPatientTabs();
document.querySelector('[data-key="patient_name"]')?.addEventListener('input',()=>setTimeout(drawPatientTabs,0));
// Reset multi-patient navigation when a genuinely new incident is started.
$('startupNewCase')?.addEventListener('click',()=>setTimeout(()=>{patientList=[currentPatientSnapshot()];closedPatientArchive=[];patientIndex=0;drawPatientTabs();storePatientBundle();},0));

// v24.15.0 consistent Case Overview on open, refresh and print.
function tidyOverview2482(){
 const root=$('overviewContents');
 // Replace internal storage keys with clinical primary-survey labels.
 root.querySelectorAll('.overview-section').forEach(section=>{
   const heading=section.querySelector('h2')?.textContent?.trim();
   if(heading==='Primary survey'){
     section.querySelectorAll('.overview-line').forEach(line=>{
       const label=line.querySelector('strong');const value=line.querySelector('div:last-child');if(!label||!value)return;
       const match=label.textContent.match(/^primary status (\d+)$/i)||label.textContent.match(/^primary notes (\d+)$/i);
       if(match){const index=Number(match[1]);const item=primaryItems[index];if(item){const isNotes=/notes/i.test(label.textContent);label.textContent=item[1]+(isNotes?' - abnormal findings':'');if(!isNotes)value.textContent=String(value.textContent).toLowerCase()==='yes'?'Normal':'Abnormal';}}
     });
   }
 });
 // The report is a record of what was documented, not a list of empty placeholders.
 root.querySelectorAll('.overview-line').forEach(line=>{
   const value=line.querySelector('div:last-child')?.textContent?.trim()||'';
   if(!value||/^(not recorded|undefined|null|false|no|0)$/i.test(value))line.remove();
 });
 root.querySelectorAll('.overview-section').forEach(section=>{
   if(!section.querySelector('.overview-line,.overview-attachment,.overview-signature,.overview-file-page,.overview-pdf,.vnr-document-page,img,object'))section.remove();
 });
}
const overviewBuilder2482=buildCaseOverview;
buildCaseOverview=function(){overviewBuilder2482();tidyOverview2482();};
$('caseOverview').onclick=()=>{buildCaseOverview();showPage('overview');};
$('validateCase').onclick=()=>{buildCaseOverview();};
$('overviewPrint').onclick=()=>{buildCaseOverview();document.body.classList.add('overview-print');window.print();};
// v24.15.0 structured clinical history. 'None known' is a recorded status, not an empty record.
const historyStore={pmh:{status:'Not recorded',items:[]},medications:{status:'Not recorded',items:[]},allergies:{status:'Not recorded',items:[]}};
const historyNames={pmh:'Past Medical History',medications:'Medications',allergies:'Allergies'};
let currentHistory='pmh';
function historyHasData(type){const d=historyStore[type];return d.status!=='Not recorded'||d.items.some(x=>x.name.trim()||x.significance!=='Not assessed'||x.notes.trim());}
function historyMarkers(){document.querySelectorAll('[data-clinical-list]').forEach(b=>{let marker=b.querySelector('.page-marker');if(historyHasData(b.dataset.clinicalList)&&!marker){marker=document.createElement('span');marker.className='page-marker';b.append(marker);}else if(!historyHasData(b.dataset.clinicalList)&&marker)marker.remove();});const drugs=$('drugAllergyValue');if(drugs){const d=historyStore.allergies;drugs.textContent=d.status==='None known'?'No known allergies recorded':d.items.length?d.items.map(x=>x.name).filter(Boolean).join(', '):'Allergy status not recorded';}updateNavMarkers();}
function renderHistoryList(){const type=currentHistory,d=historyStore[type];$('clinicalListTitle').textContent=historyNames[type];const status=$('clinicalListStatus');status.innerHTML='';const heading=document.createElement('p');heading.textContent='Record a status even if there are no known entries.';status.append(heading);['Not recorded','None known','Known entries','Unable to establish'].forEach(v=>{const b=document.createElement('button');b.type='button';b.className='history-status'+(d.status===v?' selected':'');b.textContent=v;b.onclick=()=>{d.status=v;renderHistoryList();saveDraft();};status.append(b);});const host=$('clinicalListEntries');host.innerHTML='';d.items.forEach((item,i)=>{const row=document.createElement('div');row.className='history-record';const open=document.createElement('button');open.type='button';open.className='history-record-open';open.textContent='⌕';open.setAttribute('aria-label','Open '+historyNames[type]+' record');const name=document.createElement('span');name.textContent=item.name||'Unnamed entry';const significance=document.createElement('span');significance.textContent=item.significance||'Not assessed';const mark=document.createElement('span');mark.className='page-marker';mark.hidden=!item.notes.trim();const detail=document.createElement('div');detail.className='history-record-detail';detail.hidden=true;const fields=[['Name','name','text'],['Significance status','significance','select'],['Notes','notes','textarea']];fields.forEach(([label,key,type])=>{const box=document.createElement('label');box.className='history-record-field';box.textContent=label;let input;if(type==='select'){input=document.createElement('select');['Not assessed','Clinically significant','Not currently significant','Historical / resolved','Unknown'].forEach(v=>input.add(new Option(v,v)));}else{input=document.createElement(type==='textarea'?'textarea':'input');if(type==='text')input.type='text';}input.value=item[key]||'';input.oninput=()=>{item[key]=input.value;name.textContent=item.name||'Unnamed entry';significance.textContent=item.significance||'Not assessed';mark.hidden=!item.notes.trim();historyMarkers();saveDraft();};box.append(input);detail.append(box);});const remove=document.createElement('button');remove.type='button';remove.textContent='Remove entry';remove.onclick=()=>{d.items.splice(i,1);renderHistoryList();saveDraft();};detail.append(remove);open.onclick=()=>detail.hidden=!detail.hidden;row.append(open,name,significance,mark,detail);host.append(row);});historyMarkers();}
document.querySelectorAll('[data-clinical-list]').forEach(b=>b.onclick=()=>{currentHistory=b.dataset.clinicalList;renderHistoryList();showPage('clinicalListPage');});$('clinicalListBack').onclick=()=>showPage('history');$('clinicalListAdd').onclick=()=>{historyStore[currentHistory].items.push({name:'',significance:'Not assessed',notes:''});historyStore[currentHistory].status='Known entries';renderHistoryList();const rows=$('clinicalListEntries').querySelectorAll('.history-record');rows[rows.length-1]?.querySelector('.history-record-open')?.click();saveDraft();};
// Capacity explanations are grounded in the MCA 2005 functional test; choices alone do not determine capacity.
const capacityExplanations={
'Understand information':['Yes: explain the relevant decision, options and likely consequences in accessible language; patient can describe these in their own words or another reliable method.','No: despite practicable support, cannot grasp the information relevant to this specific decision. Record examples, not just a tick.'],
'Retain information':['Yes: retains the information long enough to make this decision, even briefly or using written reminders.','No: cannot retain it long enough to decide despite reasonable support.'],
'Use or weigh information':['Yes: considers options, benefits, risks and consequences in reaching a decision, including an unwise choice.','No: cannot use or weigh the relevant information because of an impairment/disturbance, not simply because the decision seems unwise.'],
'Communicate decision':['Yes: can communicate a choice by speech, gesture, writing, communication aid or any other method.','No: cannot communicate the decision by any practicable means, despite support.']};
for(const [label,descriptions] of Object.entries(capacityExplanations)){const field=[...$('capacityFields').querySelectorAll('.field')].find(x=>x.querySelector('label')?.textContent.trim()===label);if(!field)continue;const explanation=document.createElement('div');explanation.className='capacity-explanation';descriptions.forEach(t=>{const p=document.createElement('p');p.textContent=t;explanation.append(p);});field.append(explanation);const evidence=document.createElement('textarea');evidence.dataset.key='capacity_evidence_'+key(label);evidence.placeholder='Document how this was assessed, support offered, and the patient’s actual responses';evidence.rows=3;field.append(evidence);}
const legal=[['LPA (health and welfare)','select',['Not known','No LPA identified','Reported, not verified','Verified, applicable to decision','Verified, not applicable']],['LPA attorney / evidence and scope','textarea'],['DoLS / deprivation of liberty status','select',['Not assessed','No authorisation identified','Reported authorisation, not verified','Verified DoLS authorisation','Court of Protection order','Legal advice / escalation required']],['DoLS authorisation details / setting / expiry','textarea'],['Mental Health Act status','select',['Not known','Not detained','Section 2','Section 3','Other section / CTO','Status requires verification']],['Decision-specific impairment or disturbance of mind or brain','textarea'],['Practicable support and less restrictive alternatives','textarea']];
legal.forEach(([label,type,options])=>extraField('capacityLegalFields',label,type,options||[]));
const oldCollectHistory=collect;collect=function(){const data=oldCollectHistory();data.clinicalHistory=JSON.parse(JSON.stringify(historyStore));return data;};
const oldPopulateHistory=populate;populate=function(data){oldPopulateHistory(data);for(const type of Object.keys(historyStore)){const saved=data?.clinicalHistory?.[type];historyStore[type]={status:saved?.status||'Not recorded',items:(saved?.items||[]).map(x=>({name:x.name||'',significance:x.significance||'Not assessed',notes:x.notes||''}))};}renderHistoryList();historyMarkers();};
const oldOverviewHistory=buildCaseOverview;buildCaseOverview=function(){oldOverviewHistory();const root=$('overviewContents');for(const type of Object.keys(historyStore)){if(!historyHasData(type))continue;const d=historyStore[type];const entries=[['Status',d.status],...d.items.flatMap((item,i)=>[['Entry '+(i+1),item.name],['Significance',item.significance],['Notes',item.notes]].filter(x=>x[1]))];overviewSection(root,historyNames[type],entries);}}
const oldAqiHistory=aqiItems;aqiItems=function(){const list=oldAqiHistory();const allergy=list.find(x=>x[0]==='Allergies');if(allergy){allergy[1]=historyHasData('allergies');allergy[2]='clinicalListPage';allergy[3]=()=>{currentHistory='allergies';renderHistoryList();};}return list;};
try{const last=JSON.parse(localStorage.getItem('prf_current')||'null');if(last?.clinicalHistory){for(const type of Object.keys(historyStore))Object.assign(historyStore[type],last.clinicalHistory[type]||{});}}catch{}
renderHistoryList();historyMarkers();
// v24.15.0: updates are published by GitHub Actions into same-origin updates.json.
// Source: https://jpst.it/5mXqx . No client-side third-party CORS dependency.
const UPDATES_FEED='./updates.json';
const UPDATES_SEEN_KEY='prf_updates_seen_v1';
let currentUpdate=null;
function updateSeenId(){try{return localStorage.getItem(UPDATES_SEEN_KEY)||'';}catch{return '';}}
function rememberUpdate(id){try{localStorage.setItem(UPDATES_SEEN_KEY,id);}catch{}$('updatesNotice').hidden=true;$('updatesBadge').hidden=true;}
function updatePage(){const content=$('updatesContent');content.replaceChildren();if(!currentUpdate?.text){$('updatesStatus').textContent='No updates published yet.';return;}const lines=currentUpdate.text.replace(/\r/g,'').split(/\n\s*\n/).map(x=>x.replace(/\n/g,' ').replace(/\s+/g,' ').trim()).filter(Boolean);for(const line of lines){const p=document.createElement('p');p.textContent=line;content.append(p);}$('updatesStatus').textContent='Published: '+(currentUpdate.published||'Latest update');}
function showUpdates(){updatePage();if(currentUpdate?.id)rememberUpdate(currentUpdate.id);showPage('updatesPage');}
$('updatesButton').addEventListener('click',showUpdates);
$('updatesView').addEventListener('click',showUpdates);
$('updatesNo').addEventListener('click',()=>{if(currentUpdate?.id)rememberUpdate(currentUpdate.id);else $('updatesNotice').hidden=true;});
async function checkUpdates(){try{const response=await fetch(UPDATES_FEED+'?t='+Date.now(),{cache:'no-store'});if(!response.ok)throw Error('Feed HTTP '+response.status);const feed=await response.json();if(typeof feed.text!=='string')throw Error('Invalid update feed');currentUpdate={id:String(feed.id||''),text:feed.text.trim(),published:String(feed.published||'')};updatePage();const unseen=!!(currentUpdate.text&&currentUpdate.id&&currentUpdate.id!==updateSeenId());$('updatesBadge').hidden=!unseen;if(unseen&&window.prfUpdateCaseStarted)$('updatesNotice').hidden=false;}catch(e){$('updatesStatus').textContent='Updates unavailable. Check your internet connection or the original JustPaste.it page.';console.warn('Updates check:',e);}}
window.addEventListener('load',()=>{checkUpdates();});$('startupNewCase').addEventListener('click',()=>{window.prfUpdateCaseStarted=true;if(currentUpdate?.text&&currentUpdate.id&&currentUpdate.id!==updateSeenId())$('updatesNotice').hidden=false;},false);
// v24.15.0: pupil measurements, history status, PPCI reference and form corrections.
function renderPupilDots(){for(const [selectId,hostId] of [['pupil23Left','pupilLeftDots'],['pupil23Right','pupilRightDots']]){const select=$(selectId),host=$(hostId);host.replaceChildren();for(let size=0;size<=10;size++){const b=document.createElement('button');b.type='button';b.className='pupil-size-option'+(Number(select.value)===size?' selected':'');b.setAttribute('aria-label',size+' millimetres');b.setAttribute('aria-pressed',String(Number(select.value)===size));const dot=document.createElement('span');dot.className='pupil-dot';dot.style.width=(size*2.2+5)+'px';dot.style.height=(size*2.2+5)+'px';const text=document.createElement('span');text.textContent=size+' mm';b.append(dot,text);b.onclick=()=>{select.value=String(size);renderPupilDots();};host.append(b);}}}
$('pupil23Left').addEventListener('change',renderPupilDots);$('pupil23Right').addEventListener('change',renderPupilDots);
// Save and display the reaction in the pupil editor, while only the diameters appear in the observation cell.
// The existing serialization includes both reaction fields.
// History: single Add record button and a status row for absence / unknown.
function renderHistoryStatus248(){const host=$('clinicalListStatus');host.replaceChildren();const status=historyStore[currentHistory].status;const note=document.createElement('p');note.textContent='Record '+historyNames[currentHistory].toLowerCase()+' individually, or record that none are known / unable to establish.';host.append(note);const entries=$('clinicalListEntries');const existing=entries.querySelector('.allergy-status-row');existing?.remove();if(status!=='Not recorded'&&status!=='Known entries'){const row=document.createElement('div');row.className='allergy-status-row';row.textContent=status==='None known'?'None known':status;entries.prepend(row);}}
const renderHistoryList248=renderHistoryList;renderHistoryList=function(){renderHistoryList248();renderHistoryStatus248();};
// Existing entry input state remains intact. A status alone counts as a completed history section.
// Reference-only PPCI image; no duplicate criteria text fields.
$('ppciReferenceImage').addEventListener('error',()=>{$('ppciReferenceImage').hidden=true;$('ppciImageStatus').textContent='No approved PPCI criteria image supplied. Attach your locally approved image below.';});

const populatePpci248=populate;populate=function(data){populatePpci248(data);const image=data?.extra?.ppciImage||'';prfExtra.ppciImage=image;const viewer=$('ppciReferenceImage');if(image){viewer.src=image;viewer.hidden=false;$('ppciImageStatus').textContent='PPCI reference image loaded.';}else{viewer.src='assets/ppci-criteria.jpg';viewer.hidden=false;$('ppciImageStatus').textContent='';}renderHistoryStatus248();};
// Disposition handover and destination notes display folded-page markers when completed.
function dispositionMarkers(){for(const [id,selector] of [['destinationPanel','[data-key]'],['handoverPanel','[data-key]']]){const panel=$(id),button=document.querySelector(`[data-toggle-panel="${id}"]`);if(!panel||!button)continue;const populated=[...panel.querySelectorAll(selector)].some(el=>el.type==='checkbox'?el.checked:!!String(el.value||'').trim());let marker=button.querySelector('.page-marker');if(populated&&!marker){marker=document.createElement('span');marker.className='page-marker';button.append(marker);}else if(!populated&&marker)marker.remove();}}
document.addEventListener('input',()=>setTimeout(dispositionMarkers,0));document.addEventListener('change',()=>setTimeout(dispositionMarkers,0));dispositionMarkers();
// For the updates dialog, a new-case action is the only trigger. Opening the Updates page manually is always available.

// Allergies use one Add record action; status-only records appear as their own row.
const addHistoryOriginal248=$('clinicalListAdd').onclick;
$('clinicalListAdd').onclick=()=>{
  const modal=$('choiceModal'),options=$('choiceOptions');$('choiceTitle').textContent='Add '+historyNames[currentHistory]+' record';options.replaceChildren();
 [['Add '+historyNames[currentHistory]+' entry','record'],['None known','None known'],['Unable to establish','Unable to establish']].forEach(([label,value])=>{const b=document.createElement('button');b.type='button';b.className='choice-tile';b.textContent=label;b.onclick=()=>{modal.classList.remove('open');if(value==='record'){addHistoryOriginal248();return;}historyStore[currentHistory].items=[];historyStore[currentHistory].status=value;renderHistoryList();saveDraft();};options.append(b);});modal.classList.add('open');
};
// v24.15.0 legal documentation opens separately from the functional capacity test.
$('legalStatusOpen').onclick=()=>showPage('legalStatusPage');
$('legalStatusBack').onclick=()=>showPage('consent');
function updateLegalStatusMarker(){const section=$('legalStatusPage');const populated=[...section.querySelectorAll('[data-key]')].some(el=>el.type==='checkbox'?el.checked:Boolean(String(el.value||'').trim()));$('legalStatusMarker').hidden=!populated;}
document.addEventListener('input',updateLegalStatusMarker);document.addEventListener('change',updateLegalStatusMarker);updateLegalStatusMarker();

// Preserve older saved cases, but remove obsolete consent checkbox fields from active case data.
const collect141=collect;collect=function(){const d=collect141();if(d.fields){for(const k of Object.keys(d.fields))if(/^consent_[0-4]$/.test(k))delete d.fields[k];}return d;};
