// The lane is supported by a retaining wall over a lower parking lot.
// Build physical edge returns instead of displacing the complete terrain
// grid into the neighbouring car park or into the Queen Street pavement.
import {kiwi as k,kiwiGrade,kiwiLevels} from './architecture-kiwi-plan.js'

const wall=0xb8b19e,rim=0xebe5cf,grout=0x918d7e,mulch=0x544538
const seam=0x534f49
function bed(b,l,r,a,h){
  const f=k.north,n=k.bed
  b.face('plaster',wall,[r,55.18,n],[l,55.18,n],[l,a+.107,n],[r,h+.107,n],null,[.493,.506,.852,.847])
  b.face('plaster',wall,[l,a-.112,f],[r,h-.112,f],[r,h+.133,f],[l,a+.133,f],null,[.538,.528,.916,.929])
  b.face('aggregate',mulch,[l,a+.051,f],[r,h+.051,f],[r,h+.051,n],[l,a+.051,n],null,[.589,.602,.611,.623])
  for(const v of [n+.029,f-.124]){
    b.face('path',rim,[l,a+.138,v+.136],[r,h+.138,v+.136],[r,h+.138,v],[l,a+.138,v])
    const z=v+(v<f-.2?.136:0)
    b.face('path',grout,[l,a+.039,z],[r,h+.039,z],[r,h+.137,z],[l,a+.137,z])
    if(!b.level){
      b.line(l,a+.132,z,r,h+.132,z,.021,.014,grout)
      b.line(l,a+.129,z-.003,l,a+.129,z+(v<f-.2?-.136:.136),.022,.009,grout)
    }
  }
}
function pavement(b,l,r,n,s,colour,type,bright=.83){
  const pt=(u,v)=>[u,kiwiGrade(u,v,b.region),v]
  const a=pt(l,s),p=pt(r,s),q=pt(r,n),d=pt(l,n)
  const u=l*.34,U=r*.34,t=n*.34,T=s*.34
  b.face(type,colour,a,p,q,d,[u,T,U,T,U,t,u,t],[bright,bright,.932,.929])
  for(const [j,f] of [[p,a],[d,q]]){
    if(j[2]!==k.north&&j[2]!==k.south)continue
    b.face('plaster',wall,j,f,[f[0],55.186,f[2]],[j[0],55.186,j[2]],null,[.771,.786,.514,.527])
  }
}
function drain(b,u,a,n,s){
  b.box(u,a+.003,(s+n)/2,.221,.018,s-n,0x343839)
  for(const d of [-.087,-.029,.029,.087])b.box(u+d,a+.015,(s+n)/2,.018,.011,s-n,0x737a74)
  if(b.level)return
  for(let j=0;j<5;j++)b.box(u,a+.019,n+(s-n)*(j+.5)/5,.192,.013,.031,0x8b8b7d)
}

export function kiwiDrive(b){
  const {north:n,south:s}=k
  const cuts=[0,3.996,7.328,12.17,17.39,21.129,22.62,24.25,28.32,32,36.24,36.71]
  cuts[0]=k.west
  for(let i=0;i<cuts.length-1;i++){
    const l=cuts[i],r=cuts[i+1],a=kiwiGrade(l,n),h=kiwiGrade(r,n)
    bed(b,l,r,a,h)
    pavement(b,l,r,n,i<2?-8.998:s,0x858280,'aggregate')
    if(b.level===2)continue
    b.line(l,a+.006,n+.11,r,h+.006,n+.11,.013,.171,0x686564)
    if(l>7.33)b.line(l,a+.004,s-.229,r,h+.004,s-.229,.01,.178,0x696564)
    if(l>7.33&&Math.abs(l-k.door)>2)b.line(l,a+.003,n+.27,l,a+.003,s-.216,.009,.019,seam)
  }
  b.box(36.704,56.104,(k.bed+n)*.5,.118,1.876,n-k.bed,wall,'path')
  b.box(.39,56.91,(k.bed+n)*.5,.108,3.542,n-k.bed,wall,'path')
  if(b.level<2){
    drain(b,18.64,k.drive,n+.026,s-.189)
    drain(b,5.981,k.drive,n+.022,s-.158)
    b.line(1.11,k.drive+.008,-11.31,7.3,k.drive+.008,-12.8,.013,.107,0xe8bb43)
    // Horizontal reveals and ties in the plastered face above parking.
    for(const y of [56.736,57.651]){
      const end=y>57?30.96:36.65
      b.box((k.west+end)/2,y,k.bed-.015,end-k.west,.021,.037,grout)
      for(let u=1.472;u<end;u+=2.688)b.box(u,y-.237,k.bed-.013,.048,.058,.012,seam)
    }
  }
  // An older pale concrete strip leads through to the street. The
  // section just inside the footpath deforms to the actual street grade.
  const joints=[36.71,39.9,42.84,...kiwiLevels.slice(7).map(p=>p[0])]
  for(let i=0;i<joints.length-1;i++){
    const x=joints[i],z=joints[i+1],ramp=x>=61.62
    const m=Math.ceil((z-x)/(ramp?.413:b.level===2?2.35:1.22)),bands=ramp?8:1
    const colour=i<1?0x8d8781:i%3===0?0xcac3b4:0xc6bfb2
    for(let j=0;j<m;j++){
      const l=x+j*(z-x)/m,r=x+(j+1)*(z-x)/m
      for(let a=0;a<bands;a++){
        const lo=a?n+(s-n)*a/bands:n,hi=a===bands-1?s:n+(s-n)*(a+1)/bands
        pavement(b,l,r,lo,hi,colour,i<1?'aggregate':'path')
      }
    }
    if(b.level<2&&x<63){
      b.line(x,kiwiGrade(x,s,b.region)+.004,s,x,kiwiGrade(x,n,b.region)+.004,n,.01,.021,0x756f67)
    }
  }
}
