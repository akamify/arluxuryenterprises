import { submitApplication } from './controllers/hiring.controller.js';
import { withRequestTasks } from './tasks.mjs';
﻿import { Router, flattenRoutes, matchRoute, runHandlers } from './http/router.mjs';
import { HandlerResponse, readHandlerRequest } from './http/adapter.mjs';
import { assertSameOrigin, httpError, rateLimit } from './http/security.mjs';
import { connectDatabase } from './db.mjs';
import adminRouter from './router/admin/index.js';
import userRouter from './router/user.router.js';
import authRouter from './router/auth.router.js';
import { getPublicSettings } from './controllers/admin/settings.controller.js';
const root=Router();root.post('/api/hiring',submitApplication);root.use('/api/admin',adminRouter);root.use('/api/user',userRouter);root.use('/api/auth',authRouter);root.get('/api/site-settings',getPublicSettings);
export const routes=flattenRoutes(root);
async function dispatchRequest(request){
  try{
    assertSameOrigin(request);
    const url=new URL(request.url),method=request.method==='HEAD'?'GET':request.method;
    const route=matchRoute(routes,url.pathname,method);
    if(!route){const allowed=routes.filter(r=>matchRoute([r],url.pathname,r.method)).map(r=>r.method);return Response.json({status:false,message:allowed.length?'Method not allowed':'API route not found'},{status:allowed.length?405:404,headers:{'cache-control':'no-store',...(allowed.length?{allow:[...new Set(allowed)].join(', ')}:{})}});}
    const req=await readHandlerRequest(request);req.params=route.params;
    await connectDatabase();
    if(url.pathname.startsWith('/api/auth/'))await rateLimit(req,'customer-auth:'+url.pathname,url.pathname.endsWith('send-otp')?5:15,15*60*1000);
    const res=new HandlerResponse();
    await runHandlers(route.handlers,req,res);
    if(!res.writableEnded&&!res.writable){throw httpError(500,'Response interrupted.');}
    const response = await res.response(request.method==='HEAD');
    if(response.ok)for(const task of res.auditTasks||[])await task();
    return response;
  }catch(error){
    const status=error.statusCode||(['ValidationError','CastError','SyntaxError'].includes(error.name)?400:error.code===11000?409:503);
    if(status>=500)console.error('[AR CLEAN API]',error.name||'Error');
    const message=status===503?'Service not configured or database unavailable. Check frontend/.env and server logs.':status>=500?'The request could not be completed.':error.message;
    return Response.json({status:false,message},{status,headers:{'cache-control':'no-store','x-content-type-options':'nosniff'}});
  }
}

export const dispatch = request => withRequestTasks(() => dispatchRequest(request));
