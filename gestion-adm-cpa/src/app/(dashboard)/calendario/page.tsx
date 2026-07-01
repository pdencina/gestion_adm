'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar,
  Plus,
  ChevronLeft,
  ChevronRight,
  Users,
  Clock,
  MapPin,
} from 'lucide-react';
import { Header } from '@/components/layout/header';
import { createClient } from '@/lib/supabase/client';
import { CalendarioServicio, Equipo } from '@/types/database';
import { ServicioModal } from './components/servicio-modal';
import { ServicioDetail } from './components/servicio-detail';
import { useAuthStore } from '@/store/auth-store';
import { cn } from '@/lib/utils';

type ViewMode = 'month' | 'week';

export default function CalendarioPage() {
  const [servicios, setServicios] = useState<CalendarioServicio[]>([]);
  const [equipos, setEquipos] = useState<Equipo[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [editingServicio, setEditingServicio] = useState<CalendarioServicio | null>(null);
  const [viewingServicio, setViewingServicio] = useState<CalendarioServicio | null>(null);
  const [filterEquipo, setFilterEquipo] = useState<string>('todos');
  const { hasRole } = useAuthStore();
  const canManage = hasRole(['admin', 'pastor', 'lider']);

  useEffect(() => {
    fetchData();
  }, [currentDate]);

  const fetchData = async () => {
    const supabase = createClient();

    const startOfMonth = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      1
    );
    const endOfMonth = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth() + 1,
      0
    );

    const [serviciosRes, equiposRes] = await Promise.all([
      supabase
        .from('calendario_servicios')
        .select(`
          *,
          equipo:equipos(*)
        `)
        .gte('fecha', startOfMonth.toISOString().split('T')[0])
        .lte('fecha', endOfMonth.toISOString().split('T')[0])
        .order('fecha'),
      supabase.from('equipos').select('*').order('nombre'),
    ]);

    if (serviciosRes.data) setServicios(serviciosRes.data as CalendarioServicio[]);
    if (equiposRes.data) setEquipos(equiposRes.data as Equipo[]);
    setLoading(false);
  };

  const navigateMonth = (direction: number) => {
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() + direction, 1)
    );
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const getDaysInMonth = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days: (number | null)[] = [];

    // Pad start
    for (let i = 0; i < firstDay; i++) {
      days.push(null);
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(i);
    }
    return days;
  };

  const getServiciosForDay = (day: number) => {
    const dateStr = `${currentDate.getFullYear()}-${String(
      currentDate.getMonth() + 1
    ).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

    return servicios.filter((s) => {
      const matchDate = s.fecha === dateStr;
      const matchEquipo =
        filterEquipo === 'todos' || s.equipo_id === filterEquipo;
      return matchDate && matchEquipo;
    });
  };

  const getWeekDays = () => {
    const startOfWeek = new Date(currentDate);
    const day = startOfWeek.getDay();
    startOfWeek.setDate(startOfWeek.getDate() - day);

    const days: Date[] = [];
    for (let i = 0; i < 7; i++) {
      days.push(new Date(startOfWeek.getTime() + i * 86400000));
    }
    return days;
  };

  const getServiciosForDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return servicios.filter((s) => {
      const matchDate = s.fecha === dateStr;
      const matchEquipo =
        filterEquipo === 'todos' || s.equipo_id === filterEquipo;
      return matchDate && matchEquipo;
    });
  };

  const isToday = (day: number) => {
    const today = new Date();
    return (
      day === today.getDate() &&
      currentDate.getMonth() === today.getMonth() &&
      currentDate.getFullYear() === today.getFullYear()
    );
  };

  const turnoIcon: Record<string, string> = {
    mañana: '🌅',
    tarde: '☀️',
    noche: '🌙',
  };

  const monthNames = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
  ];
  const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

  return (
    <>
      <Header title="Calendario" subtitle="Servicios y turnos de equipos" />
      <div className="p-6">
        {/* Toolbar */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            {/* Navigation */}
            <div className="flex items-center gap-1">
              <button
                onClick={() => navigateMonth(-1)}
                className="rounded-lg p-2 text-dark-400 hover:bg-dark-800 hover:text-dark-200"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <h2 className="min-w-[180px] text-center text-lg font-semibold text-dark-100">
                {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
              </h2>
              <button
                onClick={() => navigateMonth(1)}
                className="rounded-lg p-2 text-dark-400 hover:bg-dark-800 hover:text-dark-200"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
            <button onClick={goToToday} className="btn-secondary text-sm">
              Hoy
            </button>
            {/* View Toggle */}
            <div className="flex rounded-lg border border-dark-600 bg-dark-800">
              <button
                onClick={() => setViewMode('month')}
                className={cn(
                  'rounded-l-lg px-3 py-1.5 text-sm',
                  viewMode === 'month'
                    ? 'bg-primary-600 text-white'
                    : 'text-dark-400 hover:text-dark-200'
                )}
              >
                Mes
              </button>
              <button
                onClick={() => setViewMode('week')}
                className={cn(
                  'rounded-r-lg px-3 py-1.5 text-sm',
                  viewMode === 'week'
                    ? 'bg-primary-600 text-white'
                    : 'text-dark-400 hover:text-dark-200'
                )}
              >
                Semana
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Filter by equipo */}
            <select
              value={filterEquipo}
              onChange={(e) => setFilterEquipo(e.target.value)}
              className="input w-48"
            >
              <option value="todos">Todos los equipos</option>
              {equipos.map((eq) => (
                <option key={eq.id} value={eq.id}>
                  {eq.nombre}
                </option>
              ))}
            </select>
            {canManage && (
              <button
                onClick={() => {
                  setEditingServicio(null);
                  setSelectedDate(new Date().toISOString().split('T')[0]);
                  setModalOpen(true);
                }}
                className="btn-primary gap-2"
              >
                <Plus className="h-4 w-4" />
                Nuevo Servicio
              </button>
            )}
          </div>
        </div>

        {/* Calendar Grid */}
        {loading ? (
          <div className="card flex h-96 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" />
          </div>
        ) : viewMode === 'month' ? (
          <div className="card overflow-hidden p-0">
            {/* Day headers */}
            <div className="grid grid-cols-7 border-b border-dark-700">
              {dayNames.map((day) => (
                <div
                  key={day}
                  className="px-2 py-3 text-center text-xs font-medium uppercase text-dark-400"
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Days grid */}
            <div className="grid grid-cols-7">
              {getDaysInMonth().map((day, idx) => {
                const dayServicios = day ? getServiciosForDay(day) : [];
                const dateStr = day
                  ? `${currentDate.getFullYear()}-${String(
                      currentDate.getMonth() + 1
                    ).padStart(2, '0')}-${String(day).padStart(2, '0')}`
                  : '';

                return (
                  <div
                    key={idx}
                    className={cn(
                      'min-h-[100px] border-b border-r border-dark-700/50 p-1.5',
                      !day && 'bg-dark-900/50',
                      day && canManage && 'cursor-pointer hover:bg-dark-800/50'
                    )}
                    onClick={() => {
                      if (day && canManage) {
                        setSelectedDate(dateStr);
                        setEditingServicio(null);
                        setModalOpen(true);
                      }
                    }}
                  >
                    {day && (
                      <>
                        <span
                          className={cn(
                            'inline-flex h-6 w-6 items-center justify-center rounded-full text-xs',
                            isToday(day)
                              ? 'bg-primary-600 font-bold text-white'
                              : 'text-dark-300'
                          )}
                        >
                          {day}
                        </span>
                        <div className="mt-1 space-y-0.5">
                          {dayServicios.slice(0, 3).map((servicio) => (
                            <button
                              key={servicio.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                setViewingServicio(servicio);
                              }}
                              className="w-full rounded px-1 py-0.5 text-left text-[10px] font-medium transition-colors hover:brightness-125"
                              style={{
                                backgroundColor: `${servicio.equipo?.color || '#3b82f6'}30`,
                                color: servicio.equipo?.color || '#3b82f6',
                              }}
                            >
                              {turnoIcon[servicio.turno]} {servicio.equipo?.nombre}
                            </button>
                          ))}
                          {dayServicios.length > 3 && (
                            <p className="text-[10px] text-dark-400">
                              +{dayServicios.length - 3} más
                            </p>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Week View */
          <div className="card overflow-hidden p-0">
            <div className="grid grid-cols-7">
              {getWeekDays().map((date) => {
                const dayServicios = getServiciosForDate(date);
                const isCurrentDay =
                  date.toDateString() === new Date().toDateString();

                return (
                  <div
                    key={date.toISOString()}
                    className="min-h-[400px] border-r border-dark-700/50 last:border-r-0"
                  >
                    <div
                      className={cn(
                        'border-b border-dark-700 p-2 text-center',
                        isCurrentDay && 'bg-primary-600/10'
                      )}
                    >
                      <p className="text-xs text-dark-400">
                        {dayNames[date.getDay()]}
                      </p>
                      <p
                        className={cn(
                          'text-lg font-bold',
                          isCurrentDay ? 'text-primary-400' : 'text-dark-200'
                        )}
                      >
                        {date.getDate()}
                      </p>
                    </div>
                    <div className="space-y-1 p-1.5">
                      {dayServicios.map((servicio) => (
                        <button
                          key={servicio.id}
                          onClick={() => setViewingServicio(servicio)}
                          className="w-full rounded-lg border p-2 text-left transition-colors hover:bg-dark-800/80"
                          style={{
                            borderColor: `${servicio.equipo?.color || '#3b82f6'}50`,
                            backgroundColor: `${servicio.equipo?.color || '#3b82f6'}10`,
                          }}
                        >
                          <div className="flex items-center gap-1">
                            <span className="text-xs">
                              {turnoIcon[servicio.turno]}
                            </span>
                            <span className="text-xs font-medium text-dark-200">
                              {servicio.turno}
                            </span>
                          </div>
                          <p
                            className="mt-0.5 text-xs font-medium"
                            style={{
                              color: servicio.equipo?.color || '#3b82f6',
                            }}
                          >
                            {servicio.equipo?.nombre}
                          </p>
                          {servicio.ubicacion && (
                            <p className="mt-0.5 flex items-center gap-1 text-[10px] text-dark-400">
                              <MapPin className="h-2.5 w-2.5" />
                              {servicio.ubicacion}
                            </p>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Legend */}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span className="text-xs text-dark-400">Equipos:</span>
          {equipos.map((eq) => (
            <div key={eq.id} className="flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: eq.color || '#3b82f6' }}
              />
              <span className="text-xs text-dark-300">{eq.nombre}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Modals */}
      <ServicioModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingServicio(null);
          setSelectedDate(null);
        }}
        servicio={editingServicio}
        defaultDate={selectedDate}
        equipos={equipos}
        onSaved={fetchData}
      />

      <ServicioDetail
        servicio={viewingServicio}
        onClose={() => setViewingServicio(null)}
        onEdit={(s) => {
          setViewingServicio(null);
          setEditingServicio(s);
          setModalOpen(true);
        }}
        onDeleted={fetchData}
        canManage={canManage}
      />
    </>
  );
}
