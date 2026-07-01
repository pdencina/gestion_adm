'use client';

import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Clock,
  CheckCircle2,
  Truck,
  Package,
  XCircle,
  ChevronRight,
} from 'lucide-react';
import { Pedido } from '@/types/database';
import { formatDate, formatCurrency, cn } from '@/lib/utils';

interface PedidoDetailProps {
  pedido: Pedido | null;
  onClose: () => void;
  onUpdateEstado: (pedidoId: string, estado: string) => void;
  canManage: boolean;
}

export function PedidoDetail({
  pedido,
  onClose,
  onUpdateEstado,
  canManage,
}: PedidoDetailProps) {
  if (!pedido) return null;

  const estadoSteps = [
    { key: 'pendiente', label: 'Pendiente', icon: Clock, color: 'text-yellow-400' },
    { key: 'aprobado', label: 'Aprobado', icon: CheckCircle2, color: 'text-blue-400' },
    { key: 'enviado', label: 'Enviado', icon: Truck, color: 'text-purple-400' },
    { key: 'recibido', label: 'Recibido', icon: Package, color: 'text-emerald-400' },
  ];

  const currentStepIndex = estadoSteps.findIndex((s) => s.key === pedido.estado);
  const isCancelled = pedido.estado === 'cancelado';

  const getNextEstado = (): string | null => {
    if (isCancelled) return null;
    const nextIndex = currentStepIndex + 1;
    if (nextIndex >= estadoSteps.length) return null;
    return estadoSteps[nextIndex].key;
  };

  const nextEstado = getNextEstado();
  const nextLabel = nextEstado
    ? estadoSteps.find((s) => s.key === nextEstado)?.label
    : null;

  const items = (pedido as any).items || [];

  return (
    <AnimatePresence>
      {pedido && (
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
            className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-xl border border-dark-700 bg-dark-900 p-6"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-bold text-dark-50">
                  {pedido.proveedor}
                </h2>
                <p className="text-sm text-dark-400">
                  Pedido del {formatDate(pedido.fecha_pedido)}
                </p>
              </div>
              <button
                onClick={onClose}
                className="rounded-lg p-2 text-dark-400 hover:bg-dark-800 hover:text-dark-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Progress Steps */}
            {!isCancelled ? (
              <div className="mb-6 flex items-center justify-between">
                {estadoSteps.map((step, idx) => {
                  const Icon = step.icon;
                  const isComplete = idx <= currentStepIndex;
                  const isCurrent = idx === currentStepIndex;

                  return (
                    <div key={step.key} className="flex items-center">
                      <div className="flex flex-col items-center">
                        <div
                          className={cn(
                            'flex h-8 w-8 items-center justify-center rounded-full border-2 transition-colors',
                            isComplete
                              ? `${step.color} border-current bg-current/20`
                              : 'border-dark-600 text-dark-500'
                          )}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <span
                          className={cn(
                            'mt-1 text-[10px]',
                            isCurrent ? step.color : 'text-dark-500'
                          )}
                        >
                          {step.label}
                        </span>
                      </div>
                      {idx < estadoSteps.length - 1 && (
                        <div
                          className={cn(
                            'mx-1 h-0.5 w-6 sm:w-10',
                            idx < currentStepIndex ? 'bg-primary-500' : 'bg-dark-700'
                          )}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="mb-6 flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3">
                <XCircle className="h-5 w-5 text-red-400" />
                <span className="text-sm font-medium text-red-400">
                  Pedido Cancelado
                </span>
              </div>
            )}

            {/* Advance button */}
            {canManage && nextEstado && (
              <button
                onClick={() => onUpdateEstado(pedido.id, nextEstado)}
                className="btn-primary mb-6 w-full gap-2"
              >
                <ChevronRight className="h-4 w-4" />
                Marcar como &quot;{nextLabel}&quot;
              </button>
            )}

            {canManage && !isCancelled && pedido.estado !== 'recibido' && (
              <button
                onClick={() => onUpdateEstado(pedido.id, 'cancelado')}
                className="mb-6 w-full rounded-lg border border-red-500/30 bg-red-500/5 px-4 py-2 text-sm text-red-400 transition-colors hover:bg-red-500/10"
              >
                Cancelar pedido
              </button>
            )}

            {/* Items */}
            <div className="mb-4">
              <h3 className="mb-3 text-sm font-medium text-dark-300">
                Items ({items.length})
              </h3>
              <div className="space-y-2">
                {items.map((item: any) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-lg border border-dark-700/50 bg-dark-800/30 p-3"
                  >
                    <div>
                      <p className="text-sm text-dark-200">{item.descripcion}</p>
                      <p className="text-xs text-dark-400">
                        {item.cantidad} x {formatCurrency(item.precio_unitario)}
                      </p>
                    </div>
                    <p className="text-sm font-medium text-dark-200">
                      {formatCurrency(item.cantidad * item.precio_unitario)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-3 flex justify-between border-t border-dark-700 pt-3">
                <span className="text-sm font-medium text-dark-300">Total</span>
                <span className="text-lg font-bold text-dark-50">
                  {formatCurrency(pedido.total)}
                </span>
              </div>
            </div>

            {/* Info extra */}
            {pedido.fecha_entrega && (
              <div className="rounded-lg border border-dark-700/50 bg-dark-800/30 p-3">
                <p className="text-xs text-dark-400">Fecha de entrega</p>
                <p className="text-sm text-dark-200">
                  {formatDate(pedido.fecha_entrega)}
                </p>
              </div>
            )}

            {pedido.notas && (
              <div className="mt-3 rounded-lg border border-dark-700/50 bg-dark-800/30 p-3">
                <p className="text-xs text-dark-400">Notas</p>
                <p className="mt-1 text-sm text-dark-200">{pedido.notas}</p>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
