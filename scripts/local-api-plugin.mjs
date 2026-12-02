import handler from '../api/academy.js';
export function localAcademyApi(){
 return {name:'lumia-local-api',apply:'serve',configureServer(server){
  server.middlewares.use('/api/academy',async(req,res)=>{
   res.status=code=>{res.statusCode=code;return res;};
   res.json=value=>{res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(value));};
   const chunks=[];let size=0;
   for await(const chunk of req){size+=chunk.length;if(size>4096){res.status(413).json({error:'요청이 너무 큽니다.'});return;}chunks.push(chunk);}
   req.body=Buffer.concat(chunks).toString('utf8');
   await handler(req,res);
  });
 }};
}
