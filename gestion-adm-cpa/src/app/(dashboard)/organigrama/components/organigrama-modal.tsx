'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { OrganigramaNodo } from '@/types/database';

interface OrganigramaModalProps {
  open: boolean;
  onClose: () => void;
  nodo: OrganigramaNodo | null;
  defaultParentId?: string;
  nodos: OrganigramaNodo[];
  onSaved: () => void;
}

interface PersonaOption {
  id: string;
  full_name: string;
  email: string;
}

interface FormData {
  persona_id: string;
  cargo: string;
  area: string;
  reporta_a_id: string;
  orden: number;
}

export function OrganigramaModal({
  open,
  onClose,
  nodo,
  defaultParentId,
  nodos,
  onSaved,
}: OrganigramaModalProps) {
  const [form, setForm] = useState<FormData>({
    persona_id: '',
    cargo: '',
    area: '',
    reporta_a_id: '',
    orden: 0,
  });
  const [personas, setPersonas] = useState<PersonaOption[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Common areas for autocomplete
  const commonAreas = [
    'Pastoral',
    'Alabanza',
    'Conexión',
    'Kids',
    'Jóvenes',
    'Comunicaciones',
    'Producción',
    'Hospitalidad',
    'Administración',
    'Grupos de Vida',
    'Consolidación',
    'Misiones',
  ];

  useEffect(() => {
    if (open) {
      fetchPersonas();
      if (nodo) {
        setForm({
          persona_id: nodo.persona_id,
          cargo: nodo.cargo,
          area: nodo.area,
          reporta_a_id: nodo.reporta_a_id || '',
          orden: nodo.orden,
        });
      } else {
        setForm({
          persona_id: '',
          cargo: '',
          area: '',
          reporta_a_id: defaultParentId || '',
          orden: 0,
        });
      }
      setError('');
    }
  }, [open, nodo, defaultParentId]);

  const fetchPersonas = async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from('profiles')
      .select('id, full_name, email')
      .order('full_name');
    if (data) setPersonas(data as PersonaOption[]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!form.persona_id) {
      setError('Seleccioná una persona');
      return;
    }

    setSaving(true);
    const supabase = createClient();

    try {
      if (nodo) {
        const { error: updateError } = await supabase
          .from('organigrama')
          .update({
            persona_id: form.persona_id,
            cargo: form.cargo,
            area: form.area,
            reporta_a_id: form.reporta_a_id || null,
            orden: form.orden,
          })
          .eq('id', nodo.id);

        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase
          .from('organigrama')
          .insert({
            persona_id: form.persona_id,
            cargo: form.cargo,
            area: form.area,
            reporta_a_id: form.reporta_a_id || null,
            orden: form.orden,
          });

        if (insertError) throw insertError;
      }

      onSaved();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  // Filter out current node from parent options to prevent cycles
  const parentOptions = nodos.filter((n) => n.id !== nodo?.id);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="w-full max-w-lg rounded-xl border border-dark-700 bg-dark-900 p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold text-dark-50">
                {nodo ? 'Editar Cargo' : 'Nuevo Cargo'}
              </h2>
              <button
                onClick={onClose}
                className="rounded-lg p-2 text-dark-400 hover:bg-dark-800 hover:text-dark-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="persona_id" className="label">
                  Persona *
                </label>
                <select
                  id="persona_id"
                  value={form.persona_id}
                  onChange={(e) =>
                    setForm({ ...form, persona_id: e.target.value })
                  }
                  className="input"
                  required
                >
                  <option value="">Seleccionar persona...</option>
                  {personas.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.full_name} ({p.email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="cargo" className="label">
                    Cargo *
                  </label>
                  <input
                    id="cargo"
                    type="text"
                    value={form.cargo}
                    onChange={(e) => setForm({ ...form, cargo: e.target.value })}
                    className="input"
                    placeholder="ej: Pastor, Líder de Alabanza..."
                    required
                  />
                </div>
                <div>
                  <label htmlFor="area" className="label">
                    Área *
                  </label>
                  <input
                    id="area"
                    type="text"
                    value={form.area}
                    onChange={(e) => setForm({ ...form, area: e.target.value })}
                    className="input"
                    placeholder="ej: Alabanza, Kids..."
                    list="areas-list"
                    required
                  />
                  <datalist id="areas-list">
                    {commonAreas.map((area) => (
                      <option key={area} value={area} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="reporta_a_id" className="label">
                    Reporta a
                  </label>
                  <select
                    id="reporta_a_id"
                    value={form.reporta_a_id}
                    onChange={(e) =>
                      setForm({ ...form, reporta_a_id: e.target.value })
                    }
                    className="input"
                  >
                    <option value="">Ninguno (raíz)</option>
                    {parentOptions.map((n) => (
                      <option key={n.id} value={n.id}>
                        {(n.persona as any)?.full_name} — {n.cargo}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="orden" className="label">
                    Orden (prioridad)
                  </label>
                  <input
                    id="orden"
                    type="number"
                    min={0}
                    value={form.orden}
                    onChange={(e) =>
                      setForm({ ...form, orden: parseInt(e.target.value) || 0 })
                    }
                    className="input"
                  />
                  <p className="mt-1 text-xs text-dark-500">
                    Menor número = aparece primero
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 border-t border-dark-700 pt-4">
                <button type="button" onClick={onClose} className="btn-secondary">
                  Cancelar
                </button>
                <button type="submit" disabled={saving} className="btn-primary gap-2">
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  {saving ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
