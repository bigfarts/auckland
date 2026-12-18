import {officePlate} from './architecture-link-office-plan.js'
import {field,sill} from './architecture-public-foyer.js'
import {elevation} from './architecture-elevation.js'

const paper=0xe0ded8,plaster=0xcccac3,concrete=0x95918a,bronze=0x363635
const dark=0x292e34,gloss=0x56626a,joint=0x686966,silver=0xb9bbb8
const smalt=0x587280,aluminium=0x50595f,warm=0x776854,graphite=0x22242b
const datum={60:[24.774,27.863,30.994,34.174],72:[28.732,31.78,34.832,37.913,40.727],
  76:[32.972,36.114,39.242,42.334],2:[27.096,30.131,33.135,36.184]}

function bay(b,l,r,y,h,seed,tint,trim,bays,split=false){
  const n=bays||Math.max(1,Math.round((r-l)/1.237))
  field(b,l,r,y,h,.002,trim)
  elevation(b,l+.028,y+.027,r-.028,h-.026,.031,0,seed,tint,1,n,.764)
  if(b.level>1)return
  for(let k=0;k<=n;k++)sill(b,l+(r-l)*k/n,(y+h)/2,.047,h-y,.095,trim,.052)
  sill(b,(l+r)/2,h-.023,r-l,.048,.086,trim,.046)
  sill(b,(l+r)/2,y+.031,r-l,.062,.097,trim,.048)
  if(split)sill(b,(l+r)/2,y+.378,r-l,.041,.101,trim,.058)
}

// Narrow bands of exposed concrete between precast piers at 72,
// continuous bronze mirrors at 60, strip lights on the other offices.
function band(b,o,l,r,y,h,seed,face,base){
  if(r-l<.171)return
  const w=r-l,mirror=o.number===60,white=o.number===72
  if(mirror){
    const strip=face&&l<o.u&&r>3.39?Math.min(r,3.658):r
    if(strip-l>.193)bay(b,l,strip,y,h,seed,seed%3?warm:gloss,graphite)
    if(strip<r){
      const right=Math.min(4.036,r)
      field(b,strip,right,y,h,.047,graphite)
      if(r-right>.18)bay(b,right,r,y,h,seed+1,warm,graphite,2)
    }
    if(face&&r>3.68&&l<3.656){
      const right=Math.min(4.032,r)
      sill(b,(3.279+right)/2,(y+h)/2,right-3.279,h-y,.107,dark,.092)
    }
    return
  }
  const paint=white?paper:o.number===76?plaster:0xb4b3b1
  const y0=y+(base?.513:white?.744:.83),y1=h-(white?.329:.424)
  field(b,l,r,y,h,-.004,paint,'plaster')
  if(y1-y0<.453||w<.588)return
  if(white){
    const n=Math.max(1,Math.round(w/1.368))
    const dx=w/n
    for(let k=0;k<n;k++){
      const a=l+dx*k+.116,c=l+dx*(k+1)-.104
      bay(b,a,c,y0,y1,seed+k,gloss,bronze,1,true)
    }
    const up=h-.236
    for(let k=0;k<=n;k++){
      const x=l+dx*k
      if(k===n||!k){
        sill(b,x+(k?-.056:.056),(y0+up)*.5,.112,up-y0+.494,.245,plaster,.101)
      }else sill(b,x,(y0+up)*.5,.183,up-y0+.494,.246,plaster,.101)
    }
    if(b.level<2){
      sill(b,(l+r)*.5,y0-.024,w,.064,.294,0x9c9c97,.133)
      sill(b,(l+r)*.5,up+.168,w,.142,.286,plaster,.124)
    }
  }else{
    const trim=o.number===76?bronze:aluminium
    const count=Math.max(1,Math.round(w/4.664))
    for(let i=0;i<count;i++){
      const x=l+w*i/count+.17,d=l+w*(i+1)/count-.17
      bay(b,x,d,y0,y1,seed+i,o.number===76?gloss:smalt,trim)
    }
    sill(b,(l+r)*.5,y0-.071,w,.144,.216,paint,.082)
    if(!b.level)sill(b,(l+r)*.5,y1+.053,w,.106,.142,paint,.053)
  }
}

function garage(b,l,r,y,h,n){
  field(b,l,r,y,h,0,dark)
  for(let i=0;i<n;i++){
    const x=l+(r-l)*(i+.5)/n,w=(r-l)/n-.4
    sill(b,x-w*.5-.102,(y+h)/2,.201,h-y,.167,concrete)
    field(b,x-w*.5,x+w*.5,y+.087,h-.396,.013,0x575d60,'metal')
    if(!b.level)for(let a=y+.172;a<h-.398;a+=.169)sill(b,x,a,w,.021,.086,graphite)
  }
  sill(b,(l+r)*.5,h-.074,r-l,.192,.264,plaster)
}

function landing(b,o,l,r,head){
  const u=o.u,y=o.y2,z=o.end-.243,fr=o.number===60?graphite:paper
  const lintel=Math.min(y+2.469,head-.074),h=y+2.154
  const lt=u-.811,rt=u+.811
  field(b,l,r,y-.158,lintel,z-.036,graphite)
  field(b,l,r,lintel,head,.029,fr,'plaster')
  for(const side of [-1,1]){
    const x=side===1?r:l
    b.face('plaster',o.number===60?joint:plaster,[x,y-.148,.047],[x,y-.148,z],[x,lintel,z],[x,lintel,.047],null,[.641,.421,.531,.862])
    b.box(x-side*.079,(y+lintel)/2,z*.5,.127,lintel-y,-z,fr,'plaster',.716)
    if(o.number===72){
      const n=5
      for(let i=0;i<n;i++){
        const a=z*(i+.5)/n
        b.box(x-side*.149,y+1.132,a,.042,2.149,-z/n-.059,0x727b80,'metal')
        b.box(x-side*.154,y+1.173,a-z/(n*2),.046,2.308,.057,paper)
      }
    }
  }
  // Fire doors and return panes recessed behind the measured line.
  b.face('plaster',plaster,[l,lintel,z],[r,lintel,z],[r,lintel,.045],[l,lintel,.045])
  b.face('aggregate',concrete,[l,y,.043],[r,y,.043],[r,y,z],[l,y,z])
  field(b,l,lt,y,lintel,z+.012,fr)
  field(b,rt,r,y,lintel,z+.012,fr)
  elevation(b,lt,y+.079,rt,lintel-.043,z+.009,0,o.number,smalt,1,2,.589)
  for(const x of [lt,u,rt])b.box(x,(y+h)/2,z+.029,.064,h-y,.087,fr,'metal')
  for(const a of [y+.059,h,lintel-.043])b.box(u,a,z+.059,rt-lt,.085,.116,fr,'metal')
  if(b.level>1)return
  for(const side of [-1,1]){
    const x=u+side*.084
    b.pipe([x,y+.789,z+.179],[x,y+1.329,z+.179],.014,silver,'metal')
    for(const a of [.83,1.281])b.pipe([x,y+a,z+.179],[x,y+a,z+.098],.012,silver,'metal')
    b.box(u+side*.412,y+1.319,z+.044,.729,.04,.013,0x9ba3a2)
  }
  const key=u-.692
  b.box(key,y+1.267,z+.072,.117,.199,.068,dark,'metal')
  b.box(key,y+1.316,z+.11,.081,.016,.012,0x6aa368)
  const lamp=lintel-.016
  b.pipe([u,lamp-.012,z*.378],[u,lamp+.009,z*.378],.138,silver,'metal',.149,16)
  b.pipe([u,lamp-.019,z*.378],[u,lamp-.012,z*.378],.121,0xffebc8,'archLantern',.121,16)
  const at=b.worldPoint(u,lamp-.021,z*.378)
  ;(b.canopyLights??=[]).push([at.x,at.z,at.y,lamp-y,o.yaw,.377])
  if(o.number!==72)b.label(String(o.number),u,h+.14,z+.063,.336,.163,paper,0,'vinyl')
}

export function officeEnvelope(b,m,lines,top,low){
  const o=officePlate(m.id)
  if(!o)return false
  const ys=datum[o.number]
  const bottom=Math.min(low-1.6,ys[0]-.18)
  for(const [i,e] of lines.entries()){
    const facing=Math.abs(o.out(e.cx,e.cz))<.035
    const back=Math.abs(e.yaw-o.yaw)>3.03&&Math.abs(e.yaw-o.yaw)<3.26
    const l=-e.w*.5,r=e.w*.5
    b.at(e.cx,0,e.cz,e.yaw,()=>{
      field(b,l,r,bottom,ys[0],0,concrete,'plaster')
      for(let j=0;j<ys.length;j++){
        const y=ys[j],h=j+1===ys.length?top:ys[j+1]
        const seed=i*5+j+o.number
        if(y+.082>=h)continue
        if(facing&&Math.abs(y-o.y2)<.033){
          const a=o.u-(o.number===72?1.674:o.half+.167),c=o.u+o.half+.167
          band(b,o,l,a,y,h,seed,true,false)
          band(b,o,c,r,y,h,seed+1,true,false)
          field(b,a,c,y-.137,y,0,dark)
          landing(b,o,a,c,h)
        }else if(back&&!j&&o.number!==72)garage(b,l,r,y,h,Math.max(2,Math.round(e.w/3.612)))
        else band(b,o,l,r,y,h,seed,facing,!j)
      }
      sill(b,0,top-.044,e.w+.018,.109,.162,o.number===60?dark:paper)
      if(o.number===60&&i===0&&b.level<2){
        b.label('SWERVE',0,top-.61,.153,2.975,.471,0xffd333,0,'vinyl')
        b.label('MEDIA  GROUP',0,top-.957,.154,1.569,.092,paper,0,'vinyl')
      }
    })
  }
  return true
}
