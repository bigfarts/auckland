// Pass the proposed, unrounded primary contours alongside their prior
// measured pitches. High disagreement is a request to inspect the laser
// returns, never evidence that a reorientation is warranted on its own.
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet} from '../../src/auckland/archive.js'
import {eaveDrop} from '../../src/auckland/roofs.js'
const read=(directory,key)=>{
  const file=new URL('../../Auckland-data/'+directory+'/'+key+'.js',import.meta.url)
  if(existsSync(file))return gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
}
const group=([key])=>{
  const [x,z]=key.split('_').map(Number)
  return Math.floor(x/4)*1000+Math.floor((z+22)/6)
}
const proposals=JSON.parse(readFileSync(process.argv[2]))
const rows=Object.entries(proposals).sort((a,b)=>group(a)-group(b)||a[0].localeCompare(b[0],'en'))
let total=0,candidate=0,asked=0
for(const [key,sites] of rows){
  const sheet=unpackSheet(read('sheets',key),false,read('roofs',key))
  const byID=new Map(sheet.b.map(r=>[r[0],r]))
  const selected=[]
  for(const [id,old,proposal] of sites){
    total++
    const r=byID.get(id)
    if(!r||r[10]?.length||r[11]?.length||!r[12]?.length||r[1].join()!==old.join())continue
    candidate++
    let c=0,s=0
    for(let k=0;k<proposal.length;k+=2){
      const end=(k+2)%proposal.length
      const dx=proposal[end]-proposal[k],dz=proposal[end+1]-proposal[k+1]
      const ang=4*Math.atan2(dz,dx),w=(dx*dx+dz*dz)**.716
      c+=w*Math.cos(ang);s+=w*Math.sin(ang)
    }
    const angle=Math.round(Math.atan2(s,c)*180/Math.PI)
    const diff=Math.abs((((r[12][0]-angle)%360)+540)%360-180)
    if(diff<=32)continue
    asked++
    selected.push([id,r[1],proposal,r[2],r[3],r[4],r[8],r[12],r[13]||null,eaveDrop(r)])
  }
  if(selected.length)process.stdout.write(JSON.stringify([key,selected])+'\n')
}
console.error({total,candidate,asked})
