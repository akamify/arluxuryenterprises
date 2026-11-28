"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Wallet, X } from "lucide-react";
import AdminResourceList from "../components/AdminResourceList";
import AdminStatusBadge from "../components/AdminStatusBadge";
import AdminModal from "../components/AdminModal";
import AdminNotice from "../components/AdminNotice";
import { useCanManage } from "../components/AdminContext";
import { adminApi } from "../lib/adminApi";
import { formatInrFromPaise } from "../lib/money";
type Payment={_id:string;order_id?:number;user_email?:string;amount:number;payment_method?:string;payment_status?:string;status?:string;razorpay_payment_id?:string;payment_collection_reference?:string;refund_status?:string};
export default function PaymentsPage(){
 const canManage=useCanManage(),[selected,setSelected]=useState<Payment|null>(null),[revision,setRevision]=useState(0),[message,setMessage]=useState('');
 return <><AdminResourceList<Payment> refreshKey={revision} endpoint="/payments" title="Payments" description="Track verified online payments and record cash already collected on delivered orders." emptyLabel="payments" filterOptions={[{name:'paymentStatus',label:'All payment statuses',options:['paid','pending','failed','cancelled']}]} columns={[
 {key:'order',label:'Order',render:item=><Link className="ar-admin-text-link" href={'/admin/orders/'+(item.order_id||item._id)}>#{item.order_id||item._id}</Link>},
 {key:'customer',label:'Customer',render:item=>item.user_email||'?'},
 {key:'amount',label:'Amount',render:item=>formatInrFromPaise(item.amount)},
 {key:'method',label:'Method',render:item=>item.payment_method||'?'},
 {key:'status',label:'Payment',render:item=><AdminStatusBadge status={item.payment_status}/>},
 {key:'reference',label:'Reference',render:item=>item.razorpay_payment_id||item.payment_collection_reference||'?'},
 {key:'actions',label:'Actions',render:item=>item.refund_status==='PENDING'?<span className="text-amber-700">Refund requires follow-up</span>:canManage&&item.payment_method?.toUpperCase()==='COD'&&item.status?.toUpperCase()==='DELIVERED'&&item.payment_status!=='paid'?<button className="ar-admin-btn secondary" onClick={()=>setSelected(item)}><Wallet size={15}/>Record collection</button>:<Link className="ar-admin-text-link" href={'/admin/orders/'+item.order_id}>View order</Link>},
 ]}/>{message&&<AdminNotice>{message}</AdminNotice>}{selected&&<CollectionEditor item={selected} onClose={()=>setSelected(null)} onSaved={()=>{setSelected(null);setRevision(value=>value+1);setMessage('Cash collection recorded.');}}/>}</>;
}
function CollectionEditor({item,onClose,onSaved}:{item:Payment;onClose:()=>void;onSaved:()=>void}){
 const [reference,setReference]=useState(''),[confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function save(event:FormEvent){event.preventDefault();if(busy||!confirmed)return;setBusy(true);setError('');try{await adminApi.post('/payments/'+item.order_id+'/collect',{amount:item.amount,reference});onSaved();}catch(error){setError(error instanceof Error?error.message:'Collection could not be recorded.');}finally{setBusy(false);}}
 return <AdminModal label="Record cash collection" onClose={onClose} busy={busy}><form className="ar-admin-dialog-card" onSubmit={save}><header className="ar-admin-dialog-header"><div><span className="ar-admin-eyebrow">ORDER #{item.order_id}</span><h2>Record cash collection</h2></div><button type="button" className="ar-admin-icon-btn" aria-label="Close collection editor" onClick={onClose} disabled={busy}><X size={20}/></button></header><div className="ar-admin-collection-amount">{formatInrFromPaise(item.amount)}<small>Cash on delivery ? Delivered order</small></div><fieldset disabled={busy} className="ar-admin-form-fields"><label>Collection reference or note<input minLength={3} maxLength={300} required value={reference} onChange={e=>setReference(e.target.value)} placeholder="Courier receipt or collection details"/></label><label className="ar-admin-checkbox"><input type="checkbox" required checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>I confirm the full amount has already been received.</label></fieldset>{error&&<AdminNotice error>{error}</AdminNotice>}<footer><button type="button" className="ar-admin-btn secondary" onClick={onClose} disabled={busy}>Cancel</button><button className="ar-admin-btn" disabled={busy||!confirmed}>{busy?'Recording?':'Confirm collection'}</button></footer></form></AdminModal>;
}
