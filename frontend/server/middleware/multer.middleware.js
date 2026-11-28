import { httpError } from '../http/security.mjs';
const images=new Set(['image/jpeg','image/png','image/webp','image/avif']);
function uploads({max=5*1024*1024,types=images}={}){
 const check=(req,_res,next,field,many)=>{const files=req.files||[];if(!many&&(files.length>1||files.some(f=>f.fieldname!==field)))throw httpError(400,'Unexpected file field.');for(const file of files){if(!types.has(file.mimetype))throw httpError(415,'Unsupported media type.');if(file.size>max)throw httpError(413,'File is too large.');}if(!many)req.file=files[0];next();};
 return {single:field=>(req,res,next)=>check(req,res,next,field,false),any:()=>(req,res,next)=>check(req,res,next,null,true)};
}
export const productUpload=uploads({max:8*1024*1024,types:new Set([...images,'video/mp4','video/webm'])});
export const imageUpload=uploads();
export const logoUpload=uploads({max:2*1024*1024,types:new Set([...images,'image/svg+xml'])});
export const faviconUpload=uploads({max:2*1024*1024,types:new Set([...images,'image/svg+xml','image/x-icon','image/vnd.microsoft.icon'])});
export const upload=productUpload;
export const validateProductMediaSize=(req,_res,next)=>{if((req.files||[]).some(f=>f.mimetype.startsWith('image/')&&f.size>5*1024*1024))throw httpError(413,'Product images must be 5 MB or smaller.');next();};
