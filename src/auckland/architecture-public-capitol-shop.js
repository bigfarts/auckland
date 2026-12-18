// Only the public lobby visible through the Dominion Road doors is
// modelled. Displays stand in for the changing film programmes.
// References Decolight and OneRoof, B/606 Dominion Road.
// https://www.oneroof.co.nz/property/auckland/mount-eden/b-606-dominion-road/OeFyx
import {shade} from '../mesh.js'
import {capitol as p,capitolGrade as level} from './architecture-public-capitol-plan.js'
import {field,sill,plate,room} from './architecture-public-foyer.js'

const black=0x222526,stone=0xc2bfb3,tile=0x434644,pine=0x244539,cream=0xf3ebd6
const white=0xf2f3e9,pale=0xe9dfc5,bronze=0xab8847
const glow=0xffc682,wine=0x853534,glass=0x6b7677,walnut=0x583b2c

function mat(b){
  const {centre,opening:w,door,lip}=p
  const at=(x,v,h=0)=>[x,level(x+centre,v)+h,v]
  const ground=(l,r,d,e,h,c,id='aggregate')=>
    b.face(id,c,at(l,e,h),at(r,e,h),at(r,d,h),at(l,d,h))
  ground(-w,w,door,lip,-.006,tile)
  b.face('aggregate',tile,at(-w,lip,-.169),at(w,lip,-.169),at(w,lip),at(-w,lip))
  if(b.level>1)return
  for(let i=0;i<10;i++)for(let j=0;j<4;j++){
    const x=(i-5)*2*w/10,z=lip-(j+1)*(lip-door)/4
    ground(x+.002,x+2*w/10-.002,z+.002,z+(lip-door)/4-.002,0,
      shade(0x929186,.931+Math.sin(i*1.79+j*3.6)*.059),'plaster')
  }
  ground(-w+.27,w-.27,door+.073,door+1.095,.004,0x47433e)
  ground(-w,w,door,door+.069,.006,bronze,'metal')
  if(!b.level)for(let j=0;j<21;j++){
    const z=door+.087+j*.049
    ground(-w+.287,w-.287,z,z+.009,.011,black,'metal')
  }
}

function timberLeaf(b,x,w,z,y,h,c,lit){
  for(const k of [-1,1])sill(b,x+k*(w/2-.043),(h+y)/2,.086,h-y,.105,c,z+.01)
  sill(b,x,y+.176,w,.352,.081,c,z)
  if(b.level>1)return
  const start=y+.352,dh=(h-start)/3
  for(let i=0;i<3;i++){
    const a=start+i*dh+.055,t=a+dh-.098
    if(lit)field(b,x-w*.5,x+w*.5,a,t,z-.063,shade(glow,.16),'archLantern')
    plate(b,x-w/2+.091,x+w/2-.091,a,t,z+.012,glass)
    sill(b,x,a-.051,w,.109,.1,c,z+.018)
    if(!b.level)for(const k of [-1,1])b.beam(x-w/2+.082,k<0?t:a,x+w/2-.082,k<0?a:t,z+.029,.036,.038,c,'paint')
  }
  sill(b,x,h-.042,w,.084,.106,c,z+.014)
  if(lit||b.level)return
  const u=x+(x<0?1:-1)*(w*.5-.123)
  b.pipe([u,y+.784,z+.112],[u,y+1.266,z+.112],.021,bronze,'metal')
  for(const v of [y+.802,y+1.248])b.box(u,v,z+.065,.056,.041,.119,bronze,'metal')
}
function bill(b,x,y,z,w,h,light,caption){
  b.box(x,y,z,w,h,.093,black)
  const c=light?0xb06437:0x2b4964,m=light?0xf0b258:0x93b3b9
  field(b,x-w*.46,x+w*.46,y-h*.464,y+h*.464,z+.051,c)
  b.face('paint',m,[x-w*.457,y-h*.37,z+.057],[x+w*.457,y+h*.29,z+.057],
    [x+w*.457,y+h*.451,z+.057],[x-w*.451,y+h*.451,z+.057])
  if(b.level)return
  b.pipe([x-w*.113,y+h*.172,z+.059],[x-w*.113,y+h*.172,z+.063],w*.147,pale,'paint',w*.147,19)
  b.label(caption,x,y-h*.271,z+.067,w*.787,h*.083,cream,c,'vinyl')
  for(let i=0;i<4;i++)field(b,x-w*.291,x+w*(i===3?.083:.291),y-h*(.338+.02*i),y-h*(.328+.02*i),z+.061,cream)
}
function auditoriumView(b){
  const {opening:w,door:z}=p,y=level(p.centre,z)
  b.at(0,0,z,0,()=>{
    matIn(b,w,y)
    const span=3.481
    for(let i=0;i<4;i++)timberLeaf(b,span*(i-1.5)/4,span/4,0,y,52.633,pine,false)
    for(const s of [-1,1]){
      const x=(w+span*.5)*.5*s
      field(b,x-.314,x+.314,y,53.187,.004,pine)
      sill(b,x,y+.26,.611,.454,.094,black,.048)
      if(!b.level){
        b.box(x,51.683,.079,.429,.607,.064,bronze,'metal')
        field(b,x-.182,x+.182,51.422,51.947,.116,pale)
        for(let i=0;i<9;i++)field(b,x-.148,x+.136,51.868-i*.043,51.882-i*.043,.123,black)
      }
    }
    b.box(0,52.672,0,span+.122,.127,.153,pine)
    field(b,-1.72,1.72,52.759,53.112,-.075,shade(glow,.341),'archLantern')
    for(const x of [-1.703,0,1.703])b.box(x,52.935,.011,.101,.411,.094,pine)
  })
  for(const s of [-1,1]){
    const x=s*w
    b.at(x,0,(z+p.front)*.5,-s*Math.PI*.5,()=>{
      const d=(p.front-z)*.5
      field(b,-d,d,y-.275,53.14,0,pine)
      if(b.level<2)bill(b,0,51.657,.039,1.046,1.594,s>0,s<0?'NOW SHOWING':'COMING SOON')
    })
    b.box(x-s*.049,51.644,p.front+.015,.257,3.263,.238,pine)
    b.box(x-s*.049,50.313,p.front+.067,.293,.556,.311,black)
    b.box(x-s*.049,52.753,p.front+.079,.321,.174,.296,black)
  }
  b.box(0,53.176,(z+p.front)*.5,w*2,.127,p.front-z,stone)
  for(const x of [-1.223,1.223])b.box(x,53.105,(z+p.front)*.5,.097,.025,.488,glow,'archLantern')
}
function matIn(b,w,y){
  field(b,-w,w,y,53.157,-6.904,shade(walnut,.478),'archLantern')
  b.face('aggregate',walnut,[-w,y,0],[w,y,0],[w,y,-6.904],[-w,y,-6.904])
  b.face('archLantern',shade(glow,.126),[-w,53.137,-6.904],[w,53.137,-6.904],[w,53.137,0],[-w,53.137,0])
  for(const sign of [-1,1])b.at(w*sign,0,-3.452,-sign*Math.PI*.5,()=>{
    field(b,-3.452,3.452,y,53.138,0,shade(walnut,.673),'archLantern')
    field(b,-3.452,3.452,y+1.212,53.112,.028,shade(glow,.157),'archLantern')
  })
  if(b.level>1)return
  for(const k of [-1,1]){
    field(b,k<0?-w:1.257,k<0?-1.257:w,y,53.135,-3.836,shade(glow,.268),'archLantern')
    b.box(1.245*k,51.62,-3.714,.109,2.991,.206,walnut)
    for(const z of [-1.689,-3.677,-5.667]){
      const x=k*1.286
      b.pipe([x,52.377,z],[x,53.181,z],.016,bronze,'metal')
      b.pipe([x,52.311,z],[x,52.624,z],.148,glow,'archLantern',.117,9)
    }
  }
  for(let i=0;i<3;i++){
    const x=(i-1)*1.443
    field(b,x-.621,x+.621,y+.513,52.899,-6.861,shade(glow,.219),'archLantern')
    field(b,x-.551,x+.551,y+.623,52.711,-6.837,shade(0x8c312d,.428),'archLantern')
  }
}
function marquee(b){
  const {canopy:w,front:f}=p
  const z=2.39,mid=(f+z)*.5
  b.box(0,53.497,f-.045,2*w,.741,.536,pine)
  b.box(0,53.933,mid,2*w,.196,z-f,black)
  b.box(0,54.053,mid,2*w+.038,.137,z-f+.042,pine)
  b.face('paint',pine,[-w,54.114,z+.036],[w,54.114,z+.036],[0,54.524,z+.036])
  for(const k of [-1,1]){
    const x=k*w
    b.beam(0,54.533,x,54.127,z+.041,.086,.147,pine,'paint')
    b.face('roof',pine,[x,54.124,f],[x,54.124,z],[0,54.52,z],[0,54.52,f])
    b.box(x,54.067,mid,.112,.276,z-f+.071,pine)
    b.box(k*(w-.076),53.517,mid,.148,.721,z-f-.127,black)
    b.box(k*(w-.074),53.952,mid,.127,.132,z-f+.013,lead,'metal')
    if(b.level>1)continue
    for(const s of [-1,1])b.at(k*(w-.075)+s*.08,0,mid,s*Math.PI*.5,()=>{
      field(b,-1.628,1.628,53.266,53.769,.006,0xeeead6,'archLantern')
      if(!b.level){
        sill(b,0,53.521,3.246,.027,.018,black,.011)
        for(const [title,h] of [['THE CAPITOL',53.638],['CINEMA',53.389]])
          b.label(title,0,h,.019,1.837,.159,black,pale,'vinyl')
        b.label('T H E   C A P I T O L',0,53.144,.017,1.726,.115,white,black,'backlit')
      }
    })
    b.pipe([k*(w-.119),54.142,z-.126],[k*2.925,56.89,f+.167],.024,black,'metal',.024,6)
  }
  if(b.level>1)return
  b.pipe([0,54.275,z+.032],[0,54.275,z+.103],.183,shade(pine,1.22),'paint',.183,19)
  b.label('C A P I T O L',0,53.417,f+.237,3.114,.283,pale,pine,'vinyl')
}

const lead=0x797b7a
function deli(b,x,w,n,title,bg,fg,code){
  b.at(x,0,p.front,0,()=>{
    const a=49.971+.0039*(x+p.centre),h=53.184,z=.022
    room(b,-w/2,w/2,a,h,3.971,{material:'siding',old:true},false)
    const tone=code===1?0xc9ddd5:code===2?0xd9a754:code===3?0xc27d4f:0x69827f
    field(b,-w/2,w/2,a+.64,h-.377,-3.413,shade(tone,.167),'archLantern')
    b.box(0,a+.547,-1.316,w-.412,1.111,.739,shade(walnut,.71))
    b.box(0,a+1.137,-1.316,w-.327,.082,.857,shade(cream,.61))
    const frame=code===1?0x647f7d:black
    for(let i=0;i<n;i++){
      const left=(i/n-.5)*w,right=left+w/n
      if(code===2&&i===1)timberLeaf(b,(left+right)/2,w/n,.026,a,52.643,pine,true)
      else plate(b,left+.013,right-.013,a+.187,52.73,z,glass)
      if(b.level||code===4)continue
      const u=(left+right)/2
      b.box(u,52.443,-1.676,.032,1.565,.029,iron)
      b.pipe([u,51.897,-1.676],[u,52.116,-1.676],.125,code===1?0xfff0d9:glow,'archLantern',.079,9)
      field(b,left+.109,right-.107,51.693,52.478,-3.113,shade(cream,.221),'archLantern')
      for(let j=0;j<4;j++){
        const v=(j-1.5)*w/(4.66*n)
        b.box(u+v,51.214,-1.205,.147,.213,.139,shade(j===2?wine:tone,.66))
      }
    }
    for(let i=0;i<=n;i++)sill(b,(i/n-.5)*w,(a+52.73)*.5,.057,52.73-a,.101,frame,.029)
    b.box(0,a+.052,0,w,.314,.107,black)
    b.box(0,52.953,0,w,.453,.139,bg)
    b.box(0,52.731,.036,w,.069,.151,frame)
    b.label(title,0,52.989,.083,Math.min(w-.162,title.length*.172),.225,fg,bg,'backlit')
    if(b.level>1)return
    b.box(w*.5-.063,51.526,.059,.122,3.251,.192,black)
    const south=x>0,edge=(south?1.999:1.895)-p.front
    b.box(0,53.243,edge,w-.026,.252,.151,bg)
    if(code===3||code===1){
      const size=Math.min(w-.276,2.638)
      b.box(0,53.118,edge+.084,size,.486,.107,bg)
      b.label(title,0,53.113,edge+.147,size*.876,.213,fg,bg,south?'backlit':'vinyl')
    }
    if(!b.level&&code!==4)for(const k of [-1,1]){
      const u=k*w*.232
      b.box(u,53.138,.427,.106,.068,.878,code===1?white:glow,'archLantern')
    }
  })
}
const iron=0x484a48
export function shopLevel(b){
  const {left,right,centre,front,canopy:w}=p
  b.at(centre,0,0,0,()=>{
    mat(b)
    auditoriumView(b)
    marquee(b)
    for(const k of [-1,1]){
      const x=(p.opening+w)*.5*k,width=w-p.opening
      b.box(x,51.587,front-.097,width,3.801,.214,pine)
      b.box(x,50.323,front+.076,width,.691,.273,black)
      if(b.level<2)bill(b,x,51.607,front+.101,.87,1.535,k>0,k<0?'CAPITOL CINEMA':'THE CAPITOL')
      const a=k<0?left-centre:w,d=k<0?-w:right-centre
      const depth=k<0?1.895:1.999
      b.box((a+d)/2,53.268,(front+depth)*.5,d-a,.201,depth-front,0x686e6d,'metal')
      b.box((a+d)/2,53.212,depth,d-a,.281,.127,black)
      if(b.level<2)for(let i=0;i<3;i++){
        const x=a+(i+.5)*(d-a)/3
        b.pipe([x,53.316,depth-.197],[x,56.576,front+.052],.014,black,'metal',.014,5)
      }
    }
    const stores=[
      [left-centre,-8.55,2,'602',black,white,4],
      [-8.55,-w,4,'CREAMO',0xe0e8dc,black,1],
      [w,7.774,3,'CAFE SUSHI',black,white,2],
      [7.774,right-centre,3,'Flavour House',0xb22821,white,3]
    ]
    for(const [a,d,n,title,bg,fg,code] of stores)deli(b,(a+d)/2,d-a,n,title,bg,fg,code)
  })
}
