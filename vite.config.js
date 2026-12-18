import {defineConfig} from 'vite'
import {devModules} from './scripts/dev-modules.mjs'
import {createReadStream,stat} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'

// Survey scripts contain a single inert base64 string. Bypass module
// transforms and inline source maps. The portable file reader gets the
// same bytes as the development server.
const regionData={
  name:'auckland-survey',
  // Vite serves public at its web root. Plain static servers use the
  // directory exactly as checked in, including its relative asset URLs.
  transformIndexHtml:{order:'pre',handler:html=>html.replaceAll('./public/','./')
    .replace('src="./src/launch.js"','src="./src/main.js"')},
  configureServer(server){
    server.middlewares.use((req,res,next)=>{
      const path=req.url.split('?')[0]
      if(!/^\/Auckland-data\/(?:[a-z]+\/)?[-_a-z0-9]+\.js$/.test(path))return next()
      if(req.method!=='GET'&&req.method!=='HEAD')return next()
      const name=join(server.config.root,path)
      stat(name,(err,file)=>{
        if(err||!file.isFile()){res.statusCode=404;res.end();return}
        const tag='"'+file.size+'-'+file.mtimeMs+'"'
        res.setHeader('ETag',tag)
        res.setHeader('Cache-Control','no-cache')
        res.setHeader('Content-Type','text/javascript; charset=utf-8')
        if(req.headers['if-none-match']===tag){res.statusCode=304;res.end();return}
        res.setHeader('Content-Length',file.size)
        if(req.method==='HEAD'){res.end();return}
        const source=createReadStream(name)
        res.once('close',()=>source.destroy())
        source.once('error',e=>res.destroy(e))
        source.pipe(res)
      })
    })
  }
}

export default defineConfig({
  plugins:[devModules(),regionData],
  base:'./',
  // File URLs need classic blob workers. Preserve module scoping in
  // the inline scripts too. Otherwise a block-scoped function can
  // overwrite an unrelated helper with the same minified name.
  worker:{format:'iife',rolldownOptions:{output:{banner:'"use strict";'}}},
  server:{hmr:false,host:'127.0.0.1',strictPort:true,watch:{ignored:['**/Auckland-data/**','**/screens/**','**/stills/**']}},
  resolve:{alias:[{find:/^\.\/workers\.js$/,replacement:fileURLToPath(new URL('./scripts/inline-workers.js',import.meta.url))}]},
  optimizeDeps:{noDiscovery:true,include:['three','three/addons/postprocessing/Pass.js','three/addons/libs/fflate.module.js']},
  // The standalone reader consumes one script. The five local survey
  // datasets embedded in it account for about 1.4 MB before compression.
  build:{modulePreload:false,chunkSizeWarningLimit:2250}
})
