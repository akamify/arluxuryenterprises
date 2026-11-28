import mongoose from 'mongoose';
const state=globalThis;
export async function connectDatabase(){
  const uri=process.env.MONGODB_URI||process.env.MONGO_URI;
  if(!uri){const error=new Error('Configure MONGODB_URI in frontend/.env. See .env.example.');error.statusCode=503;throw error;}
  if(mongoose.connection.readyState===1)return mongoose.connection;
  state.arLuxuryMongo??=mongoose.connect(uri,{dbName:process.env.MONGODB_DB||process.env.MONGO_DB_NAME||'arluxury',maxPoolSize:10,minPoolSize:0,maxIdleTimeMS:30000,serverSelectionTimeoutMS:5000,autoIndex:false,autoCreate:false}).catch(error=>{state.arLuxuryMongo=undefined;throw error;});
  await state.arLuxuryMongo;return mongoose.connection;
}
export async function closeDatabase(){state.arLuxuryMongo=undefined;await mongoose.disconnect();}
