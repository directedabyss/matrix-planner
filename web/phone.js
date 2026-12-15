function phone(){
 modal(heading('Phone companion')+'<p>Move a copy of planner entries between devices. No background sharing. The file includes local tasks and events for the next seven days. Review the titles below before exporting. It excludes connected calendars, journal entries and health logs.</p><div id="transfer"></div>'+btn('sendfile','Save selected entries')+'<label>Receive a Matrix file<input type="file" id="receive" accept=".json"></label><p id="transferStatus"></p>')
 let entries=[]
 for(let n=0;n<7;n++){
 const d=plus(today,n)
 for(let it of db.items.filter(it=>occurs(it,d)&&!it.done?.[it.recurrence?d:'once'])){
 entries.push({title:it.title,type:it.type,datetime:d+it.datetime.slice(10),module:it.module,recurrence:'',confidence:1})
 }}
 $('#transfer').innerHTML=entries.map((it,i)=>'<label class="row"><input type="checkbox" class="shareItem" value="'+i+'">'+esc(it.datetime+' · '+it.title)+'</label>').join('')||'<p>No upcoming local entries.</p>'
 $('[data-a=sendfile]').onclick=async e=>{
 e.stopPropagation()
 const items=$$('.shareItem:checked').map(el=>entries[el.value])
 if(!items.length)return $('#transferStatus').textContent='Choose one or more entries.'
 const text=JSON.stringify({format:'matrix-week-1',items})
 if(bridge())await native({text,export:'yes'})
 else if(window.webkit?.messageHandlers?.phoneSave)window.webkit.messageHandlers.phoneSave.postMessage(text)
 else download(text,'Matrix-Week.json')
 }
 $('#receive').onchange=async e=>{
 let message=$('#transferStatus')
 try{
 let file=e.target.files[0];if(!file||file.size>1000000)throw Error()
 let payload=JSON.parse(await file.text())
 if(payload.format!=='matrix-week-1'||!Array.isArray(payload.items)||!payload.items.every(valid))throw Error()
 let fresh=payload.items.filter(it=>!db.items.some(existing=>existing.title===it.title&&occurs(existing,dayOf(it))&&timeOf(existing)===timeOf(it)))
 if(!fresh.length)return message.textContent='All entries already present.'
 if(message.isConnected&&dialog.open)prepared(fresh,'Device import · '+fresh.map(it=>it.title).join(' / '))
 }catch{message.textContent='Choose a valid Matrix week file. Nothing was saved.'}
 }
}
suiteActions.phone=phone
