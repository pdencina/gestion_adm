'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Save,
  Loader2,
  ArrowUpCircle,
  ArrowDownCircle,
  RotateCw,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { ProductoStock } from '@/types/database';
import { cn } from '@/lib/utils';

interface MovimientoModalProps {
  producto: ProductoStock | null;
  onClose: () => void;
  onSaved: () => void;
}

type TipoMovimiento = 'entrada' | 'salida' | 'ajuste';

export function MovimientoModal({
  producto,
  onClose,
  onSaved,
}: MovimientoModalProps) {
  const [tipo, setTipo] = useState<TipoMovimiento>('entrada');
  const [cantidad, setCantidad] = useState(1);
  const [motivo, setMotivo] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!producto) return null;

  const nuevaCantidad =
    tipo === 'entrada'
      ? producto.cantidad + cantidad
      : tipo === 'salida'
      ? Math.max(0, producto.cantidad - cantidad)
      : cantidad;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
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
      // Registrar movimiento
      const { error: movError } = await supabase
        .from('stock_movimientos')
        .insert({
          producto_id: producto.id,
          tipo,
          cantidad: tipo === 'ajuste' ? cantidad : cantidad,
          cantidad_anterior: producto.cantidad,
          cantidad_nueva: nuevaCantidad,
          motivo: motivo || null,
          usuario_id: user.id,
        });

      if (movError) throw movError;

      // Actualizar stock
      const { error: stockError } = await supabase
        .from('stock')
        .update({ cantidad: nuevaCantidad })
        .eq('id', producto.id);

      if (stockError) throw stockError;

      onSaved();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Error al registrar movimiento');
    } finally {
      setSaving(false);
    }
  };

  const tipoOptions: { value: TipoMovimiento; label: string; icon: typeof ArrowUpCircle; color: string }[] = [
    { value: 'entrada', label: 'Entrada', icon: ArrowUpCircle, color: 'text-emerald-400 border-emerald-500' },
    { value: 'salida', label: 'Salida', icon: ArrowDownCircle, color: 'text-red-400 border-red-500' },
    { value: 'ajuste', label: 'Ajuste', icon: RotateCw, color: 'text-yellow-400 border-yellow-500' },
  ];

  return (
    <AnimatePresence>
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
          className="w-full max-w-md rounded-xl border border-dark-700 bg-dark-900 p-6"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-dark-50">
                Movimiento de Stock
              </h2>
              <p className="text-sm text-dark-400">{producto.nombre}</p>
            </div>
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
            {/* Tipo de movimiento */}
            <div>
              <label className="label">Tipo de movimiento</label>
              <div className="grid grid-cols-3 gap-2">
                {tipoOptions.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setTipo(opt.value)}
                    className={cn(
                      'flex flex-col items-center gap-1 rounded-lg border p-3 transition-colors',
                      tipo === opt.value
                        ? `${opt.color} bg-dark-800`
                        : 'border-dark-600 text-dark-400 hover:border-dark-500'
                    )}
                  >
                    <opt.icon className="h-5 w-5" />
                    <span className="text-xs font-medium">{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Cantidad */}
            <div>
              <label htmlFor="cantidad" className="label">
                {tipo === 'ajuste' ? 'Nueva cantidad total' : 'Cantidad'}
              </label>
              <input
                id="cantidad"
                type="number"
                min={tipo === 'ajuste' ? 0 : 1}
                value={cantidad}
                onChange={(e) => setCantidad(parseInt(e.target.value) || 0)}
                className="input"
                required
              />
            </div>

            {/* Preview */}
            <div className="rounded-lg border border-dark-700 bg-dark-800/50 p-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-dark-400">Stock actual:</span>
                <span className="font-medium text-dark-200">
                  {producto.cantidad} {producto.unidad}
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between text-sm">
                <span className="text-dark-400">Stock resultante:</span>
                <span
                  className={cn(
                    'font-bold',
                    nuevaCantidad > producto.cantidad
                      ? 'text-emerald-400'
                      : nuevaCantidad < producto.cantidad
                      ? 'text-red-400'
                      : 'text-dark-200'
                  )}
                >
                  {nuevaCantidad} {producto.unidad}
                </span>
              </div>
            </div>

            {/* Motivo */}
            <div>
              <label htmlFor="motivo" className="label">
                Motivo / Observación
              </label>
              <input
                id="motivo"
                type="text"
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                className="input"
                placeholder="ej: Recepción pedido Dimer, Uso evento domingo..."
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
                {saving ? 'Registrando...' : 'Registrar'}
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
