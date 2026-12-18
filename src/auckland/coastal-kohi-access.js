import {railPanel} from './coastal-kohi-trim.js'
import {clubSlip,clubLevel,apronBend,apronEnd,slipEdge} from './coastal-kohi-plan.js'

const silver=0x9b9f9e,iron=0x626060,wood=0xa1998a
function trolleySlip(b){
  for(let i=1;i<clubSlip.length;i++){
    const [l,a,d,h]=clubSlip[i-1],[r,t,k,y]=clubSlip[i]
    const A=[l,h,a],B=[l,h,d],C=[r,y,k],D=[r,y,t]
    b.face('tidalConcrete',0xbab4a7,A,B,C,D,[l,a,l,d,r,k,r,t],[.915,.71,.71,.915])
    b.face('tidalConcrete',0x938c7f,A,D,[r,.62,t],[l,.62,a],null,[.876,.876,.27,.27])
    b.face('tidalConcrete',0x837d71,C,B,[l,.62,d],[r,.62,k],null,[.72,.72,.25,.25])
    if(i===1)b.face('tidalConcrete',0xadaca2,B,A,[l,.62,a],[l,.62,d])
    if(!b.level){
      b.line(l,h+.001,a,l,h+.001,d,.006,.018,iron)
      if(i>1&&i<9){
        for(let j=1;j<12;j++){
          const f=j/12,u=l+f*(r-l),start=a+f*(t-a),v=h+f*(y-h)+.004
          b.line(u,v,start+.169,u,v,d+f*(k-d)-.16,.009,.012,0x928f85)
        }
      }
    }
    if(i===1)continue
    const rise=i===2?.087:.151
    b.line(l,h+rise-.03,a+.083,r,y+rise-.03,t+.083,.254,.176,0x9a9385,'tidalConcrete')
    if(b.level<2)b.hit((l+r)/2,(a+t)/2+.082,Math.hypot(r-l,t-a),.17,Math.atan2(a-t,r-l))
  }
}

// The deck joins the split in the parapet at the same crossfall as
// the shared path. Keep the horizontal rigging area level.
function launch(b){
  const h=clubLevel,l=slipEdge,r=2.314,t=apronBend
  b.face('lookoutDeck',wood,[l,h,2.106],[l,h,t],[r,h,t],[r,h,2.106],
    [2.106,l,t,l,t,r,2.106,r],[.94,.97,.62,.45])
  b.face('lookoutDeck',wood,[l,h,t],[l,3.293,apronEnd],[4.869,3.293,apronEnd],[4.869,h,t],
    [t,l,apronEnd,l,apronEnd,4.869,t,4.869],[.917,.98,.91,.46])
  b.box((l+r)/2,h-.137,8.611,r-l,.237,t-2.106,0x584d42,'paint',.61)
  b.box(.84,h-.201,15.742,4.869-l,.163,1.23,0x584d42)
  b.line(l,h-.173,2.101,l,h-.173,13.313,.371,.153,wood,'lookoutDeck')
  if(b.level===2)return
  for(const u of [-2.931,1.926]){
    for(const v of [2.429,5.77,9.162,12.669]){
      b.pipe([u,.167,v],[u,h-.395,v],.153,0xc4beaf,'tidalConcrete',.14,b.level?6:10)
    }
    b.box(u,h-.321,8.32,.219,.23,12.251,0x676055,'paint',.624)
  }
  if(!b.level)for(let i=0;i<17;i++)b.box(-.432,h-.285,2.223+i*.676,5.556,.141,.093,0x4a463e)
  const fence=(x,z,u,v,n)=>{
    const width=Math.hypot(u-x,v-z)
    b.hit((x+u)*.5,(z+v)*.5,width,.132,Math.atan2(z-v,u-x))
    railPanel(b,x,z,u,v,h-.083,h+.748)
    if(!b.level)for(let j=0;j<=n;j++){
      const f=j/n
      b.box(x+f*(u-x)+.034,h+.313,z+f*(v-z)+.027,.063,.872,.088,wood)
    }
  }
  fence(-3.136,2.175,-.04,2.175,3)
  fence(-3.136,2.175,-3.136,13.326,8)
  b.hit(-.025,3.088,.077,1.838)
  b.pipe([-.05,h,2.301],[-.05,6.237,2.301],.091,0xd5d2c3,'paint')
}

function dinghy(b){
  b.at(-2.028,clubLevel,9.677,.067,()=>{
    b.hit(0,0,1.244,2.576)
    for(const s of [-1,1]){
      b.box(.416*s,.114,0,.095,.213,2.462,0x6b5947)
      b.pipe([.593*s,.112,-.51],[.528*s,.112,-.51],.117,0x252424)
    }
    const stations=[[-1.218,.474,.454],[-.787,.571,.524],[-.239,.604,.556],[.46,.576,.578],[1.268,.403,.589]]
    for(let j=1;j<stations.length;j++){
      const [z,w,rise]=stations[j-1],[v,d,y]=stations[j]
      for(const side of [-1,1]){
        const p=[w*side,.216,z],q=[d*side,.216,v],a=[w*.791*side,rise,z],k=[d*.791*side,y,v]
        b.line(...p,...q,.037,.029,0x576074)
        if(side>0)b.face('paint',0xeceadd,p,a,k,q,null,[.691,.93,.93,.691])
        else b.face('paint',0xeceadd,q,k,a,p,null,[.691,.93,.93,.691])
      }
      b.face('paint',0xe2dfd2,[-w*.791,rise,z],[-d*.791,y,v],[d*.791,y,v],[w*.791,rise,z])
      b.line(0,rise,z,0,y,v,.032,.052,0xb8b8b8)
    }
    for(const i of [0,stations.length-1]){
      const [z,w,h]=stations[i],d=i===0?-w:w
      b.face('paint',0xeee9dc,[-d,.216,z],[d,.216,z],[d*.791,h,z],[-d*.791,h,z])
    }
    b.box(0,.568,-.147,.047,.017,.563,0x414549)
    if(!b.level){
      for(const side of [-1,1])b.line(side*.412,.211,1.104,0,.168,1.58,.051,.073,silver,'lookoutRail')
      b.line(-.579,.202,.238,-.499,.603,.238,.017,.028,0x2e5a78)
      b.line(-.499,.603,.238,.499,.603,.238,.017,.028,0x2e5a78)
      b.line(.499,.603,.238,.579,.202,.238,.017,.028,0x2e5a78)
    }
  })
}

export function kohiAccess(b){
  trolleySlip(b)
  launch(b)
  if(b.level<2)dinghy(b)
}
