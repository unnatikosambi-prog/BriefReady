import { NextResponse } from 'next/server';
import { getServerGuardConfig } from '@/lib/server/guard';

export async function GET() {
  const aiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());
  const guardConfig = getServerGuardConfig();

  return NextResponse.json(
    {
      status: 'ok',
      service: 'BriefReady Analysis Engine',
      aiConfigured,
      persistentRateLimitConfigured: guardConfig.persistentStoreConfigured,
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}
