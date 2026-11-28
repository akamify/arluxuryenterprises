"use client";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import ProductWizard from "../../../../upload-product/components/ProductWizard";
import type { EditProduct } from "../../../../upload-product/components/product-editor-types";
import AdminPageHeader from "../../../../components/AdminPageHeader";
import { AdminErrorState, AdminLoadingState } from "../../../../components/AdminStates";
import { adminApi } from "../../../../lib/adminApi";
export default function DraftEditorPage(){
 const {id}=useParams<{id:string}>(),router=useRouter();
 const [product,setProduct]=useState<EditProduct|null>(null),[error,setError]=useState("");
 const load=useCallback(async()=>{setError('');try{const result=await adminApi.get<{data:EditProduct}>('/products/drafts/'+id);setProduct(result.data);}catch(error){setError(error instanceof Error?error.message:'Could not load draft.');}},[id]);
 useEffect(()=>{void load();},[load]);
 if(error)return <AdminErrorState message={error} retry={load}/>;
 if(!product)return <AdminLoadingState label="Opening your saved draft…"/>;
 return <div className="grid gap-6"><AdminPageHeader title="Resume saved draft" description="Continue where you left off, then review and publish your combo."/><ProductWizard product={product} onSaved={()=>router.push('/admin/products')} onClose={()=>router.push('/admin/products')}/></div>;
}
