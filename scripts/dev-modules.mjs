// Group the browser and worker imports in memory on the dev server.
// The disk sources stay authoritative. Saving a module refreshes the
// graph on the next reload, with no generated files to check in.
import {rolldown} from 'rolldown'
import {createHash} from 'node:crypto'
import {readdir} from 'node:fs/promises'
import {join,relative} from 'node:path'

async function graph(root){
  const workers=(await readdir(join(root,'src/auckland'))).filter(f=>f.endsWith('-worker.js'))
  const build=await rolldown({
    cwd:root,
    input:['src/main.js',...workers.map(f=>'src/auckland/'+f)],
    platform:'browser',
    transform:{define:{'import.meta.env':JSON.stringify({BASE_URL:'/',DEV:true})}},
    logLevel:'silent'
  })
  try{
    const {output}=await build.generate({
      format:'es',entryFileNames:'[name].js',chunkFileNames:'s-[hash].js',sourcemap:true,
      // Shared survey tables made a single 15 MB response. On a cold
      // visit Chrome fetched it once per worker. Keep each table group
      // cacheable and preserve which entries consume each group.
      codeSplitting:{groups:[{
        name:'tables',test:/-data\.js$/,minShareCount:2,entriesAware:true,maxSize:3200000
      }]}
    })
    const result=new Map()
    for(const part of output){
      const data=Buffer.from(part.type==='asset'?part.source:part.code)
      const hash=createHash('sha256').update(data).digest('hex').slice(0,24)
      result.set(part.fileName,{data,etag:'"'+hash+'"'})
    }
    return result
  }finally{await build.close()}
}
export function devModules(){
  const prefix='/@auckland/'
  return {
    name:'auckland-live-sources',apply:'serve',
    config:()=>({server:{preTransformRequests:false}}),
    transformIndexHtml:{order:'pre',handler(html,ctx){
      if(new URL(ctx.originalUrl||ctx.path,'http://localhost').searchParams.has('source'))return html
      return html.replace('src="./src/launch.js"','src="'+prefix+'main.js"')
    }},
    configureServer(server){
      let active,previous,timer
      const root=server.config.root
      function load(){
        if(!active){
          const pending=graph(root)
          active=pending
          pending.catch(()=>{
            if(active===pending)active=null
            if(previous===pending)previous=null
          })
        }
        return active
      }
      function prepare(){
        clearTimeout(timer)
        timer=setTimeout(load,110)
      }
      function reset(event,path){
        if(/^(?:src|vendor)[/\\].*\.(js|json)$/.test(relative(root,path))){
          previous=active||previous
          active=null
          prepare()
        }
      }
      server.watcher.on('all',reset)
      server.httpServer?.once('listening',prepare)
      server.httpServer?.once('close',()=>{
        clearTimeout(timer)
        server.watcher.off('all',reset)
      })
      server.middlewares.use(async(req,res,next)=>{
        if(!req.url.startsWith(prefix)||!['GET','HEAD'].includes(req.method))return next()
        const name=req.url.slice(prefix.length).split('?')[0]
        try{
          const parts=await load()
          const part=parts.get(name)||(await previous)?.get(name)
          if(!part)return next()
          const {data,etag}=part
          res.setHeader('ETag',etag)
          res.setHeader('Cache-Control',name.startsWith('s-')?'max-age=86400, immutable':'no-cache')
          if(req.headers['if-none-match']===etag){res.statusCode=304;res.end();return}
          res.setHeader('Content-Type',name.endsWith('.js')?'text/javascript; charset=utf-8':'application/json')
          res.setHeader('Content-Length',data.length)
          res.end(req.method==='HEAD'?undefined:data)
        }catch(error){
          next(error)
        }
      })
    }
  }
}
