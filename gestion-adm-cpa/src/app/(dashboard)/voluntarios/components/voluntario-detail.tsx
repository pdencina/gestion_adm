'use client';

import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Users,
  CreditCard,
  FileText,
} from 'lucide-react';
import { Voluntario } from '@/types/database';
import { cn, formatDate, getInitials } from '@/lib/utils';

interface VoluntarioDetailProps {
  voluntario: Voluntario | null;
  onClose: () => void;
}

export function VoluntarioDetail({ voluntario, onClose }: VoluntarioDetailProps) {
  if (!voluntario) return null;

  const estadoColors: Record<string, string> = {
    activo: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    inactivo: 'bg-red-500/20 text-red-400 border-red-500/30',
    licencia: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  };

  return (
    <AnimatePresence>
      {voluntario && (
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
            <div className="mb-6 flex items-start justify-between">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-600/20 text-lg font-bold text-primary-400">
                  {getInitials(voluntario.profile?.full_name || 'NN')}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-dark-50">
                    {voluntario.profile?.full_name}
                  </h2>
                  <span
                    className={cn(
                      'mt-1 inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium',
                      estadoColors[voluntario.estado]
                    )}
                  >
                    {voluntario.estado}
                  </span>
                </div>
              </div>
              <button
                onClick={onClose}
                className="rounded-lg p-2 text-dark-400 hover:bg-dark-800 hover:text-dark-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Info Grid */}
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {voluntario.profile?.email && (
                  <InfoItem
                    icon={Mail}
                    label="Email"
                    value={voluntario.profile.email}
                  />
                )}
                {voluntario.profile?.phone && (
                  <InfoItem
                    icon={Phone}
                    label="Teléfono"
                    value={voluntario.profile.phone}
                  />
                )}
                {voluntario.dni && (
                  <InfoItem
                    icon={CreditCard}
                    label="DNI"
                    value={voluntario.dni}
                  />
                )}
                {voluntario.fecha_nacimiento && (
                  <InfoItem
                    icon={Calendar}
                    label="Nacimiento"
                    value={formatDate(voluntario.fecha_nacimiento)}
                  />
                )}
                {voluntario.direccion && (
                  <InfoItem
                    icon={MapPin}
                    label="Dirección"
                    value={voluntario.direccion}
                  />
                )}
                <InfoItem
                  icon={Calendar}
                  label="Ingreso"
                  value={formatDate(voluntario.fecha_ingreso)}
                />
              </div>

              {/* Equipo */}
              {voluntario.equipo && (
                <div className="rounded-lg border border-dark-700 bg-dark-800/50 p-3">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-dark-400" />
                    <span className="text-xs text-dark-400">Equipo</span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-dark-100">
                    {voluntario.equipo.nombre}
                  </p>
                  <p className="text-xs text-dark-400">{voluntario.equipo.area}</p>
                </div>
              )}

              {/* Punto de Siembra */}
              {voluntario.punto_siembra && (
                <div className="rounded-lg border border-dark-700 bg-dark-800/50 p-3">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-dark-400" />
                    <span className="text-xs text-dark-400">Punto de Siembra</span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-dark-100">
                    {voluntario.punto_siembra.nombre}
                  </p>
                  <p className="text-xs text-dark-400">
                    {voluntario.punto_siembra.ubicacion}
                  </p>
                </div>
              )}

              {/* Notas */}
              {voluntario.notas && (
                <div className="rounded-lg border border-dark-700 bg-dark-800/50 p-3">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-dark-400" />
                    <span className="text-xs text-dark-400">Notas</span>
                  </div>
                  <p className="mt-1 text-sm text-dark-200">{voluntario.notas}</p>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function InfoItem({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-2">
      <Icon className="mt-0.5 h-4 w-4 flex-shrink-0 text-dark-400" />
      <div>
        <p className="text-xs text-dark-400">{label}</p>
        <p className="text-sm text-dark-200">{value}</p>
      </div>
    </div>
  );
}
