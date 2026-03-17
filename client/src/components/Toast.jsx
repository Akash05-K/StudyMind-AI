import React from 'react';
import { useApp } from '../context/AppContext';

export default function Toast() {
  const { toast } = useApp();
  if (!toast) return null;

  const icons = { success: 'bi-check-circle-fill', error: 'bi-x-circle-fill', info: 'bi-info-circle-fill' };
  const colors = { success: 'var(--teal)', error: '#e05c6e', info: 'var(--accent)' };

  return (
    <div className="app-toast">
      <i className={`bi ${icons[toast.type] || icons.info}`} style={{ color: colors[toast.type] || colors.info }} />
      {toast.message}
    </div>
  );
}