'use client';
import { RouteErrorRetry } from '@/components/common/RouteFallbacks';
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) { return <RouteErrorRetry error={error} reset={reset} />; }
