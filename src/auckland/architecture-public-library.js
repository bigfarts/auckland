// Te Pātaka Kōrero o Te Hau Kapua. The 2024 surface samples put the
// reading-room ridge along Victoria Road, with the office on the park
// edge. Several higher isolated returns at the rear trace a tree crown.
// https://architecturenow.co.nz/articles/te-pataka-korero-o-te-hau-kapua-devonport-library/
// https://www.sampfordcathie.com/projects/2019/devonport-library-north-shore
import {shade} from '../mesh.js'
import {elevation} from './architecture-elevation.js'
import {field,sill,lobby} from './architecture-public-foyer.js'
import {readingBay} from './architecture-public-reading.js'

const cedar=0x906444,light=0xb98b5d,fumed=0x664732,ink=0x332c29
const glass=0x424e52,steel=0x636661,iron=0x52585a

function panes(b,l,r,y,h,seed,step=1.219){
  const n=Math.max(1,Math.round((r-l)/step))
  field(b,l-.031,r+.031,y-.091,h+.104,.029,ink)
  elevation(b,l,y,r,h,.061,31,seed&1023,glass,1,n,.573)
  if(b.level>1)return
  for(let i=0;i<=n;i++){
    const x=l+i*(r-l)/n
    sill(b,x,(y+h)*.5,.062,h-y,.116,steel,.112)
  }
  for(const v of [y,h])sill(b,(l+r)*.5,v,r-l,.057,.102,steel,.126)
  if(h-y>2.413)sill(b,(l+r)*.5,h-.746,r-l,.05,.097,steel,.112)
}
function cedarWall(b,l,r,y,h){
  field(b,l,r,y,h,.009,cedar,b.level>1?'far':'batten',[.562,.562,.894,.894])
}
function daylightScreen(b,l,r,y,h,z){
  const n=Math.max(1,Math.round((r-l)/.357))
  if(b.level>1){
    field(b,l,r,y,h,z,cedar)
    return
  }
  for(const v of [y+.318,h-.413])sill(b,(l+r)*.5,v,r-l,.061,.106,steel,z-.127)
  for(let i=0;i<n;i++){
    const x=l+(i+.5)*(r-l)/n
    const tone=shade(light,.783+Math.sin(i*7.884)*.104)
    sill(b,x,(y+h)*.5,.078,h-y,.253,tone,z)
    if(!b.level){
      const top=h-.183
      field(b,x-.014,x+.014,top-.019,top+.017,z+.13,fumed)
    }
  }
}
function readingRoom(b,m,e,p,l,r,foot){
  const y=p.door.grade+.142,top=4.531
  const left=-2.767,right=2.767
  const heading=top+.037
  field(b,l,r,foot,y,.002,steel,'plaster')
  cedarWall(b,l,l+.651,y,top)
  cedarWall(b,l+.651,-14.372,y,y+.369)
  cedarWall(b,l+.651,-14.372,top-.42,top)
  cedarWall(b,-14.372,-11.618,y,top)
  cedarWall(b,-11.618,left-.193,y,y+.199)
  cedarWall(b,-11.618,left-.193,top-.103,top)
  cedarWall(b,left-.193,left,y,top)
  cedarWall(b,right,right+.193,y,top)
  cedarWall(b,right+.193,r-.428,y,y+.177)
  cedarWall(b,right+.193,r-.428,top-.103,top)
  cedarWall(b,r-.428,r,y,top)
  cedarWall(b,l,r,top,p.height)
  lobby(b,m,e,p,left,right,y,top,true)
  readingBay(b,m,e,p,l+.651,-14.372,y+.369,top-.42,steel,3)
  readingBay(b,m,e,p,-11.618,left-.193,y+.199,top-.103,steel,2)
  readingBay(b,m,e,p,right+.193,r-.428,y+.177,top-.103,steel,1)
  if(b.level>1)return
  const depth=1.997,wide=r-l+.484
  b.box(0,heading,depth*.5,wide,.172,depth,cedar,'paint',.591)
  b.box(0,heading+.102,depth*.5,wide+.117,.054,depth+.114,iron)
  b.box(0,heading-.037,depth,wide,.219,.079,steel)
  const n=9
  for(let i=0;i<=n;i++){
    const x=l+.067+(r-l-.134)*i/n
    b.box(x,heading-.118,.971,.119,.231,2.027,fumed,'paint',.675)
    if(b.level)continue
    b.pipe([x,heading+.106,1.914],[x,5.506,.164],.019,steel,'metal',.019,6,false)
    if(i<n)b.box(x+wide/(n*2),heading-.106,.812,.459,.018,.072,0xffe9c3,'archLantern')
  }
  if(!b.level)for(let x=l+.128;x<r;x+=.392)b.box(x,heading-.089,.98,.034,.036,1.967,fumed)
  daylightScreen(b,l+.165,r-.154,heading+.142,6.079,.352)
}

function corner(b,p,l,r,y){
  if(b.level>1)return
  // Individual dark timber letters on the curved corner facing the square.
  const lines=p.other?p.other.split(/\s[oO]\s/):[]
  if(lines.length>1)lines[1]='O '+lines[1]
  const centre=(l+r)*.5-.431
  for(let i=0;i<lines.length;i++)b.label(lines[i].toUpperCase(),centre,y+3.235-i*.352,.124,3.099,.332,ink,cedar,'vinyl')
  b.label(p.name,centre,y+2.515,.124,2.875,.272,ink,cedar,'vinyl')
}

export function devonportWall(b,m,e,p,i,foot,grade){
  const r=e.w*.5,l=-r,y=grade(0)
  if(i===0)return readingRoom(b,m,e,p,l,r,foot)
  field(b,l,r,foot,y+.237,.002,0xbeb5a3,'plaster')
  cedarWall(b,l,r,y+.237,p.height)
  if(i===2){
    corner(b,p,l,r,y)
    panes(b,r-1.19,r-.158,y+.314,p.height-1.031,39)
  }
  if(i===3||i===6||i===8)panes(b,l+.152,r-.152,y+.285,p.height-.838,i*17)
  if(i===4){
    panes(b,l+.141,l+2.391,y+.291,p.height-.824,114)
    panes(b,l+5.168,l+8.918,y+.268,p.height-.898,16)
    panes(b,l+10.141,l+11.924,y+.261,p.height-1.462,13)
    panes(b,r-8.647,r-.719,y+.818,2.739,222)
    panes(b,r-8.647,r-.719,3.636,5.302,224)
  }
  if(i===5){
    for(let j=0;j<4;j++){
      const start=l+.713+j*(r-l)/4
      panes(b,start,start+5.067,y+.702,2.611,j*7)
      panes(b,start,start+5.067,3.522,5.071,j*7+2)
      if(!b.level)daylightScreen(b,start+4.64,start+6.146,.614,5.362,.341)
    }
  }
  if(b.level>1)return
  sill(b,0,p.height-.091,e.w+.074,.156,.328,iron)
  for(const x of [l+.071,r-.071])sill(b,x,(p.height+y)*.5,.088,p.height-y,.152,fumed,.064)
}

export function devonportRoof(b,e,low){
  b.at(e.cx,low,e.cz,e.yaw,()=>{
    const l=-10.891,r=19.541,u=-7.267,base=5.603,top=8.089
    const cover=(a,y,c,h)=>{
      const length=Math.hypot(u-a,top-y)
      const A=[l,y,a],B=[r,y,a],C=[r,h,c],D=[l,h,c]
      const width=(r-l)/.615
      const uv=[0,0,width,0,width,length/.615,0,length/.615]
      if(a>c)b.face('roof',iron,A,B,C,D,uv)
      else b.face('roof',iron,B,A,D,C,uv)
      b.box((l+r)*.5,(base+y)*.5,a,r-l,y-base,.131,cedar,'batten')
      b.box((l+r)*.5,y,a,r-l+.117,.138,.24,steel)
      if(b.level)return
      for(let x=l+.213;x<r;x+=.738)b.line(x,y+.028,a,x,h+.028,c,.039,.043,steel)
    }
    cover(-1.334,6.157,u,top)
    cover(-14.037,6.437,u,top)
    b.box((l+r)*.5,top,u,r-l+.174,.142,.177,steel)
    for(const [x,sign] of [[l,-1],[r,1]]){
      const a=[x,base,-1.334],c=[x,base,-14.037]
      const mid=[x,top,u],e=[x,6.157,-1.334],f=[x,6.437,-14.037]
      const tri=(p,q,r)=>sign>0?b.face('paint',cedar,p,q,r):b.face('paint',cedar,r,q,p)
      tri(a,mid,e);tri(a,c,mid);tri(c,f,mid)
      b.line(...e,...mid,.129,.157,steel)
      b.line(...f,...mid,.129,.157,steel)
    }
    // The smaller reading room and office sit along the park edge.
    b.box(-.731,6.187,-18.338,30.984,1.254,8.864,cedar,'batten')
    b.box(-.743,6.853,-18.344,31.246,.095,9.214,iron,'roof')
  })
}
