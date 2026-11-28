import { AsyncLocalStorage } from 'node:async_hooks';
const context=new AsyncLocalStorage();
export function registerTask(promise,label='background task'){
 const handled=Promise.resolve(promise).catch(()=>{console.warn('[AR CLEAN]',label,'failed');});
 const tasks=context.getStore();if(tasks)tasks.push(handled);return handled;
}
export async function withRequestTasks(work){const tasks=[];return context.run(tasks,async()=>{try{return await work();}finally{await Promise.allSettled(tasks);}});}
