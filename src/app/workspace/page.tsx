import React from 'react';
import { WorkspaceClient } from '@/components/WorkspaceClient';

export default async function WorkspacePage({
  searchParams,
}: {
  searchParams: Promise<{ sample?: string }>;
}) {
  const params = await searchParams;
  return <WorkspaceClient initialSampleId={params?.sample} />;
}
