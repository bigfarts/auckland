// Small lettering and safety plates. No destination or departure time
// is implied by a vessel parked at one of the survey berths.
const rows=['Fullers','AUCKLAND     NEW ZEALAND','EXIT','LIFEJACKETS',
  'PLEASE  WAIT  FOR  CREW','MIND  THE  STEP','STAFF  ONLY','LIFE RING',
  'UPPER DECK','SUN DECK','MAIN DECK','PASSENGER LOUNGE']

export function ferryLettering(){
  const canvas=document.createElement('canvas')
  const ctx=canvas.getContext('2d')
  const w=canvas.width=1024,h=128
  canvas.height=h*rows.length
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  rows.forEach((word,i)=>{
    const y=h*i
    const background=['','','#24755f','#113c69','#1a405b','#efd368','#b43933','#c44a2e',
      '#124766','#155269','#114561','#0f364a'][i]
    if(background){
      ctx.fillStyle=background
      ctx.fillRect(0,y+4,w,h-8)
      ctx.strokeStyle=i===5?'#312f32':'#f9f8f2'
      ctx.lineWidth=3
      ctx.strokeRect(8,y+12,w-16,h-24)
    }
    const size=i===0?109:i===1?89:76
    ctx.font=(i===0?'italic 900 ':'700 ')+size+'px Arial,sans-serif'
    ctx.fillStyle=i===5?'#302b27':i===1?'#3b4954':i===0?'#9b2525':'#fcfbf5'
    const scale=(i===0?966:i===1?992:858)/ctx.measureText(word).width
    ctx.save()
    ctx.translate(w*.5,y+h*.55)
    ctx.scale(scale,1)
    ctx.fillText(word,0,0)
    ctx.restore()
  })
  return canvas
}
export function plate(b,row,x,z,u,v,y,h){
  const low=1-(row+.981)/rows.length,high=1-(row+.019)/rows.length
  b.face('ferryType',0xffffff,[x,y,z],[u,y,v],[u,y+h,v],[x,y+h,z],
    [.003,low,.997,low,.997,high,.003,high])
}
