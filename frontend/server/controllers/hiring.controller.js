import crypto from 'node:crypto';
import mongoose from 'mongoose';
import Application from '../model/hiringApplication.model.js';
import StoreSetting from '../model/storeSetting.model.js';
import {sendHiringEnquiryEmail} from '../config/mailer.js';
import {httpError,rateLimit} from '../http/security.mjs';
import {escapeRegex,parsePagination,paginationPayload} from '../utils/adminQuery.js';
import {hiringInterests as interests,hiringExperiences as experiences,hiringStatuses as statuses} from '../../shared/hiring.mjs';
let indexes;
const text=(value,max)=>typeof value==='string'?value.trim().slice(0,max+1):'';
const emailPattern=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
async function notify(id){
 const row=await Application.findOneAndUpdate({_id:id,emailStatus:{$in:['PENDING','FAILED']}},{$set:{emailStatus:'SENDING',emailAttemptedAt:new Date()}},{returnDocument:'after'});
 if(!row)return Application.findById(id);
 try{
  const settings=await StoreSetting.findOne({key:'default'}).select('supportEmail').lean();
  const recipient=(process.env.ENQUIRY_EMAIL||settings?.supportEmail||process.env.NEXT_PUBLIC_SUPPORT_EMAIL||'').trim();
  if(!emailPattern.test(recipient))throw new Error('Enquiry mailbox is not configured.');
  await sendHiringEnquiryEmail(row.toObject(),recipient);
  return await Application.findByIdAndUpdate(id,{$set:{emailStatus:'SENT',emailSentAt:new Date(),emailError:''}},{returnDocument:'after'});
 }catch{
  console.warn('[AR CLEAN hiring] Notification failed; application remains saved.');
  return Application.findByIdAndUpdate(id,{$set:{emailStatus:'FAILED',emailError:'Notification failed. Check ENQUIRY_EMAIL, Brevo sender and authorized server IP.'}},{returnDocument:'after'});
 }
}
export async function submitApplication(req,res){
 await rateLimit(req,'hiring-application',5,60*60*1000);
 if(req.body.website)return res.status(200).json({status:true,message:'Application received.'});
 const body=req.body;
 const data={name:text(body.name,100),email:text(body.email,254).toLowerCase(),phone:text(body.phone,25),city:text(body.city,100),interest:text(body.interest,80),experience:text(body.experience,40),profileUrl:text(body.profileUrl,500),message:text(body.message,3000)};
 if(data.name.length<2||data.name.length>100)throw httpError(400,'Enter your full name (2-100 characters).');
 if(!emailPattern.test(data.email)||data.email.length>254)throw httpError(400,'Enter a valid email address.');
 if(!/^[+\d\s()-]{7,25}$/.test(data.phone)||data.phone.replace(/\D/g,'').length<7||data.phone.replace(/\D/g,'').length>15)throw httpError(400,'Enter a valid phone number.');
 if(data.city.length<2||data.city.length>100)throw httpError(400,'Enter your city.');
 if(!interests.includes(data.interest)||!experiences.includes(data.experience))throw httpError(400,'Select an area of interest and experience.');
 if(data.message.length<20||data.message.length>3000)throw httpError(400,'Tell us about yourself in 20-3000 characters.');
 if(data.profileUrl){try{const url=new URL(data.profileUrl);if(url.protocol!=='https:'||url.username||url.password||data.profileUrl.length>500)throw new Error();}catch{throw httpError(400,'Use a valid HTTPS profile or resume link.');}}
 if(body.consent!==true)throw httpError(400,'Please agree to the application privacy notice.');
 if(!/^[a-f0-9-]{36}$/i.test(String(body.submissionId||'')))throw httpError(400,'Invalid submission. Refresh the page and try again.');
 indexes??=Application.createIndexes().catch(error=>{indexes=undefined;throw error;});await indexes;
 let row;
 try{row=await Application.create({...data,submissionId:body.submissionId,reference:'ARH-'+crypto.randomBytes(5).toString('hex').toUpperCase(),consentAt:new Date()});}
 catch(error){if(error.code!==11000)throw error;row=await Application.findOne({submissionId:body.submissionId});if(!row)throw error;return res.json({status:true,reference:row.reference,message:'Application received.'});}
 await notify(row._id);
 return res.status(201).json({status:true,reference:row.reference,message:'Application received.'});
}
export async function listApplications(req,res){
 const {page,limit,skip}=parsePagination(req.query);const filter={};
 const q=String(req.query.q||'').trim().slice(0,100);if(q){const regex=new RegExp(escapeRegex(q),'i');filter.$or=['name','email','city','reference','interest'].map(key=>({[key]:regex}));}
 if(req.query.status){if(!statuses.includes(req.query.status))throw httpError(400,'Invalid application status.');filter.status=req.query.status;}
 const [data,total]=await Promise.all([Application.find(filter).select('-submissionId').sort({createdAt:-1}).skip(skip).limit(limit).lean(),Application.countDocuments(filter)]);
 return res.json({data,pagination:paginationPayload({page,limit,total})});
}
export async function updateApplication(req,res){
 if(!mongoose.isValidObjectId(req.params.id))throw httpError(404,'Application not found.');
 if(!statuses.includes(req.body.status)||typeof req.body.notes!=='string'||req.body.notes.length>5000)throw httpError(400,'Choose a valid status and keep notes under 5000 characters.');
 const row=await Application.findByIdAndUpdate(req.params.id,{$set:{status:req.body.status,notes:req.body.notes.trim()}},{returnDocument:'after',runValidators:true}).select('-submissionId');
 if(!row)throw httpError(404,'Application not found.');return res.json({status:true,data:row});
}
export async function retryNotification(req,res){
 if(!mongoose.isValidObjectId(req.params.id))throw httpError(404,'Application not found.');
 const row=await notify(req.params.id);if(!row)throw httpError(404,'Application not found.');
 return res.json({status:true,data:row.toObject?Object.fromEntries(Object.entries(row.toObject()).filter(([key])=>key!=='submissionId')):row});
}
