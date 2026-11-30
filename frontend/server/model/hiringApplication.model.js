import mongoose from 'mongoose';
const schema=new mongoose.Schema({
 submissionId:{type:String,required:true,unique:true},reference:{type:String,required:true,unique:true},
 name:{type:String,required:true,maxlength:100},email:{type:String,required:true,maxlength:254},phone:{type:String,required:true,maxlength:25},city:{type:String,required:true,maxlength:100},
 interest:{type:String,required:true},experience:{type:String,required:true},profileUrl:{type:String,default:'',maxlength:500},message:{type:String,required:true,maxlength:3000},
 consentAt:{type:Date,required:true},status:{type:String,enum:['NEW','REVIEWING','SHORTLISTED','INTERVIEW','HIRED','CLOSED'],default:'NEW',index:true},notes:{type:String,default:'',maxlength:5000},
 emailStatus:{type:String,enum:['PENDING','SENDING','SENT','FAILED'],default:'PENDING'},emailSentAt:Date,emailAttemptedAt:Date,emailError:{type:String,default:''}
},{timestamps:true});
schema.index({createdAt:-1});
export default mongoose.models.HiringApplication||mongoose.model('HiringApplication',schema);
