// Shared with the primary profile refinement. Keep only the page's
// positive ID deltas, the two survey signatures and the measured planes.
import assert from 'node:assert/strict'

export function pack(rows){
  const bytes=[]
  const byte=n=>{
    assert(Number.isInteger(n)&&n>=0&&n<256)
    bytes.push(n)
  }
  const short=n=>{
    assert(Number.isInteger(n)&&n>=-32768&&n<32768)
    byte(n&255)
    byte((n>>8)&255)
  }
  const digest=n=>{short(n<<16>>16);short(n>>16)}
  let last=0
  for(const q of rows){
    let delta=q.id-last
    assert(delta>0&&delta<0x80000000)
    last=q.id
    while(delta>127){byte((delta&127)|128);delta>>>=7}
    byte(delta)
    short(q.ring[0])
    short(q.ring[1])
    short(q.base)
    digest(q.stamp)
    digest(q.packed)
    byte(q.wall)
    byte(q.peak)
    const count=(q.pitch.length-1)/5
    assert(Number.isInteger(count)&&count>0&&count<=4)
    assert(q.n>=1&&q.n<=3&&[1,2,3].includes(q.shape))
    const flags=q.n+(q.implicit?64:0)
    if(q.kind>2){
      assert(q.shape===3&&count===1&&[4,6,9].includes(q.kind))
      byte(flags+128+4+((q.kind-3)<<3))
    }else{
      assert([1,2].includes(q.kind))
      byte(flags+(q.shape===3?128:(q.shape-1)<<2)+((q.kind-1)<<3)+((count-1)<<4))
    }
    const d=q.pitch
    short(d[0])
    for(let t=1;t<d.length;t+=5){
      assert(d[t]>=-127&&d[t]<128)
      byte(d[t]&255)
      byte(d[t+1])
      short(d[t+2])
      short(d[t+3])
      short(d[t+4])
    }
  }
  return Buffer.from(bytes).toString('base64')
}
