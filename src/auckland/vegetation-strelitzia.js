// Strelitzia reginae. The Royal New Zealand Institute of Horticulture
// describes winter and spring flowering. Form and colour references
// https://www.rnzih.org.nz/pages/Strelitzia-reginae.htm
// https://pza.sanbi.org/strelitzia-reginae
// https://plantdatabase.kpu.ca/Plant/stre
import {jitterSeed} from './world.js'
import {up,polar,tint,move,between,cross,blade,limb} from './vegetation-geometry.js'
import {habit,seasonalPart} from './vegetation-garden-calendar.js'

const side=a=>polar(a+Math.PI*.5,1)
const young=tint(0x71804c),wax=tint(0x45654d),shade=tint(0x355642)

function stalk(g,base,joint,tip,r,c,level){
  const from=g.uv.length
  if(!level)limb(g,[base,joint,tip],[r*1.93,r,r*.768],5,c)
  else{
    // Retain the curved profile and the exact point of attachment.
    const axis=move(tip,base,-1).normalize(),edge=cross(axis,up)
    const normal=cross(edge,axis)
    const a=g.vertex(move(base,edge,-1.63*r),normal,c,-1,0,.41)
    g.vertex(move(base,edge,r*1.63),normal,c,-1,0,.52)
    if(level===1){
      const p=g.vertex(move(joint,edge,-1.32*r),normal,c,-1,.5,.7)
      g.vertex(move(joint,edge,r*1.32),normal,c,-1,.5,.81)
      g.quad(a,p)
    }
    const end=g.vertex(move(tip,edge,-1.13*r),normal,c,-1,1,.747)
    g.vertex(move(tip,edge,1.13*r),normal,c,-1,1,.972)
    g.quad(end-2,end)
  }
  g.uv.fill(-1,from)
}

// Each long leaf undulates independently on either side of the raised
// midrib. Older blades fold along the lower veins and split at the edge.
function paddle(g,origin,a,dir,sag,w,twist,c,aged,level){
  const along=side(a),steps=[10,5,3][level]
  if(level===2){
    blade(g,origin,dir,along,w*1.78,sag,c,steps,0,twist)
    return
  }
  let previous,rib
  for(let i=0;i<=steps;i++){
    const t=i/steps
    const spine=move(origin,dir,t).addScaledVector(sag,t*t)
    const axis=move(dir,sag,2*t).normalize()
    const across=move(along,axis,-axis.dot(along)).normalize().applyAxisAngle(axis,twist*(t+.19))
    const normal=cross(across,axis)
    const half=w*(level?.726:.5)*Math.pow(Math.sin(Math.PI*t),.492)*(.882+.216*t)
    const first=g.p.length/3
    const light=.631+.366*t
    if(!i||i===steps)g.vertex(spine,normal,c,.5,t,light)
    else for(const sign of [-1,0,1]){
      const crease=twist*Math.sin(24.2*t+sign*1.73+a)
      const notch=aged&&i===7&&sign===1?.463:aged&&i===4&&sign===-1?.713:1
      const width=half*sign*(1.+.069*crease)*notch
      const pt=move(spine,across,width).addScaledVector(normal,-Math.abs(width)*(.244+.163*crease))
      if(sign)pt.addScaledVector(axis,half*.227*(t-.415))
      const n=move(normal,across,sign*(.527+.241*crease)).normalize()
      g.vertex(pt,n,c,.5+.5*sign,t,light*(sign?1+.068*sign:1.152))
    }
    if(i)for(let j=0;j<2;j++){
      if(i===1)g.i.push(previous,first+j+1,first+j)
      else if(i===steps)g.i.push(previous+j,previous+j+1,first)
      else g.quad(previous+j,first+j)
    }
    if(!level&&i>0&&i<9){
      // Carry a narrow, tapering rib down the central crease.
      const tip=move(spine,normal,.008)
      const width=.017*(1-t*.873)
      const next=g.vertex(move(tip,across,-width),normal,young,-1,0,.924)
      g.vertex(move(tip,across,width),normal,young,-1,1,1.096)
      if(rib!==undefined)g.quad(rib,next)
      rib=next
    }
    previous=first
  }
}

function flower(g,a,height,spread,level){
  const from=g.uv.length
  const base=polar(a,.137,-.339)
  const middle=polar(a,spread*.517,height*.614)
  const head=polar(a,spread,height)
  const sideA=side(a)
  stalk(g,base,middle,head,.061,tint(0x667438),level)
  // A single boat-shaped green bract carries the red margins, three
  // orange sepals and the tapering indigo nectary.
  const hinge=polar(a,1.243,.204)
  const spathe=move(head,hinge,.326).addScaledVector(up,-.056)
  blade(g,move(head,hinge,-.127),move(hinge,up,-.166),up,.48,polar(a,0,.25),
    tint(0x777639),level?3:6,level?.159:.417)
  if(!level)blade(g,head,hinge,up,.137,polar(a,0,.141),tint(0x9b3933),5,.079)
  for(let j=-1;j<=1;j++){
    const axis=polar(a,.161+.431*j,1.102-.13*j*j).addScaledVector(sideA,-.209*j)
    blade(g,spathe,axis,sideA,level?.357:.236,polar(a,.13*j,.086),
      tint(j===1?0xf57814:j===-1?0xed5d12:0xff9224),level?3:5,level?0:.419,.481*j)
  }
  blade(g,spathe,polar(a,.853,.257),up,.182,polar(a,.043,.169),
    tint(0x45418f),level?3:5,.197)
  seasonalPart(g,from,habit.crane,base)
}

export function strelitzia(g,level){
  const fan=2.39996323
  for(let i=0;i<4;i++){
    const angle=fan*i+.39
    const foot=polar(angle,.672,-.438)
    for(let j=0;j<7;j++){
      if(level===1&&j%3===1||level===2&&j!==0&&j!==3&&j!==6)continue
      const rnd=jitterSeed(9181+i*173+j*373)
      const age=j/6
      const a=angle+(j%2?Math.PI:0)+rnd(-.536,.536)
      const base=move(foot,side(a),rnd(-.191,.191))
      const spread=.317+age*.941
      const height=5.454-age*2.192+rnd(-.489,.532)
      const tip=move(foot,polar(a,spread,height+.438))
      const joint=between(base,tip,.62).addScaledVector(up,.237)
      stalk(g,base,joint,tip,rnd(.041,.067),j<2?young:shade,level)
      const rise=rnd(3.942,4.538)-age*2.184
      const dir=polar(a,.548+age*1.329,rise)
      const fall=polar(a+.451,.132,-.384-1.958*age*age)
      const colour=j<=1?young:j>=5?shade:wax
      const bladeColour=colour.clone().multiplyScalar(rnd(.637,1.141))
      paddle(g,tip,a,dir,fall,rnd(.767,1.186),rnd(-.861,.784),bladeColour,j>=4,level)
    }
  }
  flower(g,.263,9.138,.736,level)
  flower(g,2.64,8.57,1.172,level)
  flower(g,4.821,7.397,1.413,level)
}
