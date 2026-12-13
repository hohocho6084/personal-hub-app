import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
const root=new URL('../dist/',import.meta.url)
const types={'.html':'text/html','.svg':'image/svg+xml','.js':'text/javascript','.css':'text/css'}
const host='127.0.0.1'
const port=Number(process.argv[2]||4173)
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('1024~65535 사이의 포트를 입력하세요.')
const server=createServer(async(req,res)=>{
 const finish=(code,msg)=>{res.writeHead(code,{'Content-Type':'text/plain; charset=utf-8'});res.end(msg)}
 if(req.method!=='GET'&&req.method!=='HEAD')return finish(405,'Method Not Allowed')
 if(![host+':'+port,'localhost:'+port].includes(req.headers.host))return finish(400,'Bad Host')
 const pathname=req.url.split('?')[0]
 const name=pathname==='/'?'index.html':pathname.slice(1)
 const type=types[extname(name)]
 if(!/^[a-zA-Z0-9_-]+\.(css|js|svg|html)$/.test(name)||!type)return finish(404,'Not Found')
 try{
  const bytes=await readFile(new URL(name,root))
  res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
  res.end(req.method==='HEAD'?undefined:bytes)
 }catch{finish(404,'Not Found')}
})
server.on('error',e=>{console.error(e.code==='EADDRINUSE'?'포트가 사용 중입니다. 다른 포트로 실행하려면 npm start -- 4174 를 사용하세요.':e.message);process.exitCode=1})
server.listen(port,host,()=>console.log('Personal Hub   http://'+host+':'+port+'/     종료 Ctrl+C'))
