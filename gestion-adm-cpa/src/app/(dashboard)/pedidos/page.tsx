'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShoppingCart,
  Plus,
  Search,
  Filter,
  ChevronDown,
  Eye,
  Edit2,
  Trash2,
  Clock,
  CheckCircle2,
  Truck,
  Package,
  XCircle,
} from 'lucide-react';
import { Header } from '@/components/layout/header';
import { createClient } from '@/lib/supabase/client';
import { Pedido } from '@/types/database';
import { PedidoModal } from './components/pedido-modal';
import { PedidoDetail } from './components/pedido-detail';
import { DeleteConfirmModal } from '@/components/ui/delete-confirm-modal';
import { cn, formatDate, formatCurrency } from '@/lib/utils';
import { useAuthStore } from '@/store/auth-store';

type FilterEstado = 'todos' | 'pendiente' | 'aprobado' | 'enviado' | 'recibido' | 'cancelado';

export default function PedidosPage() {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterEstado, setFilterEstado] = useState<FilterEstado>('todos');
  const [showFilters, setShowFilters] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPedido, setEditingPedido] = useState<Pedido | null>(null);
  const [viewingPedido, setViewingPedido] = useState<Pedido | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Pedido | null>(null);
  const { hasRole } = useAuthStore();
  const canManage = hasRole(['admin', 'pastor', 'lider']);

  useEffect(() => {
    fetchPedidos();
  }, []);

  const fetchPedidos = async () => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('pedidos')
      .select(`
        *,
        creado_por:profiles!pedidos_creado_por_id_fkey(full_name),
        items:pedido_items(*)
      `)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setPedidos(data as any);
    }
    setLoading(false);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const supabase = createClient();
    await supabase.from('pedidos').delete().eq('id', deleteTarget.id);
    setPedidos((prev) => prev.filter((p) => p.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  const handleUpdateEstado = async (pedidoId: string, nuevoEstado: string) => {
    const supabase = createClient();
    const updates: any = { estado: nuevoEstado };
    if (nuevoEstado === 'recibido') {
      updates.fecha_entrega = new Date().toISOString().split('T')[0];
    }
    await supabase.from('pedidos').update(updates).eq('id', pedidoId);
    fetchPedidos();
  };

  const filteredPedidos = pedidos.filter((p) => {
    const matchSearch =
      p.proveedor.toLowerCase().includes(search.toLowerCase()) ||
      p.notas?.toLowerCase().includes(search.toLowerCase());
    const matchEstado = filterEstado === 'todos' || p.estado === filterEstado;
    return matchSearch && matchEstado;
  });

  const estadoConfig: Record<string, { icon: typeof Clock; color: string; bg: string }> = {
    pendiente: { icon: Clock, color: 'text-yellow-400', bg: 'bg-yellow-500/20 border-yellow-500/30' },
    aprobado: { icon: CheckCircle2, color: 'text-blue-400', bg: 'bg-blue-500/20 border-blue-500/30' },
    enviado: { icon: Truck, color: 'text-purple-400', bg: 'bg-purple-500/20 border-purple-500/30' },
    recibido: { icon: Package, color: 'text-emerald-400', bg: 'bg-emerald-500/20 border-emerald-500/30' },
    cancelado: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/20 border-red-500/30' },
  };

  const totalPedidos = pedidos.length;
  const pendientes = pedidos.filter((p) => p.estado === 'pendiente').length;
  const enCurso = pedidos.filter((p) => ['aprobado', 'enviado'].includes(p.estado)).length;
  const montoTotal = pedidos
    .filter((p) => p.estado !== 'cancelado')
    .reduce((sum, p) => sum + (p.total || 0), 0);

  return (
    <>
      <Header title="Pedidos" subtitle="Gestión de pedidos a proveedores" />
      <div className="p-6">
        {/* Stats */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div className="card py-4">
            <p className="text-sm text-dark-400">Total Pedidos</p>
            <p className="text-2xl font-bold text-dark-50">{totalPedidos}</p>
          </div>
          <div className="card py-4">
            <p className="text-sm text-dark-400">Pendientes</p>
            <p className="text-2xl font-bold text-yellow-400">{pendientes}</p>
          </div>
          <div className="card py-4">
            <p className="text-sm text-dark-400">En Curso</p>
            <p className="text-2xl font-bold text-blue-400">{enCurso}</p>
          </div>
          <div className="card py-4">
            <p className="text-sm text-dark-400">Monto Total</p>
            <p className="text-2xl font-bold text-emerald-400">
              {formatCurrency(montoTotal)}
            </p>
          </div>
        </div>

        {/* Toolbar */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-dark-400" />
              <input
                type="text"
                placeholder="Buscar por proveedor..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input w-full pl-10"
              />
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={cn(
                'btn-secondary gap-2',
                showFilters && 'border-primary-500 text-primary-400'
              )}
            >
              <Filter className="h-4 w-4" />
              Filtros
              <ChevronDown
                className={cn(
                  'h-3 w-3 transition-transform',
                  showFilters && 'rotate-180'
                )}
              />
            </button>
          </div>
          {canManage && (
            <button
              onClick={() => {
                setEditingPedido(null);
                setModalOpen(true);
              }}
              className="btn-primary gap-2"
            >
              <Plus className="h-4 w-4" />
              Nuevo Pedido
            </button>
          )}
        </div>

        {/* Filters */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="mb-6 overflow-hidden"
            >
              <div className="card flex flex-wrap gap-3">
                <span className="text-sm text-dark-400">Estado:</span>
                {(
                  ['todos', 'pendiente', 'aprobado', 'enviado', 'recibido', 'cancelado'] as FilterEstado[]
                ).map((estado) => (
                  <button
                    key={estado}
                    onClick={() => setFilterEstado(estado)}
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                      filterEstado === estado
                        ? 'border-primary-500 bg-primary-500/20 text-primary-400'
                        : 'border-dark-600 text-dark-400 hover:border-dark-500'
                    )}
                  >
                    {estado.charAt(0).toUpperCase() + estado.slice(1)}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Pedidos List */}
        {loading ? (
          <div className="card flex h-64 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" />
          </div>
        ) : filteredPedidos.length === 0 ? (
          <div className="card flex h-64 flex-col items-center justify-center text-dark-500">
            <ShoppingCart className="mb-3 h-12 w-12" />
            <p>
              {search || filterEstado !== 'todos'
                ? 'No se encontraron pedidos con esos filtros'
                : 'Aún no hay pedidos registrados'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredPedidos.map((pedido, idx) => {
              const config = estadoConfig[pedido.estado];
              const Icon = config.icon;
              const itemCount = (pedido as any).items?.length || 0;

              return (
                <motion.div
                  key={pedido.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.03 }}
                  className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-4">
                    <div className={cn('rounded-lg border p-2.5', config.bg)}>
                      <Icon className={cn('h-5 w-5', config.color)} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-dark-100">
                          {pedido.proveedor}
                        </h3>
                        <span
                          className={cn(
                            'rounded-full border px-2 py-0.5 text-[10px] font-medium',
                            config.bg,
                            config.color
                          )}
                        >
                          {pedido.estado}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-4 text-xs text-dark-400">
                        <span>📅 {formatDate(pedido.fecha_pedido)}</span>
                        <span>📦 {itemCount} items</span>
                        <span>Por: {(pedido as any).creado_por?.full_name}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <p className="text-lg font-bold text-dark-100">
                      {formatCurrency(pedido.total)}
                    </p>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setViewingPedido(pedido)}
                        className="rounded-lg p-1.5 text-dark-400 hover:bg-dark-700 hover:text-dark-200"
                        title="Ver detalle"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      {canManage && (
                        <>
                          <button
                            onClick={() => {
                              setEditingPedido(pedido);
                              setModalOpen(true);
                            }}
                            className="rounded-lg p-1.5 text-dark-400 hover:bg-dark-700 hover:text-primary-400"
                            title="Editar"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(pedido)}
                            className="rounded-lg p-1.5 text-dark-400 hover:bg-dark-700 hover:text-red-400"
                            title="Eliminar"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modals */}
      <PedidoModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingPedido(null);
        }}
        pedido={editingPedido}
        onSaved={fetchPedidos}
      />

      <PedidoDetail
        pedido={viewingPedido}
        onClose={() => setViewingPedido(null)}
        onUpdateEstado={handleUpdateEstado}
        canManage={canManage}
      />

      <DeleteConfirmModal
        open={!!deleteTarget}
        title="Eliminar pedido"
        message={`¿Estás seguro de eliminar el pedido a "${deleteTarget?.proveedor}"? Se eliminarán todos los items asociados.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
