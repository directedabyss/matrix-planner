let drag=null,backup=null
const layout=()=>db.layout||['planner','voice','progress',...db.order,'review']
function layoutOrder(order){
 db.layout=order
 db.order=order.filter(k=>names.includes(k)||custom(k))
}
function shift(list,from,to){
 let copy=[...list]
 copy.splice(to,0,...copy.splice(from,1))
 return copy
}
function grip(el,group,key,title){
 el.dataset.group=group;el.dataset.key=key
 const handle=document.createElement('span')
 handle.className='grip';handle.title=title;handle.textContent='⠿'
 el.prepend(handle)
}
function prepareMoves(){
 if(page==='Today'){
 let grid=$('.routines'),spread=$('.spread'),reviewPanel=$('main>.panel')
 reviewPanel.classList.add('reviewCard')
 let map={planner:$('.planner'),voice:$('.voice'),progress:$('.progress'),review:reviewPanel}
 let keys=db.order.filter(visible)
 ;[...grid.children].forEach((el,i)=>map[keys[i]]=el)
 for(let key of layout()){
  let item=map[key]
  if(item){grid.append(item);grip(item,'widget',key,'Drag to move this widget')}
 }
 spread.remove()
 $$('.agenda .check').forEach(el=>grip(el,'priority',el.dataset.a.split(':')[1],'Drag to sort or move to another day'))
 $$('.appointment').forEach(el=>grip(el,'schedule',el.dataset.id,'Drag onto another day'))
 $$('.datebar button').forEach(el=>el.dataset.date=el.dataset.a.slice(5))
 for(let k of ['Supplements','People','Modules']){
 let tile=map[k]
 if(tile)tile.querySelectorAll(k==='Supplements'?'.doses button':'.check').forEach((el,i)=>grip(el,k,i,'Drag to reorder'))
 }
 }else if(page==='My week'){
 $$('.event[data-id]').forEach(el=>grip(el,'schedule',el.dataset.id,'Drag to change day or time'))
 }else if(page==='Edit')$$('main .panel').forEach((el,i)=>grip(el,'widget',db.order[i],'Drag to reorder widgets'))
 else if(page==='Coaches'){
 for(let key of db.coachOrder||['Sleep','Water','Money']){
 let el=$('#advice'+key)?.closest('article')
 if(el){grip(el,'coach',key,'Drag to reorder coaches');el.parentNode.append(el)}
 }
 }else if(page==='Notes')$$('main .panel').forEach((el,i)=>grip(el,'notes',i,'Drag to reorder notes'))
 else if(page==='Goals'){
 let labels=$$('.goalgrid label')
 for(let i of db.goalOrder||domains.map((_,i)=>i)){
 let el=labels[i];el.querySelector('textarea').dataset.domain=i
 el.parentNode.insertBefore(el,$('[data-a=savegoals]'));grip(el,'goals',i,'Drag to reorder goals')
 }
 }
}
function reschedule(id,from,date,hour){
 let it=db.items[id],time=it.datetime.slice(10)
 if(hour!==undefined){
 if(hour==='-1'&&it.type==='event')return false
 time=hour==='-1'?'':'T'+pad(hour)+':'+(time.slice(4)||'00')
 }
 let datetime=date+time
 if(from===date&&it.datetime.slice(10)===time||blocked(it,from))return false
 if(it.recurrence){
  let done=it.done?.[from]
  ;(it.exceptions??=[]).push(from)
  db.items.push({...it,uid:uid(),exceptions:[],datetime,recurrence:'',done:{once:!!done}})
 }else it.datetime=datetime
 return true
}
function drop(src,dest){
 let {group,key}=src.dataset,to=dest.dataset.key
 if(dest.dataset.date)return reschedule(+key,src.closest('[data-date]')?.dataset.date||selected||today,dest.dataset.date,dest.dataset.hour)
 if(group==='widget'){
 let l=layout();layoutOrder(shift(l,l.indexOf(key),l.indexOf(to)))
 }else if(group==='priority'||group==='notes'){
 let k=group==='notes'?'notes':'items';db[k]=shift(db[k],+key,+to)
 }else if(group==='coach'){
 let l=db.coachOrder||['Sleep','Water','Money']
 db.coachOrder=shift(l,l.indexOf(key),l.indexOf(to))
 }else if(group==='goals'){
 let l=db.goalOrder||domains.map((_,i)=>i)
 db.goalOrder=shift(l,l.indexOf(+key),l.indexOf(+to))
 }else{
 let order=shift(db[group].map((_,i)=>i),+key,+to)
 db[group]=order.map(i=>db[group][i])
 for(let d of Object.values(db.days)){
 let values=order.map(i=>d[group+i])
 values.forEach((v,i)=>{if(v==null)delete d[group+i];else d[group+i]=v})
 }
 }
 return true
}
function refreshMove(message){
 let cal=$('.cal'),pos=cal&&[cal.scrollLeft,cal.scrollTop]
 save()
 if(pos&&$('.cal'))$('.cal').scrollTo(...pos)
 clearTimeout(timer);$('#toast').innerHTML=message+btn('revert','Undo')
 timer=setTimeout(()=>{$('#toast').textContent='';backup=null},9000)
}
function rememberGoals(){
 if(page==='Goals')$$('.goal').forEach(el=>db.goals[+el.dataset.domain]=el.value)
}
function destination(){
 let {src,x,y}=drag,group=src.dataset.group,over=document.elementFromPoint(x,y)
 if(!over)return null
 if(group==='schedule'||group==='priority'&&over.closest('.datebar')){
 let cell=over.closest('[data-date]')
 if(cell?.dataset.hour==='-1'&&db.items[src.dataset.key].type==='event')return null
 return cell
 }
 return over.closest('[data-group="'+group+'"]')
}
function markDrop(){
 let dest=destination()
 if(dest===drag.src)dest=null
 if(dest!==drag.dest){
 drag.dest?.classList.remove('landing')
 dest?.classList.add('landing')
 drag.dest=dest
 }
}
function scrollDrag(){
 if(!drag?.ghost)return
 let {x,y,src}=drag,cal=src.closest('.cal'),box=cal?.getBoundingClientRect()
 let speed=(v,min,max)=>v<min+44?-11:v>max-44?11:0
 if(cal)cal.scrollBy(speed(x,box.left,box.right),speed(y,box.top,box.bottom))
 else window.scrollBy(0,speed(y,0,innerHeight))
 markDrop()
 drag.frame=requestAnimationFrame(scrollDrag)
}
document.addEventListener('pointerdown',e=>{
 if(e.button!==0||drag||dialog.open)return
 let src=e.target.closest('[data-group]')
 if(!src||e.target.closest('textarea,input,select,.dial,.stretch')||e.target.closest('button')&&e.target.closest('button')!==src||e.pointerType==='touch'&&!e.target.closest('.grip,.event'))return
 drag={src,x:e.clientX,y:e.clientY,id:e.pointerId}
})
document.addEventListener('pointermove',e=>{
 if(!drag||e.pointerId!==drag.id)return
 let {src}=drag
 if(!drag.ghost){
 if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return
 let ghost=document.createElement('div')
 ghost.className='moving';ghost.textContent='⠿  '+(src.querySelector('h3')?.innerText||src.innerText).replaceAll('⠿','').trim().split('\n').slice(0,2).join(' · ').slice(0,65)
 document.body.append(ghost);drag.ghost=ghost;src.classList.add('lifting')
 document.body.classList.add('dragging')
 drag.frame=requestAnimationFrame(scrollDrag)
 }
 drag.x=e.clientX;drag.y=e.clientY
 drag.ghost.style.transform='translate('+(drag.x+10)+'px,'+(drag.y+12)+'px)'
 markDrop()
})
let blockClick=false
function endMove(commit){
 if(!drag)return
 let {src,dest,ghost,frame}=drag;drag=null
 if(!ghost)return
 cancelAnimationFrame(frame);ghost.remove()
 src.classList.remove('lifting');dest?.classList.remove('landing');document.body.classList.remove('dragging')
 blockClick=true;setTimeout(()=>blockClick=false,80)
 if(!dest||!commit)return
 let before=structuredClone(db)
 let unsaved=page==='Goals'?$$('.goal').map(el=>[el.dataset.domain,el.value]):[]
 if(!drop(src,dest))return
 backup=before
 refreshMove(dest.dataset.date?'Moved to '+fmt(dest.dataset.date):'Order saved')
 for(let [i,value] of unsaved)$('[data-domain="'+i+'"]').value=value
}
document.addEventListener('pointerup',e=>{if(drag?.id===e.pointerId)endMove(true)})
document.addEventListener('pointercancel',()=>endMove(false))
window.addEventListener('blur',()=>endMove(false))
document.addEventListener('keydown',e=>{if(e.key==='Escape')endMove(false)})
document.addEventListener('click',e=>{if(blockClick||e.target.closest('.grip')){e.preventDefault();e.stopImmediatePropagation()}},true)
