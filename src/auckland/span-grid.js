import {Build} from '../mesh.js'

// A single long steel face may begin and end inside a gusset plate. Use
// short, uninterrupted panels for transport so the open middle still sees
// the sky. Do not introduce any new caps inside the I-section or shaft.
export class SpanBuild extends Build{
  box(x,y,z,w,h,d,col,id='paint',bottom=1){
    const stone=id==='pierFace'
    const major=Math.max(w,h,d)
    if(!(stone||id==='paint')||major<(stone?3.8:4.76))return super.box(x,y,z,w,h,d,col,id,bottom)
    const lo=[x-w*.5,y-h*.5,z-d*.5],span=[w,h,d]
    const tile=this.mat[id].userData.tile||1
    const n=span.map(t=>Math.ceil(t/(stone?2.67:major>15?3.2:2.38)))
    for(let axis=0;axis<3;axis++){
      const u=(axis+1)%3,v=(axis+2)%3
      for(const side of [0,1]){
        const position=(a,b)=>{
          const p=lo.slice()
          p[axis]+=side*span[axis]
          p[u]+=a*span[u]/n[u]
          p[v]+=b*span[v]/n[v]
          return p
        }
        for(let j=0;j<n[v];j++)for(let i=0;i<n[u];i++){
          const pts=[position(i,j),position(i+1,j),position(i+1,j+1),position(i,j+1)]
          if(!side)pts.reverse()
          const uv=pts.flatMap(p=>[(p[u]-lo[u])/tile,(p[v]-lo[v])/tile])
          const ao=bottom===1||axis===1?null:pts.map(p=>bottom+(1-bottom)*(p[1]-lo[1])/h)
          this.face(id,col,...pts,uv,ao)
        }
      }
    }
  }
}
