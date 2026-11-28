import crypto from 'node:crypto';
import mongoose from 'mongoose';
export function httpError(statusCode,message){return Object.assign(new Error(message),{statusCode});}
export function assertSameOrigin(request){
  if(['GET','HEAD','OPTIONS'].includes(request.method))return;
  const origin=request.headers.get('origin');
  if(request.headers.get('sec-fetch-site')==='cross-site')throw httpError(403,'Cross-site requests are not allowed.');
  const allowed=new Set([new URL(request.url).origin]);
  if(process.env.APP_ORIGIN)allowed.add(new URL(process.env.APP_ORIGIN).origin);
  if(origin&&!allowed.has(origin))throw httpError(403,'Origin is not allowed.');
}
export function bindCustomerIdentity(req,_res,next){
  const email=req.user?.email;if(!email)throw httpError(401,'Authentication required.');
  req.body={...req.body,email,user_email:email};req.query={...req.query,email};next();
}
export function validatePayload(value,depth=0){
  if(depth>20)throw httpError(400,'Request nesting limit exceeded.');
  if(!value||typeof value!=='object')return;
  for(const [key,child]of Object.entries(value)){if(key.startsWith('$')||['__proto__','constructor','prototype'].includes(key))throw httpError(400,'Invalid request field.');validatePayload(child,depth+1);}
}
const rateSchema=new mongoose.Schema({_id:String,count:Number,expiresAt:Date},{versionKey:false});
rateSchema.index({expiresAt:1},{expireAfterSeconds:0});
const RateLimit=mongoose.models.ArRateLimit||mongoose.model('ArRateLimit',rateSchema);
export async function rateLimit(req,scope,limit=60,windowMs=60000){
  const bucket=Math.floor(Date.now()/windowMs);
  const identity=String(req.body?.email||req.body?.username||'').trim().toLowerCase();
  const keys = identity ? [[`${scope}:identity:${identity}:${bucket}`,limit], [`${scope}:ip:${req.ip}:${bucket}`,limit*5]] : [[`${scope}:ip:${req.ip}:${bucket}`,limit]];
  for (const [key,maximum] of keys) {
    const digest=crypto.createHash('sha256').update(key).digest('hex');
    const row=await RateLimit.findOneAndUpdate({_id:digest},{$inc:{count:1},$setOnInsert:{expiresAt:new Date((bucket+2)*windowMs)}},{upsert:true,returnDocument:'after'});
    if(row.count>maximum)throw httpError(429,'Too many requests. Please try again later.');
  }
}
