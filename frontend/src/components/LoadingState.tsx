import React from "react";

interface LoadingStateProps {
  message?: string;
}

export function LoadingState({
  message = "Running municipal flood budget simulation...",
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="space-y-6"
    >
      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 shadow-xs">
        <span
          className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-800"
          aria-hidden="true"
        />
        <span>{message}</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {[0, 1].map((idx) => (
          <div
            key={idx}
            className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
          >
            <div className="h-5 w-48 rounded bg-slate-200" />
            <div className="mt-3 h-8 w-32 rounded bg-slate-200" />
            <div className="mt-5 space-y-3">
              <div className="h-20 rounded-xl bg-slate-100" />
              <div className="h-20 rounded-xl bg-slate-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
