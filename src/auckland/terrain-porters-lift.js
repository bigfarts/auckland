// Through-car lifts beside the stair flights. Supply the lower floor,
// upper deck and roof independently: Porters Avenue falls away on the
// southern side and the two towers are different heights.
const frame=0x636d70,stainless=0xa7aead,shadow=0x283338,glass=0x779597

export function liftTower(b,d,depth,w,ground,roof){
  const z=.5*depth,mid=(roof+ground)*.5,height=roof-ground
  b.at(d,0,-z,0,()=>{
    b.box(0,ground-.217,0,w*2+.043,.509,depth+.034,0x898a84,'plaster',.58)
    b.box(0,roof-.062,0,w*2+.036,.124,depth+.042,frame,'metal')
    for(const s of [-1,1]){
      const x=w*s,t=z*s
      b.face('screenGlass',0xffffff,[x,ground,z],[x,ground,-z],[x,roof,-z],[x,roof,z])
      b.face('screenGlass',0xffffff,[w,ground,t],[-w,ground,t],[-w,roof,t],[w,roof,t])
      b.box(x,mid,0,.068,height,.071,frame,'metal')
      b.box(0,mid,t,.069,height,.067,frame,'metal')
      for(const face of [-1,1])b.box(x,mid,z*face,.101,height,.109,frame,'metal')
      for(const y of [ground+2.644,.034,2.643]){
        b.box(x,y,0,.093,.094,depth,frame,'metal')
        b.box(0,y,t,2*w,.094,.093,frame,'metal')
      }
      b.at(0,s>0?0:ground,t,s>0?0:Math.PI,()=>door(b,w))
      // Steel guide rails and two cross-braced side frames are visible
      // through the outer glazing even at the opposite end of the street.
      const a=s*(w-.261),l=z-.338
      for(const u of [-l,l])b.box(a,mid,u,.134,height,.151,stainless,'metal')
      b.line(a,ground+.37,-l,a,roof-.297,l,.134,.116,frame,'metal')
      b.line(a,ground+.37,l,a,roof-.297,-l,.134,.116,frame,'metal')
      if(b.level!==2){
        b.box(a,mid,.014,.103,height,.213,shadow,'metal')
        for(const y of [ground+3.215,-2.31,1.518]){
          b.box(a,y,0,.129,.115,depth-.55,frame,'metal')
          b.box(0,y,-l*s,2*w-.469,.153,.142,frame,'metal')
        }
      }
    }
    b.box(0,roof-.491,0,w*1.746,.823,depth-.612,0x8c9698,'metal',.41)
    b.box(0,ground+1.512,0,w*1.544,2.967,depth-.935,0x94a5a3,'metal',.64)
    if(b.level===2)return
    for(const s of [-1,1]){
      const x=s*(w-.626)
      b.box(x,-1.441,.421,.184,3.016,1.037,0x899295,'metal',.65)
      for(let i=0;i<4;i++){
        const u=i*.089
        b.pipe([x,ground+2.926,u],[x,roof-.428,u],.017,shadow,'metal',.017,5)
      }
    }
    if(!b.level)for(let i=0;i<8;i++){
      const y=roof-.888+i*.093
      for(const s of [-1,1])b.box(0,y,(z-.286)*s,w*1.724,.043,.152,stainless,'metal')
    }
  })
}

function door(b,w){
  // Local +z points out of the tower at both levels.
  b.box(0,1.248,.028,1.831,2.496,.178,stainless,'metal',.75)
  b.box(0,2.654,.831,w*2-.304,.16,1.922,frame,'metal',.72)
  b.box(0,1.166,.121,1.462,2.314,.062,shadow,'metal')
  b.box(0,.036,.206,1.629,.045,.216,0x777c7e,'metal')
  for(const s of [-1,1]){
    b.box(s*.86,1.211,.179,.129,2.422,.187,frame,'metal')
    b.box(s*.358,1.117,.166,.689,2.194,.083,stainless,'metal',.74)
    if(b.level===2)continue
    b.box(s*.358,1.329,.213,.398,1.546,.022,shadow,'metal')
    b.box(s*.358,1.329,.227,.343,1.491,.012,glass,'podGlass')
    b.box(s*(w-.227),1.326,.114,.147,2.652,.193,frame,'metal')
    b.line(s*(w-.471),2.593,.267,s*(w-.471),2.593,1.705,.059,.119,0xffedc5,'stationLight')
  }
  if(b.level)return
  b.box(0,2.359,.197,.41,.13,.048,shadow,'metal')
  b.box(-1.135,1.259,.045,.219,2.518,.106,stainless,'metal',.64)
  b.box(-1.135,1.07,.118,.193,.396,.093,frame,'metal')
  b.box(-1.135,1.079,.171,.137,.254,.028,shadow,'metal')
  b.pipe([-1.135,1.089,.187],[-1.135,1.089,.206],.047,0x9eecbb,'stationLight',.047,12)
  b.box(-1.135,1.718,.125,.301,.351,.112,0x2171ad,'metal')
  b.box(-1.135,1.718,.189,.034,.226,.023,0xf4f5ea)
  for(const s of [-1,1])b.line(-1.135,1.831,.189,-1.135+.079*s,1.741,.189,.033,.023,0xf4f5ea)
}
