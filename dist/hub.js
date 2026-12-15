const $=s=>document.querySelector(s)
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const money=n=>n.toLocaleString('ko-KR')+'원'
const labelDate=d=>d===today?'오늘':d===shift(today,-1)?'어제':d===shift(today,1)?'내일':md(d)
const nav={home:['대시보드','grid'],calendar:['캘린더','calendar'],finance:['가계부','wallet'],tasks:['메모 · 할 일','task'],compare:['개선 전후 비교','compare'],settings:['설정','settings']}
const dialog=$('#dialog')
let db,warning='',timer,undo,mini=start(today),draft,editGroup,returnTarget,imported,compareTab=0
try{
 const stored=localStorage.getItem(backupKey)
 db=stored?clean(JSON.parse(stored)):samples()
 if(!stored)localStorage.setItem(backupKey,JSON.stringify(db))
}catch{db=samples();warning='저장된 데이터를 읽을 수 없어 임시 모드로 열었습니다. 새 기록은 새로고침 전에 내보내세요.'}
function notify(msg,action='',label='',ms=action?6500:2600){
 clearTimeout(timer)
 $('#toast').innerHTML=esc(msg)+(action?btn(action,label,'text'):'')
 $('#toast').classList.add('show')
 timer=setTimeout(()=>$('#toast').classList.remove('show'),ms)
}
function save(next){
 if(!warning)try{localStorage.setItem(backupKey,JSON.stringify(next))}catch{notify('저장 공간이 부족합니다. 백업 후 공간을 확보해 주세요.');return false}
 db=next
 return true
}
function btn(action,content,cl='',desc='',attrs=''){
 return '<button type="button" class="'+cl+'" data-action="'+esc(action)+'" '+(desc?'aria-label="'+esc(desc)+'" title="'+esc(desc)+'" ':'')+attrs+'>'+content+'</button>'
}
const ico=(ac,name,desc,size=20,cl='')=>btn(ac,icon(name,size),'icon '+cl,desc)
const add=(group,title)=>btn('new:'+group,icon('plus',18)+title,'primary')
const tinyLink=(to,text)=>btn('go:'+to,text+icon('right',15),'link')
const isDate=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&d>='1900-01-01'&&d<='9999-12-31'&&isFinite(at(d))&&key(at(d))===d
let page,date,filter,category
function go(to){
 if(location.hash==='#'+to)render()
 else location.hash=to
}
function parse(){
 let [p,d,f,c]=location.hash.slice(1).split('/')
 page=Object.hasOwn(nav,p)?p:'home'
 date=isDate(d)?d:today
 filter=(page==='finance'?['in','out']:['task','note','done','star']).includes(f)?f:'all'
 try{c=decodeURIComponent(c)}catch{c='all'};category=Object.keys(spending).concat(income).includes(c)?c:'all'
}
const navlink=(p,mobile=false)=>'<a href="#'+p+'" class="nav-item '+(page===p?'active':'')+'" '+(page===p?'aria-current="page"':'')+'>'+icon(nav[p][1],21)+(mobile&&p==='home'?'홈':nav[p][0])+'</a>'
function side(){
 return `<aside><a class="brand" href="#home"><img src="./hub.svg" width="32" height="32" alt="">Personal Hub</a>
 <nav>${Object.keys(nav).slice(0,4).map(p=>navlink(p)).join('')}</nav>
 <div id="mini">${calendar(mini,true)}</div>
 <div class="side-bottom">${navlink('compare')}${navlink('settings')}
 ${btn('profile','<img src="./avatar.svg" alt="" width="38" height="38"><b>'+esc(db.name||'이름 설정')+'</b>'+icon('down',16),'profile','프로필 설정')}</div></aside>`
}
function mobileNav(){
 return '<nav class="mobile-nav">'+navlink('home',true)+navlink('calendar',true)+btn('quick',icon('plus',25),'primary','빠른 등록')+navlink('finance',true)+btn('more',icon('more',22)+'더보기','nav-item '+(['tasks','compare','settings'].includes(page)?'active':''))+'</nav>'
}
function alerts(){
 let next=db.events.filter(e=>e.date>=today&&e.date<=shift(today,1)).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))
 let {cost,budget}=totals(db,today)
 return [...next.map(e=>['edit:events:'+e.id,labelDate(e.date)+' '+(e.time||'종일'),e.title]),...(cost>=budget*.8?[['go:finance',ym(today),'예산의 '+Math.round(cost/budget*100)+'% 사용']]:[])]
}
const alertCode=()=>JSON.stringify(alerts()).slice(0,25000)
function topbar(){
 const flagged=alerts().length&&db.seen!==alertCode()
 return `<header><a href="#home" class="mobile-brand"><img src="./hub.svg" width="27" height="27" alt="">Personal Hub</a><div class="heading"><h1>${nav[page][0]}</h1><span>${dateAndTime()}</span></div>
 <div class="tools">${ico('search','search','통합 검색',21)}${ico('alerts','bell','알림',21,flagged?'unread':'')}${page==="home"&&!editingWidgets?widgetEditButton():""}${btn('quick',icon('plus',19)+'빠른 등록'+icon('down',16),'primary quick','빠른 등록')}</div></header>`
}
function calendar(d,small=false){
 const offset=(weekday(start(d))+7-db.weekStart)%7,first=shift(start(d),-offset)
 const count=Math.ceil((offset+lastDay(d))/7)*7
 const ctrl=small?'mini:':'go:calendar/'
 return `<div class="cal-top"><b>${ym(d)}</b>${!small?btn('go:calendar/'+today,'오늘','outline small'):''}
 ${ico(ctrl+shiftMonth(d,-1),'left',small?'미니 달력 이전 달':'이전 달',small?16:20)}${ico(ctrl+shiftMonth(d,1),'right',small?'미니 달력 다음 달':'다음 달',small?16:20)}</div>
 <div class="month-grid ${small?'mini':'big'}">
 ${Array.from({length:7},(_,i)=>'<div class="weekday">'+week[(i+db.weekStart)%7]+'</div>').join('')}
 ${Array.from({length:count},(_,i)=>{
 let dt=shift(first,i),list=eventList(db,dt)
 let active=dt===(page==='calendar'?date:today)
 return btn('go:calendar/'+dt,'<span class="date-num">'+day(dt)+'</span>'+(list.length?'<div class="marks">'+list.slice(0,small?1:3).map(e=>'<i class="'+cats[e.cat]+'"></i>').join('')+'</div>':'')+(!small?'<div class="day-labels">'+list.slice(0,2).map(e=>'<span class="'+cats[e.cat]+'">'+esc(e.title)+'</span>').join('')+(list.length>2?'<small>+'+(list.length-2)+'</small>':'')+'</div>':''),'date-cell '+(month(dt)!==month(d)?'other ':'')+(dt===today?'today ':'')+(active?'selected':'')+(weekday(dt)===0?' sun':''),full(dt)+' 일정 '+list.length+'개','aria-pressed="'+active+'"')
 }).join('')}</div>`
}
function empty(msg,type,label){
 return '<div class="empty"><span class="empty-icon">'+icon(type==='events'?'calendar':type==='ledger'?'wallet':type==='tasks'?'note':'grid',22)+'</span>'+esc(msg)+(type?btn('new:'+type,icon('plus',18)+label,'soft'):'')+'</div>'
}
function scheduleRows(d,limit=Infinity){
 const list=eventList(db,d).slice(0,limit)
 return list.length?'<div class="timeline">'+list.map(e=>btn('edit:events:'+e.id,
 '<span class="time">'+(e.time||'종일')+(e.end?'<small>'+e.end+'</small>':'')+'</span><span class="track '+cats[e.cat]+'"><i></i></span><strong class="clip">'+esc(e.title)+'</strong><span class="tag '+cats[e.cat]+'">'+e.cat+'</span>','event-row',e.title+' '+(e.time||'종일')+(e.end?' ~ '+e.end:''))).join('')+'</div>':empty('이날은 예정된 일정이 없어요.','events','일정 추가')
}
function tasksFor(d){return db.tasks.filter(t=>t.kind==='task'&&t.date===d).sort((a,b)=>Number(a.done)-Number(b.done)||Number(b.star)-Number(a.star))}
function taskRow(t,home=false){
 return '<div class="task-row '+(t.done?'done':'')+'">'+(t.kind==='task'?btn('toggle:'+t.id,t.done?icon('check',16):'','box',t.title+(t.done?' 완료 취소':' 완료'),'aria-pressed="'+t.done+'"'):icon('note'))+
 btn('edit:tasks:'+t.id,'<b class="clip">'+esc(t.title)+'</b>'+(!home?'<small class="clip">'+labelDate(t.date)+(t.memo?' · '+esc(t.memo):'')+'</small>':''),'task-text')+ico('star:'+t.id,'star',t.title+(t.star?' 중요 해제':' 중요 표시'),19,t.star?'star on':'star')+'</div>'
}
function txRow(t,home=false){
 const [name,color]=t.type==='in'?['coin','green']:spending[t.cat]
 return btn('edit:ledger:'+t.id,'<span class="bubble '+color+'">'+icon(name,20)+'</span><span class="tx-text"><b class="clip">'+esc(t.title)+'</b><small>'+t.cat+(home?' · '+labelDate(t.date):'')+'</small></span><strong class="'+(t.type==='in'?'gain':'')+'">'+(t.type==='in'?'+':'−')+money(t.amount)+'</strong>','tx-row')
}
function head(title,action='',extra=''){
 const pictograms={'오늘 일정':'calendar','방문 통계':'chart','내일 일정':'calendar','오늘 할 일':'task','내일 할 일':'task','이번 달 지출':'chart','최근 거래':'wallet','최근 지출':'wallet','최근 수입':'coin','예산 현황':'coin','카테고리별 지출':'chart','메모':'note','중요 메모':'star','다가오는 일정':'clock','수입과 지출':'wallet','기본 설정':'settings','데이터 백업':'export','예시 데이터':'grid','거래 내역':'wallet','내 기록':'note'}
 const type=pictograms[title]
 return '<div class="card-top"><h2>'+(type?'<span class="section-icon '+type+'">'+icon(type,19)+'</span>':'')+title+'</h2>'+extra+action+'</div>'
}
function hero(){
 let name=/^[가-힣]{3}$/.test(db.name)?db.name.slice(1):db.name
 let e=eventList(db,today).length,t=tasksFor(today).filter(t=>!t.done).length
 const summary=e||t?btn('go:calendar',icon('calendar',17)+'일정 <b>'+e+'개</b>','inline')+'<span class="divider"></span>'+btn('go:tasks/'+today+'/task',icon('task',17)+'남은 할 일 <b>'+t+'개</b>','inline'):'오늘은 예정된 일정과 할 일이 없어요.'
 return '<section class="hero"><div><div class="hero-date">'+dateAndTime()+'</div><h2>안녕하세요'+(name?', '+esc(name)+'님':'')+'!</h2><p>'+summary+'</p></div></section>'
}
function curve(a){
 return a.map(([x,y],i)=>{
 if(!i)return 'M'+x+' '+y
 const [px,py]=a[i-1],m=(x+px)/2
 return 'C'+m+' '+py+' '+m+' '+y+' '+x+' '+y
 }).join('')
}
function chart(d=today){
 const tc=totals(db,d),lc=totals(db,shiftMonth(d,-1)),n=month(d)===month(today)?day(today):lastDay(d)
 const values=x=>Array.from({length:n},(_,i)=>x.points[i]??x.points.at(-1))
 let a=values(tc),b=values(lc),ceiling=Math.max(a.at(-1),b.at(-1),1)*1.05
 const xy=arr=>arr.map((v,i)=>[n===1?248:i*496/(n-1),117-112*v/ceiling])
 const points=xy(a),line=curve(points),last=points.at(-1)
 const ticks=n<6?Array.from({length:n},(_,i)=>i):Array.from({length:5},(_,i)=>Math.round(i*(n-1)/4))
 return `<div class="plot">
 <svg viewBox="0 0 496 120" preserveAspectRatio="none" aria-hidden="true">
 <defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#6270ff" stop-opacity=".27"/><stop offset="1" stop-color="#849bff" stop-opacity=".025"/></linearGradient></defs>
 ${[10,46,82,118].map(y=>'<path stroke="#e3e9f3" stroke-dasharray="4 5" d="M0 '+y+'H496"/>').join('')}
 <path fill="none" d="${curve(xy(b))}" stroke="#adb9ce" stroke-dasharray="5 6" stroke-width="2.3" stroke-linecap="round"/>
 <path fill="url(#area)" d="${line}L496 120H0Z"/>
 <path fill="none" d="${line}" stroke="#505cf3" stroke-width="3.3" stroke-linecap="round"/>
 </svg>
 <i class="end-dot" style="left:${last[0]/4.96}%;top:${last[1]/1.2}%"></i>
 ${points.map(([x,y],i)=>btn('go:finance/'+d+'/out', '<span><strong>'+mon(d)+'월 '+(i+1)+'일 누적</strong>이번 달 '+money(a[i])+'<br>지난달 '+money(b[i])+'</span>','point', (i+1)+'일 누적 '+money(a[i]),'style="left:'+x/4.96+'%;width:'+Math.min(100,102/Math.max(1,n-1))+'%;--y:'+y/1.2+'%;--x:'+x/4.96+'%"')).join('')}
 </div><div class="ticks">${ticks.map(i=>'<span>'+(i===n-1&&month(d)===month(today)?'오늘':i+1+'일')+'</span>').join('')}</div>`
}
function spendingCard(compact=false){
 const {cost,budget}=totals(db,today)
 return `<section class="card finance-card">${head('이번 달 지출',tinyLink('finance','가계부 보기'))}
 <div class="figure">${btn('go:finance/'+today+'/out',money(cost),'total')} ${btn('budget','예산 '+Math.round(cost/budget*100)+'% 사용','rate '+(cost>budget?'orange':'blue'))}</div>
 ${compact?'':'<div class="legend"><span>이번 달</span><span>지난달</span></div>'+chart()}</section>`
}
function calendarPage(){
 let future=db.events.filter(t=>t.date>date).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).slice(0,4)
 return `<div class="cal-page"><section class="card">${calendar(date)}</section>
 <div class="stack"><section class="card">${head(md(date)+' ('+week[weekday(date)]+')',ico('new:events','plus','선택한 날짜에 일정 추가',20,'subtle'))}${scheduleRows(date)}</section>
 <section class="card upcoming">${head('다가오는 일정')}${future.map(t=>btn('go:calendar/'+t.date,'<small>'+md(t.date)+' · '+(t.time||'종일')+'</small><b class="clip">'+esc(t.title)+'</b>','future')).join('')||empty('이후 등록된 일정이 없어요.')}</section></div></div>`
}
function financePage(){
 let {tx,cost,earned,budget}=totals(db,date),pct=Math.round(cost/budget*100)
 const cats=filter==='in'?income:filter==='out'?Object.keys(spending):[...new Set([...Object.keys(spending),...income])]
 return `<section class="card balance">
 <div class="month-tools">${ico('go:finance/'+shiftMonth(date,-1),'left','이전 달')}<h2>${ym(date)}</h2>${ico('go:finance/'+shiftMonth(date,1),'right','다음 달')}${btn('go:finance','이번 달','outline small')}${btn('budget',icon('edit',16)+'예산 설정','soft')}</div>
 <div class="sums">${[['수입',earned,'in'],['지출',cost,'out'],['수입 − 지출',earned-cost,'all']].map(([label,v,f])=>btn('go:finance/'+date+'/'+f,'<span>'+label+'</span><b>'+money(v)+'</b>','amount '+f)).join('')}</div>
 <div class="budget-bar"><i style="width:${Math.min(100,cost/budget*100)}%" class="${pct>100?'over':''}"></i></div><div class="spread"><span>월 예산 ${money(budget)} · ${pct}% 사용</span><b>${money(Math.abs(budget-cost))} ${cost>budget?'초과':'남음'}</b></div>
 </section>
 <section class="card list-card">${head('거래 내역',add('ledger','거래 추가'))}
 <div class="filters">${[['all','전체'],['out','지출'],['in','수입']].map(([f,l])=>btn('go:finance/'+date+'/'+f,l,'chip '+(filter===f?'active':''))).join('')}
 <select aria-label="거래 카테고리" id="category"><option value="all">모든 카테고리</option>${cats.map(c=>'<option value="'+encodeURIComponent(c)+'" '+(category===c?'selected':'')+'>'+c+'</option>').join('')}</select></div>
 ${grouped(tx.filter(t=>(filter==='all'||t.type===filter)&&(category==='all'||category===t.cat)),t=>txRow(t))||empty('조건에 맞는 거래가 없어요.','ledger','거래 추가')}</section>`
}
function grouped(items,fn){
 let last=''
 return items.map(t=>{
 let h=last!==t.date?'<h3 class="list-date">'+md(t.date)+' ('+week[weekday(t.date)]+')</h3>':''
 last=t.date
 return h+fn(t)
 }).join('')
}
function tasksPage(){
 const activeDay=location.hash.split('/')[1]
 let items=db.tasks.filter(t=>!isDate(activeDay)||t.date===date).filter(t=>filter==='all'||filter==='done'&&t.done||filter==='star'&&t.star||filter==='task'&&t.kind==='task'&&!t.done||filter==='note'&&t.kind==='note').sort((a,b)=>b.date.localeCompare(a.date)||Number(b.star)-Number(a.star))
 return `<section class="card list-card">${head(isDate(activeDay)?md(date)+' 기록':'내 기록',add('tasks','새 기록'))}
 <div class="filters">${[['all','전체'],['task','할 일'],['note','메모'],['star','중요'],['done','완료']].map(([f,l])=>btn('go:tasks/'+(activeDay||'any')+'/'+f,l,'chip '+(filter===f?'active':''))).join('')}${isDate(activeDay)?btn('go:tasks','날짜 해제 '+icon('x',15),'link'):''}</div>
 ${grouped(items,t=>taskRow(t))||empty('표시할 기록이 없어요.','tasks','기록 추가')}</section>`
}
function settings(){
 const ex=['events','ledger','tasks'].some(k=>db[k].some(t=>t.sample))
 return `<div class="stack"><section class="card prefs">${head('기본 설정')}
 ${btn('profile','프로필 이름 <span>'+esc(db.name||'설정 안 함')+icon('right',16)+'</span>','pref')}
 <label class="pref">한 주의 시작<select id="weekStart"><option value="0">일요일</option><option value="1" ${db.weekStart?'selected':''}>월요일</option></select></label>
 </section>
 <section class="card prefs">${head('데이터 백업')}<p>일정 ${db.events.length}개 · 거래 ${db.ledger.length}건 · 메모와 할 일 ${db.tasks.length}개</p>
 <p>기록과 위젯 배치는 이 브라우저에만 저장됩니다. 다른 기기로 옮기려면 JSON 파일을 내보내세요. 가져오기는 이 개선판에서 만든 백업만 지원합니다.</p>
 <div class="actions">${btn('export',icon('export',18)+'내보내기','primary')}${btn('import',icon('import',18)+'가져오기','outline')}<input type="file" id="file" hidden accept=".json,application/json"></div></section>
 <section class="card prefs">${head('예시 데이터')}<p>처음 방문했을 때 제공된 예시입니다. 직접 작성하거나 내용을 수정한 기록은 유지됩니다.</p>
 ${ex?btn('clear','예시만 삭제','outline'):btn('seed','예시 다시 추가','outline')}</section>
 <section class="card prefs">${head('방문 통계')}<p>서비스 개선을 위해 Google 애널리틱스 쿠키로 방문 통계를 수집합니다. 열어 본 화면, 기록 추가와 위젯 편집 같은 기능 사용 여부, 들어온 경로, 대략적인 접속 지역과 기기 정보가 Google에 전송됩니다.</p>
 <p>일정 제목, 금액, 메모, 이름 등 입력한 내용은 전송하지 않습니다.</p>
 <label class="pref">통계 수집<select id="stats"><option value="on">허용</option><option value="off" ${statsOn()?'':'selected'}>거부</option></select></label></section></div>`
}
const studies=[
 {name:'대시보드',page:'home',old:'상단 메뉴와 요약 카드, 하단 버튼에서 캘린더로 가는 경로가 겹칩니다. 백업이 일상 기록과 같은 비중을 차지합니다.',plan:'자주 쓰는 화면은 고정 메뉴에, 새 기록은 빠른 등록에 모았습니다. 백업을 설정으로 옮겨 첫 화면에서 일정과 지출을 함께 확인할 수 있습니다. 위젯 편집에서 자주 보는 항목만 남기거나 순서를 바꿀 수 있습니다. 일정의 시작과 끝, 남은 할 일도 한눈에 구분할 수 있습니다.',test:'빠른 등록에서 할 일을 추가한 뒤 대시보드에서 완료해 보세요. 남은 개수가 즉시 바뀝니다.'},
 {name:'캘린더',page:'calendar',old:'캘린더에서 날짜를 고른 뒤 상단의 일정 등록을 누르면 빈 날짜 입력칸이 나옵니다. 날짜를 기억해 두었다가 다시 골라야 합니다.',plan:'선택한 날짜를 등록창에 미리 채웁니다. 저장하거나 취소해도 캘린더를 떠나지 않고 해당 날짜의 일정을 이어서 볼 수 있습니다.',test:'내일을 선택하고 일정 추가를 열어 보세요. 날짜를 바꾸지 않고 제목만 입력해도 저장할 수 있습니다.'},
 {name:'가계부',page:'finance',old:'용돈 기입장에 들어와야 새 항목을 추가할 수 있습니다. 첫 화면에는 최근 내역이 표시되고 월 누적 지출이나 예산은 보이지 않습니다.',plan:'어느 화면에서든 수입과 지출을 등록할 수 있습니다. 이번 달 누적 지출을 지난달과 비교하고, 금액을 누르면 지출 내역만 열립니다.',test:'지출을 한 건 추가해 보세요. 월 합계와 남은 예산을 확인한 뒤 거래를 눌러 금액을 수정할 수 있습니다.'}
]
function legacy(i){
 let content=[
 '<div class="old-row"><div><b>오늘 일정</b><em>캘린더 보기</em><p>오늘 등록된 일정을 확인하세요.</p>오늘 등록된 일정이 없습니다.</div><div><b>최근 용돈 기입</b><em>전체 보기</em><p>최근 등록된 수입/지출 내역입니다.</p>등록된 용돈 기입 내역이 없습니다.</div></div><span>일정 등록하기</span><span>캘린더로 이동</span><span>용돈 기입장으로 이동</span><div class="old-row"><div><b>데이터 백업</b><p>일정·용돈 데이터를 JSON 파일로 내보내거나, 내보낸 파일을 불러와 복원할 수 있습니다.</p><span>내보내기</span><span>가져오기</span></div></div>',
 '<div class="old-row"><div><center><b>2026년 12월</b></center><div class="old-month">'+[...week,29,30,...Array.from({length:31},(_,i)=>i+1),1,2].map(x=>'<div class="'+(x===13?'chosen':'')+'">'+x+'</div>').join('')+'</div></div></div><b>2026년 12월 13일 일정</b><p>이 날짜에 등록된 일정이 없습니다.</p>',
 '<p>등록된 수입/지출 내역이 없습니다.</p>'
 ][i]
 return '<div class="legacy"><div class="old-bar"><b>개인 허브</b>　 대시보드　　 캘린더　　 용돈 기입장　　 ＋ 일정 등록</div><div class="old-main">'+(i===2?'<span style="float:right">＋ 새 항목 추가</span>':'')+'<h3>'+['대시보드','캘린더','용돈 기입장'][i]+'</h3>'+content+'</div></div>'
}
function compare(){
 const c=studies[compareTab]
 return `<section class="card compare"><div class="filters">${studies.map((s,i)=>btn('tab:'+i,s.name,'chip '+(i===compareTab?'active':''))).join('')}</div>
 <div class="twins"><div><h2>기존 화면 <small>원본 배치 재구성</small></h2><div class="preview" aria-hidden="true">${legacy(compareTab)}</div><p>${c.old}</p></div>
 <div><h2>개선 화면 <small>현재 데이터</small></h2><div class="preview"><iframe inert tabindex="-1" src="./index.html?example=1#${c.page}" title="개선된 ${c.name} 미리보기"></iframe></div><p>${c.plan}</p></div></div>
 <div class="guide"><div><b>직접 확인하기</b><p>${c.test}</p></div>${btn('go:'+c.page,c.name+' 열기','primary')}</div>
 <p class="caption">기존 화면은 원본을 열어 확인한 빈 상태를 기준으로 재구성했습니다. <a href="https://hohocho6084.github.io/personal-hub/" rel="noopener noreferrer" target="_blank">원본 사이트 보기</a></p></section>
 <section class="card compare"><h2>모바일에서 달라진 점</h2><p>하단에 홈, 캘린더, 등록, 가계부, 더보기를 고정했습니다. 가운데 + 버튼으로 기록을 추가하고, 더보기에서 메모와 할 일, 설정, 화면 비교를 열 수 있습니다.</p></section>`
}
function render(){
 parse()
 if(page!=='home')editingWidgets=false
 if(page==='calendar')mini=start(date)
 document.title=nav[page][0]+' · Personal Hub'
 $('#app').dataset.page=page
 $('#app').innerHTML=side()+'<main>'+topbar()+(warning?'<div class="warning">'+warning+'</div>':'')+(page!=='home'?'<h1 class="mobile-title">'+nav[page][0]+'</h1>':'')+({home:dashboard,calendar:calendarPage,finance:financePage,tasks:tasksPage,settings,compare})[page]()+'</main>'+mobileNav()
 trackScreen(page,document.title)
}
function modal(title,body,kind='',reuse=false){
 if(!dialog.open){returnTarget=document.activeElement;$('#toast').classList.remove('show')}
 dialog.className=kind
 dialog.innerHTML='<div class="modal-title"><h2 id="dialog-title">'+title+'</h2>'+ico('close','x','닫기')+'</div>'+body
 if(!dialog.open)dialog.showModal()
 if(!reuse)dialog.querySelector('[autofocus]')?.focus()
}
function close(){
 dialog.close()
 dialog.innerHTML=''
 if(returnTarget?.isConnected)returnTarget.focus({preventScroll:true})
}
function confirmAction(title,copy,action,label){
 modal(title,'<p>'+copy+'</p><div class="actions end">'+btn('close','취소','outline')+btn(action,label,'danger')+'</div>')
}
const seg=(key,options,current)=>'<div class="segments">'+options.map(([v,l])=>btn('seg:'+key+':'+v,l,current===v?'active':'','','aria-pressed="'+(current===v)+'"')).join('')+'</div>'
const input=(label,name,v,attr='')=>'<label>'+label+'<input name="'+name+'" value="'+esc(v)+'" '+attr+'></label>'
function options(name,items,current){
 return '<label>카테고리<select name="'+name+'">'+items.map(c=>'<option '+(c===current?'selected':'')+'>'+c+'</option>').join('')+'</select></label>'
}
const footer=(id,text='저장')=>'<div class="actions end">'+(id?ico('delete','trash','삭제',20,'delete'):'')+btn('close','취소','outline')+'<button class="primary" type="submit">'+text+'</button></div>'
function edit(group,id){
 const preset=page==='calendar'||page==='tasks'&&group==='tasks'?date:page==='finance'&&group==='ledger'&&month(date)!==month(today)?start(date):today
 editGroup=group
 draft=id?{...db[group].find(x=>x.id===id)}:{title:'',date:preset,memo:'',time:'',end:'',type:filter==='in'?'in':'out',kind:filter==='note'?'note':'task',amount:'',star:false,done:false}
 editForm()
}
function editForm(reuse=false){
 const t=draft,ev=editGroup==='events',tx=editGroup==='ledger',task=editGroup==='tasks'
 let title=(ev?'일정':tx?'거래':t.kind==='note'?'메모':'할 일')+(t.id?' 수정':' 추가')
 const dateField=input('날짜','date',t.date,'type="date" min="1900-01-01" max="9999-12-31" required')
 const memo='<label>메모 (선택)<textarea name="memo" rows="'+(task?4:2)+'" maxlength="1500" placeholder="기억할 내용을 적어 주세요">'+esc(t.memo)+'</textarea></label>'
 modal(title,`<form id="editor">
 ${tx?seg('type',[['out','지출'],['in','수입']],t.type):task?seg('kind',[['task','할 일'],['note','메모']],t.kind):''}
 ${input(tx?'항목명':'제목','title',t.title,'autofocus required maxlength="90" placeholder="'+(tx?'예) 점심 식사':ev?'예) 프로젝트 회의':'제목을 입력하세요')+'"')}
 ${tx?input('금액 (원)','amount',t.amount,'inputmode="numeric" required type="number" step="1" min="1" max="99999999999" placeholder="0"'):''}
 <div class="fields">${dateField}${ev||tx?options('cat',ev?Object.keys(cats):t.type==='in'?income:Object.keys(spending),t.cat):''}</div>
 ${ev?'<div class="fields">'+input('시작 시간 (선택)','time',t.time,'type="time"')+input('종료 시간 (선택)','end',t.end,'type="time"')+'</div>':''}
 ${memo}<div class="error" role="alert"></div>${footer(t.id,t.id?'수정 완료':'저장')}</form>`,'editor',reuse)
}
function saveItem(f){
 let v={...draft,...Object.fromEntries(new FormData(f))},group=editGroup
 const err=s=>$('.error').textContent=s
 v.title=v.title.trim()
 if(!v.title)return err('공백을 제외하고 이름을 입력해 주세요.')
 if(group==='events'&&v.end&&(!v.time||v.end<=v.time))return err('시작 시간을 입력하고 종료 시간을 그보다 늦게 설정하세요.')
 let t={title:v.title,date:v.date,memo:v.memo,id:v.id||uid()}
 if(group==='tasks')Object.assign(t,{kind:v.kind,done:v.kind==='task'&&v.done,star:v.star})
 if(group==='events')Object.assign(t,{time:v.time,end:v.end,cat:v.cat})
 if(group==='ledger')Object.assign(t,{amount:Number(v.amount),type:v.type,cat:v.cat})
 let updated={...db,[group]:[t,...db[group].filter(a=>a.id!==t.id)]}
 if(!save(updated))return
 if(!v.id)track('record_add',{record_type:group})
 close()
 let dest=({events:'calendar',ledger:'finance',tasks:'tasks'})[group]
 let url=dest+'/'+t.date
 if(page===dest){
 if(group==='ledger'&&month(date)===month(t.date)&&(filter==='all'||t.type===filter)&&(category==='all'||category===t.cat))render()
 else if(group==='tasks'&&!isDate(location.hash.split('/')[1])&&filter==='all')render()
 else {render();go(url)}
 }else render()
 notify(v.id?'변경 내용을 저장했어요.':'새 기록을 저장했어요.',page!==dest?'go:'+url:'','보기')
}
function menuItem(ac,ic,label,sub=''){
 return btn(ac,'<span class="bubble blue">'+icon(ic)+'</span><span><b class="clip">'+esc(label)+'</b>'+(sub?'<small class="clip">'+esc(sub)+'</small>':'')+'</span>'+icon('right',17),'menu-row')
}
function search(q){
 $('#results').innerHTML=['events','ledger','tasks'].map((g,i)=>db[g].filter(t=>[t.title,t.memo,t.date,t.cat,t.amount].join(' ').toLowerCase().includes(q.toLowerCase().trim())).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,q?40:3).map(t=>menuItem('edit:'+g+':'+t.id,['calendar','wallet','task'][i],t.title,md(t.date)+' · '+(t.cat||(t.kind==='task'?'할 일':'메모'))+(t.amount?' · '+money(t.amount):''))).join('')).join('')||empty('일치하는 기록이 없어요.')
}
function download(){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:'application/json'}))
 a.download='personal-hub-'+today+'.json';document.body.append(a);a.click();a.remove();notify("백업 파일 다운로드를 요청했어요.");setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function steps(action){
 let [cmd,a,b]=action.split(':')
 if(cmd.startsWith('widget'))return widgetAction(cmd,a,b)
 if(cmd==='go'){if(dialog.open)close();go(a);$('#toast').classList.remove('show');return}
 if(cmd==='close')return close()
 if(cmd==='quick')return modal('빠른 등록',menuItem('new:events','calendar','일정')+menuItem('new:ledger','wallet','수입 · 지출')+menuItem('new:tasks','task','메모 · 할 일'),'menu')
 if(cmd==='more')return modal('더보기',['tasks','compare','settings'].map(p=>menuItem('go:'+p,nav[p][1],nav[p][0])).join(''),'menu')
 if(cmd==='mini'){mini=a;$('#mini').innerHTML=calendar(mini,true);return}
 if(cmd==='tab'){compareTab=+a;render();return}
 if(cmd==='alerts'){
 let items=alerts()
 modal('알림',items.map(([ac,s,l])=>menuItem(ac,ac==='go:finance'?'wallet':'calendar',l,s)).join('')||empty('오늘과 내일 예정된 일정이나 예산 알림이 없어요.'),'menu')
 save({...db,seen:alertCode()});$('.unread')?.classList.remove('unread');return
 }
 if(cmd==='search'){
 modal('통합 검색','<input autofocus id="query" aria-label="검색어" placeholder="일정, 거래, 메모와 할 일 검색"><div id="results"></div>','search')
 search('');return
 }
 if(cmd==='new'||cmd==='edit')return edit(a,b)
 if(cmd==='seg'){
 Object.assign(draft,Object.fromEntries(new FormData($('#editor'))))
 draft[a]=b;editForm(true);return
 }
 if(cmd==='delete')return confirmAction('기록 삭제','‘'+esc(draft.title)+'’ 기록을 삭제할까요?','erase','삭제')
 if(cmd==='erase'){
 const old=db[editGroup].find(t=>t.id===draft.id)
 if(save({...db,[editGroup]:db[editGroup].filter(t=>t.id!==draft.id)})){undo={old,group:editGroup};close();render();notify('삭제했어요.','undo','실행 취소')}
 return
 }
 if(cmd==='undo'&&undo){
 const {group,old}=undo
 if(!db[group].some(t=>t.id===old.id)&&save({...db,[group]:[old,...db[group]]})){render();notify('복구했어요.')}
 undo=null;return
 }
 if(cmd==='toggle'||cmd==='star'){
 const k=cmd==='toggle'?'done':'star'
 if(save({...db,tasks:db.tasks.map(t=>t.id===a?{...t,[k]:!t[k]}:t)})){render();document.querySelector('[data-action="'+action+'"]')?.focus({preventScroll:true})}
 return
 }
 if(cmd==='budget')return modal(ym(date)+' 예산 설정','<form id="budget">'+input('월 예산 (원)','amount',totals(db,date).budget,'autofocus inputmode="numeric" type="number" min="1" step="1" max="99999999999" required')+footer()+'</form>')
 if(cmd==='profile')return modal('프로필 설정','<form id="profile">'+input('이름','name',db.name,'required maxlength="20" autofocus')+'<div class="error" role="alert"></div>'+footer()+'</form>')
 if(cmd==='export'){track('backup_export');return download()}
 if(cmd==='import')return $('#file').click()
 if(cmd==='clear')return confirmAction('예시 데이터 삭제','직접 추가하거나 내용을 수정한 기록은 그대로 남습니다. 예시만 삭제할까요?','clear-yes','예시 삭제')
 if(['clear-yes','seed','recover'].includes(cmd)){
 let data=cmd==='recover'?imported:{...db}
 if(cmd!=='recover'){
 let extra=samples()
 for(let k of ['events','ledger','tasks'])data[k]=cmd==='seed'?[...db[k],...extra[k]]:db[k].filter(t=>!t.sample)
 }
 if(save(data)){if(cmd==='clear-yes')track('sample_clear');undo=null;close();render();notify(cmd==='recover'?'백업을 복원했어요.':cmd==='seed'?'예시를 추가했어요.':'예시를 삭제했어요.')}
 }
}
document.addEventListener('click',e=>{
 let b=e.target.closest('[data-action]')
 if(b)steps(b.dataset.action)
 if(e.target===dialog){
 const r=dialog.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
 }
})
document.addEventListener('submit',e=>{
 e.preventDefault()
 let f=e.target,obj=Object.fromEntries(new FormData(f))
 if(f.id==='quick-note')return saveNote(f)
 if(f.id==='editor')return saveItem(f)
 if(f.id==='profile'&&!obj.name.trim()){$('.error').textContent='이름을 입력해 주세요.';return}
 if(save(f.id==='profile'?{...db,name:obj.name.trim()}:{...db,budgets:{...db.budgets,[month(date)]:Number(obj.amount)}})){close();render();notify('저장했어요.')}
})
document.addEventListener('input',e=>{if(e.target.id==='query')search(e.target.value)})
document.addEventListener('change',async e=>{
 let el=e.target
 if(el.id==='category'){
 let cat=el.value
 go('finance/'+date+'/'+filter+'/'+cat)
 }
 if(el.id==='stats'){setStats(el.value==='on');render();notify(statsOn()?'방문 통계 수집을 허용했어요.':'방문 통계를 수집하지 않아요.')}
 if(el.id==='weekStart'){save({...db,weekStart:+el.value});render()}
 if(el.id==='file'&&el.files[0]){
 const file=el.files[0];el.value=''
 try{
 if(file.size>25000000)throw Error()
 imported=clean(JSON.parse(await file.text()))
 if(!imported.layouts&&db.layouts)imported.layouts=db.layouts
 confirmAction('백업 복원','일정 '+imported.events.length+'개, 거래 '+imported.ledger.length+'건, 메모와 할 일 '+imported.tasks.length+'개가 있습니다. 현재 기록과 설정을 모두 이 파일로 바꿀까요?','recover','덮어쓰기')
 }catch{notify('백업 형식이 올바르지 않아요. 기존 기록을 유지합니다.')}
 }
})
dialog.addEventListener('cancel',e=>{e.preventDefault();close()})
window.addEventListener('hashchange',()=>{const same=page===location.hash.slice(1).split('/')[0];if(dialog.open)close();render();if(!same||!['calendar','tasks','finance'].includes(page))window.scrollTo(0,0)})
window.addEventListener('storage',e=>{
 if(e.key===backupKey&&e.newValue)try{db=clean(JSON.parse(e.newValue));render()}catch{}
})
render()
startClock()
statsNotice()
