// A winter landscape drawn in layers, with seeded variation in the conifers.
import {writeFileSync} from 'node:fs';
let seed=834;
const rand=()=> (seed = seed*16807%2147483647)/2147483647;
const pt=n=>Number(n.toFixed(1))
let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 200" preserveAspectRatio="xMidYMid slice">
<defs>
 <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#9dccff"/><stop offset=".6" stop-color="#d2eaff"/><stop offset=".92" stop-color="#fce5d6"/></linearGradient>
 <linearGradient id="frost" x2=".23" y2="1"><stop stop-color="#5397ec"/><stop offset="1" stop-color="#d3ecff"/></linearGradient>
 <linearGradient id="fade"><stop stop-color="#e3f1ff"/><stop offset=".23" stop-color="#e3f1ff" stop-opacity=".97"/><stop offset=".37" stop-color="#e3f1ff" stop-opacity=".84"/><stop offset=".63" stop-color="#e3f1ff" stop-opacity="0"/></linearGradient>
 <linearGradient id="snow" x2=".27" y2="1"><stop stop-color="white"/><stop offset="1" stop-color="#cce5ff"/></linearGradient>
 <linearGradient id="far" x2="0" y2="1"><stop stop-color="#90baf0"/><stop offset="1" stop-color="#e5f4ff"/></linearGradient>
 <radialGradient id="glow"><stop stop-color="#ffe4b7" stop-opacity=".8"/><stop offset="1" stop-color="#ffebe4" stop-opacity="0"/></radialGradient>
 <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".65" numOctaves="3" stitchTiles="stitch"/></filter>
</defs>
<path fill="url(#sky)" d="M0 0h1200v200H0z"/>
<circle cx="813" cy="76" r="111" fill="url(#glow)"/>
<circle cx="813" cy="76" r="32" fill="#ffda96"/><circle cx="813" cy="76" r="29" fill="#ffca79"/>
<g fill="#fff" opacity=".8">
 <path d="M490 57q8-4 28-4q9-12 23-9q11-20 37-15q18 4 22 17q17-5 23 5q10-3 21 3l35 3z"/>
 <path d="M907 35q31-4 43-3q11-10 25-7q17-22 41-9l12 11q28-3 31 5l45 3z"/>
 <path d="M697 86q31-3 38-8q12-6 21 1q15-2 20 4l48 3z"/>
</g>
<g stroke="#436fac" fill="none" stroke-linecap="round" stroke-linejoin="round">
<path d="M680 50q7 0 10 4q2-5 9-7M725 34q6-2 10 2q3-5 8-6" stroke-width="2"/>
<path d="M714 62q5-1 7 2q1-4 6-5" stroke-width="1.6"/>
</g>
<path fill="url(#far)" d="M300 99l150-37 31 14 28-5 77 32 38-8 27 3 41-19 20 2 36 18 27 5 21 9 54-20 22 1 31-15 18 1 54-24 47 24 53 5 90 57 35 45H300Z"/>
<path fill="#fff" d="M601 104l50-6 41-19 20 2 36 18-24-5-14-6-12 3 1-6-17 11 3-7-18 9-40 3zM853 96l19-2 31-15 18 1 54-24 47 24 53 5-56 2-34-16 6 9-17-14-18 16 7-12-28 19-19-6-20 3-24 12Z"/>
<path fill="url(#frost)" d="M160 117l146-45 130 26 70-14 40-16 15 1 45 23 36 1 68 26 52 8 45 2 56-21 40-7 59-21 25 1 47-15 27-21 15 1 20-11 104 37v122H160z"/>
<path fill="#e7f6ff" d="M378 115l128-31 40-16 15 1 45 23 36 1 54 22-59-16-29-2-35-9 11 8-40-17-28 13 10-10-25 11-71 9zM985 82l49-16 27-21 15 1 20-11 104 37v13l-69-23-26-5-11-13-18 14-12-5-16 18-18-1z"/>
<path fill="#76acf0" d="M0 120l329-47Q500 54 632 120Q759 168 912 116Q1040 78 1200 76V200H0z"/>`
function pine(x,y,h,c,snow='',w=.22){
 let d='',cap='',left=rand()>.5
 for(let k=0;k<5;k++){
  let b=10+k*17, t=k==0?0:b-16, l=(k+1.6)*3.2, r=l*(rand()*.21+.84)
  d+='M0 '+t+'L'+pt(-l)+' '+(b+13)+'l'+pt(l*.28)+' -2 -'+pt(l*.36)+' 6 '+pt(l*.79)+' -3L0 '+(b+18)+' '+pt(r*1.16)+' '+(b+17)+'l-'+pt(r*.4)+' -6 '+pt(r*.24)+' 1Z'
  if(snow)cap+='M0 '+t+'L'+pt(-l*1.1)+' '+(b+12)+'l'+pt(l*.63)+' -3 '+pt(l*.22)+' 2 '+pt(l*.43)+' -5 '+pt(l*.68)+' 4Z'
 }
 s+='<g transform="translate('+pt(x)+' '+pt(y-h)+') scale('+pt((left?1:-1)*h*w/22*100)/100+' '+pt(h)/100+')" fill="'+c+'"><path d="M-2 100L0 19 2 100Z'+d+'"/>'+(snow?'<path fill="'+snow+'" d="'+cap+'"/>':'')+'</g>'
}
for(let i=0;i<195;i++){let x=365+rand()*850;pine(x,156-40*Math.pow((x-765)/416,2)+rand()*10,rand()*27+7,'#74a8ec','',.18)}
s+=`<path fill="#e7f5ff" d="M100 124Q490 107 609 137T866 142T1200 99V200H100Z"/>
<path fill="#4b89d8" d="M1210 110Q1080 100 903 139L901 160H1210Z"/>`
for(let i=0;i<50;i++){let x=891+rand()*310;pine(x,154-(x-890)*.12,rand()*46+14,'#508cdb','#9dcbff',.18)}
s+=`<path fill="url(#snow)" d="M0 141Q300 132 520 154T820 155Q1040 118 1200 120V200H0Z"/>
<path fill="#aed3ff" d="M730 200q75-38 181-43q34-3 63-14l72 2q-68-1-107 17q-153 7-155 38Z"/>
<path d="M1050 152l128 8-73-20-142-3z" fill="#92bffa"/>`
pine(936,141,65,'#2761b1','#c0ddff')
pine(912,147,51,'#3879cd','#cee6ff')
pine(1071,141,91,'#2a64bb','#a5cdff')
pine(1090,139,63,'#1d59ad','#91c3fe')
s+=`<g transform="translate(951 66)">
 <path fill="white" opacity=".81" d="M77 29C95 16 47 22 71 4Q62 12 92 14Q99 21 77 29"/>
 <path fill="#18376b" d="M0 43L31 11h50l25 33v34H0z"/>
 <path fill="#2356a0" d="M0 43L31 11l30 38v30H0z"/>
 <path fill="#1c4589" d="M0 49L31 14l10 18-19 47H0Z"/>
 <path fill="#193668" d="M72 24V11H82V34Z"/>
 <path fill="#fff" d="M70 10h14v4H70z"/>
 <path fill="#578de0" d="M28 10h52l32 37H59z"/>
 <path fill="#e7f6ff" d="M29 8h50l32 35-13-2-10 3-14-3-15 3Z"/>
 <path fill="#123366" d="m-8 47 36-37 33 36h51v6H58L29 20-8 53z"/>
 <path fill="#fff" d="M-10 45L26 9q3-3 6 0l31 36q3 6-5 5L29 17-6 51q-7-1-4-6Z"/>
 <path fill="#102e61" d="M20 80V52h17v28"/>
 <g fill="#ffca65" stroke="#ffebbe" stroke-width="1.4">
 <path d="M25 33h8v9h-8zM6 56h8v12H6zM43 56h8v12h-8zM68 56h12v13H68zM88 56h12v13H88z"/>
 </g>
 <path d="M74 56v13m20-13v13M68 62h12m8 0h12" stroke="#985d38"/>
 <path fill="#fff" d="M-8 74q9-4 28 1l24-2 16 4q19-4 37-3l12 5-117 5z"/>
 </g>
 <path fill="#fff" d="M523 200Q700 201 887 163Q929 150 980 144Q942 155 920 167L838 200Z"/>
 <path fill="#fff" d="M807 200Q930 193 1042 160Q1174 123 1240 153V201Z"/>
 <path fill="#c1dfff" d="M880 200Q1033 182 1097 158Q1179 132 1210 153V200Z"/>`
for(let i=0;i<18;i++){let x=400+rand()*280;pine(x,167+rand()*27,rand()*38+30,'#639fee','#dbf0ff')}
pine(643,175,86,'#488be0','#cceaff');pine(674,181,49,'#4481d3','#c1dffd')
s+='<path fill="url(#snow)" d="M0 154Q498 131 837 200H0Z"/>'
pine(1087,164,60,'#1c57ab','#e7f5ff');pine(1114,161,88,'#174c9c','#cbe6ff')
pine(1160,164,149,'#194588','#d0ecff',.21);pine(1199,162,117,'#123674','#a5c9fb',.20)
s+=`<path fill="url(#snow)" d="M957 200Q1040 158 1105 157Q1167 142 1210 145v55Z"/>
<path fill="#8cbfff" d="M1117 200Q1169 176 1206 176V200Z"/>`
pine(1144,183,68,'#205dad','#edf8ff');pine(1188,194,107,'#103879','#cee9ff')
s+=`<path fill="url(#fade)" d="M0 0H1200V200H0Z"/>
<path filter="url(#grain)" d="M0 0H1200V200H0Z" opacity=".09" style="mix-blend-mode:multiply"/></svg>`
writeFileSync('dist/winter.svg',s)
