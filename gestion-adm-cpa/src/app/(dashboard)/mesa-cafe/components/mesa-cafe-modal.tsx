'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { formatCurrency } from '@/lib/utils';
import { RegistroMesaCafe } from '@/types/database';

interface MesaCafeModalProps {
  open: boolean;
  onClose: () => void;
  registro: RegistroMesaCafe | null;
  onSaved: () => void;
}

interface FormData {
  fecha: string;
  turno: string;
  responsable_id: string;
  cafe_preparado: number;
  cafe_vendido: number;
  recaudacion: number;
  notas: string;
}

interface VoluntarioOption {
  id: string;
  full_name: string;
}

export function MesaCafeModal({
  open,
  onClose,
  registro,
  onSaved,
}: MesaCafeModalProps) {
  const [form, setForm] = useState<FormData>({
    fecha: new Date().toISOString().split('T')[0],
    turno: 'mañana',
    responsable_id: '',
    cafe_preparado: 0,
    cafe_vendido: 0,
    recaudacion: 0,
    notas: '',
  });
  const [voluntarios, setVoluntarios] = useState<VoluntarioOption[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      fetchVoluntarios();
      if (registro) {
        setForm({
          fecha: registro.fecha,
          turno: registro.turno,
          responsable_id: registro.responsable_id,
          cafe_preparado: registro.cafe_preparado,
          cafe_vendido: registro.cafe_vendido,
          recaudacion: registro.recaudacion,
          notas: registro.notas || '',
        });
      } else {
        setForm({
          fecha: new Date().toISOString().split('T')[0],
          turno: 'mañana',
          responsable_id: '',
          cafe_preparado: 0,
          cafe_vendido: 0,
          recaudacion: 0,
          notas: '',
        });
      }
      setError('');
    }
  }, [open, registro]);

  const fetchVoluntarios = async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from('profiles')
      .select('id, full_name')
      .order('full_name');
    if (data) setVoluntarios(data as VoluntarioOption[]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!form.responsable_id) {
      setError('Seleccioná un responsable');
      return;
    }

    setSaving(true);
    const supabase = createClient();

    try {
      if (registro) {
        const { error: updateError } = await supabase
          .from('mesa_cafe')
          .update({
            fecha: form.fecha,
            turno: form.turno,
            responsable_id: form.responsable_id,
            cafe_preparado: form.cafe_preparado,
            cafe_vendido: form.cafe_vendido,
            recaudacion: form.recaudacion,
            notas: form.notas || null,
          })
          .eq('id', registro.id);

        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase.from('mesa_cafe').insert({
          fecha: form.fecha,
          turno: form.turno,
          responsable_id: form.responsable_id,
          cafe_preparado: form.cafe_preparado,
          cafe_vendido: form.cafe_vendido,
          recaudacion: form.recaudacion,
          notas: form.notas || null,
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
                {registro ? 'Editar Registro' : 'Nuevo Registro de Café'}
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
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="fecha" className="label">
                    Fecha *
                  </label>
                  <input
                    id="fecha"
                    type="date"
                    value={form.fecha}
                    onChange={(e) => setForm({ ...form, fecha: e.target.value })}
                    className="input"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="turno" className="label">
                    Turno *
                  </label>
                  <select
                    id="turno"
                    value={form.turno}
                    onChange={(e) => setForm({ ...form, turno: e.target.value })}
                    className="input"
                  >
                    <option value="mañana">🌅 Mañana</option>
                    <option value="tarde">☀️ Tarde</option>
                    <option value="noche">🌙 Noche</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="responsable_id" className="label">
                    Responsable *
                  </label>
                  <select
                    id="responsable_id"
                    value={form.responsable_id}
                    onChange={(e) =>
                      setForm({ ...form, responsable_id: e.target.value })
                    }
                    className="input"
                    required
                  >
                    <option value="">Seleccionar responsable...</option>
                    {voluntarios.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.full_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Datos del servicio */}
              <div className="border-t border-dark-700 pt-4">
                <h3 className="mb-3 text-sm font-medium text-dark-300">
                  Datos del Servicio
                </h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label htmlFor="cafe_preparado" className="label">
                      Cafés Preparados
                    </label>
                    <input
                      id="cafe_preparado"
                      type="number"
                      min={0}
                      value={form.cafe_preparado}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          cafe_preparado: parseInt(e.target.value) || 0,
                        })
                      }
                      className="input"
                    />
                  </div>
                  <div>
                    <label htmlFor="cafe_vendido" className="label">
                      Cafés Vendidos
                    </label>
                    <input
                      id="cafe_vendido"
                      type="number"
                      min={0}
                      value={form.cafe_vendido}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          cafe_vendido: parseInt(e.target.value) || 0,
                        })
                      }
                      className="input"
                    />
                  </div>
                  <div>
                    <label htmlFor="recaudacion" className="label">
                      Recaudación ($)
                    </label>
                    <input
                      id="recaudacion"
                      type="number"
                      min={0}
                      step={0.01}
                      value={form.recaudacion}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          recaudacion: parseFloat(e.target.value) || 0,
                        })
                      }
                      className="input"
                    />
                  </div>
                </div>
              </div>

              {/* Notas */}
              <div>
                <label htmlFor="notas" className="label">
                  Notas / Observaciones
                </label>
                <textarea
                  id="notas"
                  value={form.notas}
                  onChange={(e) => setForm({ ...form, notas: e.target.value })}
                  rows={2}
                  className="input resize-none"
                  placeholder="ej: Faltaron vasos, mucha demanda..."
                />
              </div>

              {/* Preview */}
              {form.cafe_preparado > 0 && (
                <div className="rounded-lg border border-dark-700 bg-dark-800/50 p-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-dark-400">Tasa de venta:</span>
                    <span className="font-medium text-dark-200">
                      {form.cafe_preparado > 0
                        ? `${Math.round(
                            (form.cafe_vendido / form.cafe_preparado) * 100
                          )}%`
                        : '—'}
                    </span>
                  </div>
                  {form.cafe_vendido > 0 && (
                    <div className="mt-1 flex items-center justify-between text-sm">
                      <span className="text-dark-400">Precio promedio:</span>
                      <span className="font-medium text-dark-200">
                        {formatCurrency(form.recaudacion / form.cafe_vendido)}
                      </span>
                    </div>
                  )}
                </div>
              )}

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
