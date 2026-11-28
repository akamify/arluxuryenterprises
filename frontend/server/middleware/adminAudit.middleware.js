import { writeAdminAudit } from '../utils/adminAudit.js';
export const auditAdminAction=(action,entityType,getEntityId)=>(req,res,next)=>{
 res.auditTasks??=[];res.auditTasks.push(()=>writeAdminAudit(req,{action,entityType,entityId:getEntityId?getEntityId(req,res):req.params.id||'',metadata:{method:req.method,path:req.originalUrl}}));next();
};
