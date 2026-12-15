const point={x:-500,y:-500}
addEventListener('pointermove',e=>{point.x=e.clientX;point.y=e.clientY})
const commandList=()=>[
 ...nav.map(t=>[t,'nav:'+t]),['Quick entry','entryQuick'],['Plan my day','chief'],['Plan my week','wizard'],['What am I forgetting?','missing'],['Meeting to actions','meeting'],['Voice brain dump','mic'],['Ask Matrix','ask'],['Focus timer','focus'],['Privacy mode','privacy'],['Build a tracker','make'],['Log health','healthlog'],['Keyboard shortcuts','keys'],['Local backups','backups'],['Send to display','display'],['Phone companion','phone'],
 ...db.items.map((t,i)=>[t.title+' · '+dayOf(t),'item:'+i])]
function palette(){
 modal(heading('Commands')+input('query','Find a page, action or planner item','search')+'<div class="stack" id="results"></div>')
 let q=$('#query')
 q.oninput=()=>{$('#results').innerHTML=commandList().filter(([t])=>t.toLowerCase().includes(q.value.toLowerCase())).slice(0,40).map(([t,a])=>btn('run',esc(t),'','data-command="'+esc(a)+'"')).join('')}
 q.oninput();q.focus()
 q.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#results button')?.click()}}
}
const keys=()=>db.shortcuts||{entryQuick:'n',focus:'f',privacy:'p',brief:'b',wizard:'w'}
function shortcuts(){
 put('Keyboard shortcuts','<p>Press ⌘K for commands. Other shortcuts use Option + Shift + a letter inside the planner.</p>'+Object.entries(keys()).map(([k,v])=>input('shortcut'+k,k,'text',v,'pattern="[a-zA-Z]" maxlength="1" required')).join(''),()=>{
 let mapping=Object.fromEntries(Object.keys(keys()).map(k=>[k,field('shortcut'+k).toLowerCase()]))
 if(new Set(Object.values(mapping)).size!==Object.keys(mapping).length)throw Error('Assign a different key to each action.')
 db.shortcuts=mapping
 })
}
function veil(){
 let covered=document.body.classList.toggle('covered')
 if(covered){stopVoice();if(dialog.open){dialog.classList.add('coveredDialog');dialog.insertAdjacentHTML('beforeend',btn('privacy','Privacy mode · Click to return','revealPrivacy'))}}
 else{dialog.classList.remove('coveredDialog');$('.revealPrivacy')?.remove()}
}
document.addEventListener('keydown',e=>{
 let action=e.altKey&&e.shiftKey?Object.entries(keys()).find(([k,v])=>e.code==='Key'+v.toUpperCase())?.[0]:null
 if(document.body.classList.contains('covered')){
 e.preventDefault();e.stopImmediatePropagation();if(action==='privacy'||e.key==='Escape')veil();return
 }
 if(e.repeat)return
 if(action==='privacy'){e.preventDefault();return veil()}
 if(dialog.open)return
 if((e.metaKey||e.ctrlKey)&&e.code==='KeyK'){e.preventDefault();palette()}
 else if(action&&!e.target.closest('input,select,textarea')){e.preventDefault();act(action)}
},true)
const idb=()=>new Promise((ok,fail)=>{
 const req=indexedDB.open(workspaceKey===sampleKey?'matrix.community.example.history':'matrix.community.planner.history',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('versions')
 req.onsuccess=()=>ok(req.result)
 req.onerror=()=>fail(req.error)
})
let lastCopy=0,backupError=false
async function snapshot(state,force=false){
 if(!state||!force&&Date.now()-lastCopy<60000)return
 lastCopy=Date.now()
 try{
 const conn=await idb()
 await new Promise((ok,fail)=>{
 const tx=conn.transaction('versions','readwrite'),versions=tx.objectStore('versions')
 versions.put(state,Date.now())
 const r=versions.getAllKeys()
 r.onsuccess=()=>r.result.slice(0,-20).forEach(k=>versions.delete(k))
 tx.oncomplete=ok;tx.onabort=()=>fail(tx.error)
 })
 conn.close();backupError=false
 }catch{backupError=true;lastCopy=0}
}
async function versions(){
 modal(heading('Local backups')+'<p>Previous states are saved on edits up to once a minute. The last 20 copies stay in this app on this device.</p>'+btn('backupNow','Back up now')+'<div id="copies" class="stack"></div>')
 let root=$('#copies')
 try{
 let conn=await idb(),req=conn.transaction('versions').objectStore('versions').getAllKeys()
 req.onsuccess=()=>{root.innerHTML=(backupError?'<p>Last backup failed.</p>':'')+(req.result.reverse().map(k=>btn('restore:'+k,new Date(k).toLocaleString())).join('')||'<p>No previous versions.</p>');conn.close()}
 }catch{root.textContent='Local backup storage is unavailable.'}
}
let restoreCandidate
async function restore(k){
 let conn=await idb(),r=conn.transaction('versions').objectStore('versions').get(+k)
 r.onsuccess=()=>{
 conn.close();restoreCandidate=r.result
 if(!restoreCandidate)return
 modal(heading('Restore previous version?')+'<p>'+new Date(+k).toLocaleString()+' · '+(restoreCandidate.demo?'Sample':'Personal')+' · '+restoreCandidate.items.length+' items. Your current version will be backed up before replacement. Connections will stay off.</p>'+btn('replace','Restore this version','primary'))
 }
}
async function replace(){
 if(!restoreCandidate)return
 await snapshot(structuredClone(db),true)
 if(backupError)return modal(heading('Restore stopped')+'Could not back up the current version.')
 let next=restoreCandidate;next.sources={};next.demo=workspaceKey===sampleKey
 try{localStorage.setItem(workspaceKey,JSON.stringify(next))}catch{return modal(heading('Restore stopped')+'Storage full.')}
 location.reload()
}
function custom(k){return db.custom?.find(c=>c.key===k)}
function customCard(k){
 let c=custom(k)
 return '<article><h3>'+esc(c.name)+'</h3>'+metric(fmtNum(amount(k)),'/ '+c.target+' '+esc(c.unit))+meter(pct(amount(k),c.target))+'<div class="row bottom">'+btn('delta:'+k+':-'+c.step,'−')+btn('value:'+k,'Log')+btn('delta:'+k+':'+c.step,'+ '+c.step)+'</div></article>'
}
function make(){
 put('Build a tracker',input('track','Name','text','','required maxlength="50"')+input('unit','Unit','text','times','required')+input('goal','Daily target','number',1,'min="0.01" step="any" required')+input('increment','Step','number',1,'min="0.01" step="any" required'),()=>{
 let key='custom-'+uid(),c={key,name:field('track'),unit:field('unit'),target:+field('goal'),step:+field('increment')}
 ;(db.custom??=[]).push(c);db.order.unshift(key);if(db.layout)db.layout.splice(3,0,key)
 db.view='All';page='Today'
 })
}
function expand(k){
 let name=custom(k)?.name||titles[k]||k
 let values=lastDays(30).map(s=>{
 let d=day(s),v=d[k]
 if(['Supplements','People','Modules'].includes(k))v=db[k].filter((t,i)=>d[k+i]).length
 if(k==='Focus')v=d.Focus?1:0
 if(k==='planner')v=db.items.filter(it=>occurs(it,s)).length
 if(k==='review')v=d.checkin?1:0
 if(k==='voice')v=db.notes.filter(n=>n.at.slice(0,10)===s).length
 if(k==='progress')v=['Reading','Sleep','Water','Steps'].filter(n=>amount(n,d)>=db.targets[n]).length
 return [s,v]
 })
 let card=$('.routines [data-key="'+k+'"]').cloneNode(true)
 card.querySelectorAll('.grip,.resize,.expand,button').forEach(b=>{if(b.matches('.check,.doses button,.plain')){b.disabled=true;b.removeAttribute('data-a')}else b.remove()})
 card.querySelectorAll('[tabindex]').forEach(el=>el.removeAttribute('tabindex'))
 modal(heading(esc(name))+'<div class="expanded"></div>'+(k==='Quote'?'':'<h3>Last 30 days</h3>'+trend(values)+values.slice(-7).reverse().map(([d,v])=>'<div class="row between">'+shortDate(d)+'<b>'+fmtNum(v)+'</b></div>').join('')))
 $('.expanded').append(card)
}
function suiteLayout(){
 $('header .row').insertAdjacentHTML('afterbegin',btn('palette','⌘ K','command','aria-label="Commands"')+btn('privacy','◉','command','title="Privacy mode" aria-label="Privacy mode"'))
 if(page==='Today'){
 reportPins();waterControl()
 $('.routine').insertAdjacentHTML('afterend',tomorrow())
 for(let el of $$('.routines > [data-group]'))el.insertAdjacentHTML('beforeend',btn('expand:'+el.dataset.key,'↗','expand','title="Expand widget"'))
 $('.routine .row:last-child').insertAdjacentHTML('afterbegin',btn('chief','Plan my day'))
 }
 if(page==='My week')calendarPlus()
 if(page==='Inbox')inboxPlus()
 if(page==='Library'){showLibrary();$('#find').oninput=showLibrary}
 if(page==='Me')$('main header').insertAdjacentHTML('afterend',workspaceControl()+'<div class="toolrow">'+btn('keys','Shortcuts')+btn('backups','Local backups')+btn('display','Displays')+btn('phone','Phone companion')+'</div>')
 if(page==='Edit')$('main header').insertAdjacentHTML('afterend',btn('make','+ Build a tracker','primary'))
}
async function displays(){
 if(!bridge())return modal(heading('Displays')+'Use the installed Mac app to choose a display.')
 let screens=await native('screens')
 modal(heading('Move planner to display')+screens.map((name,i)=>btn('screen:'+i,esc(name))).join(''))
}
Object.assign(suiteActions,{palette,privacy:veil,keys:shortcuts,backups:versions,backupNow:async()=>{await snapshot(structuredClone(db),true);versions()},restore,replace,make,expand,display:displays,screen:i=>{native({text:'',screen:i});mini=false;document.body.classList.remove('mini');dialog.close()}})
document.addEventListener('click',e=>{
 const run=e.target.closest('[data-command]')
 if(run){e.stopImmediatePropagation();dialog.close();setTimeout(()=>act(run.dataset.command),0)}
},true)
nav.splice(nav.indexOf('Business'),0,'Health')
nav.splice(nav.indexOf('Notes')+1,0,'Library')
paths.Health=paths.People;paths.Library=paths.Reading
views.Health=wellnessPage;views.Business=operations;views.Library=library

nav.splice(nav.indexOf('Me'),0,'Integrations')
paths.Integrations='M8 3v5m8-5v5M6 8h12v3a6 6 0 0 1-12 0ZM12 17v5'
function markImport(key){(db.importedAt??={})[key]=Date.now()}
views.Integrations=()=>{
 const card=(name,mode,detail,action,label,key)=>{
 const stamp=db.importedAt?.[key]
 return box(name,'<p>'+detail+'</p>'+(stamp?'<small>Last import · '+esc(new Date(stamp).toLocaleString())+'</small>':'')+btn(action,label),tag(mode))
 }
 return '<div class="stack integrationHub">'+directory()+connections()+'<div class="duo">'+
 card('Apple Health','XML file',db.health?'Review seven days of sleep, steps, workout minutes and heart rate from export.xml.':'Turn on Health widgets in Me to import an Apple Health export.',db.health?'health':'nav:Me',db.health?'Choose export.xml':'Open preferences','health')+
 card('Calendar file','ICS file','Preview timed events from a calendar file. Imported events are local copies.','calendar','Choose calendar file','calendar')+
 card('ChatGPT','Manual','Choose the week’s entries, copy a prompt and review the suggestions you paste back.','chat','Plan with ChatGPT')+
 card('Business totals','CSV file','Preview daily membership, tour, cover, task and cash flow totals before saving.','csv','Import daily totals','business')+
 card('Matrix Pocket','Manual','Exchange selected tasks and events with another device using a file.','phone','Phone companion')+
 card('Planner backups','On device','Review or restore up to 20 recent local versions. Export a separate file for safekeeping.','backups','Local backups').replace('</section>',btn('export','Export JSON')+'</section>')+
 '</div></div>'
}
