const pad=n=>String(n).padStart(2,'0')
const now=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'})
let today=now()
const at=d=>new Date(d+'T12:00:00Z')
const key=d=>d.toISOString().slice(0,10)
function shift(d,n){const x=at(d);x.setUTCDate(x.getUTCDate()+n);return key(x)}
const day=d=>+d.slice(-2), month=d=>d.slice(0,7), mon=d=>+d.slice(5,7)
const start=d=>month(d)+'-01'
const shiftMonth=(d,n)=>{const x=at(start(d));x.setUTCMonth(x.getUTCMonth()+n);return key(x)}
const lastDay=d=>day(shift(shiftMonth(d,1),-1))
const weekday=d=>at(d).getUTCDay()
const md=d=>mon(d)+'월 '+day(d)+'일'
const ym=d=>d.slice(0,4)+'년 '+mon(d)+'월'
const full=d=>ym(d)+' '+day(d)+'일 '+week[weekday(d)]+'요일'
const week=Array.from('일월화수목금토')
const cats={업무:'blue',개인:'green',약속:'purple',운동:'orange',학습:'pink',기타:'gray'}
const spending={식비:['food','orange'],카페:['cup','brown'],교통:['bus','blue'],쇼핑:['bag','purple'],생활:['house','green'],'문화·여가':['plane','pink'],기타:['coin','gray']}
const income=['급여','용돈','부수입','기타']
const uid=()=>crypto.randomUUID()
const backupKey='hub-v1'
function samples(){
 let data={version:1,events:[],ledger:[],tasks:[],budgets:{},name:'조성호',weekStart:0,seen:''}
 const event=(n,time,end,title,cat,memo='')=>data.events.push({id:uid(),title,cat,date:shift(today,n),time,end,memo,sample:true})
 event(0,'09:30','10:30','주간 프로젝트 미팅','업무','이번 주 진행 상황과 다음 배포 일정 공유')
 event(0,'12:00','13:00','지훈이와 점심 약속','약속','성수동 파스타집')
 event(0,'15:00','16:30','포트폴리오 정리','개인','Personal Hub 화면 개선 사례 정리')
 event(0,'19:00','20:30','헬스장 가기','운동','등 운동과 유산소')
 event(1,'10:00','11:00','서비스 기획 리뷰','업무')
 event(1,'18:30','19:30','영어 스터디','학습')
 event(2,'14:00','15:00','정기 검진','개인')
 event(4,'11:30','12:30','팀 점심','약속')
 event(7,'16:00','','친구 생일 모임','약속')
 event(10,'13:00','','전시회 관람','개인')
 ;[-1,-3,-5,-9,13].forEach((n,j)=>event(n,'18:00','19:00',j%2?'러닝 크루':'피트니스 수업','운동'))
 ;['서비스 기획안 마무리하기','영어 회화 30분 연습','다음 주 운동 계획 세우기','디자인 레퍼런스 모으기'].forEach((title,i)=>data.tasks.push({id:uid(),title,memo:'',date:today,done:i===3,star:i===0,sample:true,kind:'task'}))
 data.tasks.push({id:uid(),title:'예산 점검하기',memo:'정기 결제 내역을 먼저 확인하기',date:shift(today,1),star:false,done:false,kind:'task',sample:true},{id:uid(),title:'책 추천 목록',memo:'도널드 노먼의 디자인과 인간 심리\n사용자를 생각하게 하지 마!',kind:'note',date:today,star:false,done:false,sample:true})
 function tx(date,title,amount,cat,type='out'){data.ledger.unshift({id:uid(),title,date,amount,cat,type,memo:'',sample:true})}
 const series=[85000,57000,204000,12500,28000,212000,16000,97000,156000,15200,21600,142000,32000,110600,17900,24500,82000,21800,18000,63900,34900,5200,17300,68000,31000,12000,7800,11900,57000,31000,6400]
 const titles=[['장보기','생활'],['운동화','쇼핑'],['관리비','생활'],['점심 식사','식비'],['영화 관람','문화·여가'],['헬스장 이용권','문화·여가'],['저녁 식사','식비'],['정기 교통권','교통'],['겨울 재킷','쇼핑'],['모임 회비','기타'],['도서 구입','쇼핑'],['온라인 강의','기타'],['생필품','생활']]
 for(const d of [shiftMonth(today,-1),start(today)]){
 const prev=month(d)!==month(today)
 tx(d,'월급',3200000,'급여','in')
 for(let j=0;j<(prev?lastDay(d):day(today));j++){
 const [title,cat]=titles[j%titles.length]
 tx(shift(d,j),title,prev?([140000,136000,17200,164000,36000,145000,182000,41000,79000,172000,64500,8500,180000][j]||series[j]):series[j],cat)
 }}
 tx(shift(today,-1),'중고 거래',50000,'부수입','in')
 tx(shift(today,-1),'지하철 충전',30000,'교통')
 tx(today,'점심 식사',12000,'식비')
 tx(today,'스타벅스',5500,'카페')
 return data
}
function clean(raw){
 const bad=()=>{throw Error('올바른 Personal Hub 백업 파일을 선택해 주세요.')}
 if(!raw||raw.version!==1||!raw.budgets||typeof raw.budgets!=='object'||Array.isArray(raw.budgets))bad()
 let ids=new Set(),data={version:1,budgets:{},name:'조성호',weekStart:raw.weekStart===1?1:0,seen:''}
 function str(s,n,min=0){if(typeof s!=='string'||s.length>n||s.trim().length<min)bad();return s}
 function amt(n){if(!Number.isSafeInteger(n)||n<1||n>99999999999)bad();return n}
 function date(d){if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||d<'1900-01-01'||d>'9999-12-31'||!isFinite(at(d))||key(at(d))!==d)bad();return d}
 data.name=str(raw.name,20,1)
 data.seen=str(raw.seen||'',25000)
 for(const [m,v] of Object.entries(raw.budgets)){date(m+'-01');data.budgets[m]=amt(v)}
 for(let group of ['tasks','events','ledger']){
 if(!Array.isArray(raw[group])||raw[group].length>20000)bad()
 data[group]=raw[group].map(v=>{
 if(!v||typeof v.id!=='string'||!/^[\w-]{1,80}$/.test(v.id)||ids.has(v.id))bad()
 ids.add(v.id)
 const item={id:v.id,title:str(v.title,90,1),memo:str(v.memo,1500),date:date(v.date),sample:v.sample===true}
 if(group==='tasks'){
 if(!['task','note'].includes(v.kind))bad()
 return {...item,kind:v.kind,star:v.star===true,done:v.done===true}
 }
 if(group==='ledger'){
 if(!['in','out'].includes(v.type)||!(v.type==='in'?income:Object.keys(spending)).includes(v.cat))bad()
 return {...item,amount:amt(v.amount),cat:v.cat,type:v.type}
 }
 const time=t=>typeof t==='string'&&(t===''||/^([01]\d|2[0-3]):[0-5]\d$/.test(t))
 if(!Object.keys(cats).includes(v.cat)||!time(v.time)||!time(v.end)||(v.end&&(!v.time||v.time>=v.end)))bad()
 return {...item,time:v.time,end:v.end,cat:v.cat}
 })
 }
 if(raw.layouts!==undefined)data.layouts=checkLayouts(raw.layouts)
 return data
}
function charges(data,d){return data.ledger.filter(t=>month(t.date)===month(d)).sort((a,b)=>b.date.localeCompare(a.date))}
const sum=arr=>arr.reduce((total,t)=>total+t.amount,0)
function totals(data,d){
 const tx=charges(data,d),out=tx.filter(t=>t.type==='out'),cost=sum(out),earned=sum(tx.filter(t=>t.type==='in')),budget=data.budgets[month(d)]||2000000
 const points=Array(lastDay(d)).fill(0)
 out.forEach(t=>points[day(t.date)-1]+=t.amount)
 for(let i=1;i<points.length;i++)points[i]+=points[i-1]
 return {tx,cost,earned,budget,points}
}
function eventList(data,d){return data.events.filter(e=>e.date===d).sort((x,y)=>x.time.localeCompare(y.time))}


// A widget layout contains only ordered references and sizes. Removing a
// reference never mutates its source data.
// All PC cards snap to the same four columns, including cards at the right edge.
const gridSizes = [1,2,3,4]
const resizeThreshold=8
function resizeSpan(initial, dx, dy, gridWidth){
 // Use the longer axis so a corner at the screen edge can move vertically.
 const travel = Math.abs(dy)>Math.abs(dx) ? dy : dx
 const distance = Math.abs(travel)
 if(distance<resizeThreshold)return initial
 const step = Math.min(155,Math.max(94,gridWidth/8))
 const delta = 1+Math.floor((distance-resizeThreshold)/step)
 return Math.max(1,Math.min(4,initial+Math.sign(travel)*delta))
}
const widgetTypes={
 agenda:{label:'오늘 일정',icon:'calendar',text:'시간순으로 정리한 오늘의 일정',sizes:gridSizes},
 spending:{label:'이번 달 지출',icon:'chart',text:'지난달과 비교하는 누적 지출 그래프',sizes:gridSizes},
 todos:{label:'오늘 할 일',icon:'task',text:'할 일 체크와 중요 표시',sizes:gridSizes},
 transactions:{label:'최근 거래',icon:'wallet',text:'날짜순으로 정리한 수입과 지출',sizes:gridSizes},
 calendar:{label:'월간 캘린더',icon:'calendar',text:'날짜별 일정 표시와 월 이동',sizes:gridSizes},
 budget:{label:'예산 현황',icon:'coin',text:'남은 예산과 하루에 쓸 수 있는 금액',sizes:gridSizes},
 categories:{label:'카테고리별 지출',icon:'chart',text:'이달의 지출 순위와 항목별 금액',sizes:gridSizes},
 notes:{label:'메모',icon:'note',text:'최근 메모 확인과 빠른 작성',sizes:gridSizes},
 upcoming:{label:'다가오는 일정',icon:'clock',text:'내일부터 예정된 일정 미리 보기',sizes:gridSizes}
}
const startingWidgets=()=>['agenda','spending','todos','transactions'].map(id=>({id,size:2}))
function checkLayouts(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('잘못된 위젯 설정')
 const result={}
 for(const device of ['desktop','mobile']){
  if(!Object.hasOwn(raw,device))continue
  const list=raw[device],ids=new Set()
  if(!Array.isArray(list)||list.length>Object.keys(widgetTypes).length)throw Error('잘못된 위젯 목록')
  result[device]=list.map(({id,size})=>{
   if(typeof id!=='string'||ids.has(id)||!Object.hasOwn(widgetTypes,id))throw Error('잘못된 위젯')
   if(!(device==='mobile'?[1,2]:widgetTypes[id].sizes).includes(size))throw Error('잘못된 위젯 크기')
   ids.add(id)
   return {id,size}
  })
 }
 return result
}
function layoutFor(data,device){
 const list=data.layouts?.[device]
 if(list)return list
 const base=data.layouts?.desktop||startingWidgets()
 return device==='mobile'?base.map(({id})=>({id,size:2})):base
}
// Rectangles are measured before dragging. A drag over an adjacent card
// inserts at its original index. Returning to the source cancels the move.
function dropIndex(rects,from,x,y,grid){
 if(x<grid.left-20||x>grid.right+20||y<grid.top-40)return from
 if(y<grid.top)return 0
 if(y>grid.bottom)return rects.length-1
 let closest=from,best=Infinity
 for(const [index,rect] of rects.entries()){
  const dx=Math.max(0,rect.left-x,x-rect.right)
  const dy=Math.max(0,rect.top-y,y-rect.bottom)
  if(!dx&&!dy)return index
  const distance=dy*dy+dx*dx
  if(distance<best){best=distance;closest=index}
 }
 const near=rects[closest]
 if(x>near.right&&closest<from&&rects[closest+1]?.top>near.top)return closest+1
 return closest
}
function moveWidget(list,id,target){
 const next=list.slice(),index=next.findIndex(w=>w.id===id)
 if(index!==-1)next.splice(Math.max(0,Math.min(target,list.length-1)),0,next.splice(index,1)[0])
 return next
}
function clockText(instant=new Date()){
 const local=instant.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Seoul',hourCycle:'h23'})
 const [hour,minute]=local.split(':')
 return (+hour<12?'오전 ':'오후 ')+(+hour%12||12)+':'+minute
}

