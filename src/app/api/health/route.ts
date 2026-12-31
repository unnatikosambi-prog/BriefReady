import { NextResponse } from 'next/server';
import { getConfiguredGeminiModel } from '@/lib/ai/gemini';

export async function GET() {
  const configured = Boolean(process.env.GEMINI_API_KEY?.trim());
  return NextResponse.json(
    {
      status: 'ok',
      service: 'BriefReady Analysis Engine',
      model: getConfiguredGeminiModel(),
      aiConfigured: configured,
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}
