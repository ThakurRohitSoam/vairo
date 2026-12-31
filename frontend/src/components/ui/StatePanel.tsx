import React from 'react';
import { AlertCircle, RefreshCw, Inbox } from 'lucide-react';

interface LoadingSkeletonProps {
  variant?: 'cards' | 'list' | 'compact';
  count?: number;
  label?: string;
}

export const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({
  variant = 'cards',
  count = 6,
  label = 'Loading content...',
}) => {
  if (variant === 'compact') {
    return (
      <div className="flex items-center justify-center py-10 text-sm text-on-surface-variant" role="status" aria-live="polite">
        <RefreshCw className="w-4 h-4 mr-2.5 animate-spin text-primary" />
        <span>{label}</span>
      </div>
    );
  }

  if (variant === 'list') {
    return (
      <div className="space-y-3" role="status" aria-label={label}>
        {Array.from({ length: count }).map((_, idx) => (
          <div
            key={idx}
            className="bg-surface border border-surface-container-high rounded-xl p-5 flex items-center justify-between gap-4 animate-pulse"
          >
            <div className="flex items-center gap-4 flex-1 min-w-0">
              <div className="w-12 h-12 rounded-lg bg-surface-container shrink-0" />
              <div className="space-y-2 flex-1 max-w-sm">
                <div className="h-4 bg-surface-container rounded w-3/5" />
                <div className="h-3 bg-surface-container-low rounded w-2/5" />
              </div>
            </div>
            <div className="h-5 w-20 bg-surface-container rounded" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
      role="status"
      aria-label={label}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-surface border border-surface-container-high rounded-xl overflow-hidden animate-pulse"
        >
          <div className="aspect-[4/3] bg-surface-container" />
          <div className="p-5 space-y-3">
            <div className="h-3 w-1/4 bg-surface-container rounded" />
            <div className="h-5 w-3/4 bg-surface-container rounded" />
            <div className="h-3 w-full bg-surface-container-low rounded" />
            <div className="pt-3 border-t border-surface-container flex items-center justify-between">
              <div className="h-6 w-16 bg-surface-container rounded" />
              <div className="h-8 w-28 bg-surface-container rounded-lg" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

interface EmptyStateProps {
  icon?: React.ElementType;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon = Inbox,
  title,
  description,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
}) => (
  <div className="bg-surface border border-surface-container-high rounded-2xl p-10 sm:p-12 text-center max-w-lg mx-auto">
    <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center mx-auto mb-4 text-on-surface-variant">
      <Icon className="w-6 h-6" />
    </div>
    <h3 className="text-base font-semibold text-on-surface font-display">{title}</h3>
    <p className="text-sm text-on-surface-variant mt-1.5 leading-relaxed">{description}</p>
    {(actionLabel || secondaryActionLabel) && (
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {actionLabel && onAction && (
          <button
            type="button"
            onClick={onAction}
            className="min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-lg bg-primary hover:bg-primary-container text-on-primary text-sm font-medium transition-colors"
          >
            {actionLabel}
          </button>
        )}
        {secondaryActionLabel && onSecondaryAction && (
          <button
            type="button"
            onClick={onSecondaryAction}
            className="min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface border border-surface-container-high text-sm font-medium transition-colors"
          >
            {secondaryActionLabel}
          </button>
        )}
      </div>
    )}
  </div>
);

interface ErrorBannerProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  tone?: 'error' | 'warning' | 'info';
}

export const ErrorBanner: React.FC<ErrorBannerProps> = ({
  title,
  message,
  onRetry,
  retryLabel = 'Retry',
  tone = 'error',
}) => {
  const toneClasses =
    tone === 'warning'
      ? 'bg-amber-50 border-amber-200 text-amber-900'
      : tone === 'info'
        ? 'bg-blue-50 border-blue-200 text-blue-900'
        : 'bg-red-50 border-red-200 text-red-900';

  const iconClasses =
    tone === 'warning'
      ? 'text-amber-600'
      : tone === 'info'
        ? 'text-blue-600'
        : 'text-red-600';

  const buttonClasses =
    tone === 'warning'
      ? 'border-amber-300 text-amber-900 hover:bg-amber-100'
      : tone === 'info'
        ? 'border-blue-300 text-blue-900 hover:bg-blue-100'
        : 'border-red-300 text-red-900 hover:bg-red-100';

  return (
    <div
      role="alert"
      className={`rounded-xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm ${toneClasses}`}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <AlertCircle className={`w-4 h-4 shrink-0 mt-0.5 ${iconClasses}`} />
        <div className="min-w-0">
          {title && <p className="font-semibold text-xs uppercase tracking-wider mb-0.5">{title}</p>}
          <p className="text-xs sm:text-sm leading-snug">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className={`shrink-0 self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${buttonClasses}`}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>{retryLabel}</span>
        </button>
      )}
    </div>
  );
};
