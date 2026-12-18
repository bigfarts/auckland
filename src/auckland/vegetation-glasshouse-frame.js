// Brick piers, glazed fronts and the steel barrel trusses of the Domain
// glasshouses. Work in the local centre of each 31 m hall. Both portals
// face +z, giving continuous sight lines to the pool and the other door.
import {V} from '../mesh.js'
import {hall} from './vegetation-glasshouse-plan.js'

export const red=0xc5b1a5,stone=0xd7cebc
const sash=0xd5dadd,iron=0x3c4144,tin=0x8e9b9f,bronze=0x5c433c
const {radius:d,eave:e,rise:h,half:w}=hall
const pitch=2*(w-.361)/5
const panes=0xc3d4d4

function pilaster(b,x,z,capital=true){
  b.box(x,.044,z,.867,.742,.874,0xaba696,'plaster',.443)
  b.box(x,.452,z,.914,.104,.932,stone,'plaster')
  b.box(x,2.619,z,.737,4.263,.749,red,'brick',.749)
  b.box(x,4.683,z,.842,.217,.833,stone,'plaster')
  b.box(x,4.872,z,.941,.167,.932,0xa29682,'plaster')
  b.box(x,5.079,z,1.023,.236,1.034,stone,'plaster')
  if(!b.level&&capital){
    b.box(x,.513,z,.84,.046,.836,0x9d9584,'plaster')
    for(const s of [-1,1]){
      const u=x+s*.247
      b.pipe([u,4.971,z-.523],[u,4.971,z+.523],.208,stone,'plaster',.208,12)
      b.pipe([u,4.971,z-.558],[u,4.971,z+.558],.142,0xa39987,'plaster',.142,12)
      b.pipe([u,4.971,z-.574],[u,4.971,z+.574],.093,stone,'plaster',.093,12)
    }
  }
}

// One sheet for each run. Keep individual glazing bars in relief in the
// first two levels, including the small transom lights above each pane.
function pane(b,l,r,a,c,n,rows=2,z=0){
  b.face('winterGlass',panes,[l,a,z],[r,a,z],[r,c,z],[l,c,z],[0,0,n,0,n,rows,0,rows])
  if(b.level>1)return
  const dx=(r-l)/n
  for(let i=0;i<=n;i++){
    const big=i===0||i===n||i%5===0
    if(b.level===1&&!big&&i%2)continue
    b.box(l+dx*i,(a+c)*.5,z,big?.071:.037,c-a,big?.094:.065,sash,'paint',.767)
  }
}
function facade(b,l,r,entrance){
  const transom=3.613
  const glass=(x,y,n)=>{
    b.box((x+y)*.5,.156,0,y-x,.819,.431,red,'brick',.427)
    b.box((x+y)*.5,.582,0,y-x,.099,.515,stone,'plaster')
    pane(b,x,y,.61,transom,n,2)
    for(const s of [-1,1])b.box((x+y)*.5,.72,s*.074,y-x,.076,.059,sash)
  }
  if(entrance){
    const u=1.096
    glass(l,-u,3)
    glass(u,r,3)
    pane(b,-u,u,2.473,transom,4,1)
    for(const sign of [-1,1]){
      b.box(sign*(u-.043),1.222,0,.119,2.504,.177,sash)
      b.hit(sign*(u+(r-u)*.5),0,r-u,.457)
    }
    b.box(0,2.424,0,2.216,.092,.211,stone)
  }else{
    glass(l,r,Math.round((r-l)/.543))
    b.hit((l+r)*.5,0,r-l,.467)
  }
  pane(b,l,r,transom,4.454,Math.round((r-l)/.571),1)
  b.box((l+r)*.5,transom,0,r-l,.118,.154,sash)
  b.box((l+r)*.5,4.767,0,r-l,.633,.368,0xe5e0d4,'plaster')
  b.box((l+r)*.5,e-.057,0,r-l,.157,.506,tin,'metal')
  if(!b.level)b.box((l+r)*.5,4.46,0,r-l,.088,.427,stone)
}

function entrance(b){
  const front=d+2.286
  for(const s of [-1,1]){
    const x=s*pitch*.5
    pilaster(b,x,front)
    b.hit(x,front,.815,.815)
    b.at(x,0,(front+d)*.5,s*Math.PI*.5,()=>facade(b,-1.167,1.167,false))
    const u=x-s*.263,v=s*1.091
    b.at((u+v)*.5,0,front,0,()=>{
      const a=Math.abs(u-v)*.5
      pane(b,-a,a,.033,4.517,3,4)
      b.box(0,.053,0,2*a,.21,.213,stone)
      b.hit(0,0,a*2,.229)
    })
    b.box(v,1.226,front,.123,2.513,.157,sash)
    b.box((u+v)*.5,2.47,front,Math.abs(u-v),.091,.091,sash)
    // Open leaves sit against the fixed glazing either side of the door.
    if(!b.level){
      b.box(v+s*.078,1.183,front+.152,.037,.465,.033,0xb69552,'metal')
      b.box(v+s*.537,1.23,front+.111,1.019,.032,.037,tin)
    }
  }
  b.box(0,2.466,front,2.282,.124,.192,stone)
  pane(b,-1.091,1.091,2.517,4.517,4,2,front)
  b.box(0,3.448,front,pitch,.092,.123,sash)
  const y=4.539,peak=5.409,width=3.418
  b.face('winterGlass',panes,[-width,y,front],[width,y,front],[0,peak,front],null,[0,0,12,0,6,1])
  for(const sign of [-1,1]){
    const x=sign*width
    b.face('metal',0x6a716f,[0,peak,d-.122],[0,peak,front+.277],
      [x,y,front+.277],[x,y,d-.122])
    b.beam(0,peak,x,y,front+.213,.143,.164,iron)
    b.beam(0,peak-.103,x,y-.103,front+.132,.114,.167,stone)
    if(!b.level)b.beam(0,peak-.184,x,y-.184,front+.063,.031,.071,tin)
  }
  if(b.level)return
  // A segmental arch frames the doorway just below the pediment.
  for(let i=0;i<24;i++){
    const p=j=>{const t=Math.PI*j/24;return [1.993*Math.cos(t),3.299+1.061*Math.sin(t)]}
    b.beam(...p(i),...p(i+1),front+.073,.073,.093,sash)
  }
}

function endWindow(b){
  const n=b.level===2?12:24
  const at=(i,k=1)=>[k*d*Math.cos(i*Math.PI/n),e+k*h*Math.sin(i*Math.PI/n),0]
  const bar=(p,q,w,z,col,depth)=>b.beam(p[0],p[1],q[0],q[1],z,w,depth,col)
  for(let i=0;i<n;i++){
    const p=at(i+1),q=at(i)
    b.face('winterGlass',panes,[0,e,0],q,p,null,
      [9,0,9+q[0]*1.661,Math.max(0,q[1]-e)*.718,9+p[0]*1.661,Math.max(0,p[1]-e)*.718])
    bar(at(i,.979),at(i+1,.979),.243,.038,bronze,.452)
    if(b.level>1)continue
    const k=.777
    bar(at(i,k),at(i+1,k),.209,.061,bronze,.257)
    bar(at(i,.891),at(i+1,.891),.058,.016,sash,.079)
    if(!b.level)bar(at(i,k),at(i,.971),.033,.033,sash,.073)
  }
  if(b.level<2){
    for(let i=-7;i<=7;i++){
      const x=i*.517,y=h*Math.sqrt(.787*.787-(x/d)**2)
      b.box(x,e+y*.5,0,.048,y,.069,sash)
    }
    b.box(0,e+1.896,0,7.36,.059,.07,sash)
  }
  facade(b,-d+.18,d-.18,false)
}

// Continuous transverse trusses with a lower chord. Alternating diagonal
// braces and much finer glazing ribs give separate silhouettes underneath.
function barrel(b){
  const n=b.level>1?10:24
  const theta=i=>i*Math.PI/n
  const at=(x,i,k=1)=>[x,e+h*k*Math.sin(theta(i)),d*k*Math.cos(theta(i))]
  const normal=i=>V(0,Math.sin(theta(i))/h,Math.cos(theta(i))/d).normalize()
  for(let i=0;i<n;i++){
    const a=normal(i),c=normal(i+1)
    b.face('winterGlass',panes,at(-w,i),at(w,i),at(w,i+1),at(-w,i+1),
      [0,12*i/n,50,12*i/n,50,12*(i+1)/n,0,12*(i+1)/n],null,[a,a,c,c])
    if(i%2===0)b.line(...at(-w,i),...at(w,i),.054,.071,tin)
  }
  const ribs=b.level===2?5:b.level?15:50
  for(let k=0;k<=ribs;k++){
    const x=(k/ribs-.5)*pitch*5
    const main=k%(ribs/5)===0
    for(let i=0;i<n;i++){
      if(!main){
        const r=.029
        b.face('paint',0x9ba3a4,at(x-r,i,1.003),at(x+r,i,1.003),
          at(x+r,i+1,1.003),at(x-r,i+1,1.003))
        continue
      }
      b.line(...at(x,i),...at(x,i+1),.116,.131,tin)
      if(b.level>1)continue
      b.line(...at(x,i,.929),...at(x,i+1,.929),.056,.068,iron)
      const left=i%2?.929:.993,right=i%2?.993:.929
      b.line(...at(x,i,left),...at(x,i+1,right),.047,.049,iron)
      if(!b.level&&i>0)b.line(...at(x,i,.929),...at(x,i,.997),.029,.041,tin)
    }
  }
  const a=2.437,y=e+h*Math.sqrt(1-(a/d)**2),top=e+h+.609
  const span=w-.489
  for(const sign of [-1,1]){
    b.at(0,0,sign*a,sign===1?0:Math.PI,()=>{
      pane(b,-span,span,y,top,42,1)
      for(const m of [y,top])b.box(0,m,0,2*span,.097,.168,sash)
      b.face('winterGlass',panes,[-span,top,0],[span,top,0],[span,top+.191,-a],[-span,top+.191,-a],
        [0,0,42,0,42,2,0,2])
      if(!b.level)for(let i=0;i<=42;i++){
        const x=(i/42-.5)*span*2
        b.line(x,top,0,x,top+.191,-a,.041,.059,sash)
      }
    })
    b.at(sign*span,0,0,sign*Math.PI*.5,()=>pane(b,-a,a,y,top,6,1))
    b.at(sign*w,0,0,sign*Math.PI*.5,()=>endWindow(b))
  }
  b.box(0,top+.191,0,span*2,.083,.132,tin)
}

export function greenhouseShell(b){
  barrel(b)
  for(const s of [-1,1]){
    b.at(0,0,(d-.129)*s,s>0?0:Math.PI,()=>{
      for(let i=0;i<=5;i++){
        const x=(i-2.5)*pitch
        pilaster(b,x,0)
        b.hit(x,0,.797,.814)
        if(i<5)facade(b,x+.281,x+pitch-.281,s>0&&i===2)
      }
      if(!b.level){
        for(const x of [-pitch*2.5,pitch*2.5])b.pipe([x,0,.414],[x,e,.414],.064,tin,'metal',.064,10)
      }
    })
  }
  entrance(b)
}
