'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save, Loader2, Plus, Trash2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Pedido, PedidoItem } from '@/types/database';
import { formatCurrency } from '@/lib/utils';

interface PedidoModalProps {
  open: boolean;
  onClose: () => void;
  pedido: Pedido | null;
  onSaved: () => void;
}

interface ItemForm {
  id?: string;
  descripcion: string;
  cantidad: number;
  precio_unitario: number;
}

interface FormData {
  proveedor: string;
  fecha_pedido: string;
  estado: string;
  notas: string;
  items: ItemForm[];
}

export function PedidoModal({ open, onClose, pedido, onSaved }: PedidoModalProps) {
  const [form, setForm] = useState<FormData>({
    proveedor: '',
    fecha_pedido: new Date().toISOString().split('T')[0],
    estado: 'pendiente',
    notas: '',
    items: [{ descripcion: '', cantidad: 1, precio_unitario: 0 }],
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      if (pedido) {
        setForm({
          proveedor: pedido.proveedor,
          fecha_pedido: pedido.fecha_pedido,
          estado: pedido.estado,
          notas: pedido.notas || '',
          items:
            (pedido as any).items?.map((item: any) => ({
              id: item.id,
              descripcion: item.descripcion,
              cantidad: item.cantidad,
              precio_unitario: item.precio_unitario,
            })) || [{ descripcion: '', cantidad: 1, precio_unitario: 0 }],
        });
      } else {
        setForm({
          proveedor: '',
          fecha_pedido: new Date().toISOString().split('T')[0],
          estado: 'pendiente',
          notas: '',
          items: [{ descripcion: '', cantidad: 1, precio_unitario: 0 }],
        });
      }
      setError('');
    }
  }, [open, pedido]);

  const addItem = () => {
    setForm((prev) => ({
      ...prev,
      items: [...prev.items, { descripcion: '', cantidad: 1, precio_unitario: 0 }],
    }));
  };

  const removeItem = (index: number) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  const updateItem = (index: number, field: keyof ItemForm, value: any) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      ),
    }));
  };

  const total = form.items.reduce(
    (sum, item) => sum + item.cantidad * item.precio_unitario,
    0
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validar que haya al menos un item con descripción
    const validItems = form.items.filter((item) => item.descripcion.trim());
    if (validItems.length === 0) {
      setError('Agregá al menos un item al pedido');
      return;
    }

    setSaving(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setError('No autenticado');
      setSaving(false);
      return;
    }

    try {
      if (pedido) {
        // UPDATE pedido
        const { error: updateError } = await supabase
          .from('pedidos')
          .update({
            proveedor: form.proveedor,
            fecha_pedido: form.fecha_pedido,
            estado: form.estado,
            notas: form.notas || null,
          })
          .eq('id', pedido.id);

        if (updateError) throw updateError;

        // Eliminar items existentes y recrear
        await supabase.from('pedido_items').delete().eq('pedido_id', pedido.id);

        const itemsToInsert = validItems.map((item) => ({
          pedido_id: pedido.id,
          descripcion: item.descripcion,
          cantidad: item.cantidad,
          precio_unitario: item.precio_unitario,
        }));

        const { error: itemsError } = await supabase
          .from('pedido_items')
          .insert(itemsToInsert);

        if (itemsError) throw itemsError;
      } else {
        // CREATE pedido
        const { data: newPedido, error: createError } = await supabase
          .from('pedidos')
          .insert({
            proveedor: form.proveedor,
            fecha_pedido: form.fecha_pedido,
            estado: form.estado,
            notas: form.notas || null,
            creado_por_id: user.id,
            total: total,
          })
          .select()
          .single();

        if (createError) throw createError;

        // Insert items
        const itemsToInsert = validItems.map((item) => ({
          pedido_id: newPedido.id,
          descripcion: item.descripcion,
          cantidad: item.cantidad,
          precio_unitario: item.precio_unitario,
        }));

        const { error: itemsError } = await supabase
          .from('pedido_items')
          .insert(itemsToInsert);

        if (itemsError) throw itemsError;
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
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-dark-700 bg-dark-900 p-6"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold text-dark-50">
                {pedido ? 'Editar Pedido' : 'Nuevo Pedido'}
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
              {/* Datos del pedido */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label htmlFor="proveedor" className="label">
                    Proveedor *
                  </label>
                  <input
                    id="proveedor"
                    type="text"
                    value={form.proveedor}
                    onChange={(e) => setForm({ ...form, proveedor: e.target.value })}
                    className="input"
                    placeholder="ej: Dimer, Arcor..."
                    required
                  />
                </div>
                <div>
                  <label htmlFor="fecha_pedido" className="label">
                    Fecha *
                  </label>
                  <input
                    id="fecha_pedido"
                    type="date"
                    value={form.fecha_pedido}
                    onChange={(e) =>
                      setForm({ ...form, fecha_pedido: e.target.value })
                    }
                    className="input"
                    required
                  />
                </div>
              </div>

              {pedido && (
                <div>
                  <label htmlFor="estado" className="label">
                    Estado
                  </label>
                  <select
                    id="estado"
                    value={form.estado}
                    onChange={(e) => setForm({ ...form, estado: e.target.value })}
                    className="input w-48"
                  >
                    <option value="pendiente">Pendiente</option>
                    <option value="aprobado">Aprobado</option>
                    <option value="enviado">Enviado</option>
                    <option value="recibido">Recibido</option>
                    <option value="cancelado">Cancelado</option>
                  </select>
                </div>
              )}

              {/* Items */}
              <div className="border-t border-dark-700 pt-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-medium text-dark-300">
                    Items del Pedido
                  </h3>
                  <button
                    type="button"
                    onClick={addItem}
                    className="btn-secondary gap-1.5 text-xs"
                  >
                    <Plus className="h-3 w-3" />
                    Agregar Item
                  </button>
                </div>

                <div className="space-y-2">
                  {/* Header */}
                  <div className="grid grid-cols-12 gap-2 text-xs font-medium text-dark-400">
                    <div className="col-span-5">Descripción</div>
                    <div className="col-span-2 text-center">Cant.</div>
                    <div className="col-span-2 text-center">Precio Unit.</div>
                    <div className="col-span-2 text-right">Subtotal</div>
                    <div className="col-span-1"></div>
                  </div>

                  {form.items.map((item, index) => (
                    <div
                      key={index}
                      className="grid grid-cols-12 items-center gap-2"
                    >
                      <div className="col-span-5">
                        <input
                          type="text"
                          value={item.descripcion}
                          onChange={(e) =>
                            updateItem(index, 'descripcion', e.target.value)
                          }
                          className="input text-sm"
                          placeholder="Producto..."
                        />
                      </div>
                      <div className="col-span-2">
                        <input
                          type="number"
                          min={1}
                          value={item.cantidad}
                          onChange={(e) =>
                            updateItem(
                              index,
                              'cantidad',
                              parseInt(e.target.value) || 1
                            )
                          }
                          className="input text-center text-sm"
                        />
                      </div>
                      <div className="col-span-2">
                        <input
                          type="number"
                          min={0}
                          step={0.01}
                          value={item.precio_unitario}
                          onChange={(e) =>
                            updateItem(
                              index,
                              'precio_unitario',
                              parseFloat(e.target.value) || 0
                            )
                          }
                          className="input text-center text-sm"
                        />
                      </div>
                      <div className="col-span-2 text-right text-sm font-medium text-dark-200">
                        {formatCurrency(item.cantidad * item.precio_unitario)}
                      </div>
                      <div className="col-span-1 text-center">
                        {form.items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeItem(index)}
                            className="rounded p-1 text-dark-500 hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Total */}
                <div className="mt-4 flex justify-end border-t border-dark-700 pt-3">
                  <div className="text-right">
                    <span className="text-sm text-dark-400">Total: </span>
                    <span className="text-lg font-bold text-dark-50">
                      {formatCurrency(total)}
                    </span>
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
                  placeholder="Detalles adicionales del pedido..."
                />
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
                  {saving ? 'Guardando...' : 'Guardar Pedido'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
