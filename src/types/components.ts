/**
 * Component Type Definitions
 * Standardized Props types for all components
 */

import type { ReactNode } from "react";

// ─── UI Components ──────────────────────────────────────────────────

export interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
}

export interface ToastProps {
  id: string;
  type: "success" | "error" | "info" | "warning";
  message: string;
  duration?: number;
  onClose?: () => void;
}

export interface ToastContextValue {
  toasts: ToastProps[];
  addToast: (type: ToastProps["type"], message: string, duration?: number) => void;
  removeToast: (id: string) => void;
}

export interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "warning" | "info";
  onConfirm: () => void;
  onCancel: () => void;
}

export interface LoadingOverlayProps {
  isVisible: boolean;
  message?: string;
  variant?: "spinner" | "skeleton" | "gradient";
}

export interface ProgressBarProps {
  progress: number;
  variant?: "gradient" | "success" | "error" | "warning";
  size?: "sm" | "md" | "lg";
  animated?: boolean;
  className?: string;
}

export interface SkeletonProps {
  variant?: "text" | "rect" | "circle";
  width?: string | number;
  height?: string | number;
  className?: string;
  count?: number;
}

export interface KeyboardShortcutsHintProps {
  showOnFirstVisit?: boolean;
  delay?: number;
}

export interface ShortcutsHelpPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export interface AnimatedOutletProps {
  children: ReactNode;
  transitionKey: string;
  className?: string;
}

// ─── VirtualList ────────────────────────────────────────────────────

export interface VirtualListProps<T> {
  items: T[];
  itemHeight?: number;
  containerHeight?: number | string;
  getKey?: (item: T, index: number) => string | number;
  renderItem: (item: T, index: number) => ReactNode;
  overscan?: number;
  className?: string;
  direction?: "vertical" | "horizontal";
  estimateSize?: (item: T, index: number) => number;
  onScrollOffset?: (offset: number) => void;
  initialScrollOffset?: number;
  scrollRestoreKey?: string;
  columns?: number;
  gap?: number;
}

export interface VirtualGridProps<T> extends Omit<VirtualListProps<T>, "direction"> {
  columns: number;
  gap?: number;
}

// ─── Layout Components ──────────────────────────────────────────────

export interface SidebarProps {
  className?: string;
}

export interface MainContentProps {
  className?: string;
}

export interface ChatPanelProps {
  className?: string;
}

// ─── Knowledge Components ───────────────────────────────────────────

export interface KnowledgeDetailProps {
  itemId: string | null;
  onClose: () => void;
}

export interface TagManagerProps {
  className?: string;
}

export interface TagSelectorProps {
  selectedTags: string[];
  onTagsChange: (tags: string[]) => void;
  className?: string;
}

export interface BulkActionsProps {
  selectedIds: string[];
  onClearSelection: () => void;
  onDeleteComplete: () => void;
}

// ─── Search Components ──────────────────────────────────────────────

export interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (item: { id: string; metadata?: Record<string, unknown> }) => void;
}

// ─── Welcome Component ──────────────────────────────────────────────

export interface WelcomePageProps {
  onDismiss: () => void;
}

// ─── File Processing ────────────────────────────────────────────────

export interface ProcessingFile {
  name: string;
  progress: number;
  status: "pending" | "processing" | "done" | "error";
  error?: string;
}

export type FileValidationResult =
  | { valid: true }
  | { valid: false; error: string };

export interface FileTypeConfig {
  extensions: string[];
  mimeTypes: string[];
  label: string;
  icon: string;
  maxSize?: number; // bytes
}
