import {createReadStream} from 'node:fs'
import {readFile,stat} from 'node:fs/promises'
import {basename,join} from 'node:path'

// Keep the original survey scripts available without Vite transforms or
// source maps. The dev viewer also accepts the same payload as bytes,
// avoiding a base64 round trip and letting the browser decompress in flight.
export function surveyFiles(root){
  return async function serve(req,res,next){
    const path=req.url.split('?')[0]
    if(!/^\/Auckland-data\/(?:[a-z]+\/)?[-_a-z0-9]+\.(?:js|bin)$/.test(path))return next()
    if(req.method!=='GET'&&req.method!=='HEAD')return next()
    try{
      const name=join(root,path.replace(/\.bin$/,'.js'))
      const file=await stat(name)
      if(!file.isFile()){res.statusCode=404;res.end();return}
      const tag='"'+file.size+'-'+file.mtimeMs+'"'
      res.setHeader('ETag',tag)
      res.setHeader('Cache-Control','no-cache')
      res.setHeader('X-Content-Type-Options','nosniff')
      if(req.headers['if-none-match']===tag){res.statusCode=304;res.end();return}
      if(path.endsWith('.js')){
        res.setHeader('Content-Type','text/javascript; charset=utf-8')
        res.setHeader('Content-Length',file.size)
        if(req.method==='HEAD'){res.end();return}
        const source=createReadStream(name)
        res.once('close',()=>source.destroy())
        source.once('error',e=>res.destroy(e))
        source.pipe(res)
        return
      }
      const source=(await readFile(name,'ascii')).trimEnd()
      const prefix='globalThis.loadAuckland("'+basename(name,'.js')+'","'
      if(!source.startsWith(prefix)||!source.endsWith('");'))throw Error('Invalid survey envelope '+path)
      const bytes=Buffer.from(source.slice(prefix.length,-3),'base64')
      if(/^\/Auckland-data\/(?:ortho|detail)\//.test(path)){
        if(bytes.toString('ascii',8,12)!=='WEBP')throw Error('Invalid aerial image '+path)
        res.setHeader('Content-Type','image/webp')
      }else{
        if(bytes[0]!==31||bytes[1]!==139)throw Error('Invalid survey compression '+path)
        res.setHeader('Content-Type','application/octet-stream')
        res.setHeader('Content-Encoding','gzip')
      }
      res.setHeader('Content-Length',bytes.length)
      res.end(req.method==='HEAD'?undefined:bytes)
    }catch(error){
      if(error.code==='ENOENT'){res.statusCode=404;res.end();return}
      next(error)
    }
  }
}
