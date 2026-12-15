if(sessionStorage.getItem('matrix.community.returnSettings')){sessionStorage.removeItem('matrix.community.returnSettings');page='Me'}
rain()
render()
refreshFeeds()
let lastMinute=new Date().getMinutes()
setInterval(()=>{
 const now=new Date()
 if(!dialog.open&&iso(now)!==today){
  if(anchor===today)anchor=iso(now)
  selected="";today=iso(now);refreshFeeds("",true)
  if(!['Goals','Edit','Me'].includes(page))render()
 }else if(!dialog.open&&page==='Today'&&lastMinute!==now.getMinutes()){
  $('h1').textContent=greeting()
  lastMinute=now.getMinutes()
 }
 clock()
},1000)
