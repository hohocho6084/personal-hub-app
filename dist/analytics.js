// Visit statistics (Google Analytics). Sends only screen names and fixed action names.
// Never pass titles, amounts, dates, memos, search words or names to track().
const gaId='G-1XHWCX18ST'
const statsKey='hub-analytics'
const statsNoticeKey='hub-analytics-notice'
const statsSite=location.hostname==='hohocho6084.github.io'&&window===window.top&&!new URLSearchParams(location.search).has('example')
const readFlag=k=>{try{return localStorage.getItem(k)}catch{return null}}
const statsOn=()=>readFlag(statsKey)!=='off'&&!navigator.globalPrivacyControl
let statsReady=false,lastScreen=''
window.dataLayer=window.dataLayer||[]
function gtag(){dataLayer.push(arguments)}
// The real hash can hold a date or category, so report a fixed screen path instead.
function screenUrl(p){
 const kept=new URLSearchParams()
 for(const [k,v] of new URLSearchParams(location.search))if(/^utm_(source|medium|campaign)$/.test(k)&&/^[\w-]{1,40}$/.test(v))kept.set(k,v)
 return location.origin+'/personal-hub-app/'+(p==='home'?'':p)+(kept.size?'?'+kept:'')
}
function startStats(at={}){
 if(!statsSite||!statsOn())return false
 window['ga-disable-'+gaId]=false
 if(statsReady)return true
 statsReady=true
 gtag('js',new Date())
 gtag('config',gaId,{...at,send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false})
 const s=document.createElement('script')
 s.async=true
 s.src='https://www.googletagmanager.com/gtag/js?id='+gaId
 document.head.append(s)
 return true
}
function trackScreen(p,title){
 if(p===lastScreen||!statsSite||!statsOn())return
 lastScreen=p
 const at={page_location:screenUrl(p),page_title:title}
 startStats(at)
 gtag('set',at)
 gtag('event','page_view',at)
}
function track(name,params={}){
 if(startStats())gtag('event',name,params)
}
function setStats(on){
 try{localStorage.setItem(statsKey,on?'on':'off')}catch{}
 window['ga-disable-'+gaId]=!on
 if(on)return
 lastScreen=''
 for(const c of document.cookie.split(';')){
  const name=c.split('=')[0].trim()
  if(/^_ga/.test(name))for(const d of ['',';domain='+location.hostname])document.cookie=name+'=;max-age=0;path=/'+d
 }
}
function statsNotice(){
 if(!statsSite||!statsOn()||readFlag(statsNoticeKey))return
 try{localStorage.setItem(statsNoticeKey,'1')}catch{}
 notify('방문 통계를 위해 쿠키를 사용해요. 입력한 기록은 전송하지 않아요.','go:settings','설정',9000)
}
