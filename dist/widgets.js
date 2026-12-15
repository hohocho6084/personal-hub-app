// Dashboard layout and interactions. Only access hub.js bindings after initialization.
const phoneScreen=window.matchMedia('(max-width: 720px)')
const viewport=()=>phoneScreen.matches?'mobile':'desktop'
const currentWidgets=()=>layoutFor(db,viewport())
let editingWidgets=false, revertLayout=null, widgetMonth=null, gesture=null
const sizeName=n=>phoneScreen.matches?['','간단히','자세히'][n]:['','작게','기본','크게','전체 폭'][n]
const availableSizes=id=>phoneScreen.matches?[1,2]:widgetTypes[id].sizes
const dateAndTime=()=>full(today)+' <time class="live-clock" aria-label="한국 시간">'+clockText()+'</time>'
function startClock(){
 let tickId
 function tick(){
  clearTimeout(tickId)
  if(!dialog.open&&now()!==today){today=now();mini=start(today);widgetMonth=null;render()}
  const current=clockText()
  document.querySelectorAll('time.live-clock').forEach(el=>el.textContent=current)
  tickId=setTimeout(tick,60050-Date.now()%60000)
 }
 document.addEventListener('visibilitychange',tick)
 window.addEventListener('pageshow',tick)
 dialog.addEventListener('close',tick)
 tick()
}
phoneScreen.addEventListener('change',()=>{
 if(page!=='home')return
 stopGesture(null,false)
 if(dialog.open&&dialog.classList.contains('widget-dialog'))close()
 revertLayout=null
 $('#toast').classList.remove('show')
 render()
})
function widgetEditButton(){
 return btn('widget-edit',icon('sliders',17)+'위젯 편집','outline widget-edit')
}
function dashboard(){
 const list=currentWidgets()
 if(phoneScreen.matches&&!db.layouts?.mobile&&!warning)save({...db,layouts:{...db.layouts,mobile:list}})
 const hint='<span class="drag-guide" id="resize-help">'+(phoneScreen.matches?'카드를 길게 눌러 이동':'카드를 끌어 이동 · 오른쪽 아래를 끌어 크기 조절')+'</span>'
 const tools='<div class="widget-tools"><div><h2>위젯 편집</h2><small>'+(phoneScreen.matches?'모바일':'PC')+' 배치 자동 저장</small>'+hint+'</div>'+
   btn('widget-catalog',icon('plus',17)+'위젯 추가','soft')+btn('widget-reset','초기화','outline','기본 배치로 초기화')+btn('widget-done','완료','primary')+'</div>'
 const welcome='<section class="card no-widgets">'+icon('grid',30)+'<h2>표시할 위젯이 없어요</h2><p>필요한 위젯을 추가하면 저장된 기록을 다시 볼 수 있어요.</p>'+(editingWidgets?'':btn('widget-catalog',icon('plus',18)+'위젯 추가','primary'))+'</section>'
 return (editingWidgets?tools:hero())+(list.length?'<div class="dashboard widget-grid '+(editingWidgets?'is-editing':'')+'">'+list.map(widgetHTML).join('')+'</div>':welcome)
}
function sizeText(n){return phoneScreen.matches?sizeName(n):n+'칸'}
function sizeControls(id,name,size){
 const sizes=availableSizes(id)
 const step=(by,iconName,action)=>btn('widget-size:'+id+':'+(size+by),icon(iconName,16),'size-step',name+action,sizes.includes(size+by)?'':'disabled')
 const menu=btn('widget-options:'+id,'<span class="size-now">'+sizeText(size)+'</span>'+icon('down',14),'resize-choice',name+' 크기 및 순서','aria-haspopup="dialog"')
 return '<div class="size-picker">'+step(-1,'minus',' 축소')+menu+step(1,'plus',' 확대')+'</div>'
}
function widgetHTML({id,size}){
 const def=widgetTypes[id],compact=phoneScreen.matches&&size===1
 const name=def.label,small=size===1,wide=size===4
 const header=editingWidgets?'<div class="tile-controls">'+
  ico('widget-options:'+id,'grip',name+' 이동',20,'grip')+
  '<b class="clip">'+name+'</b>'+
  sizeControls(id,name,size)+
  ico('widget-remove:'+id,'x',name+' 위젯 제거',18,'remove-widget')+'</div>':''
 const resizing=editingWidgets?btn('widget-options:'+id,icon('corner',19),'icon tile-corner',name+' 크기 조절','aria-describedby="resize-help"'):''
 let content=''
 if(id==='agenda'){
  const count=eventList(db,today).length
  const summary=size===3?'<div class="tomorrow">'+tinyLink('calendar/'+shift(today,1),'내일 일정 '+eventList(db,shift(today,1)).length+'개')+'</div>':''
  content='<section class="card agenda">'+head(name,tinyLink('calendar','캘린더 보기'),'<span class="badge">'+count+'</span>')+scheduleRows(today,compact?1:Infinity)+summary+'</section>'
  if(wide)content+='<section class="card agenda">'+head('내일 일정',tinyLink('calendar/'+shift(today,1),'전체 보기'))+scheduleRows(shift(today,1)).replace('data-action="new:events"','data-action="widget-new-event:'+shift(today,1)+'"')+'</section>'
 }
 if(id==='spending'){
  content=spendingCard(compact)
  if(wide)content+='<section class="card">'+head('수입과 지출',tinyLink('finance','거래 보기'))+cashFlow()+'</section>'
 }
 if(id==='todos'){
  const task=tasksFor(today)
  const rows=task.slice(0,compact?1:Infinity)
  content='<section class="card task-card">'+head(name,ico('new:tasks','plus','할 일 추가',20,'subtle'),'<span class="count">'+task.filter(t=>t.done).length+' / '+task.length+'</span>')+
   (task.length?'<div class="completion" aria-hidden="true"><i style="width:'+(100*task.filter(t=>t.done).length/task.length)+'%"></i></div><div class="task-list">'+rows.map(t=>taskRow(t,true)).join('')+'</div>':empty('오늘 할 일을 추가해 보세요.'))+'</section>'
  if(wide)content+='<section class="card">'+head('내일 할 일',tinyLink('tasks/'+shift(today,1),'전체 보기'))+(tasksFor(shift(today,1)).map(t=>taskRow(t,true)).join('')||empty('내일 할 일이 없어요.'))+'</section>'
 }
 if(id==='transactions'){
  const tx=db.ledger.slice().sort((a,b)=>b.date.localeCompare(a.date))
  const rows=arr=>arr.slice(0,compact?1:4).map(t=>txRow(t,true)).join('')||empty('거래 내역이 없어요.','ledger','거래 추가')
  content='<section class="card recent">'+head(wide?'최근 지출':name,tinyLink('finance','전체 보기'))+rows(wide?tx.filter(t=>t.type==='out'):tx)+'</section>'
  if(wide)content+='<section class="card recent">'+head('최근 수입',tinyLink('finance/'+today+'/in','이번 달 보기'))+rows(tx.filter(t=>t.type==='in'))+'</section>'
 }
 if(id==='calendar'){
  const d=widgetMonth||today
  const cal=calendar(d,true).replaceAll('mini:', 'widget-month:').replaceAll('미니 달력', '위젯 달력')
  const grid=wide?cal.replaceAll('go:calendar/','widget-date:').replaceAll(' selected','').replaceAll('aria-pressed="true"','aria-pressed="false"').replace(/data-action="widget-date:([^"]+)"([^>]+)aria-pressed="false"/g,(tag,dt)=>dt===d?'data-selected="yes" '+tag.replace('aria-pressed="false"','aria-pressed="true"'):tag):cal
  content='<section class="card widget-month">'+(compact?head(ym(today),tinyLink('calendar','전체 보기'))+btn('go:calendar','이번 달 일정 '+db.events.filter(e=>month(e.date)===month(today)).length+'개','soft'):grid)+'</section>'
  if(wide)content+='<section class="card agenda">'+head(md(d)+' 일정',btn('widget-new-event:'+d,icon('plus',16)+'일정 추가','soft'))+(eventList(db,d).length?scheduleRows(d):empty('이날은 예정된 일정이 없어요.'))+'</section>'
 }
 if(id==='budget'){
  const {budget,cost}=totals(db,today),pc=Math.round(cost/budget*100),left=budget-cost,days=lastDay(today)-day(today)+1
  content='<section class="card widget-budget">'+head(name,ico('budget','edit','월 예산 수정',17,'subtle'))+
   '<b class="big-rate">'+pc+'%</b> <small>사용</small><div class="budget-bar"><i class="'+(pc>100?'over':'')+'" style="width:'+Math.min(pc,100)+'%"></i></div>'+
   btn('go:finance',money(Math.abs(left))+(left<0?' 초과':' 남음'),'remaining')+
   (!small?metric('월 예산',money(budget))+metric('하루 사용 가능액',money(Math.max(0,Math.floor(left/days))))+'<small>오늘 포함 '+days+'일 기준</small>':'')+'</section>'
 }
 if(id==='categories'){
  const {tx,cost}=totals(db,today)
  const rows=Object.keys(spending).map(c=>[c,sum(tx.filter(t=>t.type==='out'&&t.cat===c))]).filter(v=>v[1]).sort((a,b)=>b[1]-a[1])
  const bars=rows.slice(0,small?1:size>=3?5:3).map(([c,amount])=>{
   const pc=Math.round(amount/cost*100)
   return btn('go:finance/'+today+'/out/'+encodeURIComponent(c),'<b>'+c+'</b><strong>'+money(amount)+'</strong><span class="budget-bar"><i style="width:'+pc+'%"></i></span><small>'+pc+'%</small>','cat-bar')
  }).join('')
  content='<section class="card cat-widget">'+head(name,small?'':tinyLink('finance/'+today+'/out','지출 보기'))+(bars||empty('이번 달 지출이 없어요.'))+(bars&&!small?metric('총 지출',money(cost)):'')+'</section>'
 }
 if(id==='notes'){
  const notes=db.tasks.filter(t=>t.kind==='note').sort((a,b)=>b.date.localeCompare(a.date))
  const rows=arr=>arr.slice(0,compact?1:3).map(t=>taskRow(t)).join('')||empty('메모가 없어요.')
  content='<section class="card notes-widget">'+head(name,tinyLink('tasks/any/note','전체 보기'))+
   '<form id="quick-note"><input name="title" maxlength="90" required placeholder="새 메모 작성" aria-label="새 메모 작성"><button class="soft" type="submit">저장</button></form>'+rows(notes)+'</section>'
  if(wide)content+='<section class="card">'+head('중요 메모')+rows(notes.filter(t=>t.star))+'</section>'
 }
 if(id==='upcoming'){
  let list=db.events.filter(e=>e.date>today).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))
  content='<section class="card upcoming">'+head(name,small?'':tinyLink('calendar','캘린더 보기'))+(list.slice(0,small?1:size>=3?5:3).map(t=>btn('go:calendar/'+t.date,'<small>'+md(t.date)+' · '+(t.time||'종일')+'</small><b class="clip">'+esc(t.title)+'</b>','future')).join('')||empty('이후 일정이 없어요.'))+'</section>'
 }
 return '<article class="tile size-'+size+' '+(compact?'compact':'')+'" data-widget="'+id+'" aria-label="'+name+' 위젯" style="--cols:'+size+'">'+header+'<div class="tile-inner" '+(editingWidgets?'inert':'')+'>'+content+'</div>'+resizing+'</article>'
}
function metric(label,value){return '<div class="metric"><span>'+label+'</span><b>'+value+'</b></div>'}
function cashFlow(){
 const {earned,cost}=totals(db,today)
 return metric('수입',money(earned))+metric('지출',money(cost))+metric('수입 − 지출',money(earned-cost))
}
function saveNote(form){
 const title=form.elements.title.value.trim()
 if(!title)return
 const note={id:uid(),kind:'note',title,memo:'',date:today,done:false,star:false}
 if(save({...db,tasks:[note,...db.tasks]})){track('record_add',{record_type:'tasks'});render();notify('메모를 저장했어요.')}
}

function applyWidgets(next,feedback='',allowUndo=false,focusId=''){
 const device=viewport(),before=currentWidgets()
 if(!save({...db,layouts:{...db.layouts,[device]:next}})){render();return}
 if(dialog.open)close()
 if(allowUndo)revertLayout={device,before}
 else revertLayout=null
 render()
 if(feedback)notify(feedback,allowUndo?'widget-undo':'',allowUndo?'되돌리기':'',allowUndo?5000:1800)
 if(focusId){
  const el=document.querySelector('[data-widget="'+focusId+'"]')
  if(el){
   el.classList.add('just-placed')
   el.scrollIntoView({block:'nearest',behavior:'instant'})
   el.querySelector('.resize-choice')?.focus({preventScroll:true})
  }
 }
}
function showCatalog(){
 const ids=currentWidgets().map(w=>w.id)
 const ordered=Object.keys(widgetTypes).sort((a,b)=>Number(ids.includes(a))-Number(ids.includes(b)))
 const rows=ordered.map(id=>{
  const item=widgetTypes[id],active=ids.includes(id)
  return '<div class="library-entry '+(active?'placed':'')+'"><span class="bubble blue">'+icon(item.icon)+'</span><div><b>'+item.label+'</b><small>'+item.text+'</small></div>'+
   btn('widget-add:'+id,active?icon('check',15)+'추가됨':icon('plus',15)+'추가',active?'added':'soft',item.label+(active?' 추가됨':' 추가'),active?'disabled':'')+'</div>'
 }).join('')
 modal('위젯 추가','<div class="catalog-filter">'+icon('search',18)+'<input type="search" id="widget-search" aria-label="위젯 검색" placeholder="위젯 검색"></div><div class="catalog-rows">'+rows+'<p hidden>일치하는 위젯이 없어요.</p></div>','widget-dialog catalog')
 $('#widget-search').oninput=e=>{
  let count=0
  for(const row of document.querySelectorAll('.library-entry')){
   row.hidden=!row.querySelector('div').textContent.replaceAll(' ','').includes(e.target.value.replaceAll(' ',''))
   if(!row.hidden)count++
  }
  $('.catalog-rows p').hidden=count>0
 }
}
function showOptions(id){
 const list=currentWidgets(),idx=list.findIndex(w=>w.id===id)
 const direction=phoneScreen.matches?['맨 위로','위로','아래로','맨 아래로']:['맨 앞으로','앞으로','뒤로','맨 뒤로']
 const targets=[0,idx-1,idx+1,list.length-1]
 modal(widgetTypes[id].label+' 위젯',
  '<h3>크기</h3><div class="segments">'+availableSizes(id).map(n=>
   btn('widget-size:'+id+':'+n,sizeName(n)+(phoneScreen.matches?'':' · '+n+'칸'),n===list[idx].size?'active':'','','aria-pressed="'+(n===list[idx].size)+'"')).join('')+
  '</div><h3>순서</h3><div class="positions">'+direction.map((label,i)=>btn('widget-move:'+id+':'+targets[i],label,'outline','',targets[i]<0||targets[i]>=list.length||targets[i]===idx?'disabled':'')).join('')+
  '</div>'+btn('widget-remove:'+id,'대시보드에서 제거','remove-line')+'<p>기록은 유지되며 언제든 다시 추가할 수 있어요.</p>','widget-dialog options')
}
const trackedWidgets={'widget-edit':'widget_edit_open','widget-add':'widget_add','widget-remove':'widget_remove','widget-size':'widget_resize','widget-move':'widget_move'}
function widgetAction(cmd,id,arg){
 if(trackedWidgets[cmd])track(trackedWidgets[cmd],widgetTypes[id]?{widget:id}:{})
 const list=currentWidgets()
 switch(cmd){
 case 'widget-edit':
 case 'widget-done':
  editingWidgets=cmd==='widget-edit'
  render()
  window.scrollTo(0,0)
  document.querySelector(editingWidgets?'[data-action="widget-catalog"]':'.widget-edit')?.focus({preventScroll:true})
  break
 case 'widget-catalog':showCatalog();break
 case 'widget-options':showOptions(id);break
 case 'widget-add':
  if(!list.some(w=>w.id===id))applyWidgets([...list,{id,size:2}],widgetTypes[id].label+' 위젯을 추가했어요.',false,id)
  break
 case 'widget-remove':
  applyWidgets(list.filter(w=>w.id!==id),'위젯만 제거했어요. 기록은 그대로예요.',true)
  break
 case 'widget-reset':
  modal('기본 배치로 초기화','<p>이 화면의 위젯 순서와 크기, 표시 여부를 처음 상태로 되돌릴까요? 일정과 거래, 메모는 그대로 유지돼요.</p><div class="actions end">'+btn('close','취소','outline')+btn('widget-default','초기화','primary')+'</div>','widget-dialog')
  break
 case 'widget-default':applyWidgets(startingWidgets(),'기본 배치로 복원했어요.',true);break
 case 'widget-undo':
  if(revertLayout?.device===viewport())applyWidgets(revertLayout.before,'이전 배치로 돌아갔어요.')
  break
 case 'widget-size':
  if(!availableSizes(id).includes(+arg))break
  applyWidgets(list.map(w=>w.id===id?{id,size:+arg}:w),widgetTypes[id].label+' · '+sizeText(+arg)+' 적용',false,id)
  break
 case 'widget-move':applyWidgets(moveWidget(list,id,+arg),'순서를 변경했어요.',false,id);break
 case 'widget-month':
 case 'widget-date':widgetMonth=id;render();break
 case 'widget-new-event':edit('events');dialog.querySelector('input[name=date]').value=id;break
 }
}
paths.sliders='M3 7h4m5 0h9M3 17h9m5 0h4M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M17 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0'
paths.grip='M8 5h.5M15 5h.5M8 12h.5M15 12h.5M8 19h.5M15 19h.5'
paths.corner='M6 19 19 6M13 19l6-6'
paths.minus='M4 12h16'

// Keep pointer capture on a stable element. In edit mode preview content is
// inert and the whole surface, other than the actual controls, is a handle.
function beginGesture(event){
 if(!editingWidgets||dialog.open||event.button!==0||event.isPrimary===false)return
 const tile=event.target.closest('.is-editing [data-widget]')
 if(!tile)return
 const control=event.target.closest('button')
 if(control&&!control.matches('.grip,.tile-corner'))return
 if(gesture)stopGesture(null,false)
 const id=tile.dataset.widget,items=currentWidgets(),idx=items.findIndex(w=>w.id===id)
 if(idx<0)return
 const grid=tile.parentElement
 const receiver=control||tile
 const hold=event.pointerType==='touch'&&!control
 const g=gesture={
  tile,id,items,idx,grid,receiver,
  mode:control?.matches('.tile-corner')?'resize':'move',
  x:event.clientX,y:event.clientY,startY:scrollY,lastX:event.clientX,lastY:event.clientY,
  token:event.pointerId,target:idx,span:items[idx].size,hold,
  bounds:grid.getBoundingClientRect(),nodes:[...grid.querySelectorAll(':scope > [data-widget]')]
 }
 g.rects=g.nodes.map(node=>node.getBoundingClientRect())
 // A translated preview must not extend the scroll range while we drag.
 g.maxY=Math.max(0,document.documentElement.scrollHeight-innerHeight)
 // The window listeners also work if pointer capture is unavailable.
 try{receiver.setPointerCapture(g.token)}catch{}
 if(hold)g.holdTimer=setTimeout(()=>{
  if(g===gesture){g.hold=false;activate(g);place(g)}
 },270)
}
function activate(g){
 if(g.active)return
 g.active=true
 g.tile.classList.remove('just-placed')
 $('#toast').classList.remove('show')
 document.body.classList.add('arranging',g.mode==='resize'?'sizing':'moving')
 g.tile.classList.add('floating')
 g.badge=document.createElement('span')
 g.badge.className='drag-size'
 document.body.append(g.badge)
 if(g.mode==='move'){
  const box=g.rects[g.idx]
  g.slot=document.createElement('div')
  g.slot.className='drag-origin'
  Object.assign(g.slot.style,{left:box.left+scrollX+'px',top:box.top+scrollY+'px',width:box.width+'px',height:box.height+'px'})
  document.body.append(g.slot)
  g.frame=requestAnimationFrame(scrollMove)
 }
}
function scrollMove(){
 const g=gesture
 if(!g?.active||g.mode!=='move')return
 const edge=phoneScreen.matches?118:68
 const top=g.lastY<edge+22,bottom=g.lastY>innerHeight-edge
 if(top||bottom){
  const previous=scrollY
  window.scrollTo(0,Math.max(0,Math.min(g.maxY,previous+(top?-10:10))))
  if(previous!==scrollY)place(g)
 }
 g.frame=requestAnimationFrame(scrollMove)
}
function place(g){
 const dx=g.lastX-g.x,dy=g.lastY-g.y
 if(g.mode==='resize'){
  const initial=g.items[g.idx].size
  const span=Math.min(availableSizes(g.id).at(-1),resizeSpan(initial,dx,dy,g.bounds.width))
  if(span!==g.span){
   g.tile.classList.replace('size-'+g.span,'size-'+span)
   g.span=span
   g.tile.style.setProperty('--cols',span)
   const preview=document.createElement('template')
   preview.innerHTML=widgetHTML({id:g.id,size:span})
   for(const part of ['.tile-inner','.size-picker']){
    g.tile.querySelector(part).replaceWith(preview.content.querySelector(part))
   }
  }
  const travel=Math.abs(dy)>Math.abs(dx)?dy:dx
  const limit=span===initial&&Math.abs(travel)>=resizeThreshold
  g.badge.textContent=limit?(travel<0?'최소 크기':'최대 크기'):(phoneScreen.matches?sizeText(span):sizeName(span)+' · '+sizeText(span))
 }else{
  const y=g.lastY+scrollY-g.startY
  g.tile.style.transform='translate3d('+dx+'px,'+(y-g.y)+'px,0)'
  const target=dropIndex(g.rects,g.idx,g.lastX,y,g.bounds)
  if(g.target!==target){
   g.nodes[g.target].classList.remove('target-slot')
   g.target=target
   if(target!==g.idx)g.nodes[target].classList.add('target-slot')
  }
  g.badge.textContent=target===g.idx?'이동할 위치로 끌기':(target+1)+'번째로 이동'
 }
 g.badge.style.left=Math.min(innerWidth-145,Math.max(8,g.lastX+14))+'px'
 g.badge.style.top=Math.max(6,g.lastY-49)+'px'
}
function updateDrop(e){
 const g=gesture
 if(!g||g.token!==e.pointerId)return
 g.lastX=e.clientX
 g.lastY=e.clientY
 const distance=Math.max(Math.abs(g.lastX-g.x),Math.abs(g.lastY-g.y))
 if(g.hold){
  if(distance>7)stopGesture(null,false)
  return
 }
 if(!g.active&&distance<(g.mode==='resize'?resizeThreshold:5))return
 if(e.cancelable)e.preventDefault()
 activate(g)
 place(g)
}
function stopGesture(e,commit){
 const g=gesture
 if(!g||e&&e.pointerId!==g.token)return
 if(commit&&e&&!g.hold&&g.tile.isConnected)updateDrop(e)
 gesture=null
 clearTimeout(g.holdTimer)
 cancelAnimationFrame(g.frame)
 if(!g.active)return
 document.body.classList.remove('arranging','sizing','moving')
 g.badge?.remove()
 g.slot?.remove()
 g.tile.classList.remove('floating')
 g.tile.style.removeProperty('transform')
 g.nodes[g.target]?.classList.remove('target-slot')
 if(!g.tile.isConnected||!editingWidgets||page!=='home')return
 // Don't let release on a recalculated tile trigger the menu or deletion.
 const blockClick=event=>{
  if(event.detail>0){event.preventDefault();event.stopImmediatePropagation()}
 }
 window.addEventListener('click',blockClick,{capture:true,once:true})
 setTimeout(()=>window.removeEventListener('click',blockClick,true),0)
 if(!commit){render();return}
 if(g.mode==='resize'){
  if(g.span!==g.items[g.idx].size)widgetAction('widget-size',g.id,g.span)
  else{
   const travel=Math.max(Math.abs(g.lastX-g.x),Math.abs(g.lastY-g.y))
   if(travel>=resizeThreshold)notify(g.span===1?'가장 작은 크기예요.':'가장 큰 크기예요.')
   render()
  }
 }else if(g.target!==g.idx)widgetAction('widget-move',g.id,g.target)
}
window.addEventListener('pointerdown',beginGesture,true)
window.addEventListener('pointermove',updateDrop,true)
window.addEventListener('pointerup',e=>stopGesture(e,true),true)
window.addEventListener('pointercancel',e=>stopGesture(e,false),true)
window.addEventListener('lostpointercapture',e=>{
 if(gesture?.receiver===e.target)stopGesture(e,false)
},true)
window.addEventListener('blur',()=>stopGesture(null,false))
window.addEventListener('dragstart',e=>{if(gesture)e.preventDefault()},true)
window.addEventListener('contextmenu',e=>{if(gesture)e.preventDefault()},true)
window.addEventListener('touchmove',e=>{
 if(gesture?.active&&e.cancelable)e.preventDefault()
},{passive:false,capture:true})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!dialog.open){
  if(gesture)stopGesture(null,false)
  else if(editingWidgets)widgetAction('widget-done')
 }
})
