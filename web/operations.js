const places=()=>db.places||[]
const locationData=()=>places().find(p=>p.id===db.location)
const usd=asCurrency
const dateField=(name='Due date',date=today)=>input('date',name,'date',date,'required')
const daysUntil=s=>Math.round((date(s)-date(today))/86400000)
const remaining=s=>daysUntil(s)===0?'Today':daysUntil(s)>0?daysUntil(s)+' days away':-daysUntil(s)+' days past'
function companyForm(edit){
 const p=edit?locationData():null
 put(p?'Location settings':'New business or location',input('company','Name','text',p?.name,'required maxlength="70"')+choose('kind','Type',['Gym','Venue','Company'],p?.kind)+input('tags','Task keywords, separated by commas','text',p?.tags)+
 '<div class="fields">'+['Day','Week','Month'].map((t,i)=>input('r'+i,t+' revenue target ($)','number',p?.targets[i],'min="0" step=".01"')).join('')+'</div>',()=>{
 let name=field('company')
 if(!name||places().some(l=>l!==p&&l.name.toLowerCase()===name.toLowerCase()))throw Error('Choose a unique location name.')
 let place=p||{id:uid(),days:{},records:[]}
 Object.assign(place,{name,kind:field('kind'),tags:field('tags'),targets:[0,1,2].map(i=>+field('r'+i))})
 if(!p)(db.places??=[]).push(place)
 db.location=place.id
 })
}
let opsTab='Snapshot'
const metrics={sales:'Revenue ($)',leads:'Inquiries',booked:'Appointments',shows:'Shows',closed:'Closed',base:'Members at start',joined:'New members',lost:'Cancellations'}
function logPlace(){
 let p=locationData()
 if(!p)return
 put('Log totals · '+esc(p.name),dateField('Day')+'<div class="fields">'+Object.entries(metrics).map(([k,t])=>input(k,t,'number',p.days[today]?.[k],'min="0" step="'+(k==='sales'?'.01':'1')+'"')).join('')+'</div>',()=>{
 let d=field('date')
 if(d>today)throw Error('Use today or a past date.')
 let updates={}
 for(let k in metrics)if(field(k))updates[k]=+field(k)
 if(!Object.keys(updates).length)throw Error('Enter at least one value.')
 Object.assign(p.days[d]??={},updates)
 })
 $('#date').onchange=()=>{for(let k in metrics)$('#'+k).value=p.days[field('date')]?.[k]??''}
}
const recordFields={
 Expense:[['amount','Amount ($)','number'],['repeat','Repeat',['Monthly','Weekly','Yearly']]],
 Payroll:[['amount','Expected total ($)','number'],['repeat','Repeat',['Once','Weekly','Every 2 weeks','Monthly']]],
 Event:[['tickets','Tickets sold','number'],['reserved','Reservations','number'],['capacity','Attendance goal','number']],
 Assignment:[['person','Owner','text'],['stage','Status',['To do','Doing','Done']]],
 Opportunity:[['amount','Potential value ($)','number'],['stage','Stage',['Idea','Contacted','Negotiating','Won','Passed']]]
}
function recordForm(kind,index){
 const p=locationData(),prior=p.records[index]
 let rec=prior||{kind}
 put(kind,input('label','Name','text',rec.label,'required')+dateField(kind==='Opportunity'?'Follow up':'Date',rec.date)+recordFields[kind].map(([k,t,type])=>Array.isArray(type)?choose(k,t,type,rec[k]):input(k,t,type,rec[k],type==='number'?'required min="0" step="'+(k==='amount'?'.01':'1')+'"':'required')).join(''),()=>{
 let row={kind,label:field('label'),date:field('date')}
 for(let [k,t,type] of recordFields[kind])row[k]=type==='number'?+field(k):field(k)
 if(prior)p.records[index]=row;else p.records.push(row)
 })
}
function due(r,after=today){
 if(!r.repeat||r.repeat==='Once'||after<=r.date)return r.date
 let gap=Math.round((date(after)-date(r.date))/86400000)
 if(['Weekly','Every 2 weeks'].includes(r.repeat)){
 let n=r.repeat==='Weekly'?7:14
 return plus(r.date,n*Math.ceil(gap/n))
 }
 let start=date(r.date),d=date(after)
 let offset=(d.getFullYear()-start.getFullYear())*12+d.getMonth()-start.getMonth(),step=r.repeat==='Monthly'?1:12
 let i=Math.floor(offset/step)*step
 for(;;i+=step){
 let next=new Date(start.getFullYear(),start.getMonth()+i+1,0,12)
 next.setDate(Math.min(start.getDate(),next.getDate()))
 if(iso(next)>=after)return iso(next)
 }
}
function obligations(s){
 return places().flatMap(p=>p.records.filter(r=>['Payroll','Expense','Event'].includes(r.kind)&&due(r,s)===s).map(r=>({datetime:s,title:p.name+' · '+r.label+(r.amount!=null?' · '+usd(r.amount):''),external:true})))
}
function recordsPanel(p,kind){
 let list=p.records.filter(r=>r.kind===kind).sort((a,b)=>due(a).localeCompare(due(b)))
 return box(({Payroll:'Payroll',Opportunity:'Opportunities'}[kind]||kind+'s'),list.map(r=>{
 let d=due(r)
 return '<div class="workline"><div class="row between"><b>'+esc(r.label)+'</b>'+btn('record:'+kind+':'+p.records.indexOf(r),'Edit','plain')+'</div><p>'+esc(d+' · '+remaining(d))+'</p><p>'+esc([r.stage,r.person,r.repeat,r.amount!=null?usd(r.amount):'',r.kind==='Event'?r.tickets+' tickets · '+r.reserved+' reservations · goal '+r.capacity:''].filter(Boolean).join(' · '))+'</p>'+(r.kind==='Event'&&r.capacity?meter(pct(r.tickets,r.capacity)):'')+'</div>'
 }).join('')||'<p>No entries yet.</p>',btn('record:'+kind,'+ Add'))
}
const sumPeriod=(p,start,k)=>{
 let logs=Object.keys(p.days).filter(s=>s>=start&&s<=today&&p.days[s][k]!=null)
 return logs.length?logs.reduce((sum,s)=>sum+p.days[s][k],0):null
}
function compare(){
 let list=places(),max=Math.max(1,...list.map(p=>sumPeriod(p,today.slice(0,8)+'01','sales')||0))
 return box('Revenue by location · this month',list.map(p=>{
 let v=sumPeriod(p,today.slice(0,8)+'01','sales')
 return '<div class="row between">'+esc(p.name)+'<b>'+usd(v)+'</b></div>'+meter(pct(v||0,max))
 }).join('')||'<p>Add locations to compare totals.</p>')
}
function operations(){
 let p=locationData(),toolbar='<div class="toolrow">'+btn('place:all','Daily totals',p?'':'active')+places().map(l=>btn('place:'+l.id,esc(l.name),l===p?'active':'')).join('')+btn('company','+ Location')+'</div>'
 if(!p)return toolbar+work()+compare()
 let start=today.slice(0,8)+'01',range=[today,mon(today),start]
 let count=k=>sumPeriod(p,start,k),ratio=(a,b)=>a==null||!b?'—':Math.round(100*a/b)+'%'
 let logs=Object.keys(p.days).filter(s=>s>=start&&p.days[s].base!=null).sort()
 let base=p.days[logs[0]]?.base,joined=count('joined'),lost=count('lost')
 let members=base!=null&&joined!=null&&lost!=null?base+joined-lost:null
 let header=toolbar+headingRow(esc(p.name),'<div class="row">'+btn('company:edit','Settings')+btn('logplace','Log totals','primary')+'</div>')+
 '<div class="toolrow">'+['Snapshot','Expenses','Events','Delegation','Opportunities'].map(t=>btn('ops:'+t,t,t===opsTab?'active':'')).join('')+'</div>'
 if(opsTab==='Expenses')return header+'<div class="duo">'+recordsPanel(p,'Expense')+recordsPanel(p,'Payroll')+'</div><p>Upcoming expenses and payroll also appear on My week.</p>'
 if(opsTab==='Events')return header+recordsPanel(p,'Event')
 if(opsTab==='Opportunities')return header+recordsPanel(p,'Opportunity')
 if(opsTab==='Delegation')return header+recordsPanel(p,'Assignment')+box('Planner tasks',db.items.map((t,i)=>t.place===p.id&&t.type==='task'?btn('item:'+i,esc(t.title+' · '+(t.owner||'Unassigned')+' · '+dayOf(t))):'').join('')||'<p>No assigned planner tasks.</p>')
 return header+'<div class="visions">'+range.map((s,i)=>{
 let sales=sumPeriod(p,s,'sales'),goal=p.targets[i]
 return '<article><small>'+['Today','Week to date','Month to date'][i]+'</small>'+metric(usd(sales),'revenue')+meter(goal?pct(sales||0,goal):0)+'<p>'+(goal?'Goal '+usd(goal):'Set target in Settings')+'</p></article>'
 }).join('')+'</div><div class="duo">'+box('Lead funnel · month',['leads','booked','shows','closed'].map(k=>'<div class="row between">'+metrics[k]+'<b>'+fmtNum(count(k))+'</b></div>').join('')+'<p>Inquiry to close · '+ratio(count('closed'),count('leads'))+'</p>')+
 box('Membership · month',metric(fmtNum(members),'estimated active')+'<p>'+fmtNum(joined)+' joined · '+fmtNum(lost)+' canceled</p><p>Estimated retention · '+ratio(lost==null||!base?null:Math.max(0,base-lost),base)+'</p><p>Uses earliest logged opening count and monthly changes.</p>')+'</div>'+compare()
}
Object.assign(suiteActions,{
 company:k=>companyForm(k==='edit'),place:k=>{db.location=k;opsTab='Snapshot';save()},logplace:logPlace,record:recordForm,ops:k=>{opsTab=k;render()}
})
