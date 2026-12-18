import {groundPoint,section,sideV,sides,surface} from './station-index.js'
import {platformSlot,slotCentre} from './station-suburbs.js'
import {deckMid} from './station-layout.js'

const concrete=0xbbbab1,slate=0x55575a
const point=(p,v,h=0)=>[p.u,surface(p,v)+h,v]
const toSection=([u,a,b,ay,by])=>({u,a,b,ay,by})

function surfacing(b,s,p,q,slot){
  const mid=s.island
  function strip(v,w,t,r,dl,dr,el,er){
    const uv=[p.u,dl,p.u,dr,q.u,er,q.u,el]
    const deck=s.name==='Manukau'?(p.u>43.77?'subwayDeck':'stationPavers'):'stationDeck'
    b.face(deck,0x55565b,point(p,v),point(p,w),point(q,r),point(q,t),uv)
  }
  if(slot){
    const width=slot.w*.5+.036
    for(const d of [-1,1]){
      const v=slotCentre(slot,p.u)+d*width,t=slotCentre(slot,q.u)+d*width
      if(d<0)strip(p.a,v,q.a,t,0,v-p.a,0,t-q.a)
      else strip(v,p.b,t,q.b,p.b-v,0,q.b-t,0)
      b.line(p.u,p.ay+.984,v,q.u,q.ay+.984,t,.056,.056,0x666969,'metal')
      if(b.level<2)for(let u=Math.ceil(p.u/1.41)*1.41;u<q.u;u+=1.41){
        b.box(u,section(s,u).ay+.673,slotCentre(slot,u)+d*width,.057,.622,.061,0x626669,'metal')
      }
    }
    return
  }
  const left=deckMid(p),right=deckMid(q)
  const d=(p.b-p.a)*(mid?.5:1),e=(q.b-q.a)*(mid?.5:1)
  if(s.low)strip(p.a,mid?left:p.b,q.a,mid?right:q.b,0,d,0,e)
  if(s.high)strip(mid?left:p.a,p.b,mid?right:q.a,q.b,d,0,e,0)
}

// v runs across the platform, u along the tracks. Independent quads
// follow the edge instead of stretching a straight box over the curve.
function fascia(b,s,p,q,side){
  const boarding=side<0?s.low:s.high
  const at=(p,d,h)=>point(p,sideV(p,side,d),h)
  function lip(l,t,r,h,col,id,lo=1,hi=1){
    const start=side>0?p:q,end=side>0?q:p
    const a=start.u*.49,c=end.u*.49,depth=.49*Math.hypot(r-l,h-t)
    b.face(id,col,at(start,l,t),at(end,l,t),at(end,r,h),at(start,r,h),
      [a,0,c,0,c,depth,a,depth],[lo,lo,hi,hi])
  }
  // The outer fascia stops at the roof of the Wilcott Street subway.
  const crossing=s.name==='Mt Albert'&&p.u<77.71&&q.u>73.25||
    s.name==='Glen Innes'&&p.u< -86.42||s.name==='Morningside'&&p.u< -70.2
  const below=s.enclosed||s.trench||crossing?-1.22:-2.81
  const inset=boarding?.151:0
  lip(inset,below,inset,-.19,slate,'pierFace',.21,.596)
  if(boarding&&b.level<2){
    lip(inset,-.19,0,-.19,0x5c5653,'paint',.42,.689)
    lip(0,-.19,0,-.04,concrete,'pierFace',.669,.965)
    lip(0,-.04,0,0,0xdedcd2,'paint',.82,1)
    for(let j=Math.ceil(p.u/2.2);j*2.2<q.u&&!b.level;j++){
      const u=j*2.2
      if(u<s.left+.35||u>s.right-.35)continue
      const a=section(s,u)
      b.box(...at(a,.069,-.559),.126,.748,.154,0x8f8d87,'pierFace',.62)
    }
  }else lip(0,-.2,0,0,concrete,'pierFace',.661,1)
}
function endcap(b,p,dir,slot){
  if(slot&&p.u>=slot.l&&p.u<=slot.r){
    const v=slotCentre(slot,p.u)
    endcap(b,{...p,b:v-slot.w*.5-.023},dir)
    endcap(b,{...p,a:v+slot.w*.5+.023},dir)
    return
  }
  const a=dir<0?p.a:p.b,c=dir<0?p.b:p.a
  b.face('pierFace',0x9a9890,point(p,a,-1.748),point(p,c,-1.748),
    point(p,c),point(p,a),null,[.171,.171,.85,.85])
}

function stencil(b,s,u,side,d,w,h,uv){
  if(b.level>1||!b.covers(...groundPoint(s,u,0)))return
  const a=section(s,u+w*.5*side),c=section(s,u-w*.5*side)
  const corner=(p,shift)=>point(p,sideV(p,side,d+shift),.0052)
  const [l,t,r,k]=uv
  b.face('stationMark',0xffffff,corner(a,-h*.5),corner(a,h*.5),
    corner(c,h*.5),corner(c,-h*.5),
    [l,1-t,l,1-k,r,1-k,r,1-t])
}
function markings(b,s){
  for(const side of sides(s)){
    for(let u=Math.ceil((s.left+4)/24)*24;u<s.right-2;u+=24){
      stencil(b,s,u,side,.294,1.173,.216,[0,.015,1,.465])
    }
    for(let u of [-35.9,35.9]){
      if(u<s.left+5||u>s.right-5)continue
      stencil(b,s,u,side,1.375,.602,.602,[0,.5,.25,1])
      stencil(b,s,u+side*1.463,side,1.373,1.33,.699,[.25,.5,.75,1])
      if(!b.level){
        const a=section(s,u-1.889),c=section(s,u+2.183)
        if(!b.covers(...groundPoint(s,u,0)))continue
        b.line(...point(a,sideV(a,side,.93),.006),...point(c,sideV(c,side,.93),.006),
          .008,.052,0x2a89b9,'stripe')
      }
    }
  }
}

function excavation(b,s,p,q){
  const bounds=t=>s.name==='Maungawhau'?[-9.459,9.584]:[
    t.a-(s.low?4.26:.154),
    t.b+(s.high?4.26:.154)
  ]
  const [l,r]=bounds(p),[a,c]=bounds(q)
  const bed=(p,v)=>[p.u,(p.ay+p.by)*.5-1.143,v]
  b.face('aggregate',0x847f78,bed(p,l),bed(p,r),bed(q,c),bed(q,a))
  if(s.enclosed)return
  const portal=s.name==='Manukau'?54.06:61.78
  for(const k of [-1,1]){
    // A pair of side platforms shares the open bed between the rails.
    if(!s.island&&(k<0?s.low:s.high))continue
    const t=k>0?r:l,j=k>0?c:a
    const wall=(row,v)=>{
      const y=surface(row,v)
      const measured=b.ground(...groundPoint(s,row.u,v+k*.59))
      const west=27.326+Math.min(1,Math.max(0,(row.u+88.5)/134))*1.102
      const cap=row.u>43.192?29.743:west
      const top=s.name==='Maungawhau'?68.307:s.name==='Manukau'?cap:
        Math.max(measured+.143,y+(row.u>portal?5.18:.427))
      return [row.u,top,v]
    }
    const A=wall(p,t),B=wall(q,j)
    b.face('pierFace',0xb5b3ad,bed(p,t),bed(q,j),B,A,null,[.286,.286,.878,.878])
    b.line(...A,...B,.144,.396,0xd7d2c5,'paint')
  }
}

export function platformDeck(b,s){
  const rows=s.rows.map(toSection)
  const slot=platformSlot(s)
  if(slot){
    rows.push(section(s,slot.l),section(s,slot.r))
    rows.sort((a,b)=>a.u-b.u)
  }
  for(let i=1;i<rows.length;i++){
    const p=rows[i-1],q=rows[i]
    if(!b.covers(...groundPoint(s,(p.u+q.u)*.5,(deckMid(p)+deckMid(q))*.5)))continue
    surfacing(b,s,p,q,slot&&p.u>=slot.l&&q.u<=slot.r?slot:null)
    for(const side of [-1,1])fascia(b,s,p,q,side)
    if(s.trench||s.enclosed)excavation(b,s,p,q)
    if(i===1)endcap(b,p,-1,slot)
    if(i===rows.length-1)endcap(b,q,1,slot)
  }
  markings(b,s)
}
