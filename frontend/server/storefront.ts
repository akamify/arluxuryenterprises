import 'server-only';
import { unstable_cache } from 'next/cache';
import { connectDatabase } from './db.mjs';
import StoreSetting from './model/storeSetting.model.js';
import { comboFAQs } from '../app/lib/combo';

export const getStoreFAQs = unstable_cache(async (): Promise<Array<{ q: string; a: string }>> => {
  if (!process.env.MONGODB_URI && !process.env.MONGO_URI) return [...comboFAQs];
  try {
    await connectDatabase();
    const settings = await StoreSetting.findOne({ key: 'default' }).select('faqs').lean();
    const rows = (settings?.faqs || []).filter((item: { isActive?: boolean }) => item.isActive !== false).sort((a: { order?: number }, b: { order?: number }) => (a.order || 0) - (b.order || 0));
    return rows.length ? rows.map((item: { question: string; answer: string }) => ({ q: item.question, a: item.answer })) : [...comboFAQs];
  } catch { return [...comboFAQs]; }
}, ['ar-clean-faqs'], { revalidate: 300, tags: ['store-settings'] });
