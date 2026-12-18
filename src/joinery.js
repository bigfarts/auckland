import {PI,rand,shade,clamp} from './mesh.js'
import {label} from './materials.js'

const chalk=0xf5f1e5,iron=0x36403d,gunmetal=0x303736,brass=0xa88345
const fixture=(b,x,y,z,r=.0085,c=0xb9b3a4)=>{
  b.pipe([x,y,z-.004],[x,y,z+.0032],r,c,'detail',r*.72,7)
}

// A real four-sided weather cap and a drip groove under the projecting lip.
export function cap(b,x,y,w,col,masonry=false){
  const width=w+(masonry?.048:.038)
  b.box(x,y+.023,0,width-.013,.053,width-.013,col)
  b.box(x,y+.054,0,width+.006,.018,width+.006,shade(col,.68),'detail')
  b.box(x,y+.076,0,width+.018,.034,width+.018,col)
  const h=masonry?.026:.043
  const ring=(i,t)=>{
    const a=(i+.5)*PI*.5,r=(width+.009-t*(masonry?.048:width-.011))*.7071
    return [x+Math.sin(a)*r,y+.092+t*h,Math.cos(a)*r]
  }
  for(let i=0;i<4;i++)b.face('paint',col,ring(i,0),ring(i+1,0),ring(i+1,1),ring(i,1))
  b.face('paint',col,ring(0,1),ring(1,1),ring(2,1),ring(3,1))
}
export function point(b,x,y,z,w,d,col){
  const l=x-w*.5,r=x+w*.5,a=z+d*.5,c=z-d*.5
  const tip=y+.061
  b.face('paint',col,[l,y,a],[r,y,a],[x,tip,a])
  b.face('paint',col,[r,y,c],[l,y,c],[x,tip,c])
  b.face('paint',col,[l,y,c],[l,y,a],[x,tip,a],[x,tip,c])
  b.face('paint',col,[r,y,a],[r,y,c],[x,tip,c],[x,tip,a])
  b.box(x,y-.029,z,w+.004,.012,d+.008,col,'detail')
}
export function frontGate(b,x,grade,type,height,colour,hinge){
  const width=type===0?.986:1.155
  const h=clamp(height,.805,type===2?1.67:1.22)
  const y=Math.max(grade(x-.61),grade(x+.61))+.051
  const open=type===1||type===3
  const leaf=type===3?iron:colour
  const min=type===2?.135:.151,max=h-.116
  const n=type===3?10:type===2?8:9
  const bar=type===3?.025:type===2?width/n-.006:.081
  const half=width*.5
  b.at(x,y,-.026,0,()=>{
    for(let j=0;j<n;j++){
      const X=width*((j+.5)/n-.5)
      const rise=type===1?.077*Math.cos(X*PI/width):0
      const high=h+rise
      const k=1+.043*Math.cos(j*83.13+x)
      b.box(X,high*.5,0,bar,high,.046,shade(leaf,k),'paint',.77)
      if(type===1)point(b,X,high,0,bar,.046,leaf)
      if(type===3)b.pipe([X,high,0],[X,high+.059,0],.022,leaf,'detail',.003)
      if(type!==3)for(const edge of [min,max])fixture(b,X,edge,.025,.00421,shade(leaf,.65))
    }
    for(const edge of [min,max])b.box(0,edge,-.045,width,.081,.066,leaf)
    for(const side of [-1,1])b.box((half-.024)*side,.5*h,-.051,.049,h,.074,leaf)
    if(type!==3)b.beam(hinge*(half-.052),min+.021,-hinge*(half-.052),max-.021,-.05,.078,.038,leaf)
    if(!open)b.box(0,h+.003,0,width+.023,.033,.091,leaf)
    // Galvanised strap hinges and pin, with a latch on the opposite stile.
    for(const edge of [min,max]){
      const X=half*hinge,z=.033
      b.box(X-hinge*.101,edge,z,.216,.033,.009,gunmetal,'detail')
      b.box(X+hinge*.06,edge,z,.099,.051,.011,gunmetal,'detail')
      b.pipe([X,edge-.046,z],[X,edge+.044,z],.0115,gunmetal,'detail')
      for(const u of [.025,.169,-.071])fixture(b,X-u*hinge,edge,z+.008,.0068,0x8d887e)
    }
    const latch=-hinge*half,Y=Math.min(max-.142,.938),Z=.051
    b.box(latch+hinge*.034,Y,.029,.059,.108,.018,gunmetal,'detail')
    b.box(latch-hinge*.091,Y,.039,.074,.058,.033,gunmetal,'detail')
    b.beam(latch+.126*hinge,Y-.016,latch-.113*hinge,Y+.015,Z,.018,.014,0x605c50,'detail')
    b.box(latch-hinge*.076,Y+.02,Z,.016,.067,.034,gunmetal,'detail')
    for(const offset of [-.04,.04])fixture(b,latch+hinge*.034,Y+offset,.04,.006,brass)
    fixture(b,latch+.112*hinge,Y-.018,.066,.013,brass)
  })
}

// Letterboxes of different periods. The front lip projects past the slot
// so the eaves and the door cast narrow, legible shadows at walking height.
export function letterbox(b,x,y,n,trim,material){
  const kind=material===0||material===2?(n%3?2:0):n%4
  const metal=[0x4a504b,0x285146,0x2b3032,0x946958,0x465a63][n%5]
  const col=kind===2?metal:kind===3?trim:chalk
  const id=String(n)
  const level=kind===2?.935:1.027
  const plate=(w,h,Y,z,inverse=false)=>label(b,id,w,h,inverse?'#ede7d9':'#2c302f',inverse?'#333939':'#faf7e3',.82)(0,Y,z)
  b.at(x,y+level,kind===2?.204:.238,0,()=>{
    if(kind!==2){
      b.box(0,-.57,-.066,.113,1.126,.108,trim,'paint',.4)
      b.box(0,-.213,-.067,.126,.081,.126,trim)
      b.box(0,-.151,-.049,.399,.048,.258,metal)
    }
    if(kind===1){
      b.box(0,-.024,0,.383,.259,.272,col)
      for(const sign of [-1,1]){
        b.at(.105*sign,.171,0,0,()=>b.box(0,0,0,.277,.023,.33,metal),0,-sign*.657)
        b.box(sign*.17,-.033,.137,.026,.233,.024,col)
      }
      const p=[[0,.25,.138],[-.201,.092,.138],[.201,.092,.138]]
      b.face('paint',col,...p)
      b.face('paint',col,...p.reverse().map(([x,y])=>[x,y,-.138]))
      b.box(0,.043,.143,.291,.033,.012,0x1e2020)
      b.box(0,.067,.156,.321,.01,.059,metal)
      plate(.136,.082,-.054,.139,true)
    }else{
      const D=kind===2?.116:.283,H=kind===2?.32:.309
      if(kind===2)b.box(0,-.016,-.073,.409,.301,.159,metal)
      b.box(0,0,0,.405,H,D,col,'paint',.69)
      const front=D*.5
      b.box(0,0,front,.365,.273,.006,shade(col,.31))
      b.box(0,0,front+.003,.355,.263,.008,col)
      b.box(0,.088,front+.008,.312,.041,.009,0x161818)
      b.at(0,.109,front+.031,0,()=>b.box(0,0,0,.337,.009,.056,col,'detail'),.22)
      b.box(0,.156,-.006,.439,.029,D+.057,kind===0?iron:col)
      b.box(0,.15,front+.024,.438,.052,.013,kind===0?iron:col,'detail')
      b.box(0,-.151,0,.417,.017,D+.006,col,'detail')
      const s=n%4===0
      plate(s?.192:.139,s?.091:.077,-.025,front+.011,kind===2&&n%2===0)
      fixture(b,0,-.108,front+.011,.013,0xc8c3ad)
      b.box(0,-.108,front+.016,.012,.002,.002,0x202327,'detail')
      for(const a of [-.165,.165])fixture(b,a,.113,front+.011,.004,0xa59e91)
    }
  })
}

export function bin(b,x,y,z){
  // Preserve the neighbouring gardens' seed while varying the lid colours.
  const lids=[0x24634a,0x9d3f34,0x33694f,0xd8af37]
  const lid=lids[Math.floor(rand(0,lids.length))]
  b.at(x,y,z,rand(-.5,.5),()=>{
    const plastic=0x2e3d34
    function shell(profile,col){
      let last
      for(const [height,w,d,bright=1] of profile){
        const ring=[]
        for(let i=0;i<4;i++){
          const a=PI/4+i*PI/2
          const cx=(w*.5-.039)*Math.sign(Math.cos(a)),cz=(d*.5-.039)*Math.sign(Math.sin(a))
          for(let j=0;j<=3;j++){
            const phi=PI/2*(i+j/3)
            ring.push([cx+.039*Math.cos(phi),height,cz+.039*Math.sin(phi)])
          }
        }
        if(last)for(let j=0;j<16;j++){
          const k=(j+1)%16
          b.face('paint',shade(col,bright),last[j],ring[j],ring[k],last[k])
        }
        last=ring
      }
      for(let j=1;j<15;j++)b.face('paint',col,last[0],last[j+1],last[j])
    }
    shell([[.036,.487,.471],[.087,.496,.49,.43],[.81,.568,.597],
      [.866,.604,.635,.64],[.921,.61,.64],[.93,.601,.636]],plastic)
    shell([[.925,.618,.651],[.952,.618,.65,.78],[.983,.56,.598],
      [.983,.481,.478,.81],[1.007,.449,.442]],lid)
    for(const sign of [-1,1]){
      const x=sign*.227
      b.pipe([x,.124,-.218],[x+sign*.072,.124,-.218],.121,0x212425,'paint',.121,18)
      b.pipe([x+sign*.072,.124,-.218],[x+sign*.078,.124,-.218],.073,0x363938,'detail',.065,14)
      b.pipe([x+sign*.071,.124,-.218],[x+sign*.085,.124,-.218],.021,0x202120,'detail')
      b.box(x,.945,-.331,.053,.071,.136,plastic)
      b.box(sign*.201,.989,0,.021,.042,.459,lid,'detail')
      b.box(sign*.256,.869,0,.135,.139,.067,plastic,'detail')
    }
    b.pipe([-.281,.956,-.397],[.28,.956,-.397],.022,plastic)
    b.box(0,.954,.328,.21,.041,.069,lid)
    b.box(0,.929,.342,.153,.023,.032,0x212620)
    b.at(0,.674,.29,0,()=>{
      b.box(0,0,0,.13,.071,.006,0xd1d0c1,'detail')
      for(let j=0;j<18;j++)b.box((j-9)*.006,0,.003,.003,.048,.002,0x353935,'detail')
    },.068)
  })
}
