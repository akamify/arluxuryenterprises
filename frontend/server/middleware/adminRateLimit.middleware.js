import { rateLimit } from '../http/security.mjs';
export const adminLoginRateLimit=async(req,_res,next)=>{await rateLimit(req,'admin-login',10,15*60*1000);next();};
export const adminApiRateLimit=async(req,_res,next)=>{await rateLimit(req,'admin-api',240,60000);next();};
