export const LoadingSpinner = ({ label = 'Loading...' }: { label?: string }) => (
  <div className="flex items-center justify-center gap-3 py-10 text-slate-500">
    <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-200 border-t-brand-500" />
    <span>{label}</span>
  </div>
);
