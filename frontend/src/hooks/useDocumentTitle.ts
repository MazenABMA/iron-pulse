import { useEffect } from 'react';

export function useDocumentTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} — IRON PULSE` : 'IRON PULSE — Performance Gear';
  }, [title]);
}
