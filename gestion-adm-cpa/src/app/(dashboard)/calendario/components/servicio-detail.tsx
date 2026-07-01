'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Edit2,
  Trash2,
  Calendar,
  Clock,
  MapPin,
  Users,
  UserCheck,
  UserX,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { CalendarioServicio, Voluntario } from '@/types/database';
import { formatDate, cn, getInitials } from '@/lib/utils';
import { DeleteConfirmModal } from '@/components/ui/delete-confirm-modal';

interface ServicioDetailProps {
  servicio: CalendarioServicio | null;
  onClose: () => void;
  onEdit: (servicio: CalendarioServicio) => void;
  onDeleted: () => void;
  canManage: boolean;
}

interface VoluntarioAsignado {
  id: string;
  voluntario_id: string;
  confirmado: boolean;
  voluntario: {
    id: string;
    profile: {
      full_name: string;
      email: string;
    };
  };
}

export function ServicioDetail({
  servicio,
  onClose,
  onEdit,
  onDeleted,
  canManage,
}: ServicioDetailProps) {
  const [asignados, setAsignados] = useState<VoluntarioAsignado[]>([]);
  const [disponibles, setDisponibles] = useState<Voluntario[]>([]);
  const [showDelete, setShowDelete] = useState(false);
  const [showAsignar, setShowAsignar] = useState(false);

  useEffect(() => {
    if (servicio) {
      fetchAsignados();
    }
  }, [servicio]);

  const fetchAsignados = async () => {
    if (!servicio) return;
    const supabase = createClient();

    const { data } = await supabase
      .from('calendario_voluntarios')
      .select(`
        *,
        voluntario:voluntarios(
          id,
          profile:profiles(full_name, email)
        )
      `)
      .eq('calendario_id', servicio.id);

    if (data) setAsignados(data as any);
  };

  const fetchDisponibles = async () => {
    if (!servicio) return;
    const supabase = createClient();

    // Obtener voluntarios del mismo equipo que no están asignados
    const { data } = await supabase
      .from('voluntarios')
      .select('*, profile:profiles(full_name, email)')
      .eq('equipo_id', servicio.equipo_id)
      .eq('estado', 'activo');

    if (data) {
      const asignadosIds = asignados.map((a) => a.voluntario_id);
      setDisponibles(
        (data as Voluntario[]).filter((v) => !asignadosIds.includes(v.id))
      );
    }
    setShowAsignar(true);
  };

  const handleAsignar = async (voluntarioId: string) => {
    if (!servicio) return;
    const supabase = createClient();

    await supabase.from('calendario_voluntarios').insert({
      calendario_id: servicio.id,
      voluntario_id: voluntarioId,
    });

    fetchAsignados();
    setDisponibles((prev) => prev.filter((v) => v.id !== voluntarioId));
  };

  const handleDesasignar = async (asignacionId: string) => {
    const supabase = createClient();
    await supabase.from('calendario_voluntarios').delete().eq('id', asignacionId);
    fetchAsignados();
  };

  const handleToggleConfirmado = async (
    asignacionId: string,
    confirmado: boolean
  ) => {
    const supabase = createClient();
    await supabase
      .from('calendario_voluntarios')
      .update({ confirmado: !confirmado })
      .eq('id', asignacionId);
    fetchAsignados();
  };

  const handleDelete = async () => {
    if (!servicio) return;
    const supabase = createClient();
    await supabase.from('calendario_servicios').delete().eq('id', servicio.id);
    setShowDelete(false);
    onDeleted();
    onClose();
  };

  const turnoLabel: Record<string, string> = {
    mañana: '🌅 Mañana',
    tarde: '☀️ Tarde',
    noche: '🌙 Noche',
  };

  if (!servicio) return null;

  return (
    <>
      <AnimatePresence>
        {servicio && (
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
                    Servicio
                  </h2>
                  <p className="text-sm text-dark-400">
                    {formatDate(servicio.fecha)}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {canManage && (
                    <>
                      <button
                        onClick={() => onEdit(servicio)}
                        className="rounded-lg p-2 text-dark-400 hover:bg-dark-800 hover:text-primary-400"
                        title="Editar"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setShowDelete(true)}
                        className="rounded-lg p-2 text-dark-400 hover:bg-dark-800 hover:text-red-400"
                        title="Eliminar"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </>
                  )}
                  <button
                    onClick={onClose}
                    className="rounded-lg p-2 text-dark-400 hover:bg-dark-800 hover:text-dark-200"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Info */}
              <div className="mb-6 space-y-3">
                <div className="flex items-center gap-3 rounded-lg border border-dark-700 bg-dark-800/50 p-3">
                  <Users className="h-4 w-4 text-dark-400" />
                  <div>
                    <p className="text-xs text-dark-400">Equipo</p>
                    <p
                      className="text-sm font-medium"
                      style={{ color: servicio.equipo?.color || '#3b82f6' }}
                    >
                      {servicio.equipo?.nombre}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center gap-3 rounded-lg border border-dark-700 bg-dark-800/50 p-3">
                    <Clock className="h-4 w-4 text-dark-400" />
                    <div>
                      <p className="text-xs text-dark-400">Turno</p>
                      <p className="text-sm font-medium text-dark-200">
                        {turnoLabel[servicio.turno]}
                      </p>
                    </div>
                  </div>
                  {servicio.ubicacion && (
                    <div className="flex items-center gap-3 rounded-lg border border-dark-700 bg-dark-800/50 p-3">
                      <MapPin className="h-4 w-4 text-dark-400" />
                      <div>
                        <p className="text-xs text-dark-400">Ubicación</p>
                        <p className="text-sm font-medium text-dark-200">
                          {servicio.ubicacion}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {servicio.notas && (
                  <div className="rounded-lg border border-dark-700 bg-dark-800/50 p-3">
                    <p className="text-xs text-dark-400">Notas</p>
                    <p className="mt-1 text-sm text-dark-200">{servicio.notas}</p>
                  </div>
                )}
              </div>

              {/* Voluntarios asignados */}
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-medium text-dark-300">
                    Voluntarios Asignados ({asignados.length})
                  </h3>
                  {canManage && (
                    <button
                      onClick={fetchDisponibles}
                      className="btn-secondary gap-1.5 text-xs"
                    >
                      <Plus className="h-3 w-3" />
                      Asignar
                    </button>
                  )}
                </div>

                {asignados.length === 0 ? (
                  <p className="rounded-lg border border-dark-700/50 bg-dark-800/30 p-4 text-center text-sm text-dark-500">
                    No hay voluntarios asignados
                  </p>
                ) : (
                  <div className="space-y-2">
                    {asignados.map((asignacion) => (
                      <div
                        key={asignacion.id}
                        className="flex items-center justify-between rounded-lg border border-dark-700/50 bg-dark-800/30 p-2.5"
                      >
                        <div className="flex items-center gap-2">
                          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-600/20 text-[10px] font-bold text-primary-400">
                            {getInitials(
                              asignacion.voluntario?.profile?.full_name || 'NN'
                            )}
                          </div>
                          <div>
                            <p className="text-sm text-dark-200">
                              {asignacion.voluntario?.profile?.full_name}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() =>
                              handleToggleConfirmado(
                                asignacion.id,
                                asignacion.confirmado
                              )
                            }
                            className={cn(
                              'rounded p-1',
                              asignacion.confirmado
                                ? 'text-emerald-400 hover:text-emerald-300'
                                : 'text-dark-500 hover:text-dark-300'
                            )}
                            title={
                              asignacion.confirmado
                                ? 'Confirmado'
                                : 'Marcar como confirmado'
                            }
                          >
                            {asignacion.confirmado ? (
                              <UserCheck className="h-4 w-4" />
                            ) : (
                              <UserX className="h-4 w-4" />
                            )}
                          </button>
                          {canManage && (
                            <button
                              onClick={() => handleDesasignar(asignacion.id)}
                              className="rounded p-1 text-dark-500 hover:text-red-400"
                              title="Quitar"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Lista de disponibles para asignar */}
                {showAsignar && disponibles.length > 0 && (
                  <div className="mt-3 rounded-lg border border-primary-500/30 bg-primary-500/5 p-3">
                    <p className="mb-2 text-xs font-medium text-primary-400">
                      Voluntarios disponibles del equipo:
                    </p>
                    <div className="space-y-1">
                      {disponibles.map((vol) => (
                        <button
                          key={vol.id}
                          onClick={() => handleAsignar(vol.id)}
                          className="flex w-full items-center gap-2 rounded-lg p-2 text-left hover:bg-dark-800"
                        >
                          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-dark-700 text-[10px] font-bold text-dark-300">
                            {getInitials(vol.profile?.full_name || 'NN')}
                          </div>
                          <span className="text-sm text-dark-200">
                            {vol.profile?.full_name}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {showAsignar && disponibles.length === 0 && (
                  <p className="mt-3 text-center text-xs text-dark-500">
                    Todos los voluntarios del equipo ya están asignados
                  </p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <DeleteConfirmModal
        open={showDelete}
        title="Eliminar servicio"
        message="¿Estás seguro de eliminar este servicio? También se eliminarán las asignaciones de voluntarios."
        onConfirm={handleDelete}
        onCancel={() => setShowDelete(false)}
      />
    </>
  );
}

function Plus({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}
