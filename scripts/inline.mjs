// Package a double-clickable viewer. The embedded payloads are inert text,
// never JavaScript source. Decode and release each text node on first use.
import {readFile,open,readdir,rename} from 'node:fs/promises'
import {extname} from 'node:path'
const mime={'.wasm':'application/wasm','.webp':'image/webp','.bin':'application/octet-stream','.jpg':'image/jpeg',
  '.png':'image/png','.mp3':'audio/mpeg','.hdr':'application/octet-stream'}
const file='Auckland.html'
const html=await readFile('dist/index.html','utf8')
const js=html.match(/<script type="module" crossorigin src="\.\/(.*?)"><\/script>/)
const css=html.match(/<link rel="stylesheet" crossorigin href="\.\/(.*?)">/)
if(!js||!css)throw Error('Missing viewer bundle')
const code=await readFile('dist/'+js[1],'utf8')
const stylesheet=await readFile('dist/'+css[1],'utf8')
const notices=await Promise.all(['credits.txt','licenses/vehicles/README.md','licenses/vehicles/LICENSE.txt','licenses/roadgeek/LICENSE']
  .map(path=>readFile('dist/'+path,'utf8')))
const credits=notices.join('\n\n')
const safe=src=>src.replaceAll('</script','<\\/script')
const after=`<script>
(()=>{
  const decode=encoded=>{
    if(Uint8Array.fromBase64)return Uint8Array.fromBase64(encoded)
    const trim=encoded.endsWith('==')?2:encoded.endsWith('=')?1:0
    const bytes=new Uint8Array(encoded.length*3/4-trim)
    for(let offset=0;offset<encoded.length;offset+=65536){
      const part=atob(encoded.slice(offset,offset+65536)),at=offset*3/4
      for(let k=0;k<part.length;k++)bytes[at+k]=part.charCodeAt(k)
    }
    return bytes
  }
  const assets=window.localAssets=Object.create(null)
  for(const element of document.querySelectorAll('script[data-file]')){
    const id=element.dataset.file,type=element.type
    Object.defineProperty(assets,id,{configurable:true,enumerable:true,get(){
      const url=URL.createObjectURL(new Blob([decode(element.textContent)],{type}))
      Object.defineProperty(assets,id,{value:url,enumerable:true})
      element.remove()
      return url
    }})
  }
  const full=document.querySelector('a[href="./credits.txt"]')
  full.href=URL.createObjectURL(new Blob([${safe(JSON.stringify(credits))}],{type:'text/plain;charset=utf-8'}))
})()
</script>
<script type="module">${safe(code)}</script>
</body></html>`
const preview=await readFile('dist/assets/opening.jpg')
const previewPath='src="./assets/opening.jpg"'
if(!html.includes(previewPath))throw Error('Missing opening view')
const start=html.replace(previewPath,'src="data:image/jpeg;base64,'+preview.toString('base64')+'"')
  .replace(js[0],'').replace(css[0],()=>'<style>'+stylesheet+'</style>').split('</body>')[0]
const target=await open(file+'.building','w')
let count=0
try{
  await target.writeFile(start)
  const paths=(await readdir('dist/assets',{recursive:true})).sort()
  for(const path of paths){
    const type=mime[extname(path)]
    if(!type||path==='opening.jpg')continue
    const id=path.replaceAll('\\','/')
    if(!/^[A-Za-z0-9./_-]+$/.test(id))throw Error('Unexpected asset name '+id)
    const data=await readFile('dist/assets/'+path)
    await target.writeFile('<script type="'+type+'" data-file="'+id+'">')
    await target.writeFile(data.toString('base64'))
    await target.writeFile('</script>\n')
    count++
  }
  await target.writeFile(after)
}finally{
  await target.close()
}
await rename(file+'.building',file)
console.log('Bundled',count,'assets in',file)
// Leave an existing bookmarked filename usable, including saved poses.
const old='Freemans Bay.html'
const redirect=await open(old+'.building','w')
try{
  await redirect.writeFile(`<!doctype html><html lang="en-NZ"><meta charset="utf-8"><title>Auckland</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>body{background:#0c2730;display:grid;height:95vh;place-items:center}a{font:32px Georgia,serif;color:white}</style>
<a href="./Auckland.html">Open Auckland</a><script>location.replace('./Auckland.html'+location.search+location.hash)</script></html>`)
}finally{await redirect.close()}
await rename(old+'.building',old)
