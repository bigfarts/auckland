// OpenStreetMap places separate fence ways on each edge of Taurarua.
// Their posts are part of the surveyed bridge mesh. Suppress only those
// exact segments, never a parallel fence on a different level.
const edges=new Map()
const id=(x,z)=>Math.round(x*10)*32768+Math.round(z*10)
function line(type,...points){
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i]
    edges.set(id(...a),{type,end:id(...b)})
  }
}
line('deck',[3817.8,-802.8],[3794.4,-777.4],[3791.4,-774],[3788.2,-776.5],[3781.2,-777.5],[3778.2,-759.5])
line('deck',[3807.1,-812],[3817.8,-802.8])
line('deck',[3808.2,-813.5],[3819,-804.4],[3833.1,-821])
line('deck',[3823.1,-829.5],[3833.1,-821])
line('deck',[3824.4,-831.3],[3833.9,-823.1],[3835,-824.2],[3837.3,-822.5],
  [3836.2,-821.2],[3798.9,-777.8],[3795.5,-773.8])
line('deck',[3791,-755.7],[3788.6,-767.6],[3791.2,-770.7],[3793.4,-771.3],[3795.5,-773.8])
line('deck',[3789,-753],[3786.2,-767.6],[3790,-772.2],[3787.1,-774.4],[3783,-774.9],[3779.8,-756.4])
line('deck',[3775.8,-714.6],[3783.2,-724.6])
line('deck',[3781.4,-726],[3774,-715.8])
line('guard',[3793.7,-738.9],[3796,-744.6],[3791,-755.7])
line('guard',[3777.7,-713],[3775.8,-714.6])
line('guard',[3774,-715.8],[3768,-706.3])

// The bay uses a low white tubular edge on cast posts. The taller
// protected sections either side of the coastal landing have vertical
// bars. Retain every existing break in the mapped sea edge.
line('guard',[3820.2,-831.9],[3808.8,-840.5])
line('guard',[3835.5,-819.4],[3844.8,-811.1])
line('pipe',[3808.8,-840.5],[3790.2,-853.8],[3781.2,-859.4],[3771.2,-865.4],[3763.7,-869.8],
  [3757.2,-873.2],[3732.6,-885.4],[3721,-890.5],[3706.3,-896.3],[3695.4,-900.4],[3686.8,-903.6],
  [3675.2,-907],[3664.4,-910.2],[3653.2,-913],[3641.2,-915.6],[3631,-917.8],[3615.8,-920.4],
  [3600.5,-922.5],[3585.6,-924],[3569.6,-925.2],[3554.4,-925.7],[3535.2,-925.6],[3528.6,-925.4])
line('pipe',[3844.8,-811.1],[3856.3,-800],[3872.3,-783.2],[3899.6,-752.4],
  [3916,-732.5],[3931.2,-716],[3937.8,-708.2])

export function tauraFence({ax,az,bx,bz}){
  if(ax<3530||ax>3940||az< -927||az> -704)return
  const q=edges.get(id(ax,az))
  if(q&&q.end===id(bx,bz))return q.type
}

const cast=0xe5e6e2,light=0xdee4e8,foot=0xb0b7b7
export function bayRail(b,e,a,c,high){
  const n=Math.max(1,Math.round((c-a)/(high?1.964:3.257)))
  const h=high?1.067:.463
  const step=(c-a)/n
  let y=e.ground(a)
  for(let i=0;i<=n;i++){
    const u=a+step*i,z=e.ground(u)
    if(i){
      const v=u-step
      if(!b.level)b.pipe([v,y+h,0],[u,z+h,0],high?.032:.026,light,'metal',high?.032:.026,7,false)
      else b.beam(v,y+h,u,z+h,0,.058,.058,light,'metal')
      if(high&&b.level<2){
        b.beam(v,y+.148,u,z+.148,0,.042,.042,light,'metal')
        const bars=Math.max(1,Math.ceil(step/(b.level?.287:.132)))
        for(let j=1;j<bars;j++){
          const t=j/bars
          b.box(v+t*step,y+t*(z-y)+.606,0,.019,.934,.019,light,'metal')
        }
      }
      b.hit((u+v)*.5,0,step,.137)
    }
    if(i<n){
      if(high||b.level)b.box(u,z+h*.5-.057,0,.07,h+.143,.07,cast,'metal')
      else{
        b.box(u,z+.033,0,.184,.122,.184,foot,'pierFace')
        b.pipe([u,z+.068,0],[u,z+.433,0],.077,cast,'metal',.048,7)
        b.pipe([u,z+.416,0],[u,z+.501,0],.061,cast,'metal',.063,7)
        b.pipe([u,z+.502,0],[u,z+.558,0],.047,cast,'metal',.018,7)
      }
    }
    y=z
  }
}
