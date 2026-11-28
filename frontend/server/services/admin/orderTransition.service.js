import mongoose from 'mongoose';
import Orders from '../../model/orders.model.js';
import Products from '../../model/product.model.js';
const normalize=value=>String(value||'PENDING').toUpperCase();
const transitions={PENDING:['CONFIRMED','CANCELLED'],CONFIRMED:['SHIPPED','CANCELLED'],SHIPPED:['OUT_FOR_DELIVERY'],OUT_FOR_DELIVERY:['DELIVERED'],DELIVERED:[],CANCELLED:[]};
export const allowedOrderTransitions=status=>transitions[normalize(status)]||[];
export async function transitionOrder({orderId,nextStatus,adminId,note=''}){
 let result;
 await mongoose.connection.transaction(async session=>{
  const order=await Orders.findOne({$or:[{order_id:Number(orderId)||-1},...(/^[a-f\d]{24}$/i.test(String(orderId))?[{_id:orderId}]:[])]}).session(session);
  if(!order)throw Object.assign(new Error('Order not found'),{statusCode:404});
  const current=normalize(order.status),next=normalize(nextStatus);
  if(current===next){result={order,changed:false,message:'Order is already '+next};return;}
  if(!allowedOrderTransitions(current).includes(next))throw Object.assign(new Error('Invalid transition from '+current+' to '+next),{statusCode:409});
  if(next==='CONFIRMED'&&!order.stockConfirmedAt){for(const item of order.items){const update=await Products.updateOne({product_id:item.product_id,quantity:{$gte:item.quantity}},{$inc:{quantity:-item.quantity}},{session});if(update.modifiedCount!==1)throw Object.assign(new Error('Insufficient product stock'),{statusCode:409});}order.stockConfirmedAt=new Date();}
  if(next==='CANCELLED'&&order.stockConfirmedAt&&!order.restockedAt){for(const item of order.items)await Products.updateOne({product_id:item.product_id},{$inc:{quantity:item.quantity}},{session});order.restockedAt=new Date();}
  if(next==='CANCELLED'){if(order.payment_status==='paid')order.refund_status='PENDING';else order.payment_status='cancelled';}
  if(next==='SHIPPED'&&!order.shippedAt)order.shippedAt=new Date();
  order.status=next;order.timeline.push({status:next,note:String(note).slice(0,1000),...(adminId?{adminId}:{})});await order.save({session});result={order,changed:true,message:'Order moved to '+next};
 });return result;
}
