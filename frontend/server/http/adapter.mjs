import { Writable } from 'node:stream';
import { httpError, validatePayload } from './security.mjs';
export class HandlerResponse extends Writable {
  constructor(){super();this.statusCode=200;this.headers=new Headers({'cache-control':'no-store','x-content-type-options':'nosniff'});this.chunks=[];}
  _write(chunk,_encoding,callback){this.chunks.push(Buffer.from(chunk));callback();}
  status(code){this.statusCode=code;return this;}
  setHeader(name,value){this.headers.set(name,String(value));return this;}
  getHeader(name){return this.headers.get(name);}
  get headersSent(){return this.writableEnded;}
  json(value){this.headers.set('content-type','application/json; charset=utf-8');if(this.statusCode>=500&&this.statusCode!==503)value={status:false,message:'The service is temporarily unavailable. Please try again.'};this.end(JSON.stringify(value));return this;}
  send(value){if(typeof value==='object'&&!Buffer.isBuffer(value))return this.json(value);if(!this.headers.has('content-type'))this.headers.set('content-type',Buffer.isBuffer(value)?'application/octet-stream':'text/plain; charset=utf-8');this.end(value);return this;}
  async response(head=false){if(!this.writableEnded)await new Promise((resolve,reject)=>{this.once('finish',resolve);this.once('error',reject);});return new Response(head?null:Buffer.concat(this.chunks),{status:this.statusCode,headers:this.headers});}
}
export async function readBytes(request,limit){
  if(Number(request.headers.get('content-length')||0)>limit)throw httpError(413,'Upload too large. Use signed media upload for large files.');
  const chunks=[];let size=0;const reader=request.body?.getReader();if(!reader)return Buffer.alloc(0);
  while(true){const{done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();throw httpError(413,'Request is too large.');}chunks.push(Buffer.from(value));}
  return Buffer.concat(chunks);
}
export async function readHandlerRequest(request){
  const url=new URL(request.url),headers=Object.fromEntries(request.headers.entries());
  const req={method:request.method,headers,originalUrl:url.pathname+url.search,query:Object.fromEntries(url.searchParams),params:{},body:{},files:[],ip:(headers['x-forwarded-for']||'local').split(',')[0].trim(),socket:{remoteAddress:'local'}};
  if(!['GET','HEAD'].includes(request.method)){
    const type=headers['content-type']||'';
    const bytes=await readBytes(request,type.includes('multipart/form-data')?8*1024*1024:1024*1024);
    if(type.includes('multipart/form-data')){
      const form=await new Request(request.url,{method:'POST',headers:{'content-type':type},body:bytes}).formData();let fields=0;
      for(const[key,value]of form.entries()){
        if(typeof value==='string'){if(++fields>100)throw httpError(413,'Too many fields.');req.body[key]=value;}
        else {if(req.files.length>=40)throw httpError(413,'Too many files.');req.files.push({fieldname:key,originalname:value.name,mimetype:value.type,size:value.size,buffer:Buffer.from(await value.arrayBuffer())});}
      }
    }else if(bytes.length){if(!type.includes('application/json'))throw httpError(415,'Use application/json or multipart/form-data.');try{req.body=JSON.parse(bytes.toString('utf8'));}catch{throw httpError(400,'Invalid JSON body.');}}
    if(!req.body||Array.isArray(req.body)||typeof req.body!=='object')throw httpError(400,'A JSON object is required.');
    validatePayload(req.body);
  }
  return req;
}
