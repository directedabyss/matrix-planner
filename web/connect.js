'use strict'
// Session-only reports. Only explicitly reviewed tasks enter the planner database.
const catalog={
 ghl:['GoHighLevel','Business','opportunity name|contact name|name|title','pipeline stage|stage|status'],
 stripe:['Stripe','Business','description|id|customer description','status|amount'],
 books:['QuickBooks','Business','invoice no|num|name|customer','open balance|balance|amount'],
 gym:['Gym memberships','Business','member|membership|name','status|check-ins'],
 pos:['Square / Toast','Business','item|category|location|date','net sales|gross sales|total'],
 ads:['Meta Ads','Business','campaign name|ad name','amount spent (usd)|results|spend'],
 youtube:['YouTube Studio','Business','video title|content|title','views|watch time (hours)'],
 gmail:['Gmail','Work','subject|snippet|title','from|sender|date'],
 drive:['Google Drive','Work','name|title','modifiedtime|last modified|date'],
 notion:['Notion','Work','name|title','status|due'],
 slack:['Slack','Work','text|message','user|channel'],
 notes:['Apple Notes','Work','title|text','date','Notes'],
 google:['Google Calendar','Work','',''],
 watch:['Apple Watch','Personal','',''],
 weather:['Weather','Personal','time|date|hour','forecast|temperature','Weather'],
 maps:['Apple Maps','Personal','destination|address','travel minutes|minutes','Maps'],
 screen:['Screen Time','Personal','app|category','minutes|duration','System Settings'],
 home:['Smart home','Personal','','','Home'],
 shortcuts:['Apple Shortcuts','Personal','','','Shortcuts'],
 siri:['Siri','Personal','','','Shortcuts']
}
const reports=new Map(),pendingReports=new Map()
let groupFilter='All',syncBusy=false
function openRoute(name){
 if(dialog.open||document.activeElement.matches('input,textarea,select'))return toast('Finish the open edit first')
 if(name==='capture')return capture('dump')
 const dest={week:'My week',today:'Today',integrations:'Integrations'}[name]
 if(dest)act('nav:'+dest)
}
function readTable(raw){
 if(!raw.trim()||raw.length>2000000)throw Error('Choose a nonempty UTF-8 report up to 2 MB.')
 raw=raw.trim().replace(/^\uFEFF/,'')
 let rows=[]
 if(/^[\[{]/.test(raw)){
 let data=JSON.parse(raw)
 if(!Array.isArray(data))data=data?.data||data?.items||data?.files||data?.messages
 if(!Array.isArray(data)||data.some(r=>!r||Array.isArray(r)||typeof r!=='object'))throw Error('Use a JSON array of records.')
 const cols=[...new Set(data.slice(0,50).flatMap(Object.keys))].filter(k=>data.slice(0,50).some(r=>Object.hasOwn(r,k)&&['string','number','boolean'].includes(typeof r[k])))
 if(cols.length>150||data.length>10000)throw Error('Use at most 150 columns and 10,000 rows.')
 rows=[cols,...data.map(r=>cols.map(k=>Object.hasOwn(r,k)&&typeof r[k]!=='object'?String(r[k]??''):''))]
 }else{
 const sep=raw.split(/\r?\n/,1)[0].includes('\t')?'\t':','
 let row=[],field='',quoted=false
 for(let i=0;i<=raw.length;i++){
 let c=raw[i]??'\n'
 if(c==='"'){
 if(quoted&&raw[i+1]==='"'){field+='"';i++}else quoted=!quoted
 }else if(!quoted&&(c===sep||c==='\n')){
 row.push(field.trim());field=''
 if(row.length>150||rows.length>10001)throw Error('Use a smaller report.')
 if(c==='\n'){if(row.some(Boolean))rows.push(row);row=[]}
 }else field+=c
 }
 if(quoted)throw Error('Check the quotation marks in the file.')
 }
 const cols=rows.shift()||[]
 if(!rows.length||!cols.length||cols.some(x=>!x)||new Set(cols).size!==cols.length||rows.some(r=>r.length!==cols.length))throw Error('Use unique column headers and matching data rows.')
 return {cols,rows}
}
function labelRows(table,a,b){
 const {cols,rows}=table
 const i=cols.indexOf(a),j=cols.indexOf(b)
 if(i<0||b&&j<0)throw Error('Columns changed. Choose the file again.')
 const list=rows.filter(r=>r[i]?.trim()).map(r=>[r[i].slice(0,200),j<0?'':r[j].slice(0,90)])
 if(!list.length)throw Error('No values found. Pick another title column.')
 return list
}
const lastSeen=t=>new Date(t).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
const listRows=(list,select=false)=>list.map(([a,b],i)=>'<label class="row">'+(select?'<input class="pickRow" type="checkbox" value="'+i+'">':'')+'<span>'+esc(a)+'</span><small>'+esc(b)+'</small></label>').join('')
function reportSetup(k){
 const [title,,a,b,app]=catalog[k],old=reports.get(k)
 let detail={
 google:'On Mac, use Mac calendars for Google calendars already visible in Apple Calendar. For a one-time copy, choose an ICS file.',
 watch:'Export Apple Health on iPhone, unzip it and choose export.xml. Select your Watch as the source where available.',
 home:'Use the Home app to control devices and scenes. Matrix does not run automations.',
 siri:'Name a shortcut “Open my planner” and ask Siri to run it. Use the Open URLs action with a link below.',
 shortcuts:'Use Open URLs in a Mac shortcut. These links open views without saving anything.',
 maps:'Open Maps to check a route. Add the travel minutes in the calendar event editor.',
 weather:'Open Weather for the current forecast. A selected report only shows what is in the file.',
 screen:'Choose Screen Time in System Settings. Matrix cannot read those settings.'
 }[k]||''
 modal(heading(title)+'<p>'+detail+'</p>'+
 (k==='google'?btn('calendar','Import .ics')+btn('openSettings','Calendar settings'):'')+
 (k==='watch'?(db.health?btn('health','Choose Health export'):btn('openSettings','Enable Health widgets')):'')+
 (['siri','shortcuts'].includes(k)?'<code>matrixplannercommunity://capture<br>matrixplannercommunity://week<br>matrixplannercommunity://today<br>matrixplannercommunity://integrations</code>':'')+
 (app&&bridge()?btn('launchLocal:'+k,'Open '+app):app?'<small>App shortcuts require Matrix Planner for Mac.</small>':'')+
 (a?'<p>Choose a local CSV, TSV or JSON table. No sign-in. Only two columns are shown. Report data stays in memory until disconnect or quit. Saved tasks remain.</p>'+
 '<small>Suggested fields · '+esc(a.split('|')[0]+' and '+b.split('|')[0])+'</small>'+
 (bridge()?btn('pickReport:'+k,'Choose report','primary'):'<input id="reportInput" type="file" accept=".csv,.tsv,.json,.txt">')+
 '<textarea id="pasteReport" placeholder="Paste a table with column headings"></textarea>'+btn('parseReport:'+k,'Preview pasted table')+'<div class="stack" id="columns"></div><p role="status" id="reportError"></p>':''))
 if($('#reportInput'))$('#reportInput').onchange=e=>loadReport(k,e.target.files[0])
}
let seq=0
async function loadReport(k,file,raw){
 const target=$('#columns'),err=$('#reportError'),id='r'+(++seq)
 const local=!file&&raw===undefined
 target.dataset.request=id;target.innerHTML='';err.textContent='';target.onchange=null
 try{
 if(file?.size>2000000)throw Error('Choose a file up to 2 MB.')
 const text=local?await native({report:'pick',text:id}):file?await file.text():raw
 if(!target.isConnected||!dialog.open||text==null||target.dataset.request!==id)return
 const table=readTable(text)
 const sel=(name,keys,optional)=>{let selected=keys.split('|').map(key=>table.cols.find(c=>c.toLowerCase()===key)).find(Boolean)
 return '<label>'+name+'<select id="'+(optional?'detailCol':'titleCol')+'">'+(optional?'<option value="">None</option>':'')+table.cols.map(c=>'<option '+(c===selected?'selected':'')+' value="'+esc(c)+'">'+esc(c)+'</option>').join('')+'</select></label>'}
 target.innerHTML=sel('Title',catalog[k][2],false)+sel('Detail',catalog[k][3],true)+'<div id="samples"></div>'+btn('keepReport','Use report','primary')
 const preview=()=>{try{const a=$('#titleCol').value,b=$('#detailCol').value,list=labelRows(table,a,b)
 $('#samples').innerHTML='<p>'+list.length+' rows · Preview</p>'+listRows(list.slice(0,3));err.textContent=''
 return {a,b,list,time:Date.now(),id:local?id:null}
 }catch(e){err.textContent=e.message;$('#samples').innerHTML=''}}
 target.onchange=preview;preview()
 target.querySelector('button').onclick=e=>{e.stopPropagation();const r=preview();if(!r)return
 forgetReport(k);reports.set(k,r);dialog.close();render();showReport(k)}
 if(local)pendingReports.set(id,target)
 }catch(e){err.textContent=e instanceof SyntaxError?'Invalid JSON. Check the file format.':local&&!e.message?'Unable to read the file.':e.message||'Unable to read the file.'}
 finally{if(local&&!pendingReports.has(id))releaseFile(id)}
}
function releaseFile(id){if(id&&bridge())native({report:'forget',text:id}).catch(()=>{})}
function forgetReport(k){const r=reports.get(k);if(r){releaseFile(r.id);reports.delete(k)}}
function cleanPending(){
 for(const [id,el] of pendingReports)if(!el.isConnected||!dialog.open){
 if(![...reports.values()].some(r=>r.id===id))releaseFile(id)
 pendingReports.delete(id)
 }}
dialog.addEventListener('close',cleanPending)
function breakdown(r){
 if(!r.b)return ''
 const counts=new Map()
 for(const [,v] of r.list)if(v)counts.set(v,(counts.get(v)||0)+1)
 if(counts.size>16||!counts.size)return ''
 return '<p>'+esc(r.b)+' · '+[...counts].sort((a,b)=>b[1]-a[1]).slice(0,4).map(([v,n])=>esc(v)+' ('+n+')').join(' · ')+'</p>'
}
function showReport(k){
 const r=reports.get(k)
 if(!r)return
 modal(heading(catalog[k][0])+'<p>'+r.list.length+' rows · '+esc(lastSeen(r.time))+' · '+(r.id?'Local file':'Snapshot')+'</p>'+breakdown(r)+'<small>Showing up to 50 matches. Searching clears selections.</small><input id="filterRows" placeholder="Search all rows"><div class="stack" id="reportRows"></div>'+btn('toTasks','Review selected as tasks')+'<div class="toolrow">'+btn('pinReport:'+k,r.pin?'Hide from Today':'Show on Today')+btn('setupReport:'+k,'Replace')+btn('forgetReport:'+k,'Disconnect')+'</div>')
 const filter=$('#filterRows')
 filter.oninput=()=>{const term=filter.value.toLowerCase(),rows=r.list.filter(row=>row.join(' ').toLowerCase().includes(term)).slice(0,50)
 $('#reportRows').innerHTML=listRows(rows,true)||'No matches'
 $('[data-a=toTasks]').onclick=e=>{e.stopPropagation()
 const tasks=$$('.pickRow:checked').map(el=>taskProposal(rows[el.value][0]))
 if(tasks.length)prepared(tasks,catalog[k][0]+' · selected rows')
 else toast('Select a row first')}
 };filter.oninput()
}
async function syncReports(only='',auto=false){
 if(syncBusy||loading)return
 const active=Object.keys(feedNames).filter(k=>db.sources?.[k])
 const targets=[...reports].filter(([k,r])=>r.id&&(!only||k===only)&&(!auto||r.rate&&Date.now()-(r.attempt||r.time)>=r.rate*60000))
 if(!targets.length&&(!active.length||auto||only))return auto?null:toast('Connect a Mac feed or choose a local report first')
 syncBusy=true
 try{
 if(!only&&!auto&&active.length)await refreshFeeds('',true)
 for(const [k,r] of targets){
 r.attempt=Date.now()
 try{
 const table=readTable(await native({text:r.id,report:'read'}))
 r.list=labelRows(table,r.a,r.b);r.time=Date.now();r.error=false
 }catch{r.error=true}
 }
 }finally{syncBusy=false}
 if(!dialog.open&&!drag&&(page==='Integrations'||page==='Today'&&!auto)&&!document.activeElement.matches('textarea,input,select'))render()
 if(!auto)toast(targets.some(([,r])=>r.error)||!only&&active.some(k=>feedStatus[k]?.includes('Unavailable'))?'Check unavailable sources':'Refresh complete')
}
setInterval(()=>{if(!dialog.open&&!document.hidden&&[...reports.values()].some(r=>r.rate))syncReports('',true)},60000)
function directory(){
 const active=Object.keys(feedNames).filter(k=>db.sources?.[k]),files=[...reports.values()].filter(r=>r.id)
 const errors=active.filter(k=>feedStatus[k]?.includes('Unavailable')).length+files.filter(r=>r.error).length
 return '<div class="row between"><div><b>'+active.length+' Mac feeds · '+files.length+' linked files</b><p role="status">'+(errors?errors+' need attention':reports.size-files.length+' manual snapshots')+'</p></div>'+btn('syncReports',syncBusy?'Refreshing…':'Sync everything','primary',syncBusy?'disabled':'')+'</div>'+
 '<details id="directory" '+(expandedSources?'open':'')+'><summary>Explore 20 integrations</summary><p>Sync everything rereads enabled Mac feeds and selected local files. Account exports and snapshots need manual updates.</p><div class="toolrow">'+['All','Business','Work','Personal','In use'].map(g=>btn('reportGroup:'+g,g,g===groupFilter?'primary':'')).join('')+'</div><div class="sourceGrid">'+
 Object.entries(catalog).map(([k,[title,group,a]])=>{
 const r=reports.get(k)
 if(groupFilter!=='All'&&(groupFilter==='In use'?!r&&!(k==='google'&&db.sources?.calendar):groupFilter!==group))return ''
 const state=r?r.error?'Needs attention':r.id?'File linked':'Snapshot':k==='google'?'Via Calendar':k==='watch'?'Via Health':a?'Import report':'Mac shortcut'
 return '<article><b>'+title+'</b><small class="'+(r?.error?'warning':r?'green':'')+'">'+state+'</small>'+
 (r?'<p>'+r.list.length+' rows · '+lastSeen(r.time)+(r.error?' · Showing previous data':'')+'</p>':'')+
 '<div class="toolrow">'+btn(r?'showReport:'+k:'setupReport:'+k,r?'View':'Set up')+(r?.id?btn('syncReports:'+k,'Refresh')+'<select aria-label="Refresh '+title+'" data-rate="'+k+'">'+[0,15,30,60].map(v=>'<option value="'+v+'" '+(v===(r.rate||0)?'selected':'')+'>'+(v?v+' min':'Manual')+'</option>').join('')+'</select>':'')+'</div></article>'
 }).join('')+'</div></details>'
}
let expandedSources=false
document.addEventListener('toggle',e=>{if(e.target.id==='directory'&&e.target.isConnected)expandedSources=e.target.open},true)
document.addEventListener('change',e=>{const r=reports.get(e.target.dataset.rate);if(r)r.rate=Number(e.target.value)})
function reportPins(){
 const cards=[...reports].filter(([,r])=>r.pin).map(([k,r])=>btn('showReport:'+k,esc(catalog[k][0])+' · '+r.list.length+' rows · '+(r.error?'Check file':lastSeen(r.time)))).join('')
 if(cards)$('main header').insertAdjacentHTML('afterend','<div class="toolrow">'+cards+'</div>')
}
Object.assign(suiteActions,{
 feedPin:k=>{const prefs=db.hiddenFeed??={};prefs[k]=!prefs[k];save()},openSettings:()=>{dialog.close();act('nav:Me')},syncReports,reportGroup:g=>{groupFilter=g;expandedSources=true;render()},
 setupReport:reportSetup,showReport,pickReport:k=>loadReport(k),parseReport:k=>loadReport(k,null,$('#pasteReport').value),
 pinReport:k=>{let r=reports.get(k);r.pin=!r.pin;dialog.close();render()},
 forgetReport:k=>{forgetReport(k);dialog.close();render()},
 launchLocal:async k=>{try{if(!await native({text:catalog[k][4],launch:'yes'}))throw Error()}catch{toast('Unable to open app')}}
})
