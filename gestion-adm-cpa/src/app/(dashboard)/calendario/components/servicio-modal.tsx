'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save, Loader2, Copy } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { CalendarioServicio, Equipo } from '@/types/database';

interface ServicioModalProps {
  open: boolean;
  onClose: () => void;
  servicio: CalendarioServicio | null;
  defaultDate: string | null;
  equipos: Equipo[];
  onSaved: () => void;
}

interface FormData {
  fecha: string;
  equipo_id: string;
  turno: string;
  ubicacion: string;
  notas: string;
}

export function ServicioModal({
  open,
  onClose,
  servicio,
  defaultDate,
  equipos,
  onSaved,
}: ServicioModalProps) {
  const [form, setForm] = useState<FormData>({
    fecha: '',
    equipo_id: '',
    turno: 'mañana',
    ubicacion: '',
    notas: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [repeatMode, setRepeatMode] = useState(false);
  const [repeatWeeks, setRepeatWeeks] = useState(4);

  useEffect(() => {
    if (open) {
      if (servicio) {
        setForm({
          fecha: servicio.fecha,
          equipo_id: servicio.equipo_id,
          turno: servicio.turno,
          ubicacion: servicio.ubicacion || '',
          notas: servicio.notas || '',
        });
      } else {
        setForm({
          fecha: defaultDate || new Date().toISOString().split('T')[0],
          equipo_id: '',
          turno: 'mañana',
          ubicacion: '',
          notas: '',
        });
      }
      setError('');
      setRepeatMode(false);
    }
  }, [open, servicio, defaultDate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    const supabase = createClient();

    try {
      if (servicio) {
        // UPDATE
        const { error: updateError } = await supabase
          .from('calendario_servicios')
          .update({
            fecha: form.fecha,
            equipo_id: form.equipo_id,
            turno: form.turno,
            ubicacion: form.ubicacion || null,
            notas: form.notas || null,
          })
          .eq('id', servicio.id);

        if (updateError) throw updateError;
      } else {
        // CREATE (con repetición opcional)
        const dates: string[] = [form.fecha];

        if (repeatMode && repeatWeeks > 0) {
          const baseDate = new Date(form.fecha);
          for (let i = 1; i <= repeatWeeks; i++) {
            const nextDate = new Date(baseDate);
            nextDate.setDate(nextDate.getDate() + 7 * i);
            dates.push(nextDate.toISOString().split('T')[0]);
          }
        }

        const records = dates.map((fecha) => ({
          fecha,
          equipo_id: form.equipo_id,
          turno: form.turno,
          ubicacion: form.ubicacion || null,
          notas: form.notas || null,
        }));

        const { error: insertError } = await supabase
          .from('calendario_servicios')
          .insert(records);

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
            {/* Header */}
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold text-dark-50">
                {servicio ? 'Editar Servicio' : 'Nuevo Servicio'}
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
                    required
                  >
                    <option value="mañana">🌅 Mañana</option>
                    <option value="tarde">☀️ Tarde</option>
                    <option value="noche">🌙 Noche</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="equipo_id" className="label">
                    Equipo *
                  </label>
                  <select
                    id="equipo_id"
                    value={form.equipo_id}
                    onChange={(e) => setForm({ ...form, equipo_id: e.target.value })}
                    className="input"
                    required
                  >
                    <option value="">Seleccionar equipo...</option>
                    {equipos.map((eq) => (
                      <option key={eq.id} value={eq.id}>
                        {eq.nombre} ({eq.area})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="ubicacion" className="label">
                    Ubicación
                  </label>
                  <input
                    id="ubicacion"
                    type="text"
                    value={form.ubicacion}
                    onChange={(e) =>
                      setForm({ ...form, ubicacion: e.target.value })
                    }
                    className="input"
                    placeholder="ej: Salón principal, Hall de entrada..."
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="notas" className="label">
                    Notas
                  </label>
                  <textarea
                    id="notas"
                    value={form.notas}
                    onChange={(e) => setForm({ ...form, notas: e.target.value })}
                    rows={2}
                    className="input resize-none"
                  />
                </div>
              </div>

              {/* Repeat option (solo al crear) */}
              {!servicio && (
                <div className="border-t border-dark-700 pt-4">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={repeatMode}
                      onChange={(e) => setRepeatMode(e.target.checked)}
                      className="h-4 w-4 rounded border-dark-600 bg-dark-800 text-primary-600 focus:ring-primary-500"
                    />
                    <Copy className="h-4 w-4 text-dark-400" />
                    <span className="text-sm text-dark-300">
                      Repetir semanalmente
                    </span>
                  </label>
                  {repeatMode && (
                    <div className="mt-2 flex items-center gap-2">
                      <span className="text-sm text-dark-400">Repetir por</span>
                      <input
                        type="number"
                        min={1}
                        max={12}
                        value={repeatWeeks}
                        onChange={(e) =>
                          setRepeatWeeks(parseInt(e.target.value) || 1)
                        }
                        className="input w-16"
                      />
                      <span className="text-sm text-dark-400">semanas más</span>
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
                  {saving
                    ? 'Guardando...'
                    : repeatMode && !servicio
                    ? `Crear ${repeatWeeks + 1} servicios`
                    : 'Guardar'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
