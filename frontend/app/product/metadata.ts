import type { Metadata } from 'next';
import { COMBO } from '../lib/combo';
export async function buildProductMetadataById(_id: string, _slug?: string): Promise<Metadata> { return { title: 'Home Cleaning Combo Pack', description: COMBO.description, alternates: { canonical: '/product' }, openGraph: { images: [COMBO.image] } }; }
