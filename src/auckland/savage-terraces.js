import {bend,borders} from './savage-gardens.js'
import {noise} from './world-math.js'
import {groundAt} from './streetscape-height.js'
import {slabs,water,court,front,niche,wing,beds,lawn,inWorld} from './savage-plan.js'

const wall=0x91705a,rim=0xab9079,cream=0xeceada,shade=0x523f36
const pavers=[0xb49988,0xb9a091,0xb49c91,0xae9787,0xb69884,0xb19684]
const soil=0x715344

function courtSlabs(b){
  for(const sign of [-1,1])for(const {l,r,a,d,y,step} of slabs){
    const x=sign>0?l:-r,w=r-l,z=d-a
    const tone=step?0xa48777:0x827368
    b.box(x+w*.5,y-.912,(a+d)/2,w,1.824,z,tone,'aggregate',.54)
    if(b.level>1||b.level&&step)continue
    const n=Math.max(1,Math.round(w/.99)),m=Math.max(1,Math.round(z/.99))
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const u=x+i*w/n+.006,v=a+j*z/m+.005,h=y+.012
      const p=u+w/n-.012,q=v+z/m-.01
      const col=pavers[Math.floor(noise(u,v,395)*pavers.length)]
      b.face('aggregate',col,[u,h,q],[p,h,q],[p,h,v],[u,h,v],
        [u/2,q/2,p/2,q/2,p/2,v/2,u/2,v/2])
    }
  }
  // A shallow water plane with the existing animated reflection probe.
  // Negative longitudinal UVs select the unstriped lining.
  const {half:w,near:a,far:d,y}=water
  b.face('cityPool',0x65644a,[-w,y,d],[w,y,d],[w,y,a],[-w,y,a],
    [-96-w,d,w-96,d,w-96,a,-96-w,a])
  for(const sign of [-1,1]){
    const l=sign*(w+.264),v=sign>0?d+.264:a-.264
    b.box(l,court-.049,(a+d)/2,.528,.147,d-a,0x978173,'aggregate',.47)
    b.box(0,court-.049,v,2*w+1.056,.147,.528,0x978173,'aggregate',.47)
    b.box(l-sign*.226,court-.064,(a+d)/2,.072,.137,d-a,shade,'aggregate',.72)
    b.box(0,court-.064,v-sign*.226,2*w,.137,.072,shade,'aggregate',.72)
    b.box(0,court+.021,v+sign*.291,2*w+1.202,.018,.057,shade,'metal')
    b.box(l+sign*.291,court+.021,(a+d)/2,.057,.018,d-a+1.06,shade,'metal')
  }
}

// The original terraces retain the abrupt change in level which is
// otherwise smoothed out over two to three metres by the terrain grid.
function parapet(b,x,v,w,d,top,base){
  b.box(x,(top+base)*.5,v,w,top-base,d,wall,'aggregate',.62)
  b.box(x,top+.038,v,w+.052,.076,d+.052,rim,'aggregate',.77)
  if(b.level<2)b.hit(x,v,w,d)
}

function seat(b,x,v,w){
  for(const side of [-1,1])b.box(x+side*(w*.5-.237),.222,v,.107,.432,.46,0x525754,'metal')
  b.box(x,.453,v,w,.105,.52,cream,'paint',.64)
  for(let i=0;i<3;i++)b.box(x,.56+i*.137,v-.227,w,.113,.074,cream,'paint',.78)
  b.hit(x,v,w,.5)
}

function screen(b,w,base,top){
  const h=top-base
  for(const x of [-w/2,w/2])b.box(x,base+h*.5,0,.12,h,.149,cream)
  for(const y of [base,top])b.box(0,y,0,w,.119,.135,cream)
  if(b.level>=2)return
  const n=Math.ceil(w/.273)
  for(let k=1;k<n;k++)b.box(-w/2+w*k/n,base+h*.5,0,.034,h,.054,cream)
  for(let k=1;k<8;k++)b.box(0,base+h*k/8,-.029,w,.032,.052,cream)
}

function wings(b,sign){
  for(let j=0;j<6;j++){
    const a=10+j*3,d=a+3,A=wing(a),D=wing(d)
    const length=Math.hypot(3,D-A),angle=Math.atan2((A-D)*sign,3)
    b.at(sign*(a+d)*.5,0,(A+D)*.5,angle,()=>{
      b.box(0,31.954,-.339,length+.125,3.676,.66,wall,'aggregate',.53)
      b.box(0,33.829,-.332,length+.063,.079,.718,rim,'aggregate')
      b.box(0,31.277,.768,length+.151,.763,1.371,concreteTone,'aggregate',.69)
      if(j<5)b.at(0,0,1.332,0,()=>screen(b,length+.067,31.654,33.908))
      if(!b.level){
        b.box(0,33.865,-.548,length,.132,.102,cream)
        for(const x of [-1,0,1])b.box(x,33.9,.338,.073,.087,2.1,cream)
      }
    })
    const u=sign>0?a:-d,v=sign>0?d:-a,t=wing(u),q=wing(v)
    b.face('aggregate',0xab8f7d,[u,front,t+3.44],[v,front,q+3.44],[v,front,q],[u,front,t])
    b.face('aggregate',wall,[u,29.68,t+3.44],[v,29.68,q+3.44],[v,front,q+3.44],[u,front,t+3.44])
    b.face('earth',soil,[u,30.671,t+5.12],[v,30.671,q+5.12],[v,30.671,q+3.44],[u,30.671,t+3.44])
    b.line(u,30.407,t+5.12,v,30.407,q+5.12,.626,.139,concreteTone,'aggregate')
    if(b.level<2)b.line(u,front-.067,t+3.44,v,front-.067,q+3.44,.167,.123,concreteTone,'aggregate')
  }
}
const concreteTone=0x897061

// Match the interrupted curves in the 75 mm imagery. Drape the soil
// and the individual kerb runs onto the same worker grid as the turf.
function flowerbeds(b,sign){
  for(const [a,d,v] of borders){
    const n=Math.ceil((d-a)/.975)
    const edge=(t,side)=>{
      const u=sign*(a+(d-a)*t)
      const z=bend(u,v)-.178+side*.918
      return [u,groundAt(b,...inWorld(u,z))+.172,z]
    }
    let l=edge(sign<0?1:0,-1),r=edge(sign<0?1:0,1)
    for(let i=1;i<=n;i++){
      const t=sign<0?1-i/n:i/n,m=edge(t,-1),q=edge(t,1)
      b.face('earth',soil,r,q,m,l)
      b.line(...l,...m,.129,.083,wall,'aggregate')
      b.line(...r,...q,.129,.083,wall,'aggregate')
      if(i===1)b.line(...l,...r,.129,.083,wall,'aggregate')
      if(i===n)b.line(...m,...q,.129,.083,wall,'aggregate')
      l=m;r=q
    }
  }
}

function seats(b,sign){
  b.at(sign*niche.u,niche.y,niche.v,-sign*niche.angle,()=>{
    b.box(0,-.32,.565,11.62,.64,1.73,concreteTone,'aggregate',.61)
    b.box(0,1.204,-.27,11.62,3.46,.514,rim,'aggregate',.71)
    for(const side of [-1,1]){
      b.box(5.664*side,1.205,.322,.301,3.45,1.657,wall,'aggregate')
      b.hit(5.664*side,.322,.301,1.657)
      if(b.level<2)seat(b,side*2.88,.321,2.626)
    }
    for(let i=0;i<5;i++){
      b.box((i-2)*2.835,1.459,.733,.119,2.918,.149,cream)
      b.hit((i-2)*2.835,.733,.119,.149)
    }
    for(const z of [.114,.759])b.box(0,2.924,z,11.68,.146,.121,cream)
    if(b.level<2)for(let i=0;i<20;i++)b.box((i-9.5)*.598,2.987,.421,.076,.128,1.469,cream)
  })
}

function lookout(b,sign){
  const x=sign*8.54
  parapet(b,sign*9.938,-3.117,.324,14.734,35.023,31.71)
  parapet(b,sign*8.24,-10.54,3.46,.304,34.961,33.04)
  parapet(b,sign*6.716,-11.866,.377,2.96,34.773,32.94)
  parapet(b,sign*4.233,-13.198,4.69,.516,34.43,32.97)
  parapet(b,sign*1.299,-10.51,2.598,.394,35.074,33.24)
  parapet(b,sign*7.998,-3.886,3.539,.922,35.081,33.435)
  parapet(b,sign*8.468,4.77,3.038,.56,32.958,30.52)
  b.box(sign*5.71,32.06,.551,3.42,1.737,3.28,wall,'aggregate')
  if(b.level>1)return
  b.at(x,34.473,-4.772,Math.PI,()=>seat(b,0,0,2.73))
  b.at(sign*5.721,0,.549,0,()=>{
    for(const x of [-1.507,1.507])for(const v of [-1.38,1.38])
      b.box(x,33.31,v,.101,2.472,.104,cream)
    for(let i=0;i<4;i++)b.box(0,34.474,-1.38+i*.92,3.43,.124,.114,cream)
    for(let i=0;i<12;i++)b.box(-1.546+i*.281,34.59,0,.075,.124,3.28,cream)
  })
  b.at(sign*8.529,0,5.09,0,()=>screen(b,2.537,32.784,33.758))
}

function southSteps(b,sign){
  for(let i=0;i<3;i++){
    const a=43.05+i*3.09,d=i===2?53.52:a+3.09
    parapet(b,8.425*sign,(a+d)/2,1.81,d-a,31.58+i*.602,29.91)
  }
  const u=sign>0?0:-3.85
  for(let i=0;i<4;i++){
    const a=43.05+1.6325*i,d=a+1.6325
    b.face('lawn',0xfcffe9,[u,lawn(d),d],[u+3.85,lawn(d),d],[u+3.85,lawn(a),a],[u,lawn(a),a])
    b.line(3.834*sign,lawn(a),a,3.834*sign,lawn(d),d,.166,.141,wall,'aggregate')
  }
  parapet(b,2.055*sign,50.185,4.11,1.21,33.035,30.96)
}

export function terraces(b){
  courtSlabs(b)
  for(const sign of [-1,1]){
    lookout(b,sign)
    wings(b,sign)
    seats(b,sign)
    southSteps(b,sign)
    if(b.level<2)flowerbeds(b,sign)
    for(const [a,d] of beds){
      b.box(8.1*sign,29.982,(a+d)*.5,1.68,.711,d-a,soil,'earth')
      for(const k of [-1,1]){
        b.box((8.1+.811*k)*sign,30.226,(a+d)*.5,.079,.362,d-a,wall,'aggregate')
        b.box(8.1*sign,30.226,k<0?a:d,1.68,.362,.079,wall,'aggregate')
      }
    }
    const x=sign===1?3.147:-2.643
    b.box(x,30.945,4.869,1.289,.264,1.266,soil,'earth')
    b.hit(x,4.869,1.289,1.266)
    if(b.level>1)continue
    for(const u of [8.15,10.8,13.45]){
      const [x,z]=inWorld(u*sign,-21.853)
      b.at(u*sign,groundAt(b,x,z)+.115,-21.853,Math.PI,()=>seat(b,0,0,1.715))
    }
  }
}
