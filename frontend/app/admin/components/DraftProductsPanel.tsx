"use client";
import Link from "next/link";
import { useState } from "react";
import AdminResourceList from "./AdminResourceList";
import AdminConfirmDialog from "./AdminConfirmDialog";
import AdminNotice from "./AdminNotice";
import { adminApi } from "../lib/adminApi";
type Draft = { _id: string; draft_id: number; name?: string; updatedAt?: string; draft_stage?: string };
export default function DraftProductsPanel() {
 const [selected,setSelected]=useState<Draft|null>(null),[busy,setBusy]=useState(false),[revision,setRevision]=useState(0),[error,setError]=useState("");
 async function remove(){if(!selected||busy)return;setBusy(true);setError("");try{await adminApi.delete('/products/drafts/'+selected.draft_id);setSelected(null);setRevision(value=>value+1);}catch(error){setError(error instanceof Error?error.message:'Could not delete draft.');}finally{setBusy(false);}}
 return <details className="ar-admin-drafts"><summary>Saved drafts <span>Resume an unfinished product</span></summary><div className="p-4"><AdminResourceList<Draft> endpoint="/products/drafts" title="Saved drafts" description="Autosaved products stay here until you publish or delete them." emptyLabel="saved drafts" refreshKey={revision} columns={[
 {key:'name',label:'Product',render:item=>item.name||'Untitled draft'},
 {key:'date',label:'Last saved',render:item=>item.updatedAt?new Date(item.updatedAt).toLocaleString():'—'},
 {key:'actions',label:'Actions',render:item=><div className="ar-admin-row-actions"><Link className="ar-admin-btn secondary" href={'/admin/products/drafts/'+item.draft_id+'/edit'}>Resume editing</Link><button className="ar-admin-text-link" onClick={()=>setSelected(item)}>Delete</button></div>},
 ]}/>{error&&<AdminNotice error>{error}</AdminNotice>}</div><AdminConfirmDialog open={!!selected} title="Delete saved draft?" description="This removes the unfinished draft. Your live product is unaffected." busy={busy} onClose={()=>setSelected(null)} onConfirm={()=>void remove()} confirmLabel="Delete draft"/></details>;
}
