import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function RootPage() {
  const router = useRouter();

  useEffect(() => {
    router.push('/');
  }, [router]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-20 text-center">
      <div className="text-gray-400">Redirection...</div>
    </div>
  );
}
