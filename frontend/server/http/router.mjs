// A small route registry for migrated domain handlers. No Express app or HTTP proxy.
const clean = value => ('/' + String(value || '').split('/').filter(Boolean).join('/'));
export function Router() {
  const layers=[];
  const router={ layers, use(...args) { const prefix=typeof args[0]==='string'?args.shift():'/';layers.push({type:'use',path:prefix,handlers:args.flat()});return router; } };
  for(const method of ['get','post','put','patch','delete','options','head'])router[method]=(path,...handlers)=>{layers.push({type:'route',method:method.toUpperCase(),path,handlers:handlers.flat()});return router;};
  return router;
}
export function flattenRoutes(router, prefix='', inherited=[]) {
  const routes=[];let middleware=[...inherited];
  for(const layer of router.layers){
    if(layer.type==='use'){
      for(const handler of layer.handlers){
        if(handler?.layers)routes.push(...flattenRoutes(handler,clean(prefix+'/'+layer.path),middleware));
        else if(layer.path==='/'||!layer.path)middleware.push(handler);
        else throw new Error('Unsupported middleware mount: '+layer.path);
      }
    } else routes.push({method:layer.method,path:clean(prefix+'/'+layer.path),handlers:[...middleware,...layer.handlers]});
  }
  return routes;
}
export function matchRoute(routes, pathname, method) {
  const parts=clean(pathname).split('/').filter(Boolean);
  for(const route of routes){
    if(route.method!==method)continue;
    const expected=route.path.split('/').filter(Boolean);if(expected.length!==parts.length)continue;
    const params={};let matched=true;
    for(let i=0;i<parts.length;i++){if(expected[i].startsWith(':'))params[expected[i].slice(1)]=decodeURIComponent(parts[i]);else if(expected[i]!==parts[i]){matched=false;break;}}
    if(matched)return {...route,params};
  }
  return null;
}
export async function runHandlers(handlers, req, res) {
  for(const handler of handlers){
    if(res.writableEnded||res.destroyed)return;
    let continued=false,nextError;
    await handler(req,res,error=>{continued=true;nextError=error;});
    if(nextError)throw nextError;
    if(!continued)return;
  }
}
