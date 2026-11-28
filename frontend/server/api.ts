import 'server-only';
import { revalidatePath, revalidateTag } from 'next/cache';
import { dispatch } from './dispatch.mjs';
export async function handleApi(request: Request): Promise<Response> {
  const response = await dispatch(request);
  if (response.ok && !['GET','HEAD','OPTIONS'].includes(request.method) && new URL(request.url).pathname.startsWith('/api/admin/')) {
    revalidateTag('store-settings', 'max');
    revalidatePath('/');
    revalidatePath('/faqs');
    revalidatePath('/product');
  }
  return response;
}
