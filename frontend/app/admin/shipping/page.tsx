"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Truck, X } from "lucide-react";
import AdminResourceList from "../components/AdminResourceList";
import AdminStatusBadge from "../components/AdminStatusBadge";
import AdminModal from "../components/AdminModal";
import AdminNotice from "../components/AdminNotice";
import { useCanManage } from "../components/AdminContext";
import { adminApi } from "../lib/adminApi";
type Shipment = { _id: string; order_id?: number; FullName?: string; courier_name?: string; tracking_number?: string; tracking_url?: string; admin_notes?: string; status?: string; shippedAt?: string };
export default function ShippingPage() {
 const canManage = useCanManage();
 const [selected, setSelected] = useState<Shipment | null>(null), [revision, setRevision] = useState(0), [message, setMessage] = useState("");
 return <><AdminResourceList<Shipment> refreshKey={revision} endpoint="/shipping" title="Shipping" description="Assign a courier, save tracking details and follow each shipment." emptyLabel="shipments" filterOptions={[{name:'status',label:'All shipment statuses',options:['CONFIRMED','SHIPPED','OUT_FOR_DELIVERY','DELIVERED']}]} columns={[
 {key:'order',label:'Order',render:item=><Link className="ar-admin-text-link" href={'/admin/orders/'+(item.order_id || item._id)}>#{item.order_id || item._id}</Link>},
 {key:'customer',label:'Customer',render:item=>item.FullName || 'Unknown'},
 {key:'courier',label:'Courier',render:item=>item.courier_name || 'Not assigned'},
 {key:'tracking',label:'Tracking',render:item=>item.tracking_url && /^https?:\/\//i.test(item.tracking_url)?<a className="ar-admin-text-link" href={item.tracking_url} target="_blank" rel="noopener noreferrer">{item.tracking_number || 'Track shipment'} ?</a>:item.tracking_number || 'Not added'},
 {key:'status',label:'Status',render:item=><AdminStatusBadge status={item.status}/>},
 {key:'actions',label:'Actions',render:item=>canManage?<button className="ar-admin-btn secondary" onClick={()=>setSelected(item)}><Truck size={15}/>Edit shipping</button>:<Link href={'/admin/orders/'+item.order_id}>View order</Link>},
 ]}/>{message&&<AdminNotice>{message}</AdminNotice>}{selected&&<ShippingEditor item={selected} onClose={()=>setSelected(null)} onSaved={()=>{setSelected(null);setRevision(value=>value+1);setMessage('Shipping details saved.');}}/>}</>;
}
function ShippingEditor({item,onClose,onSaved}:{item:Shipment;onClose:()=>void;onSaved:()=>void}){
 const [form,setForm]=useState({courier_name:item.courier_name||'',tracking_number:item.tracking_number||'',tracking_url:item.tracking_url||'',admin_notes:item.admin_notes||''}),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function save(event:FormEvent){event.preventDefault();if(busy)return;setBusy(true);setError('');try{await adminApi.patch('/orders/'+item.order_id+'/shipping',form);onSaved();}catch(error){setError(error instanceof Error?error.message:'Shipping update failed.');}finally{setBusy(false);}}
 return <AdminModal label="Edit shipping details" onClose={onClose} busy={busy}><form className="ar-admin-dialog-card" onSubmit={save}><header className="ar-admin-dialog-header"><div><span className="ar-admin-eyebrow">ORDER #{item.order_id}</span><h2>Edit shipping details</h2></div><button type="button" className="ar-admin-icon-btn" aria-label="Close shipping editor" disabled={busy} onClick={onClose}><X size={20}/></button></header><fieldset disabled={busy} className="ar-admin-form-fields">{(['courier_name','tracking_number','tracking_url','admin_notes'] as const).map(key=><label key={key}>{({courier_name:'Courier name',tracking_number:'Tracking number',tracking_url:'Tracking URL (optional)',admin_notes:'Internal note (optional)'})[key]}<input type={key==='tracking_url'?'url':'text'} maxLength={1000} required={key==='courier_name'||key==='tracking_number'} value={form[key]} onChange={e=>setForm({...form,[key]:e.target.value})}/></label>)}</fieldset>{error&&<AdminNotice error>{error}</AdminNotice>}<footer><button type="button" className="ar-admin-btn secondary" disabled={busy} onClick={onClose}>Cancel</button><button className="ar-admin-btn" disabled={busy}>{busy?'Saving?':'Save shipping'}</button></footer></form></AdminModal>;
}
