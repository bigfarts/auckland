import {stationStrip} from './night-lamps-strips.js'
import {groundPoint} from './station-index.js'
import {heritageHouses} from './station-houses.js'
import {sign} from './station-furniture.js'

const iron=0x42352e,white=0xe6dfcd,glass=0x28353b,brick=0x9b573b
function namePlate(b,m,x,y,z,w){
  const h=Math.min(.427,w*.18)
  b.box(x,y,z,w+.084,h+.073,.064,m.trim,'paint')
  sign(b,'heritage',m.s.title,0,x,y,z+.034,w,h)
}
function sash(b,m,x,y,z,w=1.03,h=1.588,panes=2){
  b.box(x,y,z,w+.13,h+.145,.144,m.trim,'paint',.65)
  b.box(x,y,z+.075,w,h,.067,glass,'metal')
  if(b.level===2)return
  b.box(x,y-h*.5-.061,z+.076,w+.247,.087,.204,m.trim)
  const c=m.signal?white:m.trim
  if(!b.level){
    b.box(x,y+h*.5,z+.121,w,.048,.039,c)
    b.box(x,y-h*.5,z+.121,w,.043,.039,c)
    for(let j=0;j<=panes;j++){
      b.box(x+(j/panes-.5)*w,y,z+.123,j===0||j===panes?.043:.028,h,.058,c)
    }
  }
  b.box(x,y+h*.013,z+.115,w,.064,.074,c)
}
function door(b,m,x,z,double=false){
  const w=double?1.796:.929
  b.box(x,1.164,z,w+.182,2.381,.16,m.trim,'paint',.516)
  b.box(x,.138,z+.097,w+.281,.238,.31,0x908579,'pierFace')
  b.box(x,1.236,z+.081,w,2.039,.058,double?0x3d211d:0x30291f)
  if(b.level===2)return
  for(const d of double?[-1,1]:[0]){
    const u=x+(d||0)*.442
    b.box(u,1.236,z+.127,.861,2.011,.071,m.trim,'paint',.743)
    b.box(u,1.725,z+.167,.711,.883,.047,glass,'metal')
    if(b.level)continue
    b.box(u-.292,.935,z+.21,.096,.062,.063,0xc3a976,'metal')
    b.box(u,1.724,z+.189,.716,.028,.019,white)
    for(const j of [-1,1]){
      b.box(u+j*.115,1.731,z+.189,.027,.904,.018,white)
      b.box(u+j*.196,.734,z+.167,.346,.827,.065,iron)
      b.box(u+j*.196,.734,z+.192,.305,.777,.037,m.trim)
    }
  }
}
function gable(b,m){
  const w=m.d,h=m.h,top=h+m.rise,r=w*.5
  b.face('siding',m.wall,[-r,h,0],[r,h,0],[0,top,0])
  b.box(0,h-.016,.037,w+.159,.142,.164,m.trim)
  for(const d of [-1,1]){
    b.beam(0,top+.044,d*(r+.298),h-.044,.306,.221,.153,m.trim)
    if(!b.level){
      b.beam(0,top-.046,d*(r+.291),h-.133,.323,.034,.193,iron)
      b.beam(0,h+.007,d*r*.437,h+.559*m.rise,.129,.084,.081,m.trim)
      b.box(d*r,.5*h,.026,.129,h,.143,m.trim,'paint',.652)
    }
  }
  b.box(0,h+m.rise*.5,.106,.104,m.rise,.116,m.trim)
  if(!b.level){
    b.pipe([0,top-.041,.351],[0,top+.437,.351],.061,m.trim,'paint',.037,9)
    b.pipe([0,top+.411,.351],[0,top+.817,.351],.103,m.trim,'paint',.004,9)
    for(const v of [.122,.23,.313])b.box(0,top+v,.35,.147,.041,.147,m.trim)
  }
  if(m.signal){
    sash(b,m,0,h-.926,.032,m.d-.426,1.467,6)
    namePlate(b,m,0,h-2.412,.064,2.957)
    b.box(0,h+.357,.342,1.384,.342,.047,m.wall)
    if(!b.level)for(let y=0;y<4;y++)b.box(0,h+.216+y*.076,.382,1.232,.026,.061,iron)
  }else{
    namePlate(b,m,0,Math.min(h-.487,3.063),.075,m.s.title.length>8?2.908:2.291)
    door(b,m,0,.021,m.s.island)
  }
}
function bricks(b,m){
  if(!m.flues)return
  for(const n of m.flues){
    const x=m.w*n,h=m.h+m.rise
    b.box(x,h-.359,0,.866,2.243,.613,brick,'brick',.547)
    b.box(x,h+.719,0,.959,.161,.728,0x9b6141,'brick')
    b.box(x,h+.83,0,1.073,.081,.847,brick,'pierFace')
    for(let d of [-1,1]){
      b.pipe([x+d*.233,h+.856,0],[x+d*.233,h+1.273,0],.131,brick,'paint',.118,8)
      if(!b.level)b.pipe([x+d*.233,h+1.243,0],[x+d*.233,h+1.325,0],.142,0x774534,'paint',.144,8)
    }
  }
}
function roof(b,m,reach){
  const h=m.h,r=m.d*.5,top=h+m.rise
  const a=m.continuous?r+reach:r+.283
  const edge=h-(m.continuous?.258:.081),x=m.w*.5+.394
  // Main ridge with two distinct eaves, or one continuously extended
  // pitch on the smaller Penrose and Swanson roofs.
  b.face('roof',m.roof,[-x,edge,a],[x,edge,a],[x,top,0],[-x,top,0])
  b.face('paint',0xccb58d,[x,edge,a],[-x,edge,a],[-x,top,0],[x,top,0])
  b.box(0,edge-.058,a,m.w+.882,.176,.163,m.trim)
  if(!m.terracotta||b.level)return
  for(let i=1;i<6;i++){
    const t=i/6,d=top*(1-t)+edge*t
    b.box(0,d,a*t,m.w+.748,.057,.061,0x74382b)
  }
}
function veranda(b,m,overhang){
  const r=m.d*.5,a=r+overhang,top=m.h-.565
  const edge=top-.207,x=m.w*.5+.209
  if(!m.continuous){
    b.face('roof',m.roof,[-x,edge,a],[x,edge,a],[x,top,r],[-x,top,r])
    b.face('paint',0xdbcdac,[x,edge,a],[-x,edge,a],[-x,top,r],[x,top,r],null,[1,1,.63,.63])
    b.box(0,edge-.081,a,x*2+.127,.186,.164,m.trim)
    for(const d of [-1,1]){
      b.line(d*x,edge-.061,a,d*x,top-.061,r,.211,.143,m.trim)
      if(m.bullnose&&!b.level){
        for(let i=0;i<20;i++){
          const c=overhang/20,t=(i+.5)/20
          const y=top*(1-t)+edge*t
          b.box(d*x,y-.183,r+t*overhang,.111,.369,c-.007,m.wall)
          b.pipe([d*x-.056,y-.368,r+t*overhang],[d*x+.056,y-.368,r+t*overhang],c*.455,m.wall,'paint',c*.455,7)
        }
      }
    }
  }
  if(b.level===2)return
  const gap=m.w/m.bays
  for(let j=0;j<=m.bays;j++){
    const u=-m.w*.5+j*gap
    // Brace either side of a public opening, never across its centre.
    if(m.passage&&Math.abs(u)<m.passage*.5-.022)continue
    const y=m.continuous?m.h-.211:top-.141
    const z=a-.321
    b.line(u,y-.021,r,u,y-.178,z,.182,.128,iron,'metal')
    b.line(u,y-.894,r,u,y-.203,z-.163,.079,.074,iron,'metal')
    if(!b.level){
      b.box(u,y-.612,r+.056,.172,1.25,.083,m.trim)
      b.box(u,y-.73,z-.651,.062,.092,.079,iron,'metal')
      if(j%2===1){
        b.box(u,y-.196,r+overhang*.501,1.196,.073,.201,iron,'metal')
        stationStrip(b,u,y-.244,r+overhang*.501,1.078,.021,.102,0xffe1b9,m.y)
      }
    }
  }
}
function frontage(b,m,d){
  const z=m.d*.5
  if(m.signal){
    sash(b,m,0,m.h-.931,z,3.228,1.359,5)
    for(const u of [-1.283,1.283])sash(b,m,u,2.712,z,.412,.891,1)
    return
  }
  veranda(b,m,d>0?m.awning[1]:m.awning[0])
  const gap=m.w/m.bays
  for(let i=0;i<m.bays;i++){
    const u=-m.w*.5+(i+.5)*gap
    if(m.passage&&Math.abs(u)<m.passage*.5)continue
    if((i+1)%4===2)door(b,m,u,z)
    else sash(b,m,u,1.574,z,.948,1.517)
    if(m.truss&&i%3===1&&!b.level){
      b.box(u,m.h-.783,z+.026,.458,.262,.069,m.trim)
      for(let j=0;j<4;j++)b.box(u,m.h-.884+j*.064,z+.072,.422,.024,.041,iron)
    }
  }
  if(!m.passage)b.box(0,.182,z,m.w,.354,.066,m.trim,'paint',.41)
  else{
    const width=(m.w-m.passage)*.5
    for(const side of [-1,1]){
      b.box(side*(m.passage+width)*.5,.18,z,width,.343,.063,m.trim)
      b.box(side*m.passage*.5,1.533,z,.183,3.039,.154,iron,'metal')
    }
    namePlate(b,m,0,2.724,z+.104,2.731)
  }
  if(!b.level){
    for(let k of [-1,1]){
      const u=k*(m.w*.5-.089)
      b.pipe([u,.068,z+.117],[u,m.h-.473,z+.117],.052,m.trim,'metal',.051,8)
    }
  }
}

function stationFoyer(b,m){
  const {w,h,d,passage}=m
  const size=(w-passage)*.5
  b.box(0,h-.446,0,passage,.892,d,m.wall,'siding')
  b.box(0,h-.92,0,passage,.137,d-.217,white,'paint')
  for(const k of [-1,1]){
    b.box(k*(size+passage)*.5,h*.5,0,size,h,d,m.wall,'siding',.639)
    b.at(k*passage*.5,0,0,-k*Math.PI*.5,()=>{
      b.box(0,1.589,0,d-.083,2.813,.138,m.wall,'siding')
      b.box(0,1.426,.115,3.893,2.312,.117,iron,'metal')
      b.box(0,1.495,.176,3.641,2.035,.049,glass,'metal')
      b.box(0,2.424,.182,3.732,.29,.117,m.trim,'paint')
      stationStrip(b,0,2.609,.733,1.337,.087,.213,0xffe1bb,m.y,true)
      if(k<0){
        b.box(0,.46,.309,3.727,.977,.539,0x784c3a,'siding')
        b.box(0,.972,.439,3.874,.112,.592,0x704838,'paint')
        sign(b,'name','Tickets',0,0,2.43,.25,1.982,.298)
        for(const x of [-.821,.821])b.box(x,1.61,.209,.077,1.427,.074,m.trim)
      }else{
        // Original mechanical signal levers behind the glazed exhibit.
        b.box(0,.448,.246,3.815,.374,.434,0x342d2b,'metal')
        b.face('screenGlass',0xb3c1bf,[-1.923,.551,.51],[1.923,.551,.51],[1.923,2.308,.51],[-1.923,2.308,.51])
        sign(b,'name','Papakura railway history',0,0,2.43,.251,3.164,.264)
        if(b.level===0)for(let i=0;i<22;i++){
          const x=-1.675+i*.16
          const colour=[0x81331c,0xb55c34,iron,0xb99f52][i%4]
          b.line(x,.547,.353,x,1.611,.346+Math.sin(i)*.129,.048,.06,colour,'metal')
          b.pipe([x,1.542,.346+Math.sin(i)*.129],[x,1.883,.346+Math.sin(i)*.129],.027,white,'metal',.041,8)
          b.box(x,.61,.427,.105,.101,.118,iron,'metal')
        }
      }
    })
  }
}

function house(b,m){
  const {w,d,h}=m
  b.box(0,m.passage?-.951:-.916,0,w+.092,1.876,d+.119,0x6a5b50,'pierFace',.492)
  if(m.passage)stationFoyer(b,m)
  else b.box(0,h*.5,0,w,h,d,m.wall,'siding',.687)
  for(const k of [-1,1]){
    b.at(0,0,0,k>0?0:Math.PI,()=>{
      roof(b,m,m.awning?.[k>0?1:0]||0)
      frontage(b,m,k)
    })
    b.at(k*w*.5,0,0,k*Math.PI/2,()=>gable(b,m))
  }
  const top=m.h+m.rise
  b.pipe([-w*.5-.405,top,0],[w*.5+.405,top,0],.119,m.roof,'paint',.119,b.level?5:9)
  if(m.terracotta&&!b.level){
    for(let i=Math.ceil(-w/.652);i<w/.652;i++){
      const x=i*.326
      b.pipe([x,top,0],[x+.023,top,0],.129,iron,'paint',.129,8)
    }
  }
  bricks(b,m)
}

export function heritage(b,s){
  for(const m of heritageHouses(s)){
    if(!b.covers(...groundPoint(s,m.u,m.v)))continue
    b.at(m.u,m.y,m.v,0,()=>house(b,m))
  }
}
