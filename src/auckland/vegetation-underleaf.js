// Small-tree and rosette forms used in the native understorey. Work in
// the same unit crown as the larger trees. Preserve each branch skeleton
// at walking and middle distances so a clump keeps its individual shape.
import {jitterSeed} from './world.js'
import {between,move,polar,vec,up,cross,tint,limb,blade,axisFor} from './vegetation-geometry.js'

const turn=2.39996323
const side=a=>polar(a+Math.PI*.5,1)

// Open, arching stems with paired leathery leaves. Keep the older foliage
// below the paler tips. Adjacent pairs emerge in perpendicular planes.
export function karamu(g,level){
  const random=jitterSeed(69714),detail=jitterSeed(1687)
  const wood=tint(0x61523e)
  const base=vec(0,-1.474,0),trunk=vec(.226,3.716,.171)
  limb(g,[base,trunk],[.181,.054],level?3:7,wood)
  for(let i=0;i<9;i++){
    const a=i*turn+random(-.196,.263),f=i/8
    const fork=between(base,trunk,.372+.563*f)
    const reach=(2.883-2.461*f*f)*random(.856,1.07)
    const top=polar(a,reach,random(4.073,5.213)+3.717*f)
    const knee=move(between(fork,top,.486),polar(a+.73,.546),random(.674,1.117))
    const bend=between(knee,top,.513).add(polar(a+1.381,random(-.38,.493),-.066))
    if(level<2)limb(g,[fork,knee,bend,top],[.069,.046,.028,.016],level?3:5,wood,{steps:level?1:2})
    else if(i%2===0)limb(g,[fork,top],[.087,.02],3,wood)
    for(let j=0;j<5;j++){
      const q=j*.5,d=a+turn*j+.478
      const root=q<=1?between(knee,bend,q):between(bend,top,q-1)
      const tip=move(root,polar(d,random(.281,.618),random(.681,1.39)))
      const light=(.531+.048*tip.y)*random(.881,1.146)
      if(level===1&&j===1||level===2&&(j===1||j===3))continue
      if(level<2)limb(g,[root,tip],[.021,.008],3,wood)
      const axis=tip.clone().sub(root).normalize()
      const n=[5,3,1][level]
      for(let k=0;k<n;k++){
        const t=.123+.875*(k+1)/n
        const p=between(root,tip,t)
        const fresh=t>.811
        const radial=axisFor(axis,d+k*Math.PI*.5+detail(-.241,.216))
        for(const sign of [-1,1]){
          const elevation=detail(.092,.673)+(fresh?.463:0)
          const dir=move(radial.clone().multiplyScalar(sign),axis,elevation).normalize()
          const edge=axisFor(dir,detail(-.624,.638))
          const len=detail(.338,.624)*[1,1.496,2.461][level]
          const colour=tint(fresh?0x728a3f:0x476635,light*detail(.679,1.427))
          blade(g,p,dir.multiplyScalar(len),edge,len*detail(.367,.536),
            vec(0,-.236*len,0),colour,level?2:5,level?0:.272,sign*.336)
        }
      }
    }
  }
}

// Juvenile horoeka. The long, narrow leaves hang from a bare shaft.
// Each serrated margin follows the bowed midrib but twists independently
// from the one opposite it. The stripe narrows towards the tip.
export function horoeka(g,level){
  const random=jitterSeed(4183)
  const stem=[vec(0,-1.287,0),vec(.06,3.639,.086),vec(-.158,7.69,.144),vec(.18,10.11,0)]
  limb(g,stem,[.156,.108,.083,.026],level?4:8,tint(0x625640))
  const columns=[[1,.168,.061,0],[1,0],[1]][level]
  const sides=[6,2,1][level],steps=[19,5,3][level]
  for(let i=0;i<28;i++){
    const f=i/27,a=i*turn+random(-.182,.193)
    const p=f<.43?between(stem[1],stem[2],.418+.582*f/.43):
      between(stem[2],stem[3],(f-.43)/.57)
    const l=random(.869,1.116)*(1-.43*f**6)
    const r=l*(3.063+.684*Math.sin(f*3.14)-1.791*f**5)
    const axis=polar(a,r,(-2.421+3.538*f)*l)
    const bend=side(a).multiplyScalar(random(-.347,.62)).addScaledVector(up,(-2.211+1.73*f)*l)
    const colour=tint(i===0||i===3?0x805c39:f<.351?0x463827:0x394c2e,random(.828,1.143))
    const stripe=tint(0xb29952,random(.701,1.061))
    const twist=random(-1.147,.928)
    const width=random(.231,.328)*[1,1.146,1.553][level]
    if(level===1&&i%3===0||level===2&&i%3!==0)continue
    let previous
    for(let j=0;j<=steps;j++){
      const t=j/steps
      const mid=move(p,axis,t).addScaledVector(bend,t*t)
      const tangent=move(axis,bend,2*t).normalize()
      const edge=side(a).applyAxisAngle(tangent,twist*t)
      const normal=cross(edge,tangent)
      const w=width*(.21+.79*Math.sin(Math.PI*Math.pow(t,.861))**.413)*(1-.318*t)
      const first=g.p.length/3
      for(let k=0;k<=sides;k++){
        const u=2*k/sides-1,margin=Math.abs(u)===1
        const shift=columns[Math.min(k,sides-k)]*Math.sign(u)
        const tooth=margin&&!level&&j%2===1&&j!==steps
        const q=move(mid,edge,w*shift*(tooth?.653:.427))
          .addScaledVector(normal,-.114*w*Math.abs(shift))
        if(tooth)q.addScaledVector(tangent,-.096)
        g.vertex(q,move(normal,edge,shift*.386).normalize(),level||Math.abs(shift)>.063?colour:stripe,
          .5+shift*.5,t,.678+.371*t)
      }
      if(j)for(let k=0;k<sides;k++)g.quad(previous+k,first+k)
      previous=first
    }
  }
}

// On lava these grow straight from crevices in the rock. In the canopy
// a short basal tuft and older dry leaves wrap the supporting tree fork.
export function astelia(g,level,perched,strap){
  const random=jitterSeed(perched?2408:62736)
  const n=perched?48:43
  if(perched)limb(g,[vec(0,-.816,0),vec(0,.228,0),vec(.162,1.136,.118)],
    [.275,.594,.271],level?5:11,tint(0x504533))
  for(let i=0;i<n;i++){
    const f=i/(n-1),a=i*turn+random(-.276,.228)
    const dry=perched?f<.22:f<.055
    const open=perched?(f-.22)/.78:f
    const y=perched?.111:-1.191
    const base=polar(a,random(.026,.431),y+f*.533)
    const rise=(perched?12.19:13.89)+random(-1.147,1.09)
    const reach=random(3.154,4.063)*(1-.849*open**3)
    const drop=(perched?12.621:12.919)-10.369*open
    const dir=dry?polar(a,reach*.417,perched?-1.163:4.173):polar(a,reach,rise)
    const fall=side(a).multiplyScalar(random(-.823,.779)).addScaledVector(up,dry?-3.207:-drop)
    const twist=random(-1.112,1.627),width=random(.184,.381)*[1,1.684,2.137][level]
    const colour=tint(dry?0x785738:i%6===0?0x849468:perched?0x647842:0x59734a,
      (.541+f*.562)*random(.736,1.323))
    if(level===1&&i%2||level===2&&i%4)continue
    strap(g,base,dir,fall,side(a),width,colour,[9,3,2][level],twist)
  }
}
