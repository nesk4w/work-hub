import React from 'react';

interface QuickNotesProps {
  notes: string;
  onChange: (value: string) => void;
  onNotify: (msg: string) => void;
}

export const QuickNotes: React.FC<QuickNotesProps> = ({
  notes,
  onChange,
  onNotify,
}) => {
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
    <section className="wire-module notes-module" aria-label="Notas rápidas">
      <div className="module-head">
        <div>
          <h2 className="module-title">Notas Rápidas</h2>
          <p className="module-status">Salvo localmente</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button type="button" className="text-action" onClick={handleCopy}>
            Copiar
          </button>
          <button type="button" className="text-action" onClick={handleClear}>
            Limpar
          </button>
        </div>
      </div>

      <textarea
        className="notes-textarea"
        value={notes}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Anote tarefas rápidas, comandos, links temporários..."
        spellCheck={false}
      />

      <div className="notes-footer">
        <span>Buffer ativo</span>
        <span>
          {lineCount}L · {notes.length}C
        </span>
      </div>
    </section>
  );
};
