import React, { useEffect, useState } from 'react';
import type { WorkLink } from '../types';

interface LinkModalProps {
  isOpen: boolean;
  editingLink: WorkLink | null;
  defaultCategory?: string;
  categories: string[];
  onClose: () => void;
  onSave: (data: Omit<WorkLink, 'id'>, existingId?: string) => void;
}

export const LinkModal: React.FC<LinkModalProps> = ({
  isOpen,
  editingLink,
  defaultCategory,
  categories,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState(categories[0] || 'Suporte/TRE-CE');
  const [tag, setTag] = useState('');
  const [favorite, setFavorite] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingLink) {
      setTitle(editingLink.title);
      setUrl(editingLink.url);
      setCategory(editingLink.category);
      setTag(editingLink.tag ?? '');
      setFavorite(editingLink.favorite);
    } else {
      setTitle('');
      setUrl('https://');
      setCategory(defaultCategory || categories[0] || 'Projetos');
      setTag('');
      setFavorite(false);
    }
  }, [isOpen, editingLink, defaultCategory, categories]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    let trimmedUrl = url.trim();
    if (!trimmedTitle || !trimmedUrl) return;
    if (!/^https?:\/\//i.test(trimmedUrl)) {
      trimmedUrl = `https://${trimmedUrl}`;
    }
    const finalCategory = category.trim() || 'Outros';

    onSave(
      {
        title: trimmedTitle,
        url: trimmedUrl,
        category: finalCategory,
        tag: tag.trim() || undefined,
        favorite,
      },
      editingLink?.id,
    );
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <span>{editingLink ? 'EDITAR REGISTRO' : 'NOVO REGISTRO'}</span>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Fechar">
            X
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="field-row">
              <label htmlFor="link-title">Title</label>
              <input
                id="link-title"
                type="text"
                className="field-input"
                value={title}
                maxLength={60}
                placeholder="Ex: ServiceNow"
                onChange={(e) => setTitle(e.target.value)}
                required
                autoFocus
              />
            </div>

            <div className="field-row">
              <label htmlFor="link-url">URL</label>
              <input
                id="link-url"
                type="url"
                className="field-input"
                value={url}
                placeholder="https://..."
                onChange={(e) => setUrl(e.target.value)}
                required
              />
            </div>

            <div className="field-row">
              <label htmlFor="link-cat">Subject</label>
              <input
                id="link-cat"
                type="text"
                className="field-input"
                list="grid-category-datalist"
                value={category}
                maxLength={40}
                placeholder="Ex: Projetos"
                onChange={(e) => setCategory(e.target.value)}
                required
              />
              <datalist id="grid-category-datalist">
                {categories.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div className="field-row">
              <label htmlFor="link-tag">Kind / Tag</label>
              <input
                id="link-tag"
                type="text"
                className="field-input"
                value={tag}
                maxLength={24}
                placeholder="Ex: git, deploy, chamados"
                onChange={(e) => setTag(e.target.value)}
              />
            </div>

            <div className="field-row">
              <span>Favorito</span>
              <button
                type="button"
                className={`grid-toggle ${favorite ? 'on' : ''}`}
                style={{ width: 'max-content' }}
                onClick={() => setFavorite((f) => !f)}
              >
                {favorite ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          <div className="modal-foot">
            <button type="button" className="cmd-btn" onClick={onClose}>
              CANCELAR
            </button>
            <button type="submit" className="cmd-btn primary">
              SALVAR
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
