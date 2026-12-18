// Wintergarden pool. The survey rises by about half a metre from
// the waterline to the upper court. The three courses of stone steps
// meet that grade just above the pavers, including at the rounded ends.
import {shade} from '../mesh.js'
import {jitterSeed} from './world.js'
import {winter} from './vegetation-courts.js'
import {turn} from './vegetation-turned.js'

const tau=Math.PI*2
function ring(b,points,start,end,low,high,col,id='paint'){
  for(let i=0;i<points.length;i++){
    const p=points[i],q=points[(i+1)%points.length]
    const a=[p[0]*start,low,p[1]*start],c=[q[0]*start,low,q[1]*start]
    const d=[q[0]*end,high,q[1]*end],e=[p[0]*end,high,p[1]*end]
    b.face(id,col,a,c,d,e)
  }
}

function coping(b,pond){
  const {x,z,angle}=winter,c=Math.cos(angle),s=Math.sin(angle)
  const flat=pond.p,points=[]
  for(let i=0;i<flat.length-2;i+=2){
    const u=flat[i]-x,v=flat[i+1]-z
    points.push([u*c+v*s,v*c-u*s])
  }
  ring(b,points,.996,.996,-.087,.083,0x393f3a)
  ring(b,points,.996,1.006,.083,.093,0x89867a)
  ring(b,points,1.006,1.036,.093,.093,0x6b6964)
  ring(b,points,1.036,1.037,.093,.071,0x64635c)
  // Expand the long sides to a paving-width apron, retaining a
  // rounded kerb where they meet the two mosaic fountain dishes.
  for(let i=0;i<points.length;i++){
    const p=points[i],q=points[(i+1)%points.length]
    function expand([u,v]){
      const d=Math.hypot(u*.52,v)
      return [u*(1.037+1.27/d),.071,v*(1.037+1.27/d)]
    }
    const a=[p[0]*1.037,.071,p[1]*1.037],c=[q[0]*1.037,.071,q[1]*1.037]
    b.face('path',0x99968d,a,c,expand(q),expand(p))
  }
  b.hit(-.218,-.13,17.83,5.477)
  for(const sign of [-1,1]){
    b.hit(sign*9.656,-.125,2.29,3.28)
    b.hit(sign*10.837,-.125,.55,1.21)
  }
}

// The stepped recesses in the plan turn around the pairs of plinths.
function stairPlan(distance){
  const w=11.38+distance,d=4.545+distance
  const q=[[0,-d],[w-.836,-d],[w-.456,-d+.539],[w+.438,-d+.539],
    [w+.438,-d+1.194],[w+1.268,-d+1.194],[w+1.268,-d+1.627],
    [w+1.685,-d+2.221],[w+2.256,-d+2.221],[w+2.256,0]]
  for(let i=8;i>=0;i--)q.push([q[i][0],-q[i][1]])
  for(let i=17;i>0;i--)q.push([-q[i][0],q[i][1]])
  return q
}

function steps(b){
  let floor=.061
  for(const [out,y] of [[0,.225],[.741,.384],[1.481,.551]]){
    const points=stairPlan(out),edge=stairPlan(out+.042),rear=stairPlan(out+.758)
    ring(b,points,1,1,floor-.263,y-.038,0x4d4c4a,'plaster')
    ring(b,points,1,1,y-.038,y,0xc2beb3)
    for(let j=0;j<points.length;j++){
      const k=(j+1)%points.length
      const at=([u,v])=>[u,y,v]
      b.face('paint',0xcccbc4,at(points[j]),at(points[k]),at(edge[k]),at(edge[j]))
      b.face('path',0x99968d,at(edge[j]),at(edge[k]),at(rear[k]),at(rear[j]))
    }
    floor=y
  }
  const end=stairPlan(2.237)
  ring(b,end,1,1,.55,.112,0x84827c,'plaster')
}

function bowl(b,x,jet){
  b.at(x,0,-.121,0,()=>{
    // The mosaic floor is refracted in the water material.
    turn(b,'rock',0x918a75,[[.012,1.154],[.049,1.162],[.066,1.146],[.067,1.094],[.041,1.086],[-.021,1.086]],82)
    turn(b,'metal',0x85673d,[[-.017,.113],[.046,.172],[.071,.165],[.082,.115],
      [.112,.108],[.136,.071],[.211,.063],[.241,.084],[.261,.081],
      [.289,.124,.9,.063],[.348,.166,1,.062],[.365,.17],[.382,.257],
      [.411,.264],[.419,.253],[.419,.218],[.398,.211]],63,13)
    b.disc(0,.405,0,.232,0x4b6357,'paint',31)
    turn(b,'metal',0x564633,[[.398,.042],[.468,.036],[.486,.021],[.522,.019]],17)
    for(let j=0;j<6;j++){
      const a=j*tau/6
      jet([0,.517,0],[.156*Math.cos(a),.413,.156*Math.sin(a)],.483+j*.006,.0061)
      jet([.254*Math.cos(a),.414,.254*Math.sin(a)],[.326*Math.cos(a),.045,.326*Math.sin(a)],.291,.0057)
    }
  })
}

function leaf(b,x,y,z,r,phase,col){
  const n=b.level?9:19
  let previous
  const centre=[x,y,z]
  for(let j=0;j<=n;j++){
    const a=phase-5.921*j/n
    const tip=r*(.971+.051*Math.sin(2*a)+.059*Math.sin(9*a))
    const h=.011+.009*Math.cos(a*3+phase)+.005*Math.sin(a*7)
    const q=[x+Math.cos(a)*tip,y+h,z+Math.sin(a)*tip]
    if(j)b.face('paint',shade(col,.946+.066*Math.cos(a*6)),centre,previous,q)
    previous=q
  }
}

function lilies(b){
  const rnd=jitterSeed(67123)
  for(let j=0;j<15;j++){
    const u=-6.454+j*.922+rnd(-.184,.166)
    const v=rnd(-1.246,1.024)
    const n=j===7?31:j%3?11:7
    for(let i=0;i<n;i++){
      const a=i*2.399963,s=.156*Math.sqrt(i)
      const x=u+Math.cos(a)*s,z=v+Math.sin(a)*s
      const r=rnd(.063,.172)
      const y=.009+.021*(1-s)+rnd(-.007,.006)
      const col=shade(i%3?0x2c431d:0x405430,rnd(.62,1.169))
      leaf(b,x,y,z,r,rnd(0,tau),col)
      if(!b.level&&j===7&&i<24){
        const dx=rnd(-.37,.46),dz=rnd(-.281,.294)
        const h=rnd(.169,.612)
        b.pipe([x,0,z],[x+dx,h,z+dz],.0042,0x4f692d,'paint',.0027,5,false)
        leaf(b,x+dx,h,z+dz,r*1.17,a,shade(col,1.38))
      }
    }
  }
}

function planter(b,u,v,flowers){
  b.at(u,.528,v,0,()=>{
    b.box(0,-.157,0,1.281,.501,1.281,0x949181,'plaster',.841)
    b.box(0,.096,0,1.342,.093,1.342,0xe1d8be,'plaster')
    turn(b,'plaster',0xf0e6d1,[[.139,.594],[.166,.627],[.223,.622],[.252,.563],
      [.337,.495],[.446,.564],[.491,.63],[.523,.652],[.578,.633],
      [.593,.59],[.593,.529],[.567,.522]],52)
    b.disc(0,.561,0,.541,0x453b2e,'bark',34)
    b.hit(0,0,1.328,1.328)
    const origin=b.worldPoint(0,.561,0)
    flowers(origin)
  })
}

export function winterPool(b,pond,jet,flowers){
  coping(b,pond)
  steps(b)
  if(b.level===2)return
  for(const side of [-1,1]){
    bowl(b,side*8.711,jet)
    for(const k of [-1,1])planter(b,k*6.913,side*5.778,flowers)
  }
  lilies(b)
}
