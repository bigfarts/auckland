// The two bronze-framed wall lamps flanking the Princes Street entrance.
// The stone corbel is part of the host wall. Build each leaded glass
// panel, frame and bracket about the measured centre of its backplate.
const bronze=0x453a2d,ridge=0x7a6548,patina=0x4d5044,bracket=0x372f28
export function bronzeLantern(b,x,y,z,yaw){
  if(b.level===3)return
  const d=.184
  b.at(x,y,z,yaw,()=>{
    b.box(0,0,.018,.112,.384,.047,bracket,'metal')
    for(const h of [-.221,.221]){
      b.box(0,h,.051,.053,.053,.147,bronze,'metal')
      if(!b.level)b.line(0,h*.57,.03,0,h,.128,.021,.018,patina,'metal')
    }
    const edge=(h,r,r2,t,col)=>b.pipe([0,h,d],[0,h+t,d],r,col,'metal',r2,8)
    const p=(i,r,h)=>[r*Math.sin(i*Math.PI*.25),h,d+r*Math.cos(i*Math.PI*.25)]
    for(let j=0;j<8;j++){
      const i=j-.5
      const honey=[0xe9cb91,0xeacc8b,0xdfbb82,0xe1c28c][j%4]
      b.face('archSign',honey,p(i,.093,-.231),p(i+1,.093,-.231),p(i+1,.093,.247),p(i,.093,.247))
      b.pipe(p(i,.093,-.239),p(i,.093,.247),.011,bronze,'metal',.012,5,false)
      if(!b.level){
        b.pipe(p(i,.104,-.226),p(i,.104,.242),.0037,ridge,'metal',.0037,4,false)
        for(const h of [-1,1]){
          const u=h>0?.244:-.227
          b.pipe(p(i,.096,u),p(i+.5,.091,u-h*.057),.005,bronze,'metal',.004,4,false)
          b.pipe(p(i+1,.096,u),p(i+.5,.091,u-h*.057),.005,bronze,'metal',.004,4,false)
        }
      }
    }
    edge(-.302,.028,.114,.049,bronze)
    edge(-.253,.114,.109,.027,patina)
    edge(.242,.106,.119,.027,patina)
    edge(.269,.119,.029,.057,bronze)
    edge(.326,.034,.013,.047,ridge)
    edge(-.371,.013,.036,.069,ridge)
    if(!b.level){
      for(const h of [-.252,.263])edge(h,.121,.121,.008,ridge)
      edge(-.361,.024,.024,.022,bronze)
      edge(.333,.029,.019,.016,patina)
    }
    const at=b.worldPoint(0,0,d)
    b.canopyLights??=[]
    b.canopyLights.push([at.x,at.z,at.y,2.41,yaw,1,6])
  })
}
