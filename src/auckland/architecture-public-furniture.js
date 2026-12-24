// Traced in metres along the same street axes as the granite bands.
// Establish each terrace at its measured frontage, leaving a continuous
// route in the middle and breaks along the shopfronts. The furniture
// models and exact loose chair positions are illustrative.
// https://www.aucklandnz.com/explore/the-occidental
// https://www.boffamiskell.co.nz/projects/o-connell-street-upgrade
// https://www.boffamiskell.co.nz/projects/elliott-and-darby-street-upgrade
// https://www.boffamiskell.co.nz/projects/fort-street-area
import {shade} from '../mesh.js'
import {sharedPaving} from './architecture-public-shared.js'
import {groundAt} from './streetscape-height.js'

const red=0xad1c28,cream=0xece4d5,russet=0xc54b22,lemon=0xd79b38,blue=0x2c3c41
const teak=0x9f622f,cedar=0xb2713c,steel=0x8d9291,ink=0x303535,iron=0x25292b
const terraces=[
  // street, fitting, centre offset, stations, shade or seat colour
  ['Elliott','stools',3.266,[17.243,19.628,23.761,26.772]],
  ['Elliott','bench',3.397,[43.959,53.458,62.901]],
  ['Elliott','cafe',-4.084,[57.749,60.241,64.655]],
  ['Elliott','bench',-4.086,[84.719,97.195,114.501,129.193,155.44]],
  ['Elliott','cafe',-4.054,[158.849,161.117]],
  ['Darby','bench',3.368,[21.496,34.215,52.153]],
  ['Darby','picnic',-3.482,[27.91,31.462],cream],
  ['Darby','cafe',-3.382,[47.943,51.344,57.241,61.662],red],
  ['Federal','stools',-4.283,[114.246,121.516,128.180,130.586]],
  ['Federal','cafe',-4.405,[137.411,140.321]],
  ['Federal South','block',-3.684,[19.542,58.453,79.49,106.835,127.217]],
  ['Federal South','block',3.257,[38.144,76.364,114.572]],
  ["O'Connell",'pot',3.42,[17.55]],
  ["O'Connell",'pot',3.72,[72.1,81.53]],
  ["O'Connell",'cafe',3.622,[12.593,14.651,74.26,76.928,79.333,84.569]],
  ["O'Connell",'cafe',-2.754,[31.274,34.317]],
  ['Vulcan','pot',1.65,[21.32]],
  ['Vulcan','pot',1.69,[29.49]],
  ['Vulcan','pot',1.72,[37.6]],
  ['Vulcan','picnic',2.534,[22.917,25.412,27.889],cream],
  ['Vulcan','cafe',2.296,[31.043,33.517,35.983,39.581,42.214]],
  ['Fort','cafe',-5.73,[17.59,20.48,23.275],russet],
  ['Fort','fence',4.554,[30.42,37.826]],
  ['Fort','picnic',5.986,[28.875,32.518,36.289,39.374],cream],
  ['Fort','bench',-5.809,[9.112,31.874,56.375,64.183,70.29]],
  ['Jean Batten','bench',4.071,[15.912,28.142]],
  ['Fort Lane','cafe',-3.021,[11.292,13.905,17.082,21.047]],
  ['Fort East','cafe',-5.66,[9.671,12.582,15.24],russet],
  ['Fort East','cafe',5.548,[20.523,23.28,26.052]],
  ['Fort East','bench',-5.632,[28.312,51.329,64.021,89.044,96.073,130.104]],
  ['Fort East','picnic',-5.518,[43.053,46.472],cream],
  ['Fort East','cafe',-5.57,[103.418,106.437]]
]

export const sharedPlacements=[]
for(const [name,type,v,group,tint] of terraces)for(const u of group){
  const s=sharedPaving.find(t=>t.name===name&&u>=t.origin&&u<t.origin+t.length)
  const x=s.x+s.tx*(u-s.origin)+s.tz*v,z=s.z+s.tz*(u-s.origin)-s.tx*v
  sharedPlacements.push({x,z,yaw:Math.atan2(-s.tz,s.tx),type,tint,u,v,name})
}

// A chair remains level, but even on one table the feet can be several
// centimetres apart in height, especially at the top of Vulcan Lane.
function foot(b,x,z){
  const p=b.worldPoint(x,0,z)
  return groundAt(b,p.x,p.z)+.132-p.y-.009
}

function upright(b,x,z,h,t,w,c,id='metal'){
  const y=foot(b,x,z)
  b.box(x,(h+y)*.5,z,t,h-y,w,c,id)
}

function planter(b){
  // Soil level and exact plan centres are shared with the planted pots
  // on Vulcan Lane and O'Connell in the vegetation stream.
  const lo=.066,hi=.641
  const n=b.level?8:15
  b.pipe([0,-.093,0],[0,lo,0],.232,iron,'metal',.231,n,false)
  b.pipe([0,lo,0],[0,hi-.025,0],.231,ink,'metal',.334,n,false)
  b.pipe([0,hi-.026,0],[0,hi,0],.341,iron,'metal',.341,n,false)
  b.pipe([0,hi-.036,0],[0,hi,0],.31,iron,'metal',.31,n,false)
  b.disc(0,.605,0,.331,0x3c2f24,'aggregate',n)
  if(!b.level)for(let i=0;i<n;i++){
    const p=(k,r)=>[r*Math.cos(k*2*Math.PI/n),hi,-r*Math.sin(k*2*Math.PI/n)]
    b.face('metal',ink,p(i,.31),p(i,.341),p(i+1,.341),p(i+1,.31))
  }
  b.hit(0,0,.58,.58)
}

function bench(b,block){
  const w=block?2.427:2.173,d=block?.703:.588
  if(block){
    // Pale exposed aggregate ends and a warm timber inset, Federal South.
    for(const sign of [-1,1]){
      const u=sign*(w*.5-.239)
      upright(b,u,0,.439,.475,d,0xbfb5a5,'aggregate')
      b.box(u,.455,0,.477,.045,d+.012,0xb4ab9a,'plaster')
    }
    b.box(0,.312,0,w-.914,.246,d-.025,0x494541)
  }else{
    for(const sign of [-1,1])upright(b,sign*.827,0,.393,.098,.524,0x505556)
    b.box(0,.362,0,w-.069,.099,d-.083,ink,'metal')
    if(!b.level)b.box(0,.306,0,1.464,.018,.046,0xebf4ed,'archLantern')
  }
  const width=block?w-.959:w
  if(b.level)b.box(0,.441,0,width,.073,d,teak)
  else{
    const count=block?8:6,pitch=d/count
    for(let j=0;j<count;j++){
      const v=-d*.5+(j+.5)*pitch
      b.box(0,.441,v,width,.074,pitch-.009,shade(teak,.96+.121*Math.sin(j*717.51)))
      for(const sign of [-1,1])
        b.disc(sign*(width*.5-.109),.4787,v,.0071,steel,'metal',5)
    }
  }
  b.hit(0,0,w,d)
}

function windscreen(b){
  for(let i=-2;i<=2;i++){
    const u=i*1.58
    upright(b,u,0,1.012,.063,.076,ink)
    if(i<2)b.box(u+.79,.632,0,1.521,.734,.015,0xaeafb0,'balustrade')
  }
  for(const h of [.149,.263,1.025])b.box(0,h,0,6.38,h<.2?.226:.032,.094,ink,'metal')
  b.hit(0,0,6.387,.152)
}

export function awning(b,c,w,covered=false){
  const top=covered?2.376:2.604,edge=2.127,outer=w*.5
  const tip=[0,top-.057,0]
  const finish=shade(c,.807)
  b.pipe([0,.743,0],[0,top+.054,0],.024,iron,'metal',.022,b.level?5:9)
  // Slightly concave cloth over eight straight ribs with a weighted hem.
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4,z=(j+1)*Math.PI/4
    const pt=(t,q,y)=>[outer*Math.cos(t)*q,y,-outer*Math.sin(t)*q]
    const left=pt(a,1,edge),right=pt(z,1,edge)
    const m=pt((a+z)*.5,.904,edge-.027)
    const peak=[0,top,0]
    if(b.level){
      b.face('paint',c,peak,left,right)
      b.face('paint',finish,peak,right,left)
      continue
    }
    const mid=edge+(top-edge)*.461
    const l=pt(a,.483,mid),r=pt(z,.483,mid)
    b.face('paint',c,peak,l,r)
    b.face('paint',finish,peak,r,l)
    b.face('paint',c,l,left,m)
    b.face('paint',c,l,m,r)
    b.face('paint',c,r,m,right)
    b.face('paint',finish,l,m,left)
    b.face('paint',finish,l,r,m)
    b.face('paint',finish,r,right,m)
    const edgeL=pt(a,1,edge-.069),edgeR=pt(z,1,edge-.069)
    const seam=pt((a+z)*.5,.904,edge-.137)
    b.face('paint',finish,left,edgeL,seam,m)
    b.face('paint',finish,m,seam,edgeR,right)
    b.pipe(tip,[left[0],left[1]-.014,left[2]],.008,iron,'metal',.006,4,false)
    b.pipe([0,1.881,0],l,.008,iron,'metal',.006,4,false)
  }
}

function diningBench(b,colour,covered){
  // Long trestles at the Occidental and on the Fort Street terrace.
  const w=1.854
  for(const side of [-1,1]){
    const x=side*.696
    for(const dir of [-1,1]){
      upright(b,x,dir*.257,.719,.066,.079,ink)
      upright(b,x,dir*.607,.407,.043,.047,iron)
    }
    b.box(x,.38,0,.061,.041,1.598,ink,'metal')
    b.box(x,.683,0,.058,.056,.613,iron,'metal')
  }
  for(const sign of [-1,1]){
    const v=.614*sign
    b.box(0,.421,v,w,.059,.364,cedar)
    if(!b.level){
      b.box(0,.382,v,w-.025,.035,.362,iron)
      b.box(0,.451,v,w,.003,.009,woodline)
    }
  }
  if(b.level)b.box(0,.749,0,w,.062,.706,teak)
  else for(let i=0;i<6;i++){
    const v=(i-2.5)*.118
    b.box(0,.749,v,w,.063,.113,i%2?teak:cedar)
  }
  awning(b,colour,2.258,covered)
  b.hit(0,0,w,1.565)
}
const woodline=0x714c33

function tallTable(b){
  const w=1.616,d=.676
  for(const sign of [-1,1])for(const dir of [-1,1])
    upright(b,sign*(w*.5-.055),dir*(d*.5-.051),1.062,.084,.087,teak,'paint')
  for(const sign of [-1,1]){
    b.box(0,.965,sign*.281,w-.133,.119,.078,cedar)
    b.box((w*.5-.051)*sign,.389,0,.062,.063,d-.044,teak)
  }
  b.box(0,1.057,0,w,.039,d,woodline)
  for(let i=-1;i<=1;i++)b.box(0,1.083,i*.222,w+.011,.033,.216,teak)
  for(let i=-1;i<=1;i+=2)for(const dir of [-1,1]){
    const x=i*.356,v=dir*.566
    b.at(x,0,v,i*dir*.176,()=>{
      b.box(0,.747,0,.318,.048,.314,cedar)
      if(b.level){
        upright(b,0,0,.736,.196,.173,ink)
        return
      }
      for(const a of [-1,1])for(const z of [-1,1]){
        const x=a*.178,v=z*.181
        b.line(x,foot(b,x,v),v,a*.137,.731,z*.137,.023,.022,iron,'metal')
      }
      for(const side of [-1,1]){
        b.box(.161*side,.314,0,.018,.016,.349,iron)
        b.box(0,.306,.161*side,.346,.017,.017,iron)
      }
    })
  }
  b.hit(0,0,w,1.486)
}

function chair(b,c){
  const base=.449
  b.box(0,base,0,.421,.037,.41,c)
  if(b.level){
    b.box(-.186,.631,0,.031,.386,.412,c)
    for(const x of [-.168,.168])upright(b,x,0,base,.041,.276,c)
    return
  }
  for(const sign of [-1,1]){
    const v=sign*.193
    for(const a of [-1,1]){
      const x=a*.203
      b.line(x,foot(b,x,v),v,a*.161,base,sign*.168,.022,.021,ink,'metal')
    }
    b.line(-.171,base,v,-.236,.818,v,.023,.022,c,'metal')
    b.box(0,.386,v,.343,.022,.022,ink,'metal')
  }
  for(const y of [.582,.686,.791]){
    const x=-.19-(y-.49)*.168
    b.box(x,y,0,.031,.064,.417,c,'metal')
  }
  for(let i=-2;i<=2;i++)b.box(i*.076,base+.019,0,.007,.0017,.381,iron,'metal')
}

function bistro(b,p){
  const {name,u,tint}=p
  const c=tint===russet?lemon:name==='Vulcan'?ink:name==='Fort Lane'?woodline:blue
  const pattern=Math.sin(15.234*u)
  const h=.738
  b.pipe([0,-.037,0],[0,.062,0],.239,ink,'metal',.173,b.level?6:10)
  upright(b,0,0,h,.077,.077,iron)
  const r=.369,d=b.level?9:16,top=name==="O'Connell"?0xe0dacf:teak
  b.pipe([0,h-.02,0],[0,h+.012,0],r,c,'metal',r,d)
  b.disc(0,h+.014,0,r-.015,top,'paint',d)
  for(const dir of [-1,1]){
    const x=dir*(.564+.058*Math.sin(dir*9.461+u)),z=.071*dir*pattern
    b.at(x,0,z,(dir>0?Math.PI:0)+.174*pattern,()=>chair(b,c))
  }
  if(tint)awning(b,tint,1.983)
  if(!b.level&&pattern>-.616){
    // Leave folded menus and a covered napkin box on occasional tables.
    const v=pattern>0?.204:-.187
    b.box(0,h+.072,v,.174,.112,.104,ink)
    b.box(0,h+.141,v,.139,.043,.041,cream)
    if(pattern>.317){
      b.box(.077,h+.018,-v,.163,.006,.199,0x714736)
      b.box(.077,h+.022,-v,.158,.003,.182,0xdbc499)
    }
  }
  b.hit(0,0,1.618,.739)
}

export function sharedFurniture(b){
  const r=b.size*.5
  if(b.level>1||b.cx+r<997||b.cx-r>1828||b.cz+r< -1272||b.cz-r> -544)return
  for(const p of sharedPlacements){
    const {x,z,yaw,type}=p
    if(!b.covers(x,z))continue
    b.at(x,groundAt(b,x,z)+.132,z,yaw,()=>{
      if(type==='pot')planter(b)
      else if(type==='picnic')diningBench(b,p.tint,p.name==='Fort')
      else if(type==='cafe')bistro(b,p)
      else if(type==='stools')tallTable(b)
      else if(type==='fence')windscreen(b)
      else bench(b,type==='block')
    })
  }
}
