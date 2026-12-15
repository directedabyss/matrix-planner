const {chromium}=require(process.env.HOME+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const assert=require('node:assert'),phase=+process.argv[2]
;(async()=>{
const b=await chromium.launch({channel:'chrome'}),p=await b.newPage({viewport:{width:1512,height:982}}),errors=[]
p.on('pageerror',e=>{errors.push(e);console.log(e)})
await p.goto('file://'+process.cwd()+'/web/index.html')
const click=a=>p.locator('[data-a="'+a+'"]').first().click({timeout:2500}),snap=a=>p.screenshot({path:'checks/reel/'+phase+'-'+a+'.png',fullPage:true}),ev=x=>p.evaluate(x)
await p.waitForTimeout(600)
for(let a of ['Today','Edit','Me',...phase>=2?['Notes']:[],...phase>=3?['My week','Goals']:[],...phase>=4?['Coaches']:[]]){await click('nav:'+a);await snap(a)}
await click('nav:Today');await click('pick:'+await ev('plus(mon(today),3)'));await click('pick:'+await ev('today'));await snap('widgets');await click('delta:Water:2');await click('undo');await click('delta:Reading:1');await click('mark:wake');await p.reload();assert(await ev('day().Water===5&&day().Reading===13&&!day().wake'))
await p.setViewportSize({width:390,height:844});await p.waitForTimeout(220);await snap("mobile");assert(await ev('document.documentElement.scrollWidth<=390'))
await click('clear');assert(await ev('!db.demo&&!db.items.length'))
// more
if(phase>=2){
 await click('dump');await p.fill('#raw','dentist Tue 4pm, pilates every mon wed 8am, call Alex tomorrow, goal read 20 pages');await click('parse');await snap('review')
 assert(await ev('draft.length===4&&db.notes.length===0'));await click('file');assert(await ev('db.notes.length===1&&db.items.length===3&&db.goals[1]'))
 await click('dump');await p.fill('#raw','private note');await click('parse');await click('close');assert(await ev('db.notes.length===1'))
}
/* third */
if(phase>=3){
 await click('nav:My week');await click('month');await snap('month');await click('next');await click('prev');await click('week')
 await click('calendar');await p.setInputFiles('#ics',{name:'test.ics',mimeType:'text/calendar',buffer:Buffer.from('BEGIN:VEVENT\nDTSTART:20261216T090000\nSUMMARY:Example\nEND:VEVENT')});await click('copyevents');assert(await ev('db.items.at(-1).title==="Example"'))
 await click('nav:Goals');await p.locator('.goal').first().fill('New goal');await click('savegoals');await p.reload();assert(await ev('db.goals[0]==="New goal"&&scores().every(v=>v===0)'))
}
if(phase>=4){
 await click('nav:Me');await click('health')
 let date=await ev('today'),sample=' startDate="'+date+' 01:00:00 -0500" endDate="'+date+' 08:00:00 -0500" sourceName="Test"'
 await p.setInputFiles('#xml',{name:'export.xml',mimeType:'application/xml',buffer:Buffer.from('<HealthData><Record type="HKQuantityTypeIdentifierStepCount" value="413"'+sample+'/><Record type="HKCategoryTypeIdentifierSleepAnalysis" value="HKCategoryValueSleepAnalysisAsleepCore"'+sample+'/></HealthData>')})
 await click('applyhealth');assert(await ev('day().Sleep===7&&day().Steps===413'))
 await click('nav:Today');await click('checkin');assert(await ev('review().includes("1 / 2")'));await ev('db.days[plus(today,-1)]={checkin:true,Reading:24};save()');assert(await ev('review().includes("Reading target met")'))
 await click('dump');await p.fill('#raw','call the team');await click('parse');await click('file');await click('finish:4:'+await ev('today'));assert(await ev('tasks(today).some(it=>it.complete)'))
await click('chat');assert(await ev('!document.querySelector("#prompt").value.includes("Example\\\"")||document.querySelector("#prompt").value.endsWith("[]")'))
await p.fill('#answer','bad');await click('answer');assert(await ev('!!document.querySelector("#chaterror").textContent'))
await p.fill('#answer',JSON.stringify({items:[{title:'Review priorities',type:'task',datetime:'2026-12-15',module:'Work'}]}))
await click('answer');assert(await ev('db.items.length===5'));await click('file');assert(await ev('db.items.length===6'))

}
assert(!errors.length);await b.close();console.log('Passed',phase)
})().catch(e=>{console.error(e);process.exit(1)})
