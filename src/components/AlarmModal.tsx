import React, { useState } from 'react';
import { Bell, X } from 'lucide-react';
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

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Despertador">
      <div className="modal-card alarm-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Bell size={14} />
            Despertador
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button type="button" className="text-action" onClick={onTestSound}>
              Testar som
            </button>
            <button
              type="button"
              className="circle-btn"
              onClick={onClose}
              aria-label="Fechar"
              style={{ width: 24, height: 24 }}
            >
              <X size={13} />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="alarm-form">
          <div className="alarm-form-row">
            <div className="field" style={{ width: 120, flexShrink: 0 }}>
              <label htmlFor="alarm-time">Horário</label>
              <input
                id="alarm-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                required
              />
            </div>
            <div className="field" style={{ flex: 1, minWidth: 0 }}>
              <label htmlFor="alarm-label">Descrição</label>
              <input
                id="alarm-label"
                type="text"
                placeholder="Ex: Daily, pausa, encerrar..."
                maxLength={32}
                value={label}
                onChange={(e) => setLabel(e.target.value)}
              />
            </div>
            <button type="submit" className="btn-wire solid alarm-submit-btn">
              +Add
            </button>
          </div>
        </form>

        <div className="alarm-list">
          {alarms.length === 0 ? (
            <div className="alarm-empty">
              Nenhum despertador configurado ainda.
            </div>
          ) : (
            alarms
              .slice()
              .sort((a, b) => a.time.localeCompare(b.time))
              .map((alarm) => (
                <div
                  key={alarm.id}
                  className={`alarm-row ${alarm.enabled ? 'is-active' : ''}`}
                >
                  <span className="alarm-row-time">{alarm.time}</span>
                  <span className="alarm-row-label">{alarm.label}</span>
                  <button
                    type="button"
                    className="row-text-btn"
                    onClick={() => onDelete(alarm.id)}
                  >
                    Del
                  </button>
                  <button
                    type="button"
                    className={`pill-toggle ${alarm.enabled ? 'is-on' : 'is-off'}`}
                    onClick={() => onToggle(alarm.id)}
                    aria-pressed={alarm.enabled}
                    aria-label={alarm.enabled ? 'Desativar alarme' : 'Ativar alarme'}
                  >
                    <span className="knob" aria-hidden="true" />
                    <span className="toggle-text">{alarm.enabled ? 'ON' : 'OFF'}</span>
                  </button>
                </div>
              ))
          )}
        </div>

        <div className="modal-footer">
          <span className="metric-label" style={{ marginRight: 'auto' }}>
            Salvo localmente · alerta sonoro offline
          </span>
          <button type="button" className="btn-wire" onClick={onClose}>
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
