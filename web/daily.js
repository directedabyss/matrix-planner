'use strict'
const feeds={calendar:[],reminders:[]}, feedStatus={},feedNames={calendar:'Mac calendars',reminders:'Apple Reminders'}
let loading=false,lastRead=0,mini=false
const timeOf=it=>it.datetime.slice(11,16),dayOf=it=>it.datetime.slice(0,10)
const externalEvents=s=>feeds.calendar.filter(i=>dayOf(i)===s)
const allEvents=s=>db.items.filter(i=>i.type==='event'&&occurs(i,s)).concat(externalEvents(s)).sort((a,b)=>timeOf(a).localeCompare(timeOf(b)))
const remDue=()=>feeds.reminders.filter(i=>!i.datetime||dayOf(i)<=today)
const currentClock=()=>new Date().toTimeString().slice(0,5)
const minOf=t=>Number(t.slice(0,2))*60+Number(t.slice(3))
const hhmm=m=>pad(Math.floor(m/60))+':'+pad(m%60)
const shortDate=s=>fmt(s,{weekday:'short',month:'short',day:'numeric'})
function connections(){
 return '<section class="panel stack"><h3>Daily connections</h3><p>Show upcoming events from the next 31 days and open reminders. Includes Google calendars already visible in Apple Calendar. macOS asks for full access. This app only reads. Data stays in memory and refreshes on open, on return and at the start of the day.</p>'+
 Object.entries(feedNames).map(([k,t])=>'<div class="row"><div class="grow"><b>'+t+'</b><p>'+esc(feedStatus[k]||(db.sources?.[k]?'Waiting to refresh':'Off'))+'</p></div>'+ (db.sources?.[k]?btn('feedPin:'+k,db.hiddenFeed?.[k]?'Show on Today':'Hide from Today'):'')+btn('source:'+k,db.sources?.[k]?'Disconnect':'Connect','',db.demo||!bridge()?'disabled':'')+'</div>').join('')+
 (db.demo?'<p>Switch to your personal planner in Me to connect accounts.</p>':!bridge()?'<p>Requires the desktop app.</p>':btn('refresh','Refresh now'))+'</section>'
}
async function refreshFeeds(ask='',force=false){
 if(db.demo||!bridge()||loading||!force&&Date.now()-lastRead<60000)return
 let active=Object.keys(feedNames).filter(k=>db.sources?.[k]||ask===k)
 if(!active.length)return
 loading=true
 try{
 for(let k of active){
 try{
 let rows=await native({source:k,text:'',ask:k===ask?'yes':'no'})
 if(!Array.isArray(rows))throw Error()
 feeds[k]=rows.map(i=>({...i,type:'event',external:true,recurrence:''}))
 feedStatus[k]=rows.length+' items · updated '+currentClock()
 if(ask===k){(db.sources??={})[k]=true;store.save(db)}
 }catch{feeds[k]=[];feedStatus[k]='Unavailable · check System Settings → Privacy & Security'}
 }
 }finally{loading=false;lastRead=Date.now()}
 if(['Today','Inbox','My week','Me','Integrations'].includes(page)&&!dialog.open&&!drag&&!$('#decision')?.value&&(!$('#context')||$('#context').value===(db.context||''))&&!document.activeElement.matches('input,textarea,select')){
 let c=$('.cal'),pos=c&&[c.scrollLeft,c.scrollTop];render();if(pos&&$('.cal'))$('.cal').scrollTo(...pos)
 }
}
function linesFor(s){
 return (db.hiddenFeed?.calendar?[]:externalEvents(s)).map(it=>'<div class="appleRow"><time>'+esc(timeOf(it)||'All day')+'</time> '+esc(it.title)+' <small>Calendar</small></div>').join('')+
 (db.hiddenFeed?.reminders?[]:feeds.reminders).filter(it=>dayOf(it)===s).map(it=>'<div class="appleRow">○ '+esc(it.title)+' <small>Reminder</small></div>').join('')
}
const scenarios={All:null,Morning:['planner','voice','progress','Sleep','Water','Supplements','Steps','Focus'],Work:['planner','voice','progress','Gyms','Venues','Agents','Money','Modules'],Personal:['planner','voice','Sleep','Water','Steps','Reading','Supplements','People','Focus','Quote'],Evening:['planner','voice','progress','review','Reading','People','Sleep','Focus']}
function updateLayout(){
 let view=db.view||'All'
 document.body.classList.toggle('slim',!!db.slim)
 document.body.style.setProperty('--opacity',(db.glass??97)/100)
 document.body.style.setProperty('--rain',(db.brightness??64)/100)
 if(['Today','My week','Inbox'].includes(page)){
 let status=Object.keys(feedNames).filter(k=>db.sources?.[k]&&(page!=='Today'||!db.hiddenFeed?.[k])).map(k=>feedNames[k]+' · '+(feedStatus[k]||'Waiting for refresh'))
 if(status.length)$('main header').insertAdjacentHTML('afterend','<div class="feedinfo">'+esc(status.join('   /   '))+btn('refresh','Refresh','plain')+'</div>')
 }
 if(page==='Today'){
 let grid=$('.routines')
 grid.querySelectorAll(':scope > [data-group]').forEach(el=>{
 let k=el.dataset.key,size=db.sizes?.[view]?.[k]
 el.hidden=!!scenarios[view]&&!scenarios[view].includes(k)
 if(size)el.dataset.size=size
 el.insertAdjacentHTML('beforeend',btn('size:'+k,'⤢','resize','aria-label="Resize '+k+'" title="Resize card"'))
 })
 $('.routine').innerHTML='<div class="row tabs">'+Object.keys(scenarios).map(k=>btn('view:'+k,k,view===k?'active':'')).join('')+'</div><div class="row">'+btn('brief',icon('Today',15)+' Daily brief')+btn('focus','Focus')+btn('nav:Edit',icon('Edit',15),'plain','aria-label="Edit widgets"')+'</div>'
 let warnings=conflicts(selected||today)
 if(warnings.length)$('.dayhead').insertAdjacentHTML('afterend',btn('inbox',warnings.length+' potential overlap'+(warnings.length>1?'s':'')+' · Review','warn'))
 }
 if(page==='Me')$('main header').insertAdjacentHTML('afterend',connections()+healthSummary()+preferences())
 if(page==='Goals')enhanceGoals()
 if(page==='Coaches')$('main').insertAdjacentHTML('beforeend',heatmap()+healthSummary())
}
function preferences(){
 return '<section class="panel stack"><h3>Personal settings</h3><div class="row">'+[['speed','Rain speed',10,200,100],['brightness','Brightness',0,100,64],['density','Density',10,100,100],['glass','Card opacity',55,100,97]].map(([k,t,min,max,v])=>'<label class="grow">'+t+'<input type="range" data-range="'+k+'" min="'+min+'" max="'+max+'" value="'+(db[k]??v)+'"></label>').join('')+'</div><label>Preferred focus hours<select id="hours">'+options(['Morning','Afternoon','Evening'],db.hours||'Morning')+'</select></label><label>Planning preferences for Ask Matrix<textarea id="context" maxlength="600" placeholder="Keep Fridays free for planning…">'+esc(db.context)+'</textarea></label>'+btn('settings','Save preferences','primary')+'</section>'
}
document.addEventListener('input',e=>{
 let k=e.target.dataset.range
 if(k){db[k]=+e.target.value;document.body.style.setProperty('--opacity',(db.glass??97)/100);document.body.style.setProperty('--rain',(db.brightness??64)/100);store.save(db)}
})
function busy(s){
 let blocks=allEvents(s).concat(tasks(s).filter(i=>!i.complete&&timeOf(i)&&occurs(i,s)))
 return blocks.filter(it=>it.busy!==false&&timeOf(it)).map(it=>({start:Math.max(0,minOf(timeOf(it))-(it.buffer||0)),end:minOf(timeOf(it))+(it.minutes||30),title:it.title})).sort((a,b)=>a.start-b.start)
}
function conflicts(s){
 let set=busy(s),out=[]
 for(let i=0;i<set.length;i++)for(let j=i+1;j<set.length&&set[j].start<set[i].end;j++)out.push(hhmm(set[j].start)+' · '+set[i].title+' / '+set[j].title)
 return out
}
function ranked(){
 return tasks(today).filter(i=>!i.complete).map(i=>{
 let late=dayOf(i)<today&&!i.recurrence
 let high=i.priority===true
 return {...i,reason:[high?'Pinned':'',late?'Overdue':'',timeOf(i)].filter(Boolean).join(' · ')||'Due today',score:(high?10000:0)+(late?5000:0)+(timeOf(i)?1440-minOf(timeOf(i)):0)}
 }).sort((a,b)=>b.score-a.score)
}
function slotFor(start=today,duration=30,buffer=0){
 let window={Morning:[8,12],Afternoon:[12,17],Evening:[17,21]}[db.hours||'Morning']
 for(let j=0;j<7;j++){
 let s=plus(start,j),blocks=busy(s)
 for(let n=window[0]*60;n<window[1]*60;n+=30){
 if(s===today&&n<=minOf(currentClock()))continue
 if(n+duration<=window[1]*60&&!(s===today&&n-buffer<=minOf(currentClock()))&&!blocks.some(b=>b.start<n+duration&&b.end>n-buffer))return s+'T'+hhmm(n)
 }}
 return ''
}
function inbox(){
 let open=ranked(),clashes=Array.from({length:7},(_,i)=>plus(today,i)).flatMap(s=>conflicts(s).map(c=>shortDate(s)+' · '+c))
 let items=open.map(i=>'<div class="workline">'+check('',i.title,false,'quick:'+i.i)+'<div class="row"><small class="grow">'+esc(i.reason)+'</small>'+btn('pin:'+i.i,i.priority?'Unpin':'Pin')+btn('schedule:'+i.i,'Schedule')+btn('focus:'+i.i,'Focus')+'</div></div>').join('')
 return '<div class="duo"><section class="panel stack"><h3>Priorities '+tag(open.length+' open')+'</h3>'+(items||'<p>You’re caught up for today.</p>')+'</section><div><section class="panel stack"><h3>Next seven days</h3>'+(clashes.map(t=>'<p class="warning">'+esc(t)+'</p>').join('')||'<p>No overlapping times found.</p>')+'<p>Local timed entries default to 30 minutes. All-day events do not block slots.</p>'+btn('nav:My week','Open calendar')+'</section><section class="panel stack"><h3>Reminders</h3><p>'+esc(feedStatus.reminders||'Connect in Me')+'</p>'+feeds.reminders.slice().sort((a,b)=>a.datetime.localeCompare(b.datetime)).map(it=>'<div class="workline">'+esc(it.title)+'<p>'+esc(it.datetime.replace('T',' ')||'No date')+'</p></div>').join('')+'</section>'+approvals()+'</div></div>'
}
function approvals(){
 return '<section class="panel stack"><h3>Approvals '+tag('Local only')+'</h3><p>Track decisions here. Nothing is sent or executed.</p><div class="row"><input class="grow" id="decision" placeholder="What needs a decision?">'+btn('decision','Add')+'</div>'+(db.decisions||[]).map((x,i)=>'<div class="workline">'+esc(x.text)+'<div class="row">'+(x.status?tag(x.status)+btn('resolve:'+i+':open','Reopen'):btn('resolve:'+i+':Approved','Approve')+btn('resolve:'+i+':Declined','Decline'))+'</div></div>').join('')+'</section>'
}
function report(){
 let todo=ranked(),next=allEvents(today).filter(i=>!timeOf(i)||timeOf(i)>=currentClock()),tom=allEvents(plus(today,1)),clash=conflicts(today)
 let completed=tasks(today).filter(i=>i.complete).length
 return '<div class="brief"><small>'+esc(fmt(today))+'</small><h2>'+completed+' done · '+todo.length+' open</h2><p>'+next.length+' events remaining or all day · '+remDue().length+' reminders due or undated</p><h3>Next up</h3>'+next.slice(0,4).map(it=>'<p>'+esc(timeOf(it)||'All day')+' · '+esc(it.title)+'</p>').join('')+(next.length?'':'<p>Calendar clear.</p>')+clash.map(c=>'<p class="warning">'+esc(c)+'</p>').join('')+'<h3>Top priorities</h3>'+todo.slice(0,3).map(it=>'<p>'+esc(it.title)+' · '+esc(it.reason)+'</p>').join('')+'<h3>Tomorrow</h3><p>'+esc(tom.length?tom.map(it=>timeOf(it)+' '+it.title).join(' · '):'No events scheduled.')+'</p></div>'
}
function brief(){
 modal(heading(new Date().getHours()<17?'Morning briefing':'Evening debrief')+report()+'<div class="row">'+btn('inbox','Open inbox','primary')+btn('ask','Ask Matrix')+btn('focus','Start focus')+'</div>')
}
function schedule(k){
 let item=db.items[k],slot=slotFor(today,item.minutes||30,item.buffer||0)
 if(blocked(item))return toast('Waiting for '+blocked(item))
 modal(heading('Schedule a focus block')+'<b>'+esc(item.title)+'</b><p>'+(slot?'First available block in your preferred hours.':'No free slot found in your preferred hours this week.')+' '+(item.recurrence?'Only today’s occurrence moves.':'')+'</p><label>Local date and time<input id="slot" type="datetime-local" value="'+slot+'"></label><p id="slotWarning"></p>'+btn('applyslot:'+k,'Confirm time','primary'))
}
let focusState=null
function focus(k){
 let item=k!=null?db.items[k]:ranked()[0]
 if(!focusState)focusState={title:item?.title||'Focus session',left:1500,until:0}
 modal(heading('Focus')+'<div class="focus"><h2>'+esc(focusState.title)+'</h2><div id="countdown"></div><div class="row">'+btn('starttimer',focusState.until?'Pause':'Start','primary')+btn('resettime','Reset')+btn('endtime','End session')+'</div></div>')
 tickTimer()
}
function tickTimer(){
 if(!focusState)return
 let sec=focusState.until?Math.max(0,Math.ceil((focusState.until-Date.now())/1000)):focusState.left
 if(!sec&&focusState.until){focusState.left=0;focusState.until=0;toast('Focus block complete')}
 if($('#countdown'))$('#countdown').textContent=sec?pad(Math.floor(sec/60))+':'+pad(sec%60):'Done'
}
setInterval(tickTimer,500)
function ask(){
 modal(heading('Ask Matrix')+'<p>On-device planning using your schedule, open tasks, goals and preferences. Answers never change your plan.</p><textarea id="question" placeholder="What should I focus on first?"></textarea>'+btn('reply','Ask','primary')+'<div class="nowrap" id="answerLocal"></div>')
}
async function reply(){
 let text=$('#question').value.trim(),el=$('#answerLocal')
 if(!text)return
 el.textContent='Thinking on this Mac…'
 let context={today,now:currentClock(),events:allEvents(today).map(it=>[timeOf(it),it.title]),tasks:ranked().map(it=>it.title),goals:db.goals,preferences:db.context,free:slotFor()}
 try{el.textContent=await native({mode:'ask',text:JSON.stringify(context).slice(0,4200)+'\nQuestion: '+text.slice(0,600)})}
 catch{el.innerHTML='<p>Local model unavailable. Here is your daily summary.</p>'+report()}
}
function meterVoice(level){
 let el=$('#listening');if(!el)return
 el.hidden=false
 for(let [i,bar] of [...el.children].entries())bar.style.height=(3+level*(14+20*Math.abs(Math.sin(i*.6+Date.now()/200))))+'px'
}
function heatmap(){
 let keys=['Reading','Steps','Sleep','Water'].filter(visible)
 return '<section class="panel stack"><h3>Consistency '+tag('28 days')+'</h3>'+keys.map(k=>'<div class="heat"><span>'+k+'</span>'+Array.from({length:28},(_,j)=>{
 let d=plus(today,j-27),v=day(d)[k]
 return '<i title="'+esc(shortDate(d)+' · '+num(v))+'" class="'+(v==null?'':v>=db.targets[k]?'won':'some')+'"></i>'
 }).join('')+'</div>').join('')+'<p>Oldest to newest · bright green met target, muted green logged, dark unlogged.</p></section>'
}
function enhanceGoals(){
 let values=scores()
 $$('.goalgrid text').forEach((el,i)=>{el.setAttribute('data-a','domain:'+i);el.style.cursor='pointer'})
 $('.goalgrid').insertAdjacentHTML('afterend','<h2>2027 vision board</h2><div class="visions">'+domains.map((t,i)=>btn('domain:'+i,'<small>'+t+' · '+values[i]+'%</small><b>'+esc(db.goals[i]||'Set a goal')+'</b>'+meter(values[i]),'vision')).join('')+'</div>')
}
function work(){
 let keys=['Gyms','Venues','Agents','Money'],periods=[['Today',today],['Week to date',mon(today)],['Month to date',today.slice(0,8)+'01']]
 return '<div class="row between"><p>Daily entries · local only</p>'+btn('csv','Import CSV')+'</div><div class="grid">'+keys.map(card).join('')+'</div><h2>Cash flow</h2><p>Manual daily entries · only days with both cash in and out count.</p><div class="visions">'+periods.map(([t,start])=>{
 let logs=Object.entries(db.days).filter(([s,r])=>s>=start&&s<=today&&r.Money!=null&&r.out!=null)
 let sum=k=>Math.round(logs.reduce((n,[s,r])=>n+r[k],0)*100)/100
 return '<article><h3>'+t+'</h3>'+metric(logs.length?'$'+num(Math.round((sum('Money')-sum('out'))*100)/100):'—','net')+'<p>'+logs.length+' days logged'+(logs.length?' · $'+num(sum('Money'))+' in · $'+num(sum('out'))+' out':'')+'</p></article>'
 }).join('')+'</div><h2>Decisions</h2>'+approvals()
}
views.Inbox=inbox;views.Business=work
paths.Inbox='M3 14l3-10h12l3 10v6H3zM3 14h6l1 3h4l1-3h6'
paths.Business='M3 7h18v14H3zM8 7V3h8v4M3 13h18M12 12v3'
nav.splice(2,0,'Inbox','Business')
function extra(op,k,n){
 switch(op){
 case 'csv':return csvDialog()
 case 'applycsv':markImport('business');for(let [s,r] of fileRows)Object.assign(db.days[s]??={},r);dialog.close();toast('Totals saved');break
 case 'source':
 if(db.demo||loading)return
 if(db.sources?.[k]){delete db.sources[k];feeds[k]=[];delete feedStatus[k];save();return}
 return refreshFeeds(k,true)
 case 'refresh':return refreshFeeds('',true)
 case 'view':db.view=k;break
 case 'slim':db.slim=!db.slim;break
 case 'size':{
 let view=db.view||'All'
 let sizes=((db.sizes??={})[view]??={})
 let choices=['auto','small','wide','tall','full']
 sizes[k]=choices[(choices.indexOf(sizes[k]||'auto')+1)%choices.length];break}
 case 'ask':return ask()
 case 'reply':return reply()
 case 'settings':db.hours=$('#hours').value;db.context=$('#context').value;toast('Preferences saved');break
 case 'inbox':dialog.close();return act('nav:Inbox')
 case 'pin':db.items[k].priority=!db.items[k].priority;break
 case 'schedule':return schedule(k)
 case 'applyslot':{
 let t=$('#slot').value,m=minOf(t.slice(11)),s=t.slice(0,10),it=db.items[k]
 if(!t||t<=today+'T'+currentClock()||m+(it.minutes||30)>1440||busy(s).some(b=>m-(it.buffer||0)<b.end&&m+(it.minutes||30)>b.start))return $('#slotWarning').textContent='Pick a future slot without an overlap.'
 if(it.recurrence){(it.exceptions??=[]).push(today);db.items.push({...it,uid:uid(),datetime:t,recurrence:'',exceptions:[],done:{}})}
 else it.datetime=t
 dialog.close();toast('Scheduled for '+t.replace('T',' '));break}
 case 'decision':{let text=$('#decision').value.trim();if(!text)return;(db.decisions??=[]).unshift({text});break}
 case 'resolve':db.decisions[k].status=n==='open'?'':n;break
 case 'brief':return brief()
 case 'focus':return focus(k)
 case 'starttimer':{
 if(focusState.until){focusState.left=Math.max(0,Math.ceil((focusState.until-Date.now())/1000));focusState.until=0}
 else focusState.until=Date.now()+(focusState.left||1500)*1000
 return focus()}
 case 'resettime':focusState.left=1500;focusState.until=0;return focus()
 case 'endtime':focusState=null;return dialog.close()
 case 'domain':{
 let el=$('[data-domain="'+k+'"]');el.scrollIntoView({block:'center'});el.focus();return}
 case 'mini':mini=!mini;native('mini');document.body.classList.toggle('mini',mini);if(!mini){scrollTo(0,0)}if(mini){page='Today';selected='';render();scrollTo(0,0)}return
 }
 save()
}
window.addEventListener('focus',()=>refreshFeeds())
function healthSummary(){
 if(!db.health)return ''
 let days=Array.from({length:7},(_,i)=>plus(today,-i)).filter(s=>day(s).HeartRate||day(s).WorkoutMinutes)
 if(!days.length)return ''
 return '<section class="panel stack"><h3>Activity · last seven days</h3>'+days.map(s=>'<div class="row between"><b>'+esc(shortDate(s))+'</b><span>'+num(day(s).WorkoutMinutes)+' workout min</span><span>'+num(day(s).HeartRate)+' bpm average</span></div>').join('')+'<p>Imported samples · heart rate is a simple average of readings.</p></section>'
}
let fileRows=[]
const fieldsForBusiness=['members','Gyms','Venues','tasks','Agents','Money','out']
function csvDialog(){
 modal(heading('Import daily business totals')+'<p>Plain CSV with one row per day. Use this column order and leave missing values blank. No currency signs or thousands separators.</p><code>date,members,tours,covers,tasks,approvals,in,out</code><input id="csv" type="file" accept=".csv"><div id="csvpreview"></div>')
 $('#csv').onchange=async e=>{
 let target=$('#csvpreview')
 target.textContent='Checking file…'
 try{
 let file=e.target.files[0];if(!file||file.size>1000000)throw Error()
 let rows=(await file.text()).trim().split(/\r?\n/)
 if(!target.isConnected)return
 if(rows.shift().trim()!=='date,members,tours,covers,tasks,approvals,in,out'||!rows.length)throw Error()
 let seen=new Set()
 fileRows=rows.map(line=>{
 let [s,...values]=line.split(',').map(v=>v.trim())
 if(!/^\d{4}-\d\d-\d\d$/.test(s)||iso(date(s))!==s||s>today||seen.has(s)||values.length!==7||!values.some(Boolean))throw Error()
 seen.add(s)
 let updates={}
 values.forEach((v,i)=>{
 if(!v)return
 if(!(i<5?/^\d{1,9}$/:/^\d{1,12}(\.\d\d?)?$/).test(v))throw Error()
 updates[fieldsForBusiness[i]]=Number(v)
 })
 return [s,updates]
 })
 target.innerHTML='<p>These values replace the matching fields only.</p>'+fileRows.map(([s,r])=>'<p>'+s+' · '+Object.entries(r).map(([k,v])=>k+' '+v).join(' · ')+'</p>').join('')+btn('applycsv','Confirm totals','primary')
 }catch{target.textContent='Invalid header, date, duplicate or value. No entries changed.'}
 }
}
