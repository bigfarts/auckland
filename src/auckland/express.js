import {Freeways} from './freeways.js'
// The walking layer owns motorways in 60 m blocks. Build the identical
// running surface out to the horizon from the same two end cross sections.
// The extra 30 m on each side is for earthworks on adjacent terrain sheets.
const key=(i,j)=>i*8192+j
export class Earthworks{
  constructor(raw){
    const fw=this.fw=new Freeways(raw)
    this.map=new Map()
    const view=fw.data
    for(const route of new Set(Array.from(fw.index.values()).flat())){
      const end=route.first+route.count
      for(let m=route.first+1;m<end;m++){
        const p=fw.start+36*m
        const x=(view.getInt32(p-36,true)+view.getInt32(p,true))*.005
        const z=(view.getInt32(p-32,true)+view.getInt32(p+4,true))*.005
        for(let i=Math.floor((x-36)/1200);i<=Math.floor((x+36)/1200);i++)
          for(let j=Math.floor((z-36)/1200);j<=Math.floor((z+36)/1200);j++){
            const k=key(i,j)
            if(!this.map.has(k))this.map.set(k,[])
            this.map.get(k).push(m)
          }
      }
    }
  }
  shape(ground,i,j){
    const list=this.map.get(key(i,j))
    if(!list)return
    const {position,colour,n}=ground
    const x0=i*1200,z0=j*1200
    const points=[],owners=[],profile=[],uv=[],index=[]
    const fw=this.fw
    let current=-2,prev=null
    for(const m of list){
      const a=m===current+1?prev:fw.station(m-1),c=fw.station(m)
      current=m;prev=c
      const x=.5*(a.x+c.x),z=.5*(a.z+c.z)
      const y=.5*(a.y+c.y)
      const roof=a.roof&&c.roof
      const lift=.5*(a.lift+c.lift)
      if(!roof&&lift<2.8&&lift> -4.59){
        const r=Math.max(a.left,c.left,a.right,c.right)+12.75
        for(let q=Math.max(0,Math.ceil((z-z0-r)/12));q<=Math.min(n-1,(z-z0+r)/12);q++)
          for(let p=Math.max(0,Math.ceil((x-x0-r)/12));p<=Math.min(n-1,(x-x0+r)/12);p++){
            const cx=p*12+x0-x,cz=q*12+z0-z
            const w=a.nx*cx+a.nz*cz,l=a.nx*cz-a.nz*cx
            const gap=Math.hypot(Math.max(0,Math.abs(w)-(w<0?a.right:a.left)),l)
            if(gap>12.51)continue
            const k=q*n+p
            const bed=y+a.bank*w
            const h=position[k*3+1]
            if(h>bed+7.65||h<bed-3.138)continue
            if(h>=bed-1.7){
              position[k*3+1]=Math.min(h,bed-.284+Math.max(0,gap-7)*.217)
              colour[k*4+3]=0
            }
          }
      }
      if(x<x0||z<z0||x>=x0+1200||z>=z0+1200)continue
      const bx=60*Math.floor(x/60)+30,bz=60*Math.floor(z/60)+30
      const point=(s,r,h,kind)=>{
        points.push(s.x+s.nx*r,s.y+.052+s.bank*r+h,s.z+s.nz*r)
        owners.push(bx,bz)
        profile.push(s.half,s.lane,kind)
        uv.push(r,s.len)
      }
      const face=(l,h,r,v,k)=>{
        const start=points.length/3
        point(a,l[0],h,k);point(c,l[1],h,k);point(c,r[1],v,k);point(a,r[0],v,k)
        index.push(start,start+1,start+2,start,start+2,start+3)
      }
      const left=[a.left,c.left],right=[-a.right,-c.right]
      face(right,0,left,0,roof?-1:0)
      const slab=lift>1.5?1.175:.408
      if(lift>1.5)face(left,-slab,right,-slab,1)
      if(roof)face(left,5.58,right,5.58,1)
      for(const [mask,edge] of [[1,right],[2,left]]){
        const wall=(a.wall&mask)&&(c.wall&mask)
        face(edge,-slab,edge,roof?5.58:wall?.819:0,roof?1:2)
        if(roof||!wall)continue
        face(edge,.819,edge.map(t=>t+(mask===1?.275:-.275)),.819,3)
      }
      if(!roof&&lift>3&&Math.floor((a.len-14.1)/35.88)!==Math.floor((c.len-14.1)/35.88)){
        const foot=y-lift-.48,head=y-slab
        // A low polygon solid section, with its own normals at the corners.
        const leg=[[x-.92,z-.92],[x+.92,z-.92],[x+.92,z+.92],[x-.92,z+.92]]
        const start=points.length/3
        for(const [u,v] of leg){
          for(const h of [foot,head]){
            points.push(u,h,v);owners.push(bx,bz);profile.push(1,1,4);uv.push(0,0)
          }
        }
        for(let t=0;t<8;t+=2){
          const l=start+t,r=start+(t+2)%8
          index.push(l,l+1,r+1,l,r+1,r)
        }
      }
    }
    if(!points.length)return
    return {points:Float32Array.from(points),owners:Float32Array.from(owners),
      profile:Float32Array.from(profile),uv:Float32Array.from(uv),
      index:points.length>=196605?Uint32Array.from(index):Uint16Array.from(index)}
  }
}
