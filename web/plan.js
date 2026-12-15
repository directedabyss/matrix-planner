const taskTypes=['task','habit']
const todoItems=()=>db.items.filter(it=>taskTypes.includes(it.type))
const who=id=>db.places?.find(p=>p.id===id)?.name||'Personal'
function assignPlace(text){
 let t=text.toLowerCase()
 return (db.places||[]).find(p=>[p.name,...p.tags.split(',')].some(tag=>tag.trim()&&t.includes(tag.trim().toLowerCase())))?.id||''
}
function placeSelect(value){
 return '<label>Business<select id="place"><option value="">Personal</option>'+(db.places||[]).map(p=>'<option value="'+p.id+'" '+(p.id===value?'selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select></label>'
}
const tone=it=>it.place?['#56c4ff','#ffd082','#c5a6ff','#ff99c3','#78e8dc'][Math.max(0,db.places?.findIndex(p=>p.id===it.place)||0)%5]:({Body:'#96efff',Mind:'#d0aaff',Money:'#ffdb91',Habits:'#ffa9b9',Growth:'#beffa0'}[it.module]||'#62ffa4')
function blocked(it,s=today){
 let parent=db.items.find(t=>t.uid&&t.uid===it.after)
 return parent&&!parent.done?.[parent.recurrence?s:'once']?parent.title:''
}
function detailItem(i){
 const it=db.items[i],parents=todoItems().filter(t=>t!==it&&!t.recurrence)
 if(!it)return
 put('Edit '+it.type,input('itemTitle','Title','text',it.title,'required')+placeSelect(it.place)+
 '<div class="fields">'+input('when','Date','date',dayOf(it),'required')+input('atTime','Time','time',timeOf(it),it.type==='event'?'required':'')+input('estimate','Duration / estimate (min)','number',it.minutes||30,'min="1" max="1440" required')+
 input('buffer','Travel before (min)','number',it.buffer||0,'min="0" max="720" required')+input('actual','Actual minutes','number',it.actual,'min="0"')+input('owner','Assigned to','text',it.owner)+'</div>'+
 '<label>Wait for<select id="after"><option value="">No dependency</option>'+parents.map(t=>'<option value="'+db.items.indexOf(t)+'" '+(it.after&&it.after===t.uid?'selected':'')+'>'+esc(t.title)+'</option>').join('')+'</select></label><p>Edits apply to the whole series. Assignments are local only.</p>',()=>{
 let parent=field('after')===''?null:db.items[+field('after')],ancestor=parent,seen=new Set([it])
 while(ancestor){if(seen.has(ancestor))throw Error('This would create a circular dependency.');seen.add(ancestor);ancestor=ancestor.after&&db.items.find(t=>t.uid===ancestor.after)}
 if(parent)parent.uid??=uid()
 Object.assign(it,{title:field('itemTitle'),datetime:field('when')+(field('atTime')?'T'+field('atTime'):''),minutes:+field('estimate'),buffer:+field('buffer'),actual:field('actual')?+field('actual'):null,place:field('place'),owner:field('owner'),after:parent?.uid||''})
 })
}
function quick(text=''){
 capture('dump',text)
 $('#raw').placeholder='Lunch with Sam Friday at noon'
 $('#raw').focus()
}
function templates(){
 modal(heading('Recurring routines')+btn('template','+ Create template','primary')+(db.templates||[]).map((t,i)=>box(t.title,'<p>'+esc(t.repeat+' · '+t.lines.join(' / '))+'</p>'+btn('use:'+i,'Review routine'))).join(''))
}
function makeTemplate(){
 put('New routine',input('tname','Name','text','','required')+input('repeat','Repeat · daily or mon wed fri','text','daily','required')+'<label>Tasks, one per line<textarea id="tlines" required></textarea></label>',()=>{
 let repeat=field('repeat').toLowerCase(),lines=field('tlines').split('\n').filter(t=>t.trim())
 if(!lines.length||repeat!=='daily'&&!repeat.split(' ').every(w=>weekdays.includes(w)))throw Error('Enter tasks and a valid repeat.')
 ;(db.templates??=[]).push({title:field('tname'),lines,repeat})
 })
}
function prepared(items,text){
 if(!items.length)return toast('No items to review')
 mode='dump';draft=items;transcript=text;confirmView(true)
}
function taskProposal(text,datetime=today,recurrence=''){
 return {type:'task',title:text,datetime,recurrence,module:'Work',confidence:.7}
}
function timeline(){
 if(page!=='My week')return
 $$('.nowLine').forEach(el=>el.remove())
 if(month)return
 let el=$('.cell[data-date="'+today+'"][data-hour="'+new Date().getHours()+'"]')
 if(el)el.insertAdjacentHTML('beforeend','<div class="nowLine" style="top:'+new Date().getMinutes()/60*100+'%"><span>'+currentClock()+'</span></div>')
}
setInterval(timeline,30000)
function calendarPlus(){
 let pool=db.items.map((it,i)=>({...it,i})).filter(it=>it.type==='task'&&!timeOf(it)&&!it.done?.once&&!it.recurrence)
 $('.cal').insertAdjacentHTML('beforebegin','<div class="tray"><b>Unscheduled</b>'+pool.map(it=>'<div class="pool" data-id="'+it.i+'">'+esc(it.title)+'</div>').join('')+(pool.length?'':'<span>All tasks placed</span>')+btn('entryQuick','+ Quick entry')+btn('templates','Routines')+'</div>')
 $$('.pool').forEach(el=>grip(el,'schedule',el.dataset.id,'Drag into an hour slot'))
 for(let el of $$('.event[data-id]')){
 const i=+el.dataset.id,it=db.items[i],s=el.closest('.cell').dataset.date
 el.style.borderColor=tone(it);el.dataset.a='item:'+i;el.style.setProperty('--duration',Math.max(0,Math.min(150,((it.minutes||30)-30)*.75))+'px')
 el.title=who(it.place)+' · Click to edit'
 if(!timeOf(it))continue
 let duration=it.minutes||30
 el.insertAdjacentHTML('beforeend','<small>'+(it.buffer?'Travel '+it.buffer+'m · ':'')+duration+' min</small>')
 if(month)continue
 const edge=document.createElement('button')
 edge.className='stretch';edge.title='Drag down or up to change duration';edge.setAttribute('aria-label','Resize '+it.title)
 el.append(edge)
 let start
 edge.onpointerdown=e=>{
 e.stopPropagation();e.preventDefault()
 if(e.button)return
 start={y:e.clientY,id:e.pointerId,minutes:duration};edge.setPointerCapture(e.pointerId)
 }
 edge.onclick=e=>e.stopPropagation()
 edge.onpointermove=e=>{
 if(start?.id!==e.pointerId)return
 let diff=Math.round((e.clientY-start.y)/14)*15
 start.minutes=Math.max(1,Math.min(1440-minOf(timeOf(it)),Math.max(5,duration+diff)))
 el.querySelector('small').textContent=start.minutes+' min'
 el.style.setProperty('--stretch',Math.max(0,e.clientY-start.y)+'px')
 }
 edge.onpointerup=e=>{
 if(start?.id!==e.pointerId)return
 let mins=start.minutes;start=null;el.style.removeProperty('--stretch')
 if(duration===mins)return
 backup=structuredClone(db)
 if(it.recurrence){
 ;(it.exceptions??=[]).push(s)
 db.items.push({...it,uid:uid(),recurrence:'',exceptions:[],datetime:s+'T'+timeOf(it),minutes:mins,done:{once:!!it.done?.[s]}})
 }else it.minutes=mins
 refreshMove('Updated duration')
 }
 edge.onpointercancel=()=>{start=null;el.style.removeProperty('--stretch');el.querySelector('small').textContent=duration+' min'}
 }
 timeline()
}
function inboxPlus(){
 $('main header').insertAdjacentHTML('afterend','<div class="toolrow">'+btn('entryQuick','Quick entry')+btn('templates','Routines')+btn('meeting','Meeting notes')+btn('missing','What am I forgetting?')+btn('wizard','Plan my week')+'</div>')
 for(let b of $$('[data-a^="pin:"]')){
 let i=b.dataset.a.split(':')[1],it=db.items[i]
 b.parentNode.insertAdjacentHTML('beforeend',btn('item:'+i,'Edit'))
 b.parentNode.insertAdjacentHTML('afterend','<p>'+esc(who(it.place)+(it.owner?' · '+it.owner:'')+' · '+(it.minutes||30)+' min planned'+(it.actual!=null?' · '+it.actual+' actual':'')+(blocked(it)?' · Waiting for '+blocked(it):''))+'</p>')
 }
}
function tomorrow(){
 let d=plus(today,1)
 return '<details class="tomorrow"><summary>Tomorrow · '+shortDate(d)+' · '+allEvents(d).length+' events · '+tasks(d).filter(i=>!i.complete).length+' tasks</summary>'+allEvents(d).map(it=>'<p>'+esc(timeOf(it)+' '+it.title)+'</p>').join('')+tasks(d).filter(i=>!i.complete).map(it=>'<p>○ '+esc(it.title)+'</p>').join('')+'</details>'
}
Object.assign(suiteActions,{
 item:detailItem,entryQuick:()=>quick(),templates,template:makeTemplate,
 use:i=>{let t=db.templates[i];prepared(t.lines.map(l=>taskProposal(l,today,t.repeat)),t.title+'\n'+t.lines.join('\n'))}
})
