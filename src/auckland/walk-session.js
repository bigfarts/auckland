// Room invitations live in the link fragment, outside HTTP requests.
// The WebTransport endpoint sees the room only after an explicit join.
const roomKey=/^[a-f0-9]{32}$/
const validID=id=>Number.isInteger(id)&&id>0&&id<=0xffffffff
const loopback=host=>['localhost','127.0.0.1','[::1]'].includes(host)

export function newRoom(){
  return Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
}

export function endpoint(address){
  let url
  try{url=new URL(address)}catch{return}
  if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||
    !['/','/walk'].includes(url.pathname))return
  url.pathname='/walk'
  url.search=url.hash=''
  return url.href
}

export function invitation(value){
  let data
  try{data=new URLSearchParams(new URL(value).hash.slice(1))}catch{return}
  const room=data.get('walk'),url=endpoint(data.get('via'))
  if(url&&roomKey.test(room))return {room,url}
}

export function shareWalk(page,{room,url}){
  if(!roomKey.test(room)||!endpoint(url))throw Error('Invalid walk')
  const link=new URL(page)
  link.hash=new URLSearchParams({walk:room,via:endpoint(url)})
  return link.href
}

// Only the local viewer can read the fingerprint of its own development
// server. Never accept a certificate or fingerprint from an invitation.
export function localEndpoint(url){
  return !!url&&loopback(new URL(url).hostname)
}
export function localViewer(page){
  return loopback(page.hostname)&&['http:','https:'].includes(page.protocol)
}
export async function localServer(){
  if(!localViewer(location))return
  try{
    const r=await fetch('./server/walk.local.json',{cache:'no-store',mode:'same-origin',redirect:'error',signal:AbortSignal.timeout(2200)})
    if(!r.ok)return
    const data=await r.json()
    const url=endpoint(data.url)
    if(!url||!localEndpoint(url)||!(/^[0-9a-f]{64}$/).test(data.pin)||!(Date.parse(data.expires)>Date.now()))return
    return {url,pin:Uint8Array.from(data.pin.match(/../g),s=>parseInt(s,16))}
  }catch{/* No local server. The hosted viewer uses ordinary HTTPS trust. */}
}

export const validName=name=>typeof name==='string'&&/^[\p{Alphabetic}\p{N}\u0300-\u036f .'’_-]{0,20}$/u.test(name)
function membership(line){
  const {v,self,members,error}=JSON.parse(line)
  if(error==='full')return null
  if(v!==1||!validID(self)||!Array.isArray(members)||members.length>16)throw Error('Invalid walk')
  const known=new Map()
  for(const {id,name,colour} of members){
    if(!validID(id)||known.has(id)||!name||!validName(name)||!Number.isInteger(colour)||colour<0||colour>0xffffff)
      throw Error('Invalid member')
    known.set(id,{id,name,colour})
  }
  if(!known.has(self))throw Error('Missing member')
  return {self,known}
}

// AK v1 uses NZTM offsets in metres. 28 bytes out, with a server-assigned
// four-byte sender on each incoming sample. No player controls another's ID.
export function encodePose(seq,{x,alt,z,yaw,pitch,mode}){
  const bytes=new Uint8Array(28),d=new DataView(bytes.buffer)
  bytes.set([65,75,1,mode])
  d.setUint32(4,seq,true)
  d.setFloat32(8,x,true)
  d.setFloat32(12,alt,true)
  d.setFloat32(16,z,true)
  d.setFloat32(20,Math.atan2(Math.sin(yaw),Math.cos(yaw)),true)
  d.setFloat32(24,Math.min(Math.PI/2,Math.max(-Math.PI/2,pitch)),true)
  return bytes
}

export function readPoses(bytes,known,self,apply){
  if(!bytes.length||bytes.length%32||bytes.length>15*32)return
  const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  for(let k=0;k<bytes.length;k+=32){
    const id=d.getUint32(k,true)
    const member=known.get(id)
    if(id===self||!member||d.getUint16(k+4)!==0x414b||d.getUint8(k+6)!==1)continue
    const mode=d.getUint8(k+7),seq=d.getUint32(k+8,true)
    if(mode>2||member.last!==undefined&&((seq-member.last)|0)<=0)continue
    const x=d.getFloat32(k+12,true),alt=d.getFloat32(k+16,true),z=d.getFloat32(k+20,true)
    const yaw=d.getFloat32(k+24,true),pitch=d.getFloat32(k+28,true)
    if(!(Math.abs(x)<=150000&&Math.abs(z)<=150000&&Math.abs(alt)<=1200&&Math.abs(yaw)<=3.142&&Math.abs(pitch)<=1.571))continue
    member.last=seq
    apply(id,{x,z,alt,yaw,pitch,mode},seq)
  }
}

export function walkConnection({url,room,name,pin},{roster,moved,ended}){
  if(!window.WebTransport)throw Error('This browser does not support WebTransport.')
  if(!roomKey.test(room)||!validName(name)||endpoint(url)!==url)throw Error('Check the name and server address.')
  const options={allowPooling:false,requireUnreliable:true}
  if(pin){
    if(!localViewer(location)||!localEndpoint(url))throw Error('Local certificate unavailable.')
    options.serverCertificateHashes=[{algorithm:'sha-256',value:pin}]
  }
  const transport=new WebTransport(url,options)
  let active=true,self,writer,known=new Map(),sending=false,seq=0
  const started=performance.now()
  const deadline=setTimeout(()=>finish('No response. Check the server address and UDP access.'),14000)
  function finish(reason){
    if(!active)return
    active=false
    clearTimeout(deadline)
    try{transport.close()}catch{}
    ended(reason)
  }
  const failed=()=>finish(self?'The connection ended. Rejoin to resume your walk.':'Could not reach the WebTransport server. Check its address and UDP access.')
  transport.closed.then(info=>info.closeCode===2?finish('This walk is full. Up to 16 people can join.'):failed(),failed)
  async function readMotion(){
    const reader=transport.datagrams.readable.getReader()
    while(active){
      const {done,value}=await reader.read()
      if(done)return failed()
      if(active&&self)readPoses(value,known,self,moved)
    }
  }
  async function start(){
    await transport.ready
    if(!active)return
    if(transport.reliability==='reliable-only')return finish('This connection does not support WebTransport datagrams.')
    const dg=transport.datagrams
    if('outgoingMaxAge' in dg)dg.outgoingMaxAge=240
    if('incomingMaxAge' in dg)dg.incomingMaxAge=650
    writer=(dg.createWritable?dg.createWritable():dg.writable).getWriter()
    readMotion().catch(failed)
    const stream=await transport.createBidirectionalStream()
    const hello=stream.writable.getWriter()
    await hello.write(new TextEncoder().encode(JSON.stringify({v:1,name,room})))
    await hello.close()
    const reader=stream.readable.getReader(),decoder=new TextDecoder('utf-8',{fatal:true})
    let carry=''
    while(active){
      const {done,value}=await reader.read()
      if(done)return failed()
      if(!active)return
      carry+=decoder.decode(value,{stream:true})
      let end
      while((end=carry.indexOf('\n'))>=0){
        if(end>4096)throw Error('Oversize roster')
        const next=membership(carry.slice(0,end))
        if(!next)return finish('This walk is full. Up to 16 people can join.')
        if(self&&next.self!==self)throw Error('Changed visitor ID')
        for(const [id,p] of next.known)p.last=known.get(id)?.last
        known=next.known
        self=next.self
        clearTimeout(deadline)
        roster(known.get(self),[...known.values()].filter(m=>m.id!==self))
        carry=carry.slice(end+1)
      }
      if(carry.length>4096)throw Error('Oversize roster')
    }
  }
  start().catch(failed)
  return {
    leave:()=>finish(''),
    send(pose,time=performance.now()){
      if(!active||!self||sending)return false
      sending=true
      // Use elapsed milliseconds as the sequence. It orders datagrams
      // across wrap, without sending a wall clock or adding more bytes.
      seq=Math.max(seq+1,Math.round(time-started))
      writer.write(encodePose(seq,pose)).then(()=>{sending=false},failed)
      return true
    }
  }
}
