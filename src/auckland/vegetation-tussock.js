// Roadside tussocks. Narrow leaves curve away from a crown, older leaves
// folding down toward the ground. Toetoe has a long pendant flower head
// above the blades (NZPCN, Austroderia fulvida). Coarsen exposed edges
// at distance while keeping the same leaf tips and flowering stems.
import {jitterSeed} from './world.js'
import {habit,seasonalPart} from './vegetation-garden-calendar.js'
import {vec,up,cross,move,polar,tint,axisFor,limb} from './vegetation-geometry.js'

const turn=2.39996323
const forms={
  fescue:{seed:231772,n:[92,26,12],width:.089,spread:4.277,scale:1.039,
    shades:[0x485d23,0x536425,0x678234,0x857639,0x67803c],dry:0x896947},
  sedge:{seed:5291,n:[128,36,14],width:.082,spread:4.413,scale:1.036,
    shades:[0x47592d,0x595e28,0x676f27,0x748435,0x757a31],dry:0x895f37},
  toetoe:{seed:128444,n:[118,34,13],width:.083,spread:4.226,scale:.786,
    shades:[0x39452d,0x4d6437,0x496138,0x666552,0x596734],dry:0x986e43}
}

function lamina(g,o,azimuth,rise,radius,w,twist,roll,age,c,n){
  const outward=polar(azimuth,1),lateral=polar(azimuth+Math.PI/2,1)
  const bend=.027+.978*age**1.76
  let last
  for(let j=0;j<=n;j++){
    const t=j/n,t2=t*t
    const lean=radius*(.184+1.629*t-.813*t2)*t
    const h=rise*t*(1-bend*t2)
    const p=move(o,outward,lean).addScaledVector(lateral,twist*t2)
    p.y+=h
    const tangent=move(up.clone().multiplyScalar(rise*(1-3*bend*t2)),outward,
      radius*(.184+3.258*t-2.439*t2)).addScaledVector(lateral,2*twist*t).normalize()
    const face=cross(lateral,tangent).applyAxisAngle(tangent,roll*t2)
    const edge=cross(tangent,face)
    if(j===n){
      const tip=g.vertex(p,face,c,-3.5,1,.869)
      g.i.push(last,last+1,tip)
      break
    }
    const span=w*(1-.477*t2-.326*t2*t2)
    const shade=.317+.683*Math.min(1,t*1.557)
    const k=g.vertex(move(p,edge,-span),move(face,edge,.581).normalize(),c,-4,t,shade*.906)
    g.vertex(move(p,edge,span),move(face,edge,-.581).normalize(),c,-3,t,shade*1.049)
    if(j)g.quad(last,k)
    last=k
  }
}

function plume(g,level,j){
  // Individual seed branches hang down from alternating points. Their
  // fine awns and rachis outline are lighter than the exposed culm.
  const rnd=jitterSeed(24462+j*1943)
  const a=j*turn+.382,wind=.847+.287*Math.sin(a)
  const foot=polar(a,.426,-.645)
  const from=g.uv.length
  const neck=polar(a,j?.798+.213*j:.396,j?rnd(7.773,8.714):8.998)
  const mid=foot.clone().lerp(neck,.581).add(polar(a,-.394))
  const reach=polar(wind,rnd(1.976,2.441))
  const curl=polar(wind+Math.PI/2,rnd(-.407,.641))
  const at=t=>move(neck,reach,t*(.479+.521*t)).addScaledVector(curl,t*t)
    .addScaledVector(up,(3.81-3.139*t)*t)
  const stem=tint(0x92794f,rnd(.71,1.034))
  const amber=tint(0xb39e77,rnd(.694,.98))
  if(level===2){
    const n=cross(polar(a+1.57,1),neck.clone().sub(foot))
    const k=g.vertex(foot,n,stem,-1,0,.471)
    g.vertex(move(neck,polar(a+1.57,.09)),n,amber,-1,.8)
    g.vertex(move(neck,polar(a+1.57,-.09)),n,amber,-1,.8)
    g.i.push(k,k+1,k+2)
  }else limb(g,[foot,mid,neck],[.037,.027,.019],3,stem)
  const points=Array.from({length:7},(_,i)=>at(i/6))
  if(level===0)limb(g,points,[.024,.023,.021,.018,.015,.013,.009],3,amber)
  const n=[25,11,5][level]
  for(let i=0;i<n;i++){
    const t=(i+.264)/n
    const p=at(t),tangent=at(t+.033).sub(p).normalize()
    const u=axisFor(tangent,turn*i)
    const depth=rnd(.187,.487)*(1-.55*t)
    const v=tangent.clone().multiplyScalar(rnd(.287,.728)).addScaledVector(u,depth)
    v.y-=rnd(.121,.353)
    const edge=cross(v,u)
    const w=rnd(.046,.084)*[1,2.026,3.84][level]
    const tip=move(p,v),joint=move(p,v,.548)
    joint.y+=.058
    const c=tint(i%4?0xc3ae88:0xe0d1ad,rnd(.712,1.077))
    const normal=cross(v,edge)
    const k=g.vertex(p,normal,amber,-1,0,.643)
    g.vertex(move(joint,edge,-w),normal,c,-1,.51,.917)
    g.vertex(move(joint,edge,w),normal,c,-1,.51,1.08)
    g.vertex(tip,normal,c,-1,1,.961)
    g.i.push(k,k+1,k+2,k+2,k+1,k+3)
    if(level)continue
    for(let l=0;l<5;l++){
      const axis=axisFor(tangent,l*turn+i)
      const foot=p.clone().lerp(tip,.142+.144*l)
      foot.y+=.039
      const length=.167+.149*Math.sin(l*2+.451*i)**2
      const end=move(foot,tangent,length).addScaledVector(axis,.113)
      end.y-=.078
      const n=cross(edge,end.clone().sub(foot))
      const r=g.vertex(move(foot,edge,-.021),n,c,-1,0,.833)
      g.vertex(move(foot,edge,.021),n,c,-1,0,.978)
      g.vertex(end,n,c,-1,1,1.148)
      g.i.push(r,r+1,r+2)
    }
  }
  seasonalPart(g,from,habit.plume,foot)
}

export function tussock(g,form,level){
  const profile=forms[form],rnd=jitterSeed(profile.seed)
  const n=profile.n[level],flower=form==='toetoe'
  const steps=form==='fescue'?[4,3,2][level]:[5,3,2][level]
  for(let i=0;i<n;i++){
    const a=turn*i+rnd(-.242,.238)
    const age=((i*3)%8+rnd(.037,.96))/8
    const o=polar(a,age*.593+rnd(.187,.388),-.797)
    const sweep=rnd(-.36,.313)
    const radius=(profile.spread-(.3+age*.569))*Math.sqrt(age)*rnd(.892,1.043)
    const rise=rnd(9.247,11.016)*(1-.173*age)*profile.scale
    const width=profile.width*rnd(.369,.721)*[1,2.652,5.48][level]
    const twist=rnd(-.571,.582),roll=rnd(-1.424,1.561)
    const old=age>.81&&rnd()<.579
    const colour=tint(old?profile.dry:profile.shades[i%5],rnd(.592,1.082)*(1.032-.149*age))
    lamina(g,o,a+sweep,rise,radius,width,twist,roll,age,colour,steps)
  }
  if(flower)for(let j=0;j<[6,5,3][level];j++)plume(g,level,j)
}
