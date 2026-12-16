import { useState } from 'react';
import { Shirt } from 'lucide-react';
import { assetUrl } from '../../services/api';
import { cn } from '../../utils/format';

export function ProductImage({ src, alt, className }: { src: string | null; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  const url = assetUrl(src);
  if (!url || failed) {
    return (
      <div className={cn('flex items-center justify-center bg-surface-lowest', className)} role="img" aria-label={alt}>
        <Shirt className="h-10 w-10 text-outline" strokeWidth={1} />
      </div>
    );
  }
  return <img src={url} alt={alt} loading="lazy" onError={() => setFailed(true)} className={cn('object-cover', className)} />;
}
