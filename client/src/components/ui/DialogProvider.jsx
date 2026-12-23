import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, CheckCircle2, HelpCircle, ShieldAlert, X } from 'lucide-react';

const DialogContext = createContext(null);

export function DialogProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const resolverRef = useRef(null);

  const closeWith = useCallback((result) => {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    setDialog(null);
    if (resolve) resolve(result);
  }, []);

  const openDialog = useCallback((config) => {
    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setDialog(config);
    });
  }, []);

  const confirm = useCallback(
    (opts) => {
      const normalized = typeof opts === 'string' ? { message: opts } : opts || {};
      return openDialog({
        kind: 'confirm',
        title: normalized.title || 'Konfirmasi Aksi',
        message: normalized.message || '',
        confirmLabel: normalized.confirmLabel || 'Ya, Lanjutkan',
        cancelLabel: normalized.cancelLabel || 'Batal',
        tone: normalized.tone || 'gold' // 'gold' | 'danger' | 'magenta'
      });
    },
    [openDialog]
  );

  const alert = useCallback(
    (opts) => {
      const normalized = typeof opts === 'string' ? { message: opts } : opts || {};
      return openDialog({
        kind: 'alert',
        title: normalized.title || 'Informasi',
        message: normalized.message || '',
        buttonLabel: normalized.buttonLabel || 'Mengerti',
        tone: normalized.tone || 'gold'
      });
    },
    [openDialog]
  );

  const choose = useCallback(
    (opts) => {
      const normalized = opts || {};
      return openDialog({
        kind: 'choose',
        title: normalized.title || 'Pilih Opsi',
        message: normalized.message || '',
        options: normalized.options || [],
        cancelLabel: normalized.cancelLabel || 'Batal',
        tone: normalized.tone || 'gold'
      });
    },
    [openDialog]
  );

  useEffect(() => {
    if (!dialog) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        closeWith(dialog.kind === 'confirm' ? false : dialog.kind === 'choose' ? null : undefined);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dialog, closeWith]);

  const Icon =
    dialog?.tone === 'danger'
      ? ShieldAlert
      : dialog?.tone === 'magenta'
      ? AlertTriangle
      : dialog?.kind === 'alert'
      ? CheckCircle2
      : HelpCircle;

  const headerBg =
    dialog?.tone === 'danger'
      ? 'bg-rose-950/80 border-b border-rose-500/35'
      : 'bg-slate-900 border-b border-slate-800';

  return (
    <DialogContext.Provider value={{ confirm, alert, choose }}>
      {children}
      {dialog &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 msa-fade-in"
            onClick={() =>
              closeWith(dialog.kind === 'confirm' ? false : dialog.kind === 'choose' ? null : undefined)
            }
          >
            <div
              className="w-full max-w-md msa-panel-gold msa-cut msa-pop-in overflow-hidden"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
            >
              <div className="msa-stripe-bar" />
              <div className={`px-5 py-3 ${headerBg} border-b-2 border-amber-400 flex items-center justify-between gap-3`}>
                <div className="flex items-center gap-2 min-w-0">
                  <Icon className="w-5 h-5 text-amber-300 shrink-0" />
                  <h3 className="font-condensed text-2xl font-black uppercase tracking-wide text-white truncate">
                    {dialog.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    closeWith(dialog.kind === 'confirm' ? false : dialog.kind === 'choose' ? null : undefined)
                  }
                  className="p-1 bg-black/30 hover:bg-black/60 text-white/80 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-5">
                {dialog.message && (
                  <p className="text-sm text-white/85 leading-relaxed whitespace-pre-line">
                    {dialog.message}
                  </p>
                )}

                {dialog.kind === 'choose' && (
                  <div className="space-y-2.5">
                    {dialog.options.map((opt) => (
                      <button
                        key={String(opt.value)}
                        type="button"
                        onClick={() => closeWith(opt.value)}
                        className={`w-full text-left px-4 py-3 border transition flex items-center justify-between gap-3 msa-cut-sm ${
                          opt.tone === 'blue'
                            ? 'bg-[#1D63FF]/15 hover:bg-[#1D63FF]/30 border-[#1D63FF]/60'
                            : opt.tone === 'magenta'
                            ? 'bg-rose-500/12 hover:bg-[#E5137E]/30 border-rose-500/50/60'
                            : 'bg-slate-950/75 hover:bg-slate-800/80 border-amber-400/30'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-condensed text-2xl font-black uppercase text-white leading-none truncate">
                            {opt.label}
                          </div>
                          {opt.sublabel && (
                            <div className="text-[11px] text-white/60 mt-1">{opt.sublabel}</div>
                          )}
                        </div>
                        <span className="text-[10px] font-black uppercase tracking-wider px-2 py-1 bg-amber-400 text-slate-950 shrink-0">
                          PILIH
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                  {dialog.kind === 'confirm' && (
                    <>
                      <button
                        type="button"
                        onClick={() => closeWith(false)}
                        className="px-4 py-2 text-xs uppercase msa-btn-ghost"
                      >
                        {dialog.cancelLabel}
                      </button>
                      <button
                        type="button"
                        autoFocus
                        onClick={() => closeWith(true)}
                        className={`px-5 py-2 text-xs uppercase msa-cut-sm ${
                          dialog.tone === 'danger' ? 'msa-btn-magenta' : 'msa-btn-gold'
                        }`}
                      >
                        {dialog.confirmLabel}
                      </button>
                    </>
                  )}
                  {dialog.kind === 'alert' && (
                    <button
                      type="button"
                      autoFocus
                      onClick={() => closeWith(undefined)}
                      className="px-5 py-2 text-xs uppercase msa-btn-gold msa-cut-sm"
                    >
                      {dialog.buttonLabel}
                    </button>
                  )}
                  {dialog.kind === 'choose' && (
                    <button
                      type="button"
                      onClick={() => closeWith(null)}
                      className="px-4 py-2 text-xs uppercase msa-btn-ghost"
                    >
                      {dialog.cancelLabel}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </DialogContext.Provider>
  );
}

export function useDialog() {
  const ctx = useContext(DialogContext);
  if (!ctx) throw new Error('useDialog harus digunakan di dalam DialogProvider');
  return ctx;
}
