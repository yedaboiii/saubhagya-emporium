import { useStore } from '../context/StoreContext';

export function ToastContainer() {
  const { toasts } = useStore();
  if (!toasts.length) return null;

  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast-item ${t.tone || 'gold'}`}>
          {t.text}
        </div>
      ))}
    </div>
  );
}
