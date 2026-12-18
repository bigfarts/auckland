import {elevation} from './architecture-elevation.js'
import {roof} from './roofs.js'
import {recess} from './architecture-recess.js'
import {
  ivory,white,concrete,ash,black,slate,cream,coal,field,line,pane,cap,joinery,panel,retail,section
} from './architecture-shop-parts.js'

// Eden View, 428–448 Dominion (corner of Herbert Road). The drive-by
// imagery captures construction here. Use the occupied building instead.
// The consent gives the stepped floor levels, brick, glazing and setbacks.
// PB&A 696-RC-311 / 312, 5 September 2018, Auckland Council LUC60305684-B.
// https://www.epa.govt.nz/assets/Uploads/Documents/Fast-track-consenting/Dominion-Rd/Further-information-supplied/428_430_Dominion_Road_Approved_Plans.pdf
// https://www.pba.nz/projects/eden-view-apartments
const aluminium=0x353c40,bronze=0x534641,brick=0x8a4c38
const red=0x9d563d,creamBrick=0xba8064,stainless=0x939899
const storeys=[61.4,64.6,67.8,71,74.4]

function balcony(b,l,r,y,h,z,tint){
  const x=(l+r)*.5,w=r-l
  b.box(x,y+.026,z+.486,w,.196,1.011,aluminium,'paint',.687)
  b.box(x,y+h-.138,z+.492,w,.211,.997,aluminium,'paint',.542)
  field(b,l,r,y+.071,y+h-.018,z+.057,0x292c2e)
  line(b,x,y+h*.5,z+.082,w-.422,h-.349,black)
  pane(b,x,y+h*.5,z+.106,w-.578,h-.479,tint)
  b.box(x+.292,y+h*.5,z+.126,.071,h-.463,.079,black)
  for(const s of [-1,1]){
    b.box(x+s*(w*.5-.14),y+h*.5,z+.45,.133,h,.94,aluminium)
    b.box(x+s*(w*.5-.194),y+.633,z+.883,.054,1.134,.054,coal)
  }
  b.face('balustrade',0x98b4c2,[l+.143,y+.156,z+.914],[r-.143,y+.156,z+.914],
    [r-.143,y+1.226,z+.914],[l+.143,y+1.226,z+.914],null,[.473,.473,.964,.964])
  b.box(x,y+1.232,z+.917,w-.274,.051,.071,black)
  if(b.level===2)return
  for(let k=1;k<3;k++)b.box(l+.141+(w-.282)*k/3,y+.683,z+.914,.026,1.054,.039,stainless)
  if(b.level===0){
    b.box(x-.16,y+.212,z+.577,.869,.137,.561,0x867660)
    b.box(x-.16,y+.446,z+.577,.624,.047,.406,0x94866b)
    b.box(x-.16,y+.293,z+.577,.082,.284,.083,0x504b45)
  }
}
function bedroom(b,l,r,y,h,col){
  const w=r-l,x=(l+r)*.5
  const front=.563
  b.box(x,y+h*.5,.286,w,h,.572,col,'archBrick',.633)
  const cw=w-.497,ch=h-.839
  line(b,x,y+h*.501,front+.023,cw+.133,ch+.174,0x191e20)
  pane(b,x,y+h*.5,front+.047,cw,ch,0x4d616a)
  const side=x+cw*.223
  b.box(side,y+h*.5,front+.071,.078,ch+.133,.107,black)
  b.box(side+cw*.137,y+h*.391,front+.074,cw*.285,.056,.099,black)
  b.box(x,y+.377,front+.113,cw+.244,.119,.256,slate)
  if(!b.level){
    const mask={left:l,right:r,base:y,head:y+h,z:front+.002}
    recess(b,mask,x,y+h*.5,cw+.174,ch+.114,.223,.549)
  }
}
function bay(b,l,r,j,left){
  const w=r-l
  const split=left?l+w*.562:l+w*.438
  const tint=j%2?red:brick
  const col=left?0x566a74:0x617882
  for(let k=0;k<4;k++){
    const y=storeys[k],h=storeys[k+1]-y
    if(left){
      balcony(b,l+.211,split-.088,y,h,0,col)
      bedroom(b,split+.092,r-.194,y,h,tint)
    }else{
      bedroom(b,l+.204,split-.087,y,h,tint)
      balcony(b,split+.085,r-.206,y,h,0,col)
    }
    b.box((l+r)*.5,y-.126,.611,w,.233,.854,k===0||k===3?aluminium:tint,k===0||k===3?'paint':'archBrick')
  }
  for(const [x,d] of [[l,.388],[split,.218]]){
    b.box(x,67.842,.609,d,13.152,.883,tint,'archBrick',.747)
    if(j<=1&&x===split)b.box(x,67.854,1.078,.158,13.118,.812,ivory)
  }
}
function garage(b,x,y,w,h){
  b.box(x,y+h*.5,.177,w,h,.346,aluminium)
  line(b,x,y+h*.428,.371,w-.628,h*.812,0x161a1e)
  line(b,x,y+h*.393,.379,w-.844,h*.631,0x282c2d)
  b.label('P',x+w*.441,y+2.717,.388,.407,.475,white,0x2b6482,'shop')
  if(b.level===2)return
  for(let k=0;k<16;k++)line(b,x,y+.231+k*.152,.384,w-.827,.063,0x505756)
  for(const s of [-1,1]){
    b.box(x+s*w*.317,y+.394,.733,.126,.859,.126,0xbba76e)
    b.box(x+s*w*.317,y+.682,.733,.129,.133,.129,slate)
  }
}
function canopy(b,l,r,y,d){
  const x=(l+r)*.5,w=r-l
  b.box(x,y,d*.5,w,.172,d,0x63696c,'paint',.603)
  b.box(x,y+.081,d,w,.277,.141,0x60696b)
  b.box(x,y+.208,d,w,.048,.226,stainless)
  if(b.level)return
  const n=Math.ceil(w/3.621)
  for(let k=0;k<n;k++){
    const x=l+w*(k+.5)/n
    b.box(x,y-.103,d*.594,1.137,.035,.201,0xf2eed4)
  }
}
function westWing(b,m,e){
  // The two roof polygons stop short of one another above a through lobby.
  // The occupied pavement level, and its glazed stair, are continuous.
  const l=-41.1,r=e.w*.5,divide=-17.189,span=6.42
  const left=divide-span*.5,right=divide+span*.5
  b.box((l-5.55)*.5,65.426,-3.622,-5.55-l,17.943,7.221,aluminium,'paint',.61)
  b.hit((l-5.55)*.5,-3.594,-5.55-l,7.184)
  b.box(l-.081,67.871,.422,.341,13.075,1.225,brick,'archBrick')
  const count=3
  for(const [u,v] of [[l,left],[right,r]])for(let j=0;j<count;j++){
    const x=u+(v-u)*j/count
    bay(b,x,u+(v-u)*(j+1)/count,j+(u===l?0:3),(j+(u===l?1:0))%2===0)
  }
  b.box(left-.042,67.851,.61,.383,13.091,.904,red,'archBrick')
  b.box(r-.129,67.855,.516,.393,13.1,1.135,red,'archBrick')
  elevation(b,left,61.197,right,74.648,.19,0,161,0x5e7788,4,5)
  for(let k=0;k<=5;k++)b.box(left+span*k/5,67.907,.329,.083,13.567,.274,black)
  for(const y of storeys)b.box(divide,y,.338,span,.13,.258,slate)
  b.box((l+r)*.5,74.443,.418,r-l+.47,.242,1.547,aluminium)
  b.face('balustrade',0xb1c7d4,[l,74.54,.805],[r,74.54,.805],[r,75.637,.805],[l,75.637,.805])
  b.box((l+r)*.5,75.64,.804,r-l,.056,.089,aluminium)
  for(let i=0;i<=31;i++)b.box(l+(r-l)*i/31,75.059,.804,.038,1.171,.054,aluminium)
  const showroom=(x1,x2,slots)=>{
    section(b,e,x1+r,x2+r,s=>retail(b,m,s,59.794,.534,2.786,black,slate,slots))
  }
  garage(b,l+3.203,56.866,6.404,4.277)
  showroom(l+6.404,left,[
    [8.223,null,[0x332d28,ivory],{name:'Chinese Restaurant',detail:'restaurant',k:1}],
    [6.287,null,[0x3a4244,white],{name:'The Repair Lab',detail:'electronics'},0]
  ])
  showroom(left,right,[[1,null,[0x323639,white],null,0]])
  showroom(right,r,[
    [6.221,null,[0x4c2923,ivory],{name:'Authentic Thai Noodles',detail:'restaurant',k:1}],
    [4.562,null,[slate,white],{name:'Studio 07',detail:'hairdresser'}],
    [9.133,/Jelly House/i,[0x594337,cream],{name:'Jelly House',detail:'cafe',k:1}]
  ])
  canopy(b,l,r+.301,60.419,2.839)
  b.box((l+r)*.5,60.815,.217,r-l,.846,.437,coal)
  b.box(divide,60.693,.457,span,.773,.274,black)
  b.label('EDEN VIEW APARTMENTS',divide,60.733,.611,5.975,.422,white,black,'shop')
  for(const x of [l+.118,l+6.392,left+.065,right-.065,r-.191]){
    b.box(x,59.109,.337,.352,4.483,.717,aluminium,'paint',.612)
  }
  // Return the brick and shops across the north setback.
  b.at(l,0,-3.211,-Math.PI*.5,()=>{
    b.box(0,67.836,-.163,6.446,13.031,.328,red,'archBrick')
    for(let j=0;j<4;j++)joinery(b,0,63.089+j*3.231,.062,2.728,2.155,black,3,.189)
    b.box(0,60.001,.084,6.437,.214,.318,aluminium)
    b.box(0,58.566,.041,6.521,3.092,.126,0x606363)
  })
  // Recessed upper storey behind a framed glass balustrade.
  b.box((l+r)*.5,76.034,-8.474,r-l-3.314,3.167,10.383,aluminium,'batten')
  elevation(b,l+1.728,74.512,r-1.708,77.43,-3.272,5,826,0x555e66,1,12)
  b.box((l+r)*.5,77.642,-8.317,r-l-2.886,.224,11.712,slate)
  b.box(-15.817,77.933,-6.285,3.231,1.34,4.217,0x4b5457,'batten')
}
function returnWing(b,m,e){
  const a=e.w*.5
  const cuts=[-a,-a+6.869,-a+12.31,-a+18.461,a]
  for(let j=0;j<4;j++){
    const l=cuts[j],r=cuts[j+1]
    if(j!==1)bay(b,l,r,j+3,j===0||j===3)
    else{
      elevation(b,l,61.146,r,74.445,.162,1,856,aluminium,4,3)
      for(const x of [l+.058,r-.051])b.box(x,67.867,.278,.313,13.175,.791,brick,'archBrick')
    }
  }
  b.box(0,74.414,.368,e.w+.149,.223,1.473,slate)
  const labels=[
    [1,null,[slate,white],null,2],[1,null,[coal,ivory],null,0],[1,null,[black,white],null,5]
  ]
  section(b,e,0,e.w*.696,s=>retail(b,m,s,60.447,.321,1.91,black,slate,labels))
  garage(b,a-e.w*.152,58.78,e.w*.304,2.472)
  canopy(b,-a-.035,a,60.991,2.103)
  b.box(0,61.136,.456,e.w,.353,.858,slate)
  b.box(a-.109,67.832,.482,.305,13.078,.931,brick,'archBrick')
}
function edenView(b,m,outline,lines){
  const south=m.id===4022101
  const roofY=74.4
  roof(b,outline,[],lines,roofY,roofY,0,0x767876,b.level<2)
  for(const [i,e] of lines.entries()){
    const a=e.w*.5
    b.at(e.cx,0,e.cz,e.yaw,()=>{
      panel(b,e,aluminium,roofY,0)
      if(south&&i===5)westWing(b,m,e)
      else if(south&&i===0)returnWing(b,m,e)
      else{
        cap(b,e,roofY,slate)
        const hidden=south?i===3||i===4:i<4||i===19
        if(!hidden&&e.w>1.733){
          const north=i===18
          const form=i===11?0:north?6:i%2?5:8
          const colour=form===8?0xdcae93:0x5a5d5d
          elevation(b,-a+.086,59.723,a-.086,74.426,.057,form,523,colour,5)
          for(const x of [-a+.139,a-.124])b.box(x,66.167,.108,.223,16.704,.252,brick,'archBrick')
          if(e.w>6.2)for(let k=1;k<5;k++)b.box(0,59.736+2.934*k,.107,e.w,.137,.219,coal)
          if(north){
            for(let j=0;j<6;j++)b.box(a-1.045+j*.174,67.171,.299,.068,14.922,.241,ivory)
          }
        }
      }
    })
  }
}

// The fresh food market north of the chapel. KartaView images 359426879
// and 359426883 show a single high black corner sign, standing seam iron,
// shallow canopies to the street and the freestanding directory.
function farro(b,m,outline,lines,base){
  const top=base+m.r[4]*.1,wall=base+m.r[3]*.1
  const roofColour=0x454d4e
  const h=roof(b,outline,[],lines,wall,top,1,roofColour,b.level<2)
  for(const [i,e] of lines.entries()){
    const a=e.w*.5
    b.at(e.cx,0,e.cz,e.yaw,()=>{
      panel(b,e,i===1||i===3?0x6a7273:0x707778,wall,0,'batten')
      cap(b,e,wall,roofColour)
      if(i===1||i===3){
        field(b,-a,a,base-.343,base+2.936,.046,ivory,'plaster')
        canopy(b,-a,a,base+3.065,1.72)
        const count=i===1?4:3
        for(let j=0;j<count;j++){
          const x=e.w*((j+.5)/count-.5)
          if(j<2||i===3){
            const width=e.w/count-1.125
            b.box(x,base+1.492,.113,width,1.991,.137,coal)
            const shade=j%2?0x703b32:0x445349
            line(b,x,base+1.497,.197,width-.156,1.836,shade)
            b.label('farro',x,base+1.499,.203,width*.729,.594,white,shade,'shop')
          }else elevation(b,x-1.951,base+.167,x+1.951,base+2.918,.142,17,174,black,1,3)
          b.box(x-e.w/(2*count),base+1.443,.219,.138,3.128,.447,white)
        }
      }else if(e.w>12.016){
        elevation(b,-a+.172,base+.181,a-.172,wall-.19,.034,7,763,0x636867,1)
      }
      if(i===9){
        b.box(0,top-1.392,-1.703,e.w+.304,3.121,3.77,0x161b1f)
        b.label('farro',0,top-1.238,.196,4.618,1.454,ivory,0x161b1f,'shop')
        b.label('CARPARK',0,top-2.411,.195,2.416,.418,ivory,0x161b1f,'shop')
        b.at(a+.161,top-1.341,-1.699,Math.PI*.5,()=>b.label('farro',0,0,0,3.412,1.142,ivory,0x161b1f,'shop'))
        b.box(0,base+2.887,1.101,e.w+.366,.246,2.216,black)
        elevation(b,-a+.111,base+.071,a-.072,base+2.836,.093,17,324,0x36363a,1,3)
      }else if(i===3){
        b.at(-a+.743,base,3.567,.436,()=>{
          b.box(0,2.383,0,1.273,4.871,.353,black)
          b.label('farro',0,4.206,.181,1.024,.487,white,black,'shop')
          b.label('OPEN',0,2.183,.184,.933,.289,white,black,'shop')
          b.hit(0,0,1.237,.359)
        })
      }
    })
    // Close short roof returns where the measured footprint steps inward.
    if(h(e.x,e.z)>wall+.011||h(e.u,e.v)>wall+.011){
      b.face('batten',roofColour,[e.x,wall,e.z],[e.u,wall,e.v],[e.u,h(e.u,e.v),e.v],[e.x,h(e.x,e.z),e.z])
    }
  }
}
export function herbert(b,m,outline,lines,base){
  if(m.id===4023999||m.id===4022101)edenView(b,m,outline,lines)
  else if(m.id===4024591)farro(b,m,outline,lines,base)
  else return false
  return true
}
