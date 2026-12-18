// Analytical fit of the main library roof and the four lower wings to
// class 6 laser returns. Preserve the shallow barrel section at all LODs.
const sheet=0x898787,pitch=0x898584,iron=0xbcbdbb,shadow=0x474a49
const lead=0x474749,roof=0x858280,white=0xe1e0d6
const north=(u,v)=>81.6992+.0007*u-.0271*v
const west=(u,v)=>82.6281-.0145*u+.0005*v
const south=(u,v)=>82.945+.0011*u+.0268*v
const central=(u,v)=>83.688-.039*Math.abs(v+22.897)-.0004*u
const skirting=(f,p,q,h,col)=>f.face(col,[p[0],h,p[2]],[q[0],h,q[2]],q,p)
function plane(f,y,l,r,a,c,col,fascia){
  const at=(u,v)=>[u,y(u,v),v]
  const p=at(l,c),q=at(r,c),t=at(r,a),s=at(l,a)
  f.face(col,p,q,t,s,27)
  if(fascia)for(const [L,R] of [[p,q],[q,t],[t,s],[s,p]])skirting(f,L,R,fascia,lead)
  if(f.coarse)return
  for(let u=l+.854;u<r-.223;u+=1.041)f.line(at(u,a),at(u,c),.016,0x93918e,.028)
}
function outlet(f,u,v,w,d,y,h){
  f.box(u,y-.076,v,w,.22,d,shadow)
  f.box(u,y+.116,v,w*.756,h-y-.131,d*.83,iron)
  f.box(u,h-.11,v,w+.032,.117,d+.056,0xc4c3ba,white)
  if(!f.coarse){
    for(let a=y+.182;a<h-.168;a+=.117)
      f.box(u,a,v,w*.791,.046,d*.839,0x868880)
  }
}

// The council's 90-module retrofit postdates the imagery. Six north-
// facing strings use the uninterrupted central roof. Their exact layout
// is estimated, kept clear of every measured intake and clerestory.
function solar(f,level){
  const body=0x253344
  for(let k=0;k<6;k++){
    const v=-28.311+1.862*k,a=v+.047,d=v+1.544
    const x=-4.715
    const y=Math.max(central(x,a),central(x,d))+.227
    const pitch=(u,h,t=0)=>[u,y+.174*(h-a)+t,h]
    const n=f.coarse?1:15,w=26.14/n
    for(let i=0;i<n;i++){
      const l=x+w*i,r=l+w-.038
      const p=pitch(l,d),q=pitch(r,d),t=pitch(r,a),s=pitch(l,a)
      f.face(i%4?body:0x293949,p,q,t,s,25)
      if(f.coarse)continue
      f.face(lead,s,t,q,p)
      f.face(iron,p,q,pitch(r,d,-.049),pitch(l,d,-.049))
      if(level)continue
      f.line(p,s,.029,iron)
      f.line(s,t,.014,iron)
      f.line(q,t,.017,iron)
      for(let j=1;j<4;j++){
        const u=l+(r-l)*j*.25
        f.line(pitch(u,d,.003),pitch(u,a,.003),.009,0x7c8a90)
      }
      for(const a0 of [a+.23,d-.195]){
        const bottom=central(l,a0)-.043
        f.box(l+.067,bottom,a0,.068,pitch(l,a0)[1]-bottom,.058,iron)
      }
    }
  }
}
export function ficklingRoofs(b,f){
  plane(f,north,-14.409,24.214,-35.999,-29.81,pitch,82.211)
  plane(f,north,-12.514,24.214,-38.369,-35.999,pitch,82.433)
  plane(f,north,-3.052,24.214,-41.136,-38.369,pitch,82.44)
  plane(f,north,-3.052,8.198,-45.315,-41.136,pitch,82.566)
  plane(f,south,-9.09,18.234,-15.92,-6.397,sheet,82.036)
  plane(f,west,-16.728,-6.741,-29.81,-15.92,roof,82.157)
  for(const [l,r] of [[-6.741,23.368],[23.368,25.075]]){
    const v=l<0?-29.812:-27.11
    for(const [a,c] of [[v,-22.897],[-22.897,-15.918]])
      plane(f,central,l,r,a,c,0x9d9b96,82.29)
    for(const z of [v,-15.918]){
      const h=central(l,z)
      f.box((l+r)/2,h-.082,z,r-l,.131,.289,lead,iron)
    }
  }
  for(const [x,z,w,d,h] of [[.52,-34.79,1.106,.685,84.2],[1.68,-40.11,1.18,.738,84.33],
    [9.96,-34.67,1.24,.75,84.24],[15.44,-40.43,.441,1.012,83.64],[17.19,-35.71,1.07,.526,84.24],
    [4.75,-10.65,1.03,.493,83.65],[7.21,-8.95,1.709,1.022,83.49],[11,-8.7,1.17,.63,84.23]])
    outlet(f,x,z,w,d,(z<-20?north:south)(x,z),h)
  for(const z of [-27.71,-25.283,-23.452,-20.668])
    outlet(f,-11.812,z,.669,.533,west(-11.812,z),83.37)
  solar(f,b.level)
}
