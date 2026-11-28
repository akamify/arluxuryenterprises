import { NextResponse } from 'next/server';
export function GET() { return NextResponse.json({ status: true, service: 'AR CLEAN integrated Next.js server' }); }
