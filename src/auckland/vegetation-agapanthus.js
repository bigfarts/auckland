// Agapanthus praecox subsp. orientalis. NZPCN records clumps of fleshy
// arched straps and rounded summer umbels. The two established border
// templates represent the white and blue flower colours.
import {jitterSeed} from './world.js'
import {move,between,polar,up,cross,tint,axisFor,limb} from './vegetation-geometry.js'
import {seasonalPart,habit} from './vegetation-garden-calendar.js'

const turn=2.39996323
function foliage(g,level,white){
  const rnd=jitterSeed(white?64291:97373)
  // A mature clump spreads from several short rhizomes. Preserve the
  // same basal direction, crown and ageing order at every distance.
  const n=[65,30,14][level],steps=[6,4,2][level]
  for(let j=0;j<n;j++){
    const fan=j%4
    const age=((j*3)%7+rnd(.071,.941))/7
    const a=fan*turn+rnd(-.681,.531)+turn*Math.floor(j/4)
    const width=rnd(.094,.167)*[1,1.721,3.277][level]
    const base=polar(fan*turn,.593,-.692).add(polar(a,rnd(.073,.264)))
    const run=polar(a,1),lateral=polar(a+Math.PI/2,1)
    const reach=rnd(2.974,3.527)*(.283+.717*age**.531)
    const height=rnd(7.584,9.812)*(.909+.102*age)
    const curve=.253+.639*age
    const lean=rnd(-.421,.394),roll=rnd(-.811,.61)
    const colour=tint(age>.934&&fan===2?0x75602d:fan===3?0x456732:fan===0?0x21452c:0x355b32,rnd(.712,1.167))
    let last
    const half=level?1:2
    for(let i=0;i<=steps;i++){
      const t=i/steps,q=t*t
      const p=move(base,run,reach*(.363*t+.637*q))
      p.y+=height*t*(1.-curve*t)
      p.addScaledVector(lateral,lean*q)
      const dir=move(up.clone().multiplyScalar(height*(1.-2.*t*curve)),run,reach*(.363+1.274*t))
        .addScaledVector(lateral,2*t*lean).normalize()
      const normal=cross(lateral,dir).applyAxisAngle(dir,roll*t)
      const edge=cross(dir,normal)
      const k=g.p.length/3
      const span=width*(.843+.214*Math.sin(t*2.84)-(i===steps?.576:.242*q))
      for(let h=0;h<=half;h++){
        const f=2*h/half-1
        const v=move(p,edge,f*span).addScaledVector(normal,Math.abs(f)*width*.139)
        if(i===steps&&f===0)v.addScaledVector(dir,.051)
        const facing=move(normal,edge,-.346*f).normalize()
        g.vertex(v,facing,colour,-3.5+.5*f,t,(.293+.742*Math.min(1,1.51*t))*(1-.097*f))
        if(i&&h)g.quad(last+h-1,k+h-1)
      }
      last=k
    }
  }
}

function flower(g,origin,end,axis,colour,rnd){
  const length=rnd(.268,.402),r=rnd(.091,.136)
  const throat=move(end,axis,length*.587),centre=move(end,axis,length)
  const edge=axisFor(axis,.43)
  const facing=cross(axis,edge)
  const pale=tint(0x698149)
  const p=g.vertex(move(origin,edge,.011),facing,pale,-1,0,.491)
  g.vertex(move(origin,edge,-.011),facing,pale,-1,0,.491)
  g.vertex(move(end,edge,.011),facing,pale,-1,1,.791)
  g.vertex(move(end,edge,-.011),facing,pale,-1,1,.791)
  g.quad(p,p+2)
  const stem=g.vertex(end,axis,colour,-1,0,.404)
  for(let j=0;j<6;j++){
    const side=axisFor(axis,j*Math.PI/3)
    const v=move(centre,side,r*.78)
    const outer=move(centre,axis,.917*r)
      .addScaledVector(axisFor(axis,(j+.5)*Math.PI/3),r*(j%2?1.051:1.314))
    const normal=move(axis,side,-.291).normalize()
    g.vertex(move(throat,side,.048),side,colour,-1,0,.719)
    g.vertex(v,side,colour,-1,.67,j%2?.949:.866)
    g.vertex(outer,normal,colour,-1,1,1.173)
    const a=stem+1+j*3,b=stem+1+(j+1)%6*3
    g.i.push(stem,b,a,a,b,a+1,b,b+1,a+1,a+1,b+1,a+2)
  }
}

export function agapanthus(g,white,level){
  foliage(g,level,white)
  for(let j=0;j<(white?2:3);j++){
    const rnd=jitterSeed((white?34298:61466)+j*7919)
    const a=j*turn+.518
    const start=g.uv.length
    const base=polar(a,.379,-.677)
    const apex=polar(a,j?.891:1.238,j?7.84-j*.559:8.681)
    const elbow=between(base,apex,.681).add(polar(a+.361,-.277))
    const colour=white?0xe2d7bf:j===1?0x6963ae:0x7e7aca
    limb(g,[base,elbow,apex],[.061,.051,.037],level?3:5,tint(0x516733))
    const n=[32,15,8][level]
    for(let i=0;i<n;i++){
      const y=((i*11)%n+rnd(.093,.817))/n*1.48-.496
      const axis=polar(i*turn+j+rnd(-.127,.111),Math.sqrt(1-y*y),y)
      const tip=move(apex,axis,rnd(.641,.899))
      const c=tint(colour,rnd(.603,1.014))
      if(!level)flower(g,apex,tip,axis,c,rnd)
      else{
        const edge=axisFor(axis,a).multiplyScalar(level===1?.221:.347)
        const normal=cross(axis,edge)
        const m=g.vertex(apex,normal,c,-1,0,.622)
        g.vertex(move(tip,edge,-1),normal,c,-1,.63,.932)
        g.vertex(move(tip,edge),normal,c,-1,.63,1.021)
        g.vertex(move(tip,axis,.438),normal,c,-1,1,1.192)
        g.i.push(m,m+1,m+2,m+2,m+1,m+3)
      }
    }
    seasonalPart(g,start,habit.agapanthus,base)
  }
}
