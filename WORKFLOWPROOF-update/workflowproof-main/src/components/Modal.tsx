import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const element = ref.current; element?.showModal(); return () => { element?.close(); }; }, []);
  return <dialog ref={ref} className="booking-dialog" aria-label={title} onCancel={onClose}><button className="dialog-close" onClick={onClose} aria-label="Close dialog">×</button><h2>{title}</h2>{children}</dialog>;
}
