import React, { useState } from 'react';
import type { AlarmItem } from '../types';

interface AlarmModalProps {
  isOpen: boolean;
  alarms: AlarmItem[];
  onClose: () => void;
  onAdd: (time: string, label: string) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onTestSound: () => void;
}

export const AlarmModal: React.FC<AlarmModalProps> = ({
  isOpen,
  alarms,
  onClose,
  onAdd,
  onToggle,
  onDelete,
  onTestSound,
}) => {
  const [time, setTime] = useState('17:30');
  const [label, setLabel] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!time) return;
    onAdd(time, label.trim() || 'Alarme');
    setLabel('');
  };

  const sorted = [...alarms].sort((a, b) => a.time.localeCompare(b.time));

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Despertador">
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <span>DESPERTADOR / ALERTAS</span>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Fechar">
            X
          </button>
        </div>

        <div className="modal-body">
          <form
            onSubmit={handleSubmit}
            style={{ display: 'grid', gridTemplateColumns: '105px minmax(0, 1fr) auto', gap: 8, alignItems: 'center' }}
          >
            <input
              type="time"
              className="field-input"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              required
            />
            <input
              type="text"
              className="field-input"
              placeholder="Rótulo (ex: Daily)"
              maxLength={40}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
            />
            <button type="submit" className="cmd-btn primary">
              ADD
            </button>
          </form>

          <div style={{ borderTop: '1px solid var(--line-soft)', paddingTop: 8 }}>
            {sorted.length === 0 ? (
              <div style={{ color: 'var(--fg-muted)', fontSize: 12, padding: '10px 0', textAlign: 'center' }}>
                Nenhum alarme configurado.
              </div>
            ) : (
              sorted.map((alarm) => (
                <div className="alarm-row" key={alarm.id}>
                  <span className="alarm-time">{alarm.time}</span>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {alarm.label || 'Alarme'}
                  </span>
                  <button
                    type="button"
                    className={`grid-toggle ${alarm.enabled ? 'on' : ''}`}
                    onClick={() => onToggle(alarm.id)}
                  >
                    {alarm.enabled ? 'ON' : 'OFF'}
                  </button>
                  <button type="button" className="cmd-btn" onClick={() => onDelete(alarm.id)}>
                    DEL
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="modal-foot">
          <button type="button" className="cmd-btn" onClick={onTestSound}>
            TESTAR SOM
          </button>
          <button type="button" className="cmd-btn primary" onClick={onClose}>
            FECHAR
          </button>
        </div>
      </div>
    </div>
  );
};
