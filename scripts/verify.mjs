import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const hashes=JSON.parse(readFileSync(new URL('../release-hashes.json',import.meta.url)))
for(const [name,hash] of Object.entries(hashes)){
 const actual=createHash('sha256').update(readFileSync(new URL('../'+name,import.meta.url))).digest('hex')
 if(actual!==hash){console.error('변경된 파일',name);process.exitCode=1}
}
if(!process.exitCode) console.log('배포본과 웹 파일 '+Object.keys(hashes).length+'개가 모두 같습니다.')
