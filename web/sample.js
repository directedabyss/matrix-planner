'use strict'
function populated(){
 const x=seed()
 Object.assign(x,{weightGoal:175,wake:'06:45',hours:'Morning',speed:100,brightness:64,density:100,glass:97,
 context:'Keep mornings open for focused work. Leave travel time between locations and reserve Friday afternoon for planning.',
 People:['Mom','Alex','Jordan','Sam'],Supplements:['Morning routine','Evening routine'],
 workouts:[0,2,4].map((n,i)=>({name:['Upper body','Lower body','Strength circuit'][i],date:plus(today,-n),moves:[
 {name:['Bench press','Back squat','Deadlift'][i],sets:4,reps:6,load:135+i*30},{name:'Dumbbell row',sets:3,reps:10,load:50-i*5}]})),
 templates:[{title:'Opening checklist',repeat:'daily',lines:['Check the floor','Review bookings','Brief the team']},{title:'Weekly review',repeat:'fri',lines:['Review cash flow','Plan next week']}],
 decisions:[{text:'Approve the spring open house budget'},{text:'Choose the Saturday class schedule',status:'approved'}],
 vault:[{type:'SOP',title:'Opening checklist',date:today,body:'Walk the floor, check equipment and brief the front desk.'},
 {type:'Decision',title:'Add a Saturday class',date:plus(today,-2),body:'The morning waitlist is growing.',outcome:'Review attendance after four weeks.'}],
 wins:[{title:'Finished the monthly review',date:plus(today,-1),body:'Closed out the action list.'}],
 places:['Harbor Fitness','Northside Fitness','The Loft'].map((name,i)=>({id:'place'+i,name,kind:i===2?'Venue':'Gym',tags:['harbor, waterfront','northside, uptown','loft, venue'][i],
 targets:[3000+i*500,19000+i*3500,85000+i*15000],days:{},records:[
 {kind:'Expense',label:'Equipment lease',date:plus(today,1+i),amount:480+i*60,repeat:'Monthly'},
 {kind:'Payroll',label:'Team payroll',date:plus(today,4+i),amount:8200+i*360,repeat:'Every 2 weeks'},
 {kind:'Event',label:i===2?'Acoustic night':'Open house',date:plus(today,3+i),tickets:56+i*9,reserved:12,capacity:100},
 {kind:'Assignment',label:'Confirm weekend coverage',person:['Jordan','Alex','Sam'][i],stage:'Doing',date:plus(today,1)},
 {kind:'Opportunity',label:'Neighborhood partnership',amount:2400+i*400,stage:'Negotiating',date:plus(today,2)}
 ]})),location:'place0'})
 for(let n=0;n<90;n++){
 const d=plus(today,-n),v=(n*13)%17
 x.days[d]={Sleep:6.5+v%5*.5,Water:5+v%5,Steps:4800+v*415,Reading:12+v,checkin:true,Focus:v%3!==1,Modules0:true,People0:true,
 Weight:181+Math.round(n/14)+v%3,Fat:18+Math.floor(n/30),Waist:34+Math.floor(n/50),Chest:41,Calories:2030+v*22,Protein:135+v,Carbs:220+v,FatGrams:60+v,WorkoutMinutes:35+v,HeartRate:68+v%6,
 Mood:3+v%3,Energy:3+(v+1)%3,Caffeine:n%3===2?0:95,drinks:n%3===2?[]:[{name:'Coffee',time:'08:15',mg:95}],
 Gyms:3+v%4,members:320+v,Venues:78+v,tasks:4+v,Agents:2+v%4,Money:1450+v*90,out:360+v*18,
 ...x.days[d]}
 if(n<5)x.days[d].reflection=['Clear head after a morning walk.','Steady energy through the afternoon.','Good strength session.','A quiet evening helped me unwind.','Took a longer lunch outside.'][n]
 for(const [i,p] of x.places.entries())p.days[d]={sales:2250+i*410+v*58,leads:26+v,booked:16+v,shows:12+v,closed:5+v%6,base:300+i*60,joined:4+v%3,lost:1+v%2}
 }
 x.items[8].place='place0';x.items[8].owner='Jordan';x.items[8].priority=true
 for(let n=1;n<=7;n++){
 const d=plus(today,n),title=['Morning run','Member check-ins','Budget review','Strength training','Plan the open house','Coffee with Sam','Set weekly priorities'][n-1]
 x.items.push({type:'event',title,datetime:d+(n%2? 'T07:30':'T15:30'),module:['Body','Work','Money','Body','Work','Mind','Growth'][n-1],minutes:45,recurrence:'',confidence:1})
 }
 return x
}
const personalKey='matrix.community.planner.1',sampleKey='matrix.community.planner.example',modeKey='matrix.community.planner.workspace'
function openWorkspace(){
 const existing=JSON.parse(localStorage.getItem(personalKey)||'null')
 // Older starter weeks may contain personal edits. Keep those in the personal workspace.
 if(existing?.demo){
 const personal=existing.changed?{...existing,demo:false}:empty()
 localStorage.setItem(modeKey,existing.changed?'personal':'example')
 localStorage.setItem(personalKey,JSON.stringify(personal))
 }
 const useExamples=localStorage.getItem(modeKey)==='example'||(!localStorage.getItem(modeKey)&&(!existing||existing.demo))
 return useExamples?sampleKey:personalKey
}
function workspaceControl(){
 return '<section class="panel row between workspaceControl"><div class="grow"><h3>Sample data</h3><p>Explore a filled planner. Your personal entries stay separate.</p></div>'+
 btn('toggleExamples','<span></span>','workspaceSwitch','role="switch" aria-label="Sample data" aria-checked="'+db.demo+'"')+'</section>'
}
function toggleExamples(){
 if(loading)return toast('Wait for the current refresh to finish.')
 try{
 if($('#context')){db.context=$('#context').value;db.hours=$('#hours').value}
 localStorage.setItem(workspaceKey,JSON.stringify(db))
 const next=db.demo?personalKey:sampleKey
 if(!localStorage.getItem(next))localStorage.setItem(next,JSON.stringify(db.demo?empty():populated()))
 sessionStorage.setItem('matrix.community.returnSettings','yes')
 localStorage.setItem(modeKey,db.demo?'personal':'example')
 location.reload()
 }catch{sessionStorage.removeItem('matrix.community.returnSettings');toast('Unable to switch. Check available storage.')}
}
