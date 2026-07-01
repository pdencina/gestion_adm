'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { ProductoStock } from '@/types/database';

interface ProductoModalProps {
  open: boolean;
  onClose: () => void;
  producto: ProductoStock | null;
  onSaved: () => void;
}

interface FormData {
  nombre: string;
  categoria: string;
  cantidad: number;
  cantidad_minima: number;
  unidad: string;
  ubicacion: string;
  notas: string;
}

export function ProductoModal({
  open,
  onClose,
  producto,
  onSaved,
}: ProductoModalProps) {
  const [form, setForm] = useState<FormData>({
    nombre: '',
    categoria: 'general',
    cantidad: 0,
    cantidad_minima: 0,
    unidad: 'unidad',
    ubicacion: '',
    notas: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      if (producto) {
        setForm({
          nombre: producto.nombre,
          categoria: producto.categoria,
          cantidad: producto.cantidad,
          cantidad_minima: producto.cantidad_minima,
          unidad: producto.unidad,
          ubicacion: producto.ubicacion || '',
          notas: producto.notas || '',
        });
      } else {
        setForm({
          nombre: '',
          categoria: 'general',
          cantidad: 0,
          cantidad_minima: 0,
          unidad: 'unidad',
          ubicacion: '',
          notas: '',
        });
      }
      setError('');
    }
  }, [open, producto]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    const supabase = createClient();

    try {
      if (producto) {
        const { error: updateError } = await supabase
          .from('stock')
          .update({
            nombre: form.nombre,
            categoria: form.categoria,
            cantidad_minima: form.cantidad_minima,
            unidad: form.unidad,
            ubicacion: form.ubicacion || null,
            notas: form.notas || null,
          })
          .eq('id', producto.id);

        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase.from('stock').insert({
          nombre: form.nombre,
          categoria: form.categoria,
          cantidad: form.cantidad,
          cantidad_minima: form.cantidad_minima,
          unidad: form.unidad,
          ubicacion: form.ubicacion || null,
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
                {producto ? 'Editar Producto' : 'Nuevo Producto'}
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
                <div className="sm:col-span-2">
                  <label htmlFor="nombre" className="label">
                    Nombre del producto *
                  </label>
                  <input
                    id="nombre"
                    type="text"
                    value={form.nombre}
                    onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                    className="input"
                    placeholder="ej: Agua mineral 500ml"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="categoria" className="label">
                    Categoría *
                  </label>
                  <select
                    id="categoria"
                    value={form.categoria}
                    onChange={(e) => setForm({ ...form, categoria: e.target.value })}
                    className="input"
                  >
                    <option value="general">General</option>
                    <option value="aguas">Aguas</option>
                    <option value="merchandising">Merchandising</option>
                    <option value="cafe">Café</option>
                    <option value="otros">Otros</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="unidad" className="label">
                    Unidad de medida
                  </label>
                  <select
                    id="unidad"
                    value={form.unidad}
                    onChange={(e) => setForm({ ...form, unidad: e.target.value })}
                    className="input"
                  >
                    <option value="unidad">Unidad</option>
                    <option value="pack">Pack</option>
                    <option value="caja">Caja</option>
                    <option value="kg">Kg</option>
                    <option value="litro">Litro</option>
                    <option value="bolsa">Bolsa</option>
                  </select>
                </div>
                {!producto && (
                  <div>
                    <label htmlFor="cantidad" className="label">
                      Cantidad inicial
                    </label>
                    <input
                      id="cantidad"
                      type="number"
                      min={0}
                      value={form.cantidad}
                      onChange={(e) =>
                        setForm({ ...form, cantidad: parseInt(e.target.value) || 0 })
                      }
                      className="input"
                    />
                  </div>
                )}
                <div>
                  <label htmlFor="cantidad_minima" className="label">
                    Stock mínimo (alerta)
                  </label>
                  <input
                    id="cantidad_minima"
                    type="number"
                    min={0}
                    value={form.cantidad_minima}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        cantidad_minima: parseInt(e.target.value) || 0,
                      })
                    }
                    className="input"
                  />
                </div>
                <div className={producto ? 'sm:col-span-2' : ''}>
                  <label htmlFor="ubicacion" className="label">
                    Ubicación
                  </label>
                  <input
                    id="ubicacion"
                    type="text"
                    value={form.ubicacion}
                    onChange={(e) => setForm({ ...form, ubicacion: e.target.value })}
                    className="input"
                    placeholder="ej: Depósito A, Estante 3"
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
