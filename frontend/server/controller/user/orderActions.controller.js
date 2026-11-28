import Orders from '../../model/orders.model.js';
import { transitionOrder } from '../../services/admin/orderTransition.service.js';
import { httpError } from '../../http/security.mjs';
export const cancelOrder=async(req,res)=>{
 const id=String(req.body.order_id||req.body.id||'');if(!id)throw httpError(400,'Order ID required.');
 const order=await Orders.findOne({user_email:req.user.email,$or:[{order_id:Number(id)||-1},...(/^[a-f\d]{24}$/i.test(id)?[{_id:id}]:[])]});
 if(!order)throw httpError(404,'Order not found.');
 if(!['PENDING','CONFIRMED'].includes(order.status.toUpperCase()))throw httpError(409,'This order can no longer be cancelled.');
 const result=await transitionOrder({orderId:order.order_id,nextStatus:'CANCELLED',note:String(req.body.reason||'Cancelled by customer').slice(0,500)});
 return res.json({status:true,order:result.order,message:result.message});
};
export const lookupPincode=async(req,res)=>{const pin=String(req.params.pin||'');if(!/^\d{6}$/.test(pin))throw httpError(400,'Valid pincode required.');const response=await fetch('https://api.postalpincode.in/pincode/'+pin,{signal:AbortSignal.timeout(8000)});if(!response.ok)throw httpError(502,'Pincode lookup unavailable.');const data=await response.json(),office=data?.[0]?.PostOffice?.[0];if(!office)throw httpError(404,'Pincode not found.');return res.json({status:true,pin,district:office.District,state:office.State,country:office.Country});};
export const estimateDelivery=async(req,res)=>{const pin=String(req.query.pin||'');if(!/^\d{6}$/.test(pin))throw httpError(400,'Valid pincode required.');return res.json({status:true,pin,manual:true,etd_days:null,eta:null,message:'Contact support for delivery availability and timing.'});};
