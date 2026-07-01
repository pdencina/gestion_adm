'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  Plus,
  Search,
  Filter,
  Edit2,
  Trash2,
  Eye,
  ChevronDown,
} from 'lucide-react';
import { Header } from '@/components/layout/header';
import { createClient } from '@/lib/supabase/client';
import { Voluntario } from '@/types/database';
import { VoluntarioModal } from './components/voluntario-modal';
import { VoluntarioDetail } from './components/voluntario-detail';
import { DeleteConfirmModal } from '@/components/ui/delete-confirm-modal';
import { cn, getInitials } from '@/lib/utils';
import { useAuthStore } from '@/store/auth-store';

type FilterEstado = 'todos' | 'activo' | 'inactivo' | 'licencia';

export default function VoluntariosPage() {
  const [voluntarios, setVoluntarios] = useState<Voluntario[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterEstado, setFilterEstado] = useState<FilterEstado>('todos');
  const [showFilters, setShowFilters] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingVoluntario, setEditingVoluntario] = useState<Voluntario | null>(null);
  const [viewingVoluntario, setViewingVoluntario] = useState<Voluntario | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Voluntario | null>(null);
  const { hasRole } = useAuthStore();

  const canManage = hasRole(['admin', 'pastor', 'lider']);

  useEffect(() => {
    fetchVoluntarios();
  }, []);

  const fetchVoluntarios = async () => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('voluntarios')
      .select(`
        *,
        profile:profiles(*),
        equipo:equipos(*),
        punto_siembra:puntos_siembra(*)
      `)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setVoluntarios(data as Voluntario[]);
    }
    setLoading(false);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const supabase = createClient();
    const { error } = await supabase
      .from('voluntarios')
      .delete()
      .eq('id', deleteTarget.id);

    if (!error) {
      setVoluntarios((prev) => prev.filter((v) => v.id !== deleteTarget.id));
    }
    setDeleteTarget(null);
  };

  const filteredVoluntarios = voluntarios.filter((v) => {
    const matchesSearch =
      v.profile?.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      v.dni?.toLowerCase().includes(search.toLowerCase()) ||
      v.profile?.email?.toLowerCase().includes(search.toLowerCase());

    const matchesEstado =
      filterEstado === 'todos' || v.estado === filterEstado;

    return matchesSearch && matchesEstado;
  });

  const estadoColors: Record<string, string> = {
    activo: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    inactivo: 'bg-red-500/20 text-red-400 border-red-500/30',
    licencia: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  };

  return (
    <>
      <Header title="Voluntarios" subtitle="Gestión de fichas y equipos" />
      <div className="p-6">
        {/* Toolbar */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-dark-400" />
              <input
                type="text"
                placeholder="Buscar por nombre, DNI o email..."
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
                setEditingVoluntario(null);
                setModalOpen(true);
              }}
              className="btn-primary gap-2"
            >
              <Plus className="h-4 w-4" />
              Nuevo Voluntario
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
                {(['todos', 'activo', 'inactivo', 'licencia'] as FilterEstado[]).map(
                  (estado) => (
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
                  )
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Stats */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div className="card py-4">
            <p className="text-sm text-dark-400">Total</p>
            <p className="text-2xl font-bold text-dark-50">{voluntarios.length}</p>
          </div>
          <div className="card py-4">
            <p className="text-sm text-dark-400">Activos</p>
            <p className="text-2xl font-bold text-emerald-400">
              {voluntarios.filter((v) => v.estado === 'activo').length}
            </p>
          </div>
          <div className="card py-4">
            <p className="text-sm text-dark-400">Inactivos</p>
            <p className="text-2xl font-bold text-red-400">
              {voluntarios.filter((v) => v.estado === 'inactivo').length}
            </p>
          </div>
          <div className="card py-4">
            <p className="text-sm text-dark-400">En Licencia</p>
            <p className="text-2xl font-bold text-yellow-400">
              {voluntarios.filter((v) => v.estado === 'licencia').length}
            </p>
          </div>
        </div>

        {/* Table */}
        {loading ? (
          <div className="card flex h-64 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" />
          </div>
        ) : filteredVoluntarios.length === 0 ? (
          <div className="card flex h-64 flex-col items-center justify-center text-dark-500">
            <Users className="mb-3 h-12 w-12" />
            <p>
              {search || filterEstado !== 'todos'
                ? 'No se encontraron voluntarios con esos filtros'
                : 'Aún no hay voluntarios registrados'}
            </p>
          </div>
        ) : (
          <div className="card overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-dark-700 text-left">
                    <th className="px-4 py-3 text-xs font-medium uppercase text-dark-400">
                      Voluntario
                    </th>
                    <th className="px-4 py-3 text-xs font-medium uppercase text-dark-400">
                      DNI
                    </th>
                    <th className="px-4 py-3 text-xs font-medium uppercase text-dark-400">
                      Equipo
                    </th>
                    <th className="px-4 py-3 text-xs font-medium uppercase text-dark-400">
                      Punto Siembra
                    </th>
                    <th className="px-4 py-3 text-xs font-medium uppercase text-dark-400">
                      Estado
                    </th>
                    <th className="px-4 py-3 text-xs font-medium uppercase text-dark-400">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredVoluntarios.map((voluntario, idx) => (
                    <motion.tr
                      key={voluntario.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.03 }}
                      className="border-b border-dark-700/50 hover:bg-dark-800/50"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-600/20 text-xs font-bold text-primary-400">
                            {getInitials(voluntario.profile?.full_name || 'NN')}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-dark-100">
                              {voluntario.profile?.full_name || 'Sin nombre'}
                            </p>
                            <p className="text-xs text-dark-400">
                              {voluntario.profile?.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-dark-300">
                        {voluntario.dni || '—'}
                      </td>
                      <td className="px-4 py-3">
                        {voluntario.equipo ? (
                          <span
                            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium"
                            style={{
                              backgroundColor: `${voluntario.equipo.color}20`,
                              color: voluntario.equipo.color,
                            }}
                          >
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: voluntario.equipo.color }}
                            />
                            {voluntario.equipo.nombre}
                          </span>
                        ) : (
                          <span className="text-xs text-dark-500">Sin asignar</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-dark-300">
                        {voluntario.punto_siembra?.nombre || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            'inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium',
                            estadoColors[voluntario.estado]
                          )}
                        >
                          {voluntario.estado}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setViewingVoluntario(voluntario)}
                            className="rounded-lg p-1.5 text-dark-400 hover:bg-dark-700 hover:text-dark-200"
                            title="Ver detalle"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {canManage && (
                            <>
                              <button
                                onClick={() => {
                                  setEditingVoluntario(voluntario);
                                  setModalOpen(true);
                                }}
                                className="rounded-lg p-1.5 text-dark-400 hover:bg-dark-700 hover:text-primary-400"
                                title="Editar"
                              >
                                <Edit2 className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => setDeleteTarget(voluntario)}
                                className="rounded-lg p-1.5 text-dark-400 hover:bg-dark-700 hover:text-red-400"
                                title="Eliminar"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      <VoluntarioModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingVoluntario(null);
        }}
        voluntario={editingVoluntario}
        onSaved={fetchVoluntarios}
      />

      <VoluntarioDetail
        voluntario={viewingVoluntario}
        onClose={() => setViewingVoluntario(null)}
      />

      <DeleteConfirmModal
        open={!!deleteTarget}
        title="Eliminar voluntario"
        message={`¿Estás seguro de eliminar a ${deleteTarget?.profile?.full_name || 'este voluntario'}? Esta acción no se puede deshacer.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
