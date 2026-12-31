import React from 'react';
import { WorkspaceClient } from '@/components/WorkspaceClient';

export default async function BriefReadyAppPage({
  searchParams,
}: {
  searchParams: Promise<{ sample?: string }>;
}) {
  const params = await searchParams;
  return <WorkspaceClient initialSampleId={params?.sample} />;
}
