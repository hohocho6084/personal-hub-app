import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const source=readFileSync('dist/data.js','utf8')
const test=`
today='2026-12-13'
const data=samples()
const clone=()=>JSON.parse(JSON.stringify(data))
assert.equal(lastDay('2024-02-09'),29)
assert.equal(lastDay('2025-02-09'),28)
assert.equal(shiftMonth('2026-12-31',1),'2027-01-01')
assert.equal(shift('2026-01-01',-1),'2025-12-31')
assert.equal(eventList(data,today).length,4)
assert.equal(totals(data,today).cost,1125800)
assert.equal(totals(data,today).earned,3250000)
assert.equal(totals(data,today).points[12],1125800)
assert.equal(totals(data,'2028-04-01').cost,0)
assert.deepEqual(clean(clone()),data)
assert.equal(data.name,'')
assert.equal(clean({...clone(),name:'홍길동'}).name,'홍길동')
assert.equal(clockText(new Date('2026-12-12T15:00:00Z')),'오전 12:00')
assert.equal(clockText(new Date('2026-12-13T03:00:00Z')),'오후 12:00')
assert.equal(clockText(new Date('2026-12-13T05:30:00Z')),'오후 2:30')
assert.equal(clockText(new Date('2026-12-13T14:59:00Z')),'오후 11:59')
assert.equal(resizeSpan(2,6,-4,1040),2)
assert.equal(resizeSpan(2,87,63,1040),3)
assert.equal(resizeSpan(2,12,88,1040),3)
assert.equal(resizeSpan(2,0,-60,1040),1)
assert.equal(resizeSpan(2,-45,-44,1040),1)
assert.equal(resizeSpan(1,-400,0,1040),1)
assert.equal(resizeSpan(2,350,3,1040),4)
assert.equal(resizeSpan(4,-500,-200,1040),1)
assert.equal(resizeSpan(2,18,13,1040),3)
assert.equal(resizeSpan(3,-18,-13,1040),2)
for(const width of [640,1040,1392]){
 let n=2
 for(const [dx,dy,expected] of [[32,34,3],[-22,-19,2],[-12,0,1],[0,17,2],[0,34,3],[41,37,4],[0,-11,3],[-28,-16,2]]){
  n=resizeSpan(n,dx,dy,width)
  assert.equal(n,expected)
 }
}
const rects=[[0,0],[220,0],[0,160],[220,160]].map(([left,top])=>({left,top,right:left+200,bottom:top+140}))
const area={left:0,top:0,right:420,bottom:300}
for(let source=0;source<4;source++){
 for(let target=0;target<4;target++){
  const r=rects[target]
  const idx=dropIndex(rects,source,r.left+100,r.top+80,area)
  assert.equal(idx,target)
  const list=startingWidgets()
  const reordered=moveWidget(list,list[source].id,idx)
  assert.equal(reordered[target].id,list[source].id)
  assert.equal(new Set(reordered.map(w=>w.id)).size,4)
 }
}
assert.equal(dropIndex(rects,2,950,0,area),2)
assert.equal(dropIndex(rects,0,100,315,area),3)
assert.equal(dropIndex(rects,0,100,505,area),3)
for(const size of [1,2,3,4]){
 const layout=clone()
 layout.layouts={desktop:Object.keys(widgetTypes).map(id=>({id,size})),mobile:startingWidgets()}
 const restored=clean(JSON.parse(JSON.stringify(layout)))
 assert.deepEqual(restored.layouts,layout.layouts)
 for(const group of ['events','tasks','ledger'])assert.deepEqual(restored[group],data[group])
}
const ordered=moveWidget(startingWidgets(),'spending',0)
assert.equal(ordered[0].id,'spending')
const custom=clone()
custom.layouts={desktop:ordered,mobile:[]}
assert.equal(layoutFor(custom,'mobile').length,0)
assert.deepEqual(clean(custom).layouts,custom.layouts)
assert.deepEqual(clean(custom).ledger,data.ledger)
assert.equal(layoutFor(data,'desktop').length,4)
const mutations=[
 x=>x.layouts={desktop:[{id:'fake',size:2}]},
 x=>x.layouts={desktop:[{id:'todos',size:5}]},
 x=>x.layouts={desktop:[{id:'todos',size:0}]},
 x=>x.layouts={mobile:[{id:'agenda',size:4}]},
 x=>x.layouts={desktop:[...ordered,...ordered]},

 x=>x.events[0].date='2026-02-29',x=>x.events[0].time='24:10',
 x=>x.events[0].end='07:00',x=>x.tasks[0].id=x.events[0].id,
 x=>x.ledger[1].amount=-1,x=>x.ledger[1].amount=1.5,
 x=>x.ledger[0].cat='invalid',x=>x.version=0,
 x=>x.budgets['2026-12']=0,x=>x.events[0].id='"><',x=>x.ledger=null
]
for(let change of mutations){const bad=clone();change(bad);assert.throws(()=>clean(bad))}
for(const d of ['2024-02-29','2026-12-31','2027-01-01','2027-03-30']){
 today=d
 const s=samples()
 assert.equal(totals(s,d).points[day(d)-1],totals(s,d).cost)
 assert.deepEqual(clean(JSON.parse(JSON.stringify(s))),s)
}
`
runInNewContext(source+test,{assert,crypto})
console.log('PASS: date boundaries, monthly totals, ordered schedule, round-trip invalid backups, layout validation, widget order, four sizes, drag direction and Korean clock')

