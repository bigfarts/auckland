// Outside the Karekare appliance hall. The pale tank top and inlet are
// visible from above. Heights are absolute NZVD2016 metres, keeping the
// lid and the shallow cone above their partly buried circular footing.
export function supplyTank(b){
  const x=-22378.696,z=14262.388,r=1.79
  const steps=b.level===0?28:b.level===1?18:10
  const foot=Math.min(b.ground(x,z)-.55,285.77)
  const ring=(y,h,w,d,tint,cap=false)=>
    b.pipe([x,y,z],[x,h,z],w,tint,'paint',d,steps,cap)
  ring(foot,289.025,r,r,0xd2d1c3)
  ring(289.025,289.375,r+.032,.061,0xe7e6df,true)
  if(b.level<2){
    ring(289.004,289.061,r+.049,r+.049,0xa5a9a6)
    ring(286.022,286.16,r+.014,r+.014,0x98998e)
    const eave=[-22382.74,290.309,14263.41]
    const elbow=[-22381.993,289.616,14263.47]
    const inlet=[x-.817,289.412,z+1.022]
    for(const [a,d] of [[eave,elbow],[elbow,inlet],[inlet,[inlet[0],289.058,inlet[2]]]])
      b.pipe(a,d,.069,0xc7c8bf,'paint',.069,8,false)
  }
  // Four crossed strips stay within seven centimetres of the circular
  // shell, including oblique approaches.
  for(let i=0;i<4;i++)b.hit(x,z,3.416,1.373,i*Math.PI/4)
}
