import crypto from 'node:crypto';
import mongoose from 'mongoose';
import Orders from '../../model/orders.model.js';
import PendingOrders from '../../model/pendingOrder.model.js';
import Products from '../../model/product.model.js';
import Addresses from '../../model/addresses.model.js';
import Coupon from '../../model/coupon.model.js';
import StoreSetting from '../../model/storeSetting.model.js';
import { Counter } from '../../model/counter.model.js';
import { evaluatePromo, normalizeCode } from '../../utils/promo.js';
import { httpError } from '../../http/security.mjs';
import { fireAndForgetEmail, sendOrderConfirmationEmail } from '../../config/mailer.js';
import { fireAndForgetSheetSync, syncOrderToGoogleSheets } from '../../services/googleSheetsSync.service.js';

async function sequence(session){const row=await Counter.findOneAndUpdate({key:'order_id'},{$inc:{seq:1}},{upsert:true,returnDocument:"after",session});return row.seq;}
const reply=(res,order)=>res.json({status:true,order_id:order.order_id,local_order_id:order.order_id,payment_method:order.payment_method,amount:order.amount,currency:order.currency,message:'Order confirmed'});
function addressSnapshot(address){return {address:address._id,FullName:address.FullName||address.full_name,phone1:address.phone1||address.phone,phone2:address.phone2||address.alt_phone,address_line1:address.address||address.address_line1,city:address.city,state:address.state,country:address.country,pinCode:address.pinCode||address.postal_code,addressType:address.addressType};}
async function gateway(path,options={}){
 if(!process.env.RAZORPAY_KEY_ID||!process.env.RAZORPAY_KEY_SECRET)throw httpError(503,'Payment gateway is not configured.');
 const response=await fetch('https://api.razorpay.com/v1/'+path,{...options,headers:{'content-type':'application/json',Authorization:'Basic '+Buffer.from(process.env.RAZORPAY_KEY_ID+':'+process.env.RAZORPAY_KEY_SECRET).toString('base64'),...options.headers},signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw httpError(502,'Payment provider could not complete the request.');return response.json();
}
async function priceOrder(body,email,session){
 if(!Array.isArray(body.items)||!body.items.length||body.items.length>20)throw httpError(400,'Valid items required.');
 const address=await Addresses.findOne({address_id:Number(body.address_id),email}).session(session).lean();if(!address)throw httpError(400,'Select one of your delivery addresses.');
 const quantities=new Map();
 for(const item of body.items){const id=Number(item.product_id),qty=Number(item.quantity);if(!Number.isInteger(id)||id<=0||!Number.isInteger(qty)||qty<1||qty>20)throw httpError(400,'Valid product and whole-pack quantity required.');quantities.set(id,(quantities.get(id)||0)+qty);}
 const items=[];let subtotal=0;
 for(const[id,quantity]of quantities){
  if(quantity>20)throw httpError(400,'Maximum 20 packs per product.');
  const product=await Products.findOne({product_id:id,status:'published'}).session(session).lean();
  if(!product)throw httpError(404,'Product is unavailable.');
  if(product.quantity<quantity)throw httpError(409,'The requested quantity is unavailable.');
  const price=Number(product.selling_price??product.price);if(!Number.isFinite(price)||price<=0)throw httpError(409,'Product pricing is unavailable.');
  items.push({product_id:id,product_name:product.name,product:product._id,quantity,price,color:'',size:''});subtotal+=Math.round(price*100)*quantity;
 }
 let promo_snapshot=null,promo_discount=0;const promo_code=normalizeCode(body.promo_code);
 if(promo_code){const promo=await Coupon.findOne({code:promo_code}).session(session).lean();if(!promo)throw httpError(400,'Promo code not found.');const products=await Products.find({product_id:{$in:[...quantities.keys()]}}).session(session).lean();const result=evaluatePromo({promo,items,products,subtotal:subtotal/100});if(!result.ok)throw httpError(400,result.message);promo_snapshot=result.promo;promo_discount=Math.round(result.discountAmount*100);}
 return{items,amount:Math.max(100,subtotal-promo_discount),currency:'INR',promo_code,promo_discount,promo_snapshot,address};
}
async function reserve(items,session){for(const item of items){const result=await Products.updateOne({product_id:item.product_id,status:'published',quantity:{$gte:item.quantity}},{$inc:{quantity:-item.quantity}},{session});if(result.modifiedCount!==1)throw httpError(409,'Stock changed. Please review your order.');}}
async function usePromo(code,session){if(!code)return;const result=await Coupon.updateOne({code,$or:[{usageLimit:0},{usageLimit:{$exists:false}},{$expr:{$lt:['$usedCount','$usageLimit']}}]},{$inc:{usedCount:1}},{session});if(!result.modifiedCount)throw httpError(409,'This promo is no longer available.');}
function notify(order){fireAndForgetEmail(sendOrderConfirmationEmail(order),'order confirmation');fireAndForgetSheetSync(syncOrderToGoogleSheets(order.order_id),'order');}

export const getUserOrders=async(req,res)=>{
 const orders=await Orders.find({user_email:req.user.email}).populate({path:'items.product',select:'name title product_image price selling_price'}).populate('address').sort({createdAt:-1}).lean();
 const settings=await StoreSetting.findOne({key:'default'}).select('shipping.returnWindowDays').lean();
 return res.json({status:true,orders,settings:{returnWindowDays:Number(settings?.shipping?.returnWindowDays||0)}});
};
export const createOrder=async(req,res)=>{
 const email=req.user.email,body=req.body;
 const method=String(body.payment_method||'RAZORPAY').toUpperCase();if(!['RAZORPAY','COD'].includes(method))throw httpError(400,'Invalid payment method.');
 const rawKey=String(body.idempotency_key||crypto.randomUUID());if(!/^[\w-]{16,100}$/.test(rawKey))throw httpError(400,'Invalid checkout key.');
 const checkout_key=crypto.createHash('sha256').update(email+':'+rawKey).digest('hex');
 const existing=await Orders.findOne({checkout_key,user_email:email});if(existing)return reply(res,existing);
 const pending=await PendingOrders.findOne({checkout_key,email});if(pending)return res.json({status:true,key:process.env.RAZORPAY_KEY_ID,amount:pending.amount,currency:pending.currency,order:{id:pending.razorpay_order_id,amount:pending.amount,currency:pending.currency}});
 let quote;await mongoose.connection.transaction(async session=>{quote=await priceOrder(body,email,session);});
 if(method==='COD'){
  let order,created=false;
  await mongoose.connection.transaction(async session=>{
   const prior=await Orders.findOne({checkout_key,user_email:email}).session(session);if(prior){order=prior;return;}
   const fresh=await priceOrder(body,email,session);await reserve(fresh.items,session);await usePromo(fresh.promo_code,session);
   [order]=await Orders.create([{...fresh,address:fresh.address._id,...addressSnapshot(fresh.address),order_id:await sequence(session),checkout_key,user_email:email,status:'confirmed',payment_status:'pending',payment_method:'COD',stockConfirmedAt:new Date(),timeline:[{status:'CONFIRMED',note:'Cash on delivery order placed'}]}],{session});
   created=true;
  });if(created)notify(order);return reply(res,order);
 }
 const remote=await gateway('orders',{method:'POST',body:JSON.stringify({amount:quote.amount,currency:'INR',receipt:checkout_key.slice(0,40),notes:{checkout_key}})});
 await PendingOrders.create({...quote,address:undefined,address_id:quote.address.address_id,email,checkout_key,razorpay_order_id:remote.id});
 return res.json({status:true,key:process.env.RAZORPAY_KEY_ID,order:remote,amount:quote.amount,currency:'INR'});
};

export async function finalizeCapturedPayment(razorpayOrderId,paymentId,email){
 const existing=await Orders.findOne({razorpay_order_id:razorpayOrderId,...(email?{user_email:email}:{})});if(existing)return existing;
 const pending=await PendingOrders.findOne({razorpay_order_id:razorpayOrderId,...(email?{email}:{})}).lean();if(!pending)throw httpError(404,'Pending order not found.');
 const payment=await gateway('payments/'+encodeURIComponent(paymentId));
 if(payment.order_id!==pending.razorpay_order_id||payment.status!=='captured'||Number(payment.amount)!==pending.amount||payment.currency!==pending.currency)throw httpError(409,'Payment is not captured or does not match the saved order.');
 const remote=await gateway('orders/'+encodeURIComponent(razorpayOrderId));if(remote.status!=='paid'||Number(remote.amount_paid)!==pending.amount)throw httpError(409,'Payment settlement is still pending.');
 let order,created=false;
 await mongoose.connection.transaction(async session=>{
  const prior=await Orders.findOne({razorpay_order_id:razorpayOrderId}).session(session);if(prior){order=prior;return;}
  const saved=await PendingOrders.findOne({razorpay_order_id:razorpayOrderId}).session(session);if(!saved)throw httpError(409,'Payment confirmation is being processed. Retry shortly.');
  const address=await Addresses.findOne({address_id:saved.address_id,email:saved.email}).session(session).lean();if(!address)throw httpError(409,'Order address is unavailable. Contact support with your payment ID.');
  await reserve(saved.items,session);await usePromo(saved.promo_code,session);
  [order]=await Orders.create([{order_id:await sequence(session),checkout_key:saved.checkout_key,items:saved.items,amount:saved.amount,currency:saved.currency,promo_code:saved.promo_code,promo_discount:saved.promo_discount,promo_snapshot:saved.promo_snapshot,user_email:saved.email,...addressSnapshot(address),status:'confirmed',payment_status:'paid',payment_method:'Razorpay',razorpay_order_id:razorpayOrderId,razorpay_payment_id:paymentId,stockConfirmedAt:new Date(),timeline:[{status:'CONFIRMED',note:'Captured Razorpay payment verified'}]}],{session});
  await PendingOrders.deleteOne({_id:saved._id},{session});created=true;
 });
 if(created)notify(order);return order;
}
export const confirmPayment=async(req,res)=>{
 const {razorpay_order_id,razorpay_payment_id,razorpay_signature}=req.body;
 if(!/^order_[\w]+$/.test(String(razorpay_order_id))||!/^pay_[\w]+$/.test(String(razorpay_payment_id))||!/^[a-f0-9]{64}$/i.test(String(razorpay_signature)))throw httpError(400,'Valid payment details required.');
 const saved=await PendingOrders.findOne({razorpay_order_id,email:req.user.email}).lean()||await Orders.findOne({razorpay_order_id,user_email:req.user.email}).lean();if(!saved)throw httpError(404,'Order not found.');
 if(!process.env.RAZORPAY_KEY_SECRET)throw httpError(503,'Payment gateway is not configured.');
 const expected=crypto.createHmac('sha256',process.env.RAZORPAY_KEY_SECRET).update(saved.razorpay_order_id+'|'+razorpay_payment_id).digest('hex');
 if(!crypto.timingSafeEqual(Buffer.from(expected),Buffer.from(razorpay_signature)))throw httpError(400,'Invalid payment signature.');
 return reply(res,await finalizeCapturedPayment(saved.razorpay_order_id,razorpay_payment_id,req.user.email));
};
