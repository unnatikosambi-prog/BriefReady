import { redirect } from 'next/navigation';

export default async function LegacyWorkspaceRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ sample?: string }>;
}) {
  const params = await searchParams;
  const query = params?.sample ? `?sample=${encodeURIComponent(params.sample)}` : '';
  redirect(`/app${query}`);
}
