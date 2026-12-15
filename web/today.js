let selected=''
function greeting(){
 let h=new Date().getHours()
 return 'Good '+(h<12?'morning':h<17?'afternoon':'evening')+(db.name?', '+esc(db.name):'')
}
function planDay(){
 let s=selected||today,events=db.items.filter(it=>it.type==='event'&&occurs(it,s)).sort((a,b)=>a.datetime.localeCompare(b.datetime)),list=tasks(s)
 let strip=Array.from({length:7},(_,i)=>{
 let d=plus(mon(today),i)
 return btn('pick:'+d,fmt(d,{weekday:'short'})+'<b>'+Number(d.slice(8))+'</b>',d===s?'active':d===today?'now':'')
 }).join('')
 let lines=events.map(it=>'<div class="appointment" data-id="'+db.items.indexOf(it)+'"><time>'+it.datetime.slice(11)+'</time><span>'+esc(it.title)+'</span></div>').join('')
 lines+=linesFor(s)
 let todos=list.map(it=>check('',it.title,it.complete,'finish:'+it.i+':'+s)).join('')
 return '<div class="datebar">'+strip+'</div><div class="dayhead row between"><h3>'+(s===today?'Your day':fmt(s))+'</h3><div class="row">'+btn('nav:My week',icon('My week',16)+' My week')+btn('dump','＋','circle','aria-label="Add a plan"')+'</div></div><div class="agenda">'+(lines||'<p>Open schedule</p>')+'<div class="row between"><b>To do</b>'+tag(list.filter(it=>it.complete).length+' / '+list.length)+'</div>'+(todos||btn('dump','+ Add a task','plain'))+'</div>'
}
function scorePanel(){
 let cats=[['Body',['Water','Steps','Sleep']],['Mind',['Reading']],['Work',['Gyms','Venues','Money']]].map(([t,l])=>[t,l.filter(visible)]).filter(([t,l])=>l.length)
 let values=cats.map(([t,l])=>Math.round(l.reduce((a,k)=>a+pct(amount(k),db.targets[k]),0)/l.length))
 let score=Math.round(values.reduce((a,v)=>a+v,0)/(values.length||1))
 return '<h3>Your progress'+btn('nav:Goals','Goals ↗','plain')+'</h3><div class="score"><svg viewBox="0 0 124 124">'+values.map((v,i)=>[0,1].map(on=>'<circle cx="62" cy="62" r="'+(55-12*i)+'" stroke="'+(on?['#b9ff7c','#59ffd2','#92cafa'][i]:'#ffffff1c')+'" stroke-width="8" pathLength="100" fill="none" transform="rotate(-90 62 62)" stroke-linecap="round" stroke-dasharray="'+(on?v:100)+' 100"/>').join('')).join('')+'<text x="62" y="68" text-anchor="middle" fill="white" font-size="17" font-weight="600">'+score+'%</text></svg><div class="grow">'+cats.map(([t],i)=>'<div class="row between"><span>'+t+'</span><b>'+values[i]+'%</b></div>').join('')+'<p>'+num(day().Agents)+' approvals waiting</p></div></div>'
}
function dashboard(){
 return '<div class="spread"><article class="planner">'+planDay()+'</article><div class="right"><article class="voice"><div class="row">'+btn('mic',icon('mic',28),'orb','aria-label="Voice brain dump"')+'<div><h3>Tell me everything</h3><span>Let’s organize your week.</span></div></div>'+btn('dump','<span>Type a brain dump…</span>'+icon('type'),'typebar')+'</article><article class="progress">'+scorePanel()+'</article></div></div><div class="row between routine"><span>Drag ⠿ to arrange your day</span>'+btn('nav:Edit',icon('Edit',15)+' Edit widgets','plain')+'</div><div class="grid routines">'+db.order.filter(visible).map(k=>visual(k)).join('')+'</div>'+review()
}
const sleepText=m=>Math.floor(m/60)+':'+pad(m%60)
function dial(v,g){
 const mins=Math.round(v*60),max=Math.max(12,Math.ceil(g),Math.ceil(v))*60
 const ticks=Array.from({length:73},(_,i)=>'<path d="M150 27v'+(i%6?14:21)+'" transform="rotate('+(i*2.5-90)+' 150 146)" stroke="'+(i/72<=mins/max&&mins?'#baffdf':'#b0efd150')+'"/>').join('')
 return '<div class="dial" role="slider" tabindex="0" aria-label="Sleep in minutes" aria-valuemin="0" aria-valuemax="'+max+'" aria-valuenow="'+mins+'" aria-valuetext="'+sleepText(mins)+' hours" title="Drag the arc or use the arrow keys"><svg viewBox="0 0 300 155" aria-hidden="true"><g stroke-width="2.4">'+ticks+'</g><g fill="#c4e8da" font-size="12" text-anchor="middle"><text x="14" y="150">0</text><text x="51" y="53">'+max/240+'</text><text x="150" y="17">'+max/120+' h</text><text x="249" y="53">'+max/80+'</text><text x="286" y="150">'+max/60+'</text></g><circle cx="150" cy="50" r="3.5" fill="#ffdb91" transform="rotate('+(180*g*60/max-90)+' 150 146)"/><rect x="143" y="21" width="14" height="33" rx="7" stroke="white" fill="#65ffa7" transform="rotate('+(180*mins/max-90)+' 150 146)"/></svg><strong>'+sleepText(mins)+'<em> h</em></strong></div>'
}
let sleepDrag=null
function previewSleep(el,mins){
 const ratio=mins/Number(el.ariaValueMax),card=el.closest('.Sleep'),percent=pct(mins,db.targets.Sleep*60)
 el.ariaValueNow=String(mins);el.ariaValueText=sleepText(mins)+' hours'
 el.querySelector('strong').firstChild.data=sleepText(mins)
 el.querySelector('rect').setAttribute('transform','rotate('+(180*ratio-90)+' 150 146)')
 el.querySelectorAll('path').forEach((t,i)=>t.setAttribute('stroke',i/72<=ratio&&mins?'#baffdf':'#b0efd150'))
 card.querySelector('.tag').textContent=percent===100?'Done':mins?'Getting there':'Start'
 card.querySelector('.sleepPercent').textContent=percent+'% of target'
}
function positionSleep(e){
 const {el}=sleepDrag,b=el.querySelector('svg').getBoundingClientRect()
 const x=(e.clientX-b.left)*300/b.width-150,y=146-(e.clientY-b.top)*155/b.height
 if(Math.hypot(x,y)<50)return
 const angle=Math.atan2(Math.max(0,y),-x)
 previewSleep(el,5*Math.round(angle*Number(el.ariaValueMax)/Math.PI/5))
}
function finishSleep(commit){
 if(!sleepDrag)return
 const {el,start,id,dayKey}=sleepDrag
 sleepDrag=null;el.classList.remove('adjusting')
 if(el.hasPointerCapture(id))el.releasePointerCapture(id)
 if(!commit||!el.isConnected||today!==dayKey){previewSleep(el,start);return}
 const mins=Number(el.ariaValueNow)
 if(mins===start)return
 current().Sleep=mins/60;save()
 $('.dial')?.focus({preventScroll:true})
}
document.addEventListener('pointerdown',e=>{
 const el=e.target.closest('.dial')
 if(!el||e.button!==0||!e.isPrimary||sleepDrag)return
 e.preventDefault()
 sleepDrag={el,id:e.pointerId,start:Number(el.ariaValueNow),dayKey:today}
 el.focus({preventScroll:true});el.setPointerCapture(e.pointerId);el.classList.add('adjusting')
 if(!e.target.closest('rect,strong'))positionSleep(e)
})
document.addEventListener('pointermove',e=>{if(sleepDrag?.id===e.pointerId)positionSleep(e)})
document.addEventListener('pointerup',e=>{if(sleepDrag?.id===e.pointerId)finishSleep(true)})
for(const name of ['pointercancel','lostpointercapture'])document.addEventListener(name,e=>{if(sleepDrag?.id===e.pointerId)finishSleep(false)})
window.addEventListener('blur',()=>finishSleep(false))
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')finishSleep(false)
 if(!e.target.matches('.dial')||sleepDrag)return
 const el=e.target,m=Number(el.ariaValueNow),max=Number(el.ariaValueMax)
 let next={ArrowLeft:m-5,ArrowDown:m-5,ArrowRight:m+5,ArrowUp:m+5,PageUp:m+60,PageDown:m-60,Home:0,End:max}[e.key]
 if(typeof next!=='number')return
 e.preventDefault();current().Sleep=Math.max(0,Math.min(max,next))/60;save();$('.dial').focus({preventScroll:true})
})
function glass(p){
 return '<div class="cup"><div style="height:'+p+'%"></div></div>'
}
function visual(k){
 if(custom(k))return customCard(k)
 let d=day(),v=amount(k),g=db.targets[k],p=pct(v,g),body='',label='',info=tag(v>=g?'Done':v?'Getting there':'Start'),coach=btn('nav:Coaches',icon('Coaches',14)+' '+(k==='Sleep'?'Sleep':'Food')+' coach','coach')
 if(k==='Sleep'){
 label=coach
 body='<div class="row">'+info+'<span>Goal · '+g+' hours</span></div>'+dial(v,g)+'<div class="row between"><span class="sleepPercent">'+p+'% of target</span>'+btn('value:Sleep','Log hours','link')+'</div>'+check('caffeine','No caffeine after 2 pm')+check('wake','Same wake-up time')
 }else if(k==='Water'){
 label=coach
 body=info+'<div class="hydration">'+btn('delta:Water:1',glass(p),'plain','aria-label="Drink a glass"')+'<div class="grow"><strong>'+v+'</strong> of '+g+' glasses<p>'+v/4+' of '+g/4+' L</p><div class="segments">'+Array.from({length:Math.min(24,g)},(_,i)=>'<i class="'+(i<v?'fill':'')+'"></i>').join('')+'</div><div class="row">'+btn('delta:Water:1','+ Glass')+btn('delta:Water:2','+ Bottle 0.5 L')+btn('undo','↶ Undo','',d.undo?.length?'':'disabled')+'</div></div></div>'+check('veg','Veggies with lunch')+check('sugar','Sugar-free · '+streak()+' days')
 }else if(k==='Supplements'){
 label=btn('list:Supplements','＋','circle','aria-label="Edit supplements"')
 body=btn('doctor','Add from my doctor’s note','link')+'<div class="doses">'+db.Supplements.map((name,i)=>btn('mark:Supplements'+i,'<i>'+(d['Supplements'+i]?'✓':'+')+'</i><div class="pills"><b></b><b></b></div><span>'+esc(name)+'</span>',d['Supplements'+i]?'taken':'','aria-pressed="'+!!d['Supplements'+i]+'"')).join('')+'</div>'+(db.Supplements.length?'<p>'+db.Supplements.filter((x,i)=>d['Supplements'+i]).length+' of '+db.Supplements.length+' taken</p>':btn('list:Supplements','Add supplement'))
 }else if(k==='Reading'||k==='Steps'){
 let read=k==='Reading',step=read?1:500
 label=tag(p+'%')
 body='<div class="counter">'+btn('delta:'+k+':-'+step,'−','circle')+btn('value:'+k,'<strong>'+num(v)+'</strong>'+(read?'pages':'steps')+' today','plain')+btn('delta:'+k+':'+step,'+','circle')+'</div>'+meter(p)+'<p>Goal '+num(g)+(read?' pages · hold + to speed up':' steps · tap + for 500')+'</p>'+(read?'':'<div class="row dots between">'+Array.from('MTWTFSS',(l,i)=>'<span><i class="'+(amount(k,day(plus(mon(today),i)))>=g?'hit':'')+'"></i>'+l+'</span>').join('')+'</div>')
 }else return card(k)
 return '<article class="'+k+'"><h3><span>'+icon(k,24)+(titles[k]||k)+'</span>'+label+'</h3>'+body+'</article>'
}
