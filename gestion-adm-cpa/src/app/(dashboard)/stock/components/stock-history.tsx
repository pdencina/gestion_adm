'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ArrowUpCircle,
  ArrowDownCircle,
  RotateCw,
  History,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { ProductoStock } from '@/types/database';
import { formatDate, cn } from '@/lib/utils';

interface StockHistoryProps {
  producto: ProductoStock | null;
  onClose: () => void;
}

interface Movimiento {
  id: string;
  tipo: 'entrada' | 'salida' | 'ajuste';
  cantidad: number;
  cantidad_anterior: number;
  cantidad_nueva: number;
  motivo: string | null;
  usuario_id: string;
  created_at: string;
  usuario?: {
    full_name: string;
  };
}

export function StockHistory({ producto, onClose }: StockHistoryProps) {
  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (producto) {
      fetchMovimientos();
    }
  }, [producto]);

  const fetchMovimientos = async () => {
    if (!producto) return;
    setLoading(true);
    const supabase = createClient();

    const { data } = await supabase
      .from('stock_movimientos')
      .select(`
        *,
        usuario:profiles!stock_movimientos_usuario_id_fkey(full_name)
      `)
      .eq('producto_id', producto.id)
      .order('created_at', { ascending: false })
      .limit(50);

    if (data) setMovimientos(data as any);
    setLoading(false);
  };

  if (!producto) return null;

  const tipoConfig: Record<string, { icon: typeof ArrowUpCircle; color: string; label: string }> = {
    entrada: { icon: ArrowUpCircle, color: 'text-emerald-400', label: 'Entrada' },
    salida: { icon: ArrowDownCircle, color: 'text-red-400', label: 'Salida' },
    ajuste: { icon: RotateCw, color: 'text-yellow-400', label: 'Ajuste' },
  };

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
          className="max-h-[80vh] w-full max-w-lg overflow-hidden rounded-xl border border-dark-700 bg-dark-900"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-dark-700 p-6 pb-4">
            <div>
              <h2 className="text-xl font-bold text-dark-50">
                Historial de Movimientos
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

          {/* Content */}
          <div className="max-h-[60vh] overflow-y-auto p-6 pt-4">
            {loading ? (
              <div className="flex h-32 items-center justify-center">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" />
              </div>
            ) : movimientos.length === 0 ? (
              <div className="flex h-32 flex-col items-center justify-center text-dark-500">
                <History className="mb-2 h-8 w-8" />
                <p className="text-sm">No hay movimientos registrados</p>
              </div>
            ) : (
              <div className="space-y-3">
                {movimientos.map((mov) => {
                  const config = tipoConfig[mov.tipo];
                  const Icon = config.icon;

                  return (
                    <div
                      key={mov.id}
                      className="flex items-start gap-3 rounded-lg border border-dark-700/50 bg-dark-800/30 p-3"
                    >
                      <Icon className={cn('mt-0.5 h-5 w-5 flex-shrink-0', config.color)} />
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className={cn('text-sm font-medium', config.color)}>
                            {config.label}
                          </span>
                          <span className="text-xs text-dark-500">
                            {formatDate(mov.created_at)}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-sm text-dark-300">
                          <span>{mov.cantidad_anterior}</span>
                          <span className="text-dark-500">→</span>
                          <span className="font-medium">{mov.cantidad_nueva}</span>
                          <span className="text-xs text-dark-500">
                            ({mov.tipo === 'entrada' ? '+' : mov.tipo === 'salida' ? '-' : '='}{mov.cantidad})
                          </span>
                        </div>
                        {mov.motivo && (
                          <p className="mt-1 text-xs text-dark-400">{mov.motivo}</p>
                        )}
                        {mov.usuario && (
                          <p className="mt-1 text-xs text-dark-500">
                            Por: {mov.usuario.full_name}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
