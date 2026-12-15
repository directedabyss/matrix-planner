'use strict'
const suiteActions={}
const uid=()=>crypto.randomUUID()
const input=(id,title,type='text',v='',extra='')=>'<label>'+esc(title)+'<input id="'+id+'" type="'+type+'" value="'+esc(v)+'" '+extra+'></label>'
const choose=(id,title,items,v)=>'<label>'+esc(title)+'<select id="'+id+'">'+options(items,v)+'</select></label>'
const field=id=>$('#'+id).value.trim()
const headingRow=(t,a='')=>'<div class="row between"><h2>'+esc(t)+'</h2>'+a+'</div>'
const box=(title,content,action='')=>'<section class="panel stack"><h3>'+esc(title)+action+'</h3>'+content+'</section>'
const put=(title,body,fn)=>{
 modal(heading(title)+'<form class="stack" id="suiteForm">'+body+'<p class="warning" id="formError"></p><button class="primary">Save</button></form>')
 $('#suiteForm').onsubmit=e=>{
  e.preventDefault()
  try{fn();dialog.close();save()}catch(err){$('#formError').textContent=err.message}
 }
}
const lastDays=n=>Array.from({length:n},(_,i)=>plus(today,i+1-n))
const fmtNum=n=>n==null?'—':num(Math.round(n*100)/100)
const asCurrency=n=>n==null?'—':'$'+fmtNum(n)
function trend(points,unit=''){
 const valid=points.filter(p=>Number.isFinite(p[1]))
 if(!valid.length)return '<p>No entries in this period.</p>'
 const values=valid.map(v=>v[1]),lo=Math.min(...values),hi=Math.max(...values)
 const coords=points.flatMap(([d,v],i)=>v==null?[]:[[8+384*i/Math.max(1,points.length-1),hi===lo?52:92-80*(v-lo)/(hi-lo||1),d,v]])
 return '<svg class="trend" viewBox="0 0 400 104" aria-label="Recorded values over time">'+[12,52,92].map(y=>'<path d="M6 '+y+'h388" stroke="#214535"/>').join('')+'<polyline fill="none" stroke="currentColor" stroke-width="2" points="'+coords.map(([x,y])=>x+','+y).join(' ')+'"/>'+coords.map(([x,y,d,v])=>'<circle cx="'+x+'" cy="'+y+'" r="3" fill="#baffcf"><title>'+esc(d+' · '+fmtNum(v)+' '+unit)+'</title></circle>').join('')+'</svg><div class="row between dim"><span>'+shortDate(points[0][0])+'</span><span>'+values.length+' logged · avg '+fmtNum(values.reduce((a,b)=>a+b,0)/values.length)+' '+esc(unit)+'</span><span>Today</span></div>'
}
let historyDays=7
function graph(k,unit=''){return trend(lastDays(historyDays).map(s=>[s,day(s)[k]]),unit)}
const spans=()=>'<div class="row">'+[7,30,90].map(n=>btn('span:'+n,n+'d',historyDays===n?'active':'')).join('')+'</div>'
const wellness={Weight:'Weight (lb)',Fat:'Body fat (%)',Waist:'Waist (in)',Chest:'Chest (in)',Calories:'Calories',Protein:'Protein (g)',Carbs:'Carbs (g)',FatGrams:'Fat (g)',Caffeine:'Caffeine (mg)',Mood:'Mood (1–5)',Energy:'Energy (1–5)'}
function wellnessForm(s=today){
 let d=day(s)
 put('Health log · '+shortDate(s),'<p>Enter daily totals. Leave a field blank to keep its current value.</p><div class="fields">'+Object.entries(wellness).map(([k,t])=>input(k,t,'number',d[k],['Mood','Energy'].includes(k)?'min="1" max="5" step="1"':'min="0" step="any" '+(k==='Fat'?'max="100"':''))).join('')+input('WeightGoal','Target weight (lb)','number',db.weightGoal,'min=".1" step="any"')+input('reflection','Journal', 'text',d.reflection),()=>{
 let r=db.days[s]??={}
 for(let k in wellness)if(field(k))r[k]=+field(k)
 if(field('WeightGoal'))db.weightGoal=+field('WeightGoal')
 r.reflection=field('reflection')
 })
}
function wellnessPage(){
 const d=day(),next=allEvents(plus(today,1)).find(it=>timeOf(it)),wake=db.wake||hhmm(Math.max(0,next?Math.min(420,minOf(timeOf(next))-60):420)),sleep=((minOf(wake)-Math.round(db.targets.Sleep*60))%1440+1440)%1440
 const stats=keys=>'<div class="stats">'+keys.map(k=>'<div><small>'+esc(wellness[k]||({Sleep:'Sleep (h)',WorkoutMinutes:'Workout (min)',Water:'Water (glasses)'})[k]||k)+'</small><b>'+fmtNum(d[k])+'</b></div>').join('')+'</div>'
 let workouts=db.workouts||[],records=new Map()
 for(let w of workouts)for(let ex of w.moves)records.set(ex.name,Math.max(ex.load,records.get(ex.name)||0))
 return headingRow('Daily log',btn('healthlog','Log today','primary')+spans())+'<div class="duo"><div>'+
 box('Sleep',metric(hhmm(sleep),'bedtime · '+db.targets.Sleep+' h')+input('wakeTime','Wake time','time',wake,'required')+'<p>'+(next?'First event tomorrow · '+esc(timeOf(next)+' '+next.title):'No timed events tomorrow')+'</p>'+graph('Sleep','h'))+
 box('Recovery',stats(['Sleep','Steps','WorkoutMinutes','Mood','Energy'])+'<p>'+esc(d.reflection||'Add mood and energy in your daily log.')+'</p>'+lastDays(historyDays).reverse().filter(s=>day(s).reflection).slice(0,5).map(s=>'<div>'+shortDate(s)+' · '+esc(day(s).reflection)+'</div>').join(''))+
 box('Body',stats(['Weight','Fat','Waist','Chest'])+'<p>Weight goal · '+fmtNum(db.weightGoal)+' lb</p>'+graph('Weight','lb')+graph('Fat','%'))+'</div><div>'+
 box('Nutrition & caffeine',stats(['Calories','Protein','Carbs','FatGrams','Caffeine','Water'])+btn('coffee','+ Drink')+(d.drinks||[]).map(x=>'<div>'+esc(x.time+' · '+x.name+' · '+x.mg+' mg')+'</div>').join(''))+
 box('Training',btn('workout','New workout','primary')+workouts.slice(0,8).map((w,i)=>'<div class="workline"><b>'+esc(w.name)+'</b> · '+shortDate(w.date)+'<p>'+w.moves.map(m=>esc(m.name+' · '+m.sets+' × '+m.reps+' · '+m.load+' lb')).join('<br>')+'</p>'+btn('workout:'+i,'Repeat')+'</div>').join('')+'<h3>Heaviest recorded lifts</h3>'+[...records].map(([name,v])=>'<div class="row between">'+esc(name)+'<b>'+v+' lb</b></div>').join(''))+
 box('Patterns',patterns())+'</div></div>'
}
function patterns(){
 let days=lastDays(90)
 let results=[]
 for(let [x,y] of [['Sleep','Energy'],['Steps','Mood'],['Sleep','Reading'],['Caffeine','Sleep']]){
 let sets=[[],[]]
 for(let s of days){
 let a=day(s)[x],b=day(x==='Caffeine'?plus(s,1):s)[y]
 if(a==null||b==null)continue
 sets[a>=(db.targets[x]||1)?1:0].push(b)
 }
 if(sets.some(g=>g.length<3))continue
 let avg=g=>fmtNum(g.reduce((a,b)=>a+b,0)/g.length)
 results.push('<p>'+y+' averaged '+avg(sets[1])+' on '+sets[1].length+' days '+(x==='Caffeine'?'after logging caffeine':'meeting your '+x.toLowerCase()+' goal')+' and '+avg(sets[0])+' on '+sets[0].length+' comparison days.</p>')
 }
 return results.join('')||'<p>Log sleep and energy, steps and mood, or sleep and pages. Comparisons appear with three logged days in each group over 90 days.</p>'
}
function training(i){
 let old=db.workouts?.[i],row=m=>'<div class="fields exercise">'+['name','sets','reps','load'].map((k,j)=>'<label>'+['Exercise','Sets','Reps','Load (lb)'][j]+'<input required '+(j?'type="number" min="'+(j===3?0:1)+'" step="'+(j===3?'any':'1')+'"':'')+' value="'+esc(m?.[k]??['',3,10,0][j])+'"></label>').join('')+'</div>'
 put('Save workout',input('training','Workout name','text',old?.name,'required')+'<div id="moves">'+(old?.moves||[null]).map(row).join('')+'</div>'+btn('exercise','+ Exercise'),()=>{
 let moves=$$('.exercise').map(el=>{let [name,sets,reps,load]=[...el.querySelectorAll('input')].map(e=>e.value.trim());return {name,sets:+sets,reps:+reps,load:+load}})
 ;(db.workouts??=[]).unshift({name:field('training'),date:today,moves})
 })
 $('[data-a=exercise]').onclick=e=>{e.stopPropagation();$('#moves').insertAdjacentHTML('beforeend',row())}
}
Object.assign(suiteActions,{
 span:k=>{historyDays=+k;render()},
 healthlog:()=>wellnessForm(),
 workout:training,
 coffee:()=>put('Add a drink',input('drink','Drink','text','Coffee','required')+input('mg','Caffeine (mg)','number','','min="0" required'),()=>{
 const d=current();(d.drinks??=[]).push({time:currentClock(),name:field('drink'),mg:+field('mg')});d.Caffeine=(d.Caffeine||0)+Number(field('mg'))
 })
})
document.addEventListener('change',e=>{if(e.target.id==='wakeTime'&&e.target.value){db.wake=e.target.value;save()}})
function waterControl(){
 const cup=$('.cup')
 if(!cup)return
 const button=cup.closest('button')
 button.removeAttribute('data-a');button.setAttribute('aria-label','Tap for one glass or drag vertically to set water')
 button.title='Tap +1 or drag to fill'
 let start
 function dragWater(e){
 if(!start||start.id!==e.pointerId)return
 if(!start.moved&&Math.abs(e.clientY-start.y)<5)return
 let r=cup.getBoundingClientRect()
 start.moved=true
 start.value=Math.round(Math.max(0,Math.min(1,(r.bottom-e.clientY)/r.height))*db.targets.Water)
 cup.firstElementChild.style.height=pct(start.value,db.targets.Water)+'%'
 $('.hydration strong').textContent=start.value
 $('.hydration p').textContent=start.value/4+' of '+db.targets.Water/4+' L'
 }
 button.onpointerdown=e=>{if(e.button||!e.isPrimary)return;start={id:e.pointerId,y:e.clientY};button.setPointerCapture(e.pointerId)}
 button.onpointermove=dragWater
 button.onpointerup=e=>{if(start?.id!==e.pointerId)return;dragWater(e);let v=start.moved?start.value-amount('Water'):1;start=null;delta('Water',v)}
 button.onpointercancel=()=>{start=null;render()}
 button.onclick=e=>{if(e.detail===0&&!start)delta('Water',1)}
}
