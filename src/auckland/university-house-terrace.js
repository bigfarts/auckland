import {housePoint,angle,level,terraceWidth,terraceEdge,porchWidth,tables} from './university-house-plan.js'

// Enamelled steel and outdoor teak on the Staff Common Room terrace.
// The public view from the lawn catches these through gaps in planting.
const iron=0x343b3c,seat=0x755140,brass=0x826438,wood=0xb39870
const dusk=0x314968,shade=0x395374
function chair(b,side){
  b.at(.735*side,0,side*.086,side*(Math.PI*.5+.112),()=>{
    b.box(0,.446,0,.453,.038,.422,seat)
    if(b.level){
      b.box(0,.212,0,.219,.433,.248,iron,'metal')
      b.box(0,.628,.206,.439,.311,.036,iron)
      return
    }
    for(const s of [-1,1]){
      const x=s*.193
      b.line(x,.025,.197,x,.819,.243,.026,.025,iron,'metal')
      b.line(x,.026,-.226,x,.539,-.158,.028,.031,iron,'metal')
      b.line(x,.36,-.175,x,.36,.214,.027,.026,iron,'metal')
    }
    for(let i=0;i<4;i++)b.box(0,.574+i*.073,.224+i*.005,.441,.047,.042,i===3?wood:seat)
  })
}

function umbrella(b){
  const cap=2.714,outer=2.126
  b.pipe([0,.762,0],[0,cap+.041,0],.023,iron,'metal',.023,8)
  const at=(u,h,d)=>[Math.cos(u)*d,h,Math.sin(u)*d]
  // Each radial panel drapes under tension between adjacent spokes.
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4+.148,t=a+Math.PI/4
    const start=at(a,outer,1.197),end=at(t,outer,1.197),mid=at((a+t)*.5,outer-.046,1.063)
    const center=[0,cap,0]
    for(const [p,q] of [[start,mid],[mid,end]]){
      const c=i%2?shade:dusk
      b.face('paint',c,center,q,p)
      b.face('paint',dusk,center,p,q)
      const lower=v=>[v[0],v[1]-.099,v[2]]
      b.face('paint',c,p,q,lower(q),lower(p))
    }
    if(!b.level){
      const hinge=at(a,2.45,.475)
      b.line(...start,...hinge,.017,.018,iron,'metal')
      b.line(0,2.108,0,...hinge,.018,.017,iron,'metal')
    }
  }
  if(!b.level)b.pipe([0,cap-.013,0],[0,cap+.068,0],.054,brass,'metal',.039,9)
}

function seating(b,open){
  const post=(a,h,r,R,c)=>b.pipe([0,a,0],[0,h,0],r,c,'metal',R,b.level?8:14)
  post(0,.041,.287,.212,iron)
  post(.032,.713,.066,.042,iron)
  post(.694,.732,.392,.392,iron)
  b.pipe([0,.731,0],[0,.763,0],.393,wood,'paint',.389,b.level?10:20)
  if(!b.level){
    for(let j=-3;j<=3;j++){
      const d=j*.096
      b.box(0,.763,d,2*Math.sqrt(.387**2-d*d),.002,.007,seat)
    }
  }
  for(const s of [-1,1])chair(b,s)
  if(open)umbrella(b)
}

export function terrace(f){
  if(f.far)return
  const b=f.b
  const length=terraceWidth-porchWidth
  b.at(...housePoint(0,level,0),-angle,()=>{
    for(const s of [-1,1]){
      const t=s*(porchWidth+length*.5)
      b.box(t,-.262,(terraceEdge+.314)*.5,length,.524,.314-terraceEdge,0xb1aa9f,'aggregate',.728)
      b.box(t,-.078,terraceEdge+.034,length,.159,.087,0x8b8377,'aggregate')
      if(f.coarse)continue
      for(let i=1;i<=8;i++){
        const u=s*(porchWidth+length*i/9)
        b.box(u,.001,(terraceEdge+.311)*.5,.01,.003,.311-terraceEdge,0x726c64)
      }
    }
    if(f.coarse)return
    for(const [x,z,a,open] of tables)b.at(x,0,z,-a,()=>seating(b,open))
  })
}
