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
function dial(v,g){
 let mins=Math.round(v*60),frac=Math.min(v/Math.max(g*1.2,10),1),text=Math.floor(mins/60)+':'+pad(mins%60)
 return '<div class="dial"><svg viewBox="0 0 300 155">'+Array.from({length:65},(_,i)=>'<path d="M150 27v'+(i%4?14:20)+'" stroke="'+(i/64<=frac&&v?'#baffdf':'#b0efd150')+'" stroke-width="2.4" transform="rotate('+(i*180/64-90)+' 150 146)"/>').join('')+'<g fill="#c4e8da" font-size="11"><text x="39" y="51">Poor</text><text x="111" y="19">Fair</text><text x="166" y="19">Good</text><text x="232" y="51">Great</text></g><rect x="144" y="21" width="12" height="33" rx="6" stroke="white" fill="#65ffa7" transform="rotate('+(180*frac-90)+' 150 146)"/></svg><strong>'+text+'<em> h</em></strong></div>'
}
function glass(p){
 return '<div class="cup"><div style="height:'+p+'%"></div></div>'
}
function visual(k){
 let d=day(),v=amount(k),g=db.targets[k],p=pct(v,g),body='',label='',info=tag(v>=g?'Done':v?'Getting there':'Start'),coach=btn('nav:Coaches',icon('Coaches',14)+' '+(k==='Sleep'?'Sleep':'Food')+' coach','coach')
 if(k==='Sleep'){
 label=coach
 body='<div class="row">'+info+'<span>Goal · '+g+' hours</span></div>'+dial(v,g)+'<div class="row between"><span>'+p+'% of target</span>'+btn('value:Sleep','Log hours','link')+'</div>'+check('caffeine','No caffeine after 2 pm')+check('wake','Same wake-up time')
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
