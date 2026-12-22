import React from 'react';

interface QuickNotesProps {
  isOpen: boolean;
  notes: string;
  onChange: (value: string) => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export const QuickNotes: React.FC<QuickNotesProps> = ({
  isOpen,
  notes,
  onChange,
  onClose,
  onNotify,
}) => {
  if (!isOpen) return null;

  const lineCount = notes ? notes.split('\n').length : 0;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(notes);
      onNotify('Notas copiadas');
    } catch {
      onNotify('Falha ao copiar');
    }
  };

  const handleClear = () => {
    if (!notes.trim()) return;
    onChange('');
    onNotify('Notas limpas');
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Notas rápidas">
      <div className="modal-box wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <span>
            BUFFER DE NOTAS — {lineCount}L · {notes.length}C
          </span>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Fechar">
            X
          </button>
        </div>
        <div className="modal-body">
          <textarea
            className="notes-textarea"
            value={notes}
            onChange={(e) => onChange(e.target.value)}
            placeholder="# Notas do dia..."
            spellCheck={false}
            autoFocus
          />
        </div>
        <div className="modal-foot">
          <button type="button" className="cmd-btn" onClick={handleClear}>
            LIMPAR
          </button>
          <button type="button" className="cmd-btn" onClick={handleCopy}>
            COPIAR
          </button>
          <button type="button" className="cmd-btn primary" onClick={onClose}>
            FECHAR [ESC]
          </button>
        </div>
      </div>
    </div>
  );
};
