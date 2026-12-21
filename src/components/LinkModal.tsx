import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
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
  const [customCategory, setCustomCategory] = useState('');
  const [tag, setTag] = useState('');
  const [favorite, setFavorite] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingLink) {
      setTitle(editingLink.title);
      setUrl(editingLink.url);
      setCategory(editingLink.category);
      setCustomCategory('');
      setTag(editingLink.tag ?? '');
      setFavorite(editingLink.favorite);
    } else {
      setTitle('');
      setUrl('');
      setCategory(defaultCategory || categories[0] || 'Suporte/TRE-CE');
      setCustomCategory('');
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
    const finalCategory =
      category === '__new__'
        ? customCategory.trim() || 'Outros'
        : category;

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
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            {editingLink ? 'Editar ferramenta' : 'Nova ferramenta'}
          </h2>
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

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="field">
              <label htmlFor="link-title">Nome</label>
              <input
                id="link-title"
                type="text"
                placeholder="Ex: GitHub, ServiceNow, Notion..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                autoFocus
              />
            </div>

            <div className="field">
              <label htmlFor="link-url">URL</label>
              <input
                id="link-url"
                type="text"
                placeholder="https://..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="link-category">Categoria</label>
              <select
                id="link-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
                <option value="__new__">+ Nova categoria...</option>
              </select>
            </div>

            {category === '__new__' && (
              <div className="field">
                <label htmlFor="link-custom-cat">Nome da nova categoria</label>
                <input
                  id="link-custom-cat"
                  type="text"
                  placeholder="Ex: Financeiro, Dados, Suporte..."
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="field">
              <label htmlFor="link-tag">Tag curta (opcional)</label>
              <input
                id="link-tag"
                type="text"
                placeholder="Ex: prod, tre-ce, ai"
                maxLength={14}
                value={tag}
                onChange={(e) => setTag(e.target.value)}
              />
            </div>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={favorite}
                onChange={(e) => setFavorite(e.target.checked)}
              />
              <span>Fixar nos favoritos (ON)</span>
            </label>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-wire" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn-wire solid">
              {editingLink ? 'Salvar' : 'Adicionar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
