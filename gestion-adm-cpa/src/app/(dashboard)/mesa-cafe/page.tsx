'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Coffee,
  Plus,
  Search,
  Filter,
  ChevronDown,
  Edit2,
  Trash2,
  TrendingUp,
  DollarSign,
  BarChart3,
} from 'lucide-react';
import { Header } from '@/components/layout/header';
import { createClient } from '@/lib/supabase/client';
import { RegistroMesaCafe } from '@/types/database';
import { MesaCafeModal } from './components/mesa-cafe-modal';
import { DeleteConfirmModal } from '@/components/ui/delete-confirm-modal';
import { cn, formatDate, formatCurrency } from '@/lib/utils';
import { useAuthStore } from '@/store/auth-store';

type FilterTurno = 'todos' | 'mañana' | 'tarde' | 'noche';

export default function MesaCafePage() {
  const [registros, setRegistros] = useState<RegistroMesaCafe[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterTurno, setFilterTurno] = useState<FilterTurno>('todos');
  const [showFilters, setShowFilters] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRegistro, setEditingRegistro] = useState<RegistroMesaCafe | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RegistroMesaCafe | null>(null);
  const [mesFilter, setMesFilter] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const { hasRole } = useAuthStore();
  const canManage = hasRole(['admin', 'pastor', 'lider']);

  useEffect(() => {
    fetchRegistros();
  }, [mesFilter]);

  const fetchRegistros = async () => {
    const supabase = createClient();
    const [year, month] = mesFilter.split('-').map(Number);
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const endDate = `${year}-${String(month).padStart(2, '0')}-${new Date(year, month, 0).getDate()}`;

    const { data, error } = await supabase
      .from('mesa_cafe')
      .select(`
        *,
        responsable:profiles!mesa_cafe_responsable_id_fkey(full_name)
      `)
      .gte('fecha', startDate)
      .lte('fecha', endDate)
      .order('fecha', { ascending: false });

    if (!error && data) {
      setRegistros(data as any);
    }
    setLoading(false);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const supabase = createClient();
    await supabase.from('mesa_cafe').delete().eq('id', deleteTarget.id);
    setRegistros((prev) => prev.filter((r) => r.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  const filteredRegistros = registros.filter((r) => {
    const matchSearch =
      (r as any).responsable?.full_name
        ?.toLowerCase()
        .includes(search.toLowerCase()) ||
      r.notas?.toLowerCase().includes(search.toLowerCase());
    const matchTurno = filterTurno === 'todos' || r.turno === filterTurno;
    return matchSearch && matchTurno;
  });

  // Stats
  const totalPreparado = registros.reduce((sum, r) => sum + r.cafe_preparado, 0);
  const totalVendido = registros.reduce((sum, r) => sum + r.cafe_vendido, 0);
  const totalRecaudacion = registros.reduce((sum, r) => sum + r.recaudacion, 0);
  const diasRegistrados = new Set(registros.map((r) => r.fecha)).size;

  const turnoIcon: Record<string, string> = {
    mañana: '🌅',
    tarde: '☀️',
    noche: '🌙',
  };

  const turnoColors: Record<string, string> = {
    mañana: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    tarde: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
    noche: 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30',
  };

  return (
    <>
      <Header title="Mesa de Café" subtitle="Registro de servicio y consumo" />
      <div className="p-6">
        {/* Stats */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div className="card py-4">
            <div className="flex items-center gap-3">
              <Coffee className="h-5 w-5 text-orange-400" />
              <div>
                <p className="text-sm text-dark-400">Cafés Preparados</p>
                <p className="text-2xl font-bold text-dark-50">{totalPreparado}</p>
              </div>
            </div>
          </div>
          <div className="card py-4">
            <div className="flex items-center gap-3">
              <TrendingUp className="h-5 w-5 text-emerald-400" />
              <div>
                <p className="text-sm text-dark-400">Cafés Vendidos</p>
                <p className="text-2xl font-bold text-emerald-400">{totalVendido}</p>
              </div>
            </div>
          </div>
          <div className="card py-4">
            <div className="flex items-center gap-3">
              <DollarSign className="h-5 w-5 text-green-400" />
              <div>
                <p className="text-sm text-dark-400">Recaudación</p>
                <p className="text-2xl font-bold text-green-400">
                  {formatCurrency(totalRecaudacion)}
                </p>
              </div>
            </div>
          </div>
          <div className="card py-4">
            <div className="flex items-center gap-3">
              <BarChart3 className="h-5 w-5 text-blue-400" />
              <div>
                <p className="text-sm text-dark-400">Días Registrados</p>
                <p className="text-2xl font-bold text-blue-400">{diasRegistrados}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Toolbar */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 gap-3">
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-dark-400" />
              <input
                type="text"
                placeholder="Buscar responsable..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input w-full pl-10"
              />
            </div>
            <input
              type="month"
              value={mesFilter}
              onChange={(e) => setMesFilter(e.target.value)}
              className="input w-40"
            />
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={cn(
                'btn-secondary gap-2',
                showFilters && 'border-primary-500 text-primary-400'
              )}
            >
              <Filter className="h-4 w-4" />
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
                setEditingRegistro(null);
                setModalOpen(true);
              }}
              className="btn-primary gap-2"
            >
              <Plus className="h-4 w-4" />
              Nuevo Registro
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
                <span className="text-sm text-dark-400">Turno:</span>
                {(['todos', 'mañana', 'tarde', 'noche'] as FilterTurno[]).map(
                  (turno) => (
                    <button
                      key={turno}
                      onClick={() => setFilterTurno(turno)}
                      className={cn(
                        'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                        filterTurno === turno
                          ? 'border-primary-500 bg-primary-500/20 text-primary-400'
                          : 'border-dark-600 text-dark-400 hover:border-dark-500'
                      )}
                    >
                      {turno === 'todos'
                        ? 'Todos'
                        : `${turnoIcon[turno]} ${turno.charAt(0).toUpperCase() + turno.slice(1)}`}
                    </button>
                  )
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Table */}
        {loading ? (
          <div className="card flex h-64 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" />
          </div>
        ) : filteredRegistros.length === 0 ? (
          <div className="card flex h-64 flex-col items-center justify-center text-dark-500">
            <Coffee className="mb-3 h-12 w-12" />
            <p>
              {search || filterTurno !== 'todos'
                ? 'No se encontraron registros con esos filtros'
                : 'No hay registros para este mes'}
            </p>
          </div>
        ) : (
          <div className="card overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-dark-700 text-left">
                    <th className="px-4 py-3 text-xs font-medium uppercase text-dark-400">
                      Fecha
                    </th>
                    <th className="px-4 py-3 text-xs font-medium uppercase text-dark-400">
                      Turno
                    </th>
                    <th className="px-4 py-3 text-xs font-medium uppercase text-dark-400">
                      Responsable
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-medium uppercase text-dark-400">
                      Preparados
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-medium uppercase text-dark-400">
                      Vendidos
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium uppercase text-dark-400">
                      Recaudación
                    </th>
                    <th className="px-4 py-3 text-xs font-medium uppercase text-dark-400">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRegistros.map((registro, idx) => (
                    <motion.tr
                      key={registro.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.02 }}
                      className="border-b border-dark-700/50 hover:bg-dark-800/50"
                    >
                      <td className="px-4 py-3 text-sm text-dark-200">
                        {formatDate(registro.fecha)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium',
                            turnoColors[registro.turno]
                          )}
                        >
                          {turnoIcon[registro.turno]} {registro.turno}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-dark-200">
                        {(registro as any).responsable?.full_name || '—'}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="text-sm font-medium text-dark-200">
                          {registro.cafe_preparado}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="text-sm font-medium text-emerald-400">
                          {registro.cafe_vendido}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="text-sm font-bold text-green-400">
                          {formatCurrency(registro.recaudacion)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {canManage && (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => {
                                setEditingRegistro(registro);
                                setModalOpen(true);
                              }}
                              className="rounded-lg p-1.5 text-dark-400 hover:bg-dark-700 hover:text-primary-400"
                              title="Editar"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => setDeleteTarget(registro)}
                              className="rounded-lg p-1.5 text-dark-400 hover:bg-dark-700 hover:text-red-400"
                              title="Eliminar"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Table Footer Totals */}
            <div className="border-t border-dark-700 bg-dark-800/30 px-4 py-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-dark-400">
                  Totales del mes:
                </span>
                <div className="flex items-center gap-6">
                  <span className="text-sm text-dark-300">
                    ☕ {totalPreparado} preparados
                  </span>
                  <span className="text-sm text-emerald-400">
                    ✓ {totalVendido} vendidos
                  </span>
                  <span className="text-sm font-bold text-green-400">
                    {formatCurrency(totalRecaudacion)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      <MesaCafeModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingRegistro(null);
        }}
        registro={editingRegistro}
        onSaved={fetchRegistros}
      />

      <DeleteConfirmModal
        open={!!deleteTarget}
        title="Eliminar registro"
        message="¿Estás seguro de eliminar este registro de mesa de café?"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
