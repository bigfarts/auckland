import {tamakiShelves} from './coastal-tamaki-sites.js'
import {alongshore,nearBoardwalk} from './coastal-boardwalk-level.js'

// The last few metres of the old footway survey run downhill onto
// open sand. Meet the stairs and revetment at their actual landings.
export function boardwalkPaint(g,{cx,cz,size}){
  const r=size*.5+18
  if(!nearBoardwalk(cx,cz,r))return
  g.save()
  g.fillStyle='#009c00'
  for(const {segments} of alongshore){
    // The eastern and western ends of the beach have bare basalt
    // parapets. Only project sand onto the back of the beach itself.
    g.beginPath()
    for(const {a,b,style} of segments){
      const beach=a.x<7582||a.x>=8148&&a.x<8249.9||a.x>8701&&a.x<8760||a.x>9176
      if(!beach&&(style==='stone'||style==='cross')||b.x<cx-r||a.x>cx+r||Math.abs(a.z-cz)>r)continue
      const d=beach?9.538:4.868
      g.moveTo(a.x+a.nx*.33,a.z+a.nz*.33)
      g.lineTo(b.x+b.nx*.33,b.z+b.nz*.33)
      g.lineTo(b.x-b.nx*d,b.z-b.nz*d)
      g.lineTo(a.x-a.nx*d,a.z-a.nz*d)
      g.closePath()
    }
    g.fill()
  }
  for(const {p} of tamakiShelves(cx,cz,r)||[]){
    g.beginPath();g.fillStyle='#009cff'
    for(let i=0;i<p.length;i+=2)g.lineTo(p[i]*.1,p[i+1]*.1)
    g.closePath();g.fill()
  }
  g.restore()
}

// The coastal shared path is behind the kerb. Along the narrow points
// a cycle lane and sealed shoulder connect directly to the traffic lane.
function cycleShoulder(g,a,b){
  if(a.x<7558||a.x>=8022&&a.x<8701||a.x>=9183)return
  const lane=a.x<8015&&a.x>=7570||a.x>=8820&&a.x<9145
  const thick=x=>x>9160?6.443:x>8743?7.971:x>7655&&x<7750?9.479:8.614
  const band=(d,e,u,v,col)=>{
    g.fillStyle=col
    g.beginPath()
    g.moveTo(a.x+a.nx*d,a.z+a.nz*d)
    g.lineTo(b.x+b.nx*e,b.z+b.nz*e)
    g.lineTo(b.x+b.nx*v,b.z+b.nz*v)
    g.lineTo(a.x+a.nx*u,a.z+a.nz*u)
    g.closePath();g.fill()
  }
  band(a.w-.34,b.w-.34,thick(a.x),thick(b.x),a.x>=9156?'#00ff00':'#ff0000')
  if(lane)band(a.w+1.523,b.w+1.523,a.w+1.636,b.w+1.636,'#ff00ff')
}
export function tamakiShoulder(g,{cx,cz,size}){
  const r=size*.5+18
  if(!nearBoardwalk(cx,cz,r))return
  g.save()
  for(const {segments} of alongshore){
    for(const {a,b,style} of segments){
      if(style!=='stone'||b.x<cx-r||a.x>cx+r||Math.abs(a.z-cz)>r)continue
      cycleShoulder(g,a,b)
    }
  }
  g.restore()
}
