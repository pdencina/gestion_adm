'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Voluntario, Equipo, PuntoSiembra } from '@/types/database';

interface VoluntarioModalProps {
  open: boolean;
  onClose: () => void;
  voluntario: Voluntario | null;
  onSaved: () => void;
}

interface FormData {
  full_name: string;
  email: string;
  phone: string;
  dni: string;
  fecha_nacimiento: string;
  direccion: string;
  equipo_id: string;
  punto_siembra_id: string;
  estado: string;
  fecha_ingreso: string;
  notas: string;
}

export function VoluntarioModal({
  open,
  onClose,
  voluntario,
  onSaved,
}: VoluntarioModalProps) {
  const [form, setForm] = useState<FormData>({
    full_name: '',
    email: '',
    phone: '',
    dni: '',
    fecha_nacimiento: '',
    direccion: '',
    equipo_id: '',
    punto_siembra_id: '',
    estado: 'activo',
    fecha_ingreso: new Date().toISOString().split('T')[0],
    notas: '',
  });
  const [equipos, setEquipos] = useState<Equipo[]>([]);
  const [puntosSiembra, setPuntosSiembra] = useState<PuntoSiembra[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      fetchOptions();
      if (voluntario) {
        setForm({
          full_name: voluntario.profile?.full_name || '',
          email: voluntario.profile?.email || '',
          phone: voluntario.profile?.phone || '',
          dni: voluntario.dni || '',
          fecha_nacimiento: voluntario.fecha_nacimiento || '',
          direccion: voluntario.direccion || '',
          equipo_id: voluntario.equipo_id || '',
          punto_siembra_id: voluntario.punto_siembra_id || '',
          estado: voluntario.estado,
          fecha_ingreso: voluntario.fecha_ingreso,
          notas: voluntario.notas || '',
        });
      } else {
        setForm({
          full_name: '',
          email: '',
          phone: '',
          dni: '',
          fecha_nacimiento: '',
          direccion: '',
          equipo_id: '',
          punto_siembra_id: '',
          estado: 'activo',
          fecha_ingreso: new Date().toISOString().split('T')[0],
          notas: '',
        });
      }
      setError('');
    }
  }, [open, voluntario]);

  const fetchOptions = async () => {
    const supabase = createClient();
    const [equiposRes, puntosRes] = await Promise.all([
      supabase.from('equipos').select('*').order('nombre'),
      supabase.from('puntos_siembra').select('*').eq('activo', true).order('nombre'),
    ]);
    if (equiposRes.data) setEquipos(equiposRes.data as Equipo[]);
    if (puntosRes.data) setPuntosSiembra(puntosRes.data as PuntoSiembra[]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    const supabase = createClient();

    try {
      if (voluntario) {
        // UPDATE existente
        // Actualizar perfil
        const { error: profileError } = await supabase
          .from('profiles')
          .update({
            full_name: form.full_name,
            phone: form.phone,
          })
          .eq('id', voluntario.profile_id);

        if (profileError) throw profileError;

        // Actualizar voluntario
        const { error: volError } = await supabase
          .from('voluntarios')
          .update({
            dni: form.dni || null,
            fecha_nacimiento: form.fecha_nacimiento || null,
            direccion: form.direccion || null,
            equipo_id: form.equipo_id || null,
            punto_siembra_id: form.punto_siembra_id || null,
            estado: form.estado,
            fecha_ingreso: form.fecha_ingreso,
            notas: form.notas || null,
          })
          .eq('id', voluntario.id);

        if (volError) throw volError;
      } else {
        // CREAR nuevo — primero crear usuario en auth
        // Para nuevos voluntarios, usamos una función RPC o invitamos
        // Por ahora creamos directamente en profiles + voluntarios
        const { data: authData, error: authError } = await supabase.auth.admin
          ? await supabase.rpc('create_voluntario', {
              p_full_name: form.full_name,
              p_email: form.email,
              p_phone: form.phone,
              p_dni: form.dni,
              p_fecha_nacimiento: form.fecha_nacimiento || null,
              p_direccion: form.direccion || null,
              p_equipo_id: form.equipo_id || null,
              p_punto_siembra_id: form.punto_siembra_id || null,
              p_estado: form.estado,
              p_fecha_ingreso: form.fecha_ingreso,
              p_notas: form.notas || null,
            })
          : { data: null, error: new Error('No admin access') };

        if (authError) {
          // Fallback: crear via signUp (el trigger handle_new_user crea el profile)
          const { data: signUpData, error: signUpError } =
            await supabase.auth.signUp({
              email: form.email,
              password: 'temporal123!', // El admin deberá resetear
              options: {
                data: {
                  full_name: form.full_name,
                  role: 'voluntario',
                },
              },
            });

          if (signUpError) throw signUpError;

          if (signUpData.user) {
            // Actualizar phone en profile
            await supabase
              .from('profiles')
              .update({ phone: form.phone })
              .eq('id', signUpData.user.id);

            // Crear registro de voluntario
            const { error: volError } = await supabase
              .from('voluntarios')
              .insert({
                profile_id: signUpData.user.id,
                dni: form.dni || null,
                fecha_nacimiento: form.fecha_nacimiento || null,
                direccion: form.direccion || null,
                equipo_id: form.equipo_id || null,
                punto_siembra_id: form.punto_siembra_id || null,
                estado: form.estado,
                fecha_ingreso: form.fecha_ingreso,
                notas: form.notas || null,
              });

            if (volError) throw volError;
          }
        }
      }

      onSaved();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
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
                {voluntario ? 'Editar Voluntario' : 'Nuevo Voluntario'}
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
              {/* Datos personales */}
              <div className="space-y-3">
                <h3 className="text-sm font-medium text-dark-300">
                  Datos Personales
                </h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="full_name" className="label">
                      Nombre completo *
                    </label>
                    <input
                      id="full_name"
                      name="full_name"
                      type="text"
                      value={form.full_name}
                      onChange={handleChange}
                      className="input"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="email" className="label">
                      Email *
                    </label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      value={form.email}
                      onChange={handleChange}
                      className="input"
                      disabled={!!voluntario}
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="phone" className="label">
                      Teléfono
                    </label>
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      value={form.phone}
                      onChange={handleChange}
                      className="input"
                    />
                  </div>
                  <div>
                    <label htmlFor="dni" className="label">
                      DNI
                    </label>
                    <input
                      id="dni"
                      name="dni"
                      type="text"
                      value={form.dni}
                      onChange={handleChange}
                      className="input"
                    />
                  </div>
                  <div>
                    <label htmlFor="fecha_nacimiento" className="label">
                      Fecha de Nacimiento
                    </label>
                    <input
                      id="fecha_nacimiento"
                      name="fecha_nacimiento"
                      type="date"
                      value={form.fecha_nacimiento}
                      onChange={handleChange}
                      className="input"
                    />
                  </div>
                  <div>
                    <label htmlFor="direccion" className="label">
                      Dirección
                    </label>
                    <input
                      id="direccion"
                      name="direccion"
                      type="text"
                      value={form.direccion}
                      onChange={handleChange}
                      className="input"
                    />
                  </div>
                </div>
              </div>

              {/* Asignación */}
              <div className="space-y-3 border-t border-dark-700 pt-4">
                <h3 className="text-sm font-medium text-dark-300">Asignación</h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="equipo_id" className="label">
                      Equipo
                    </label>
                    <select
                      id="equipo_id"
                      name="equipo_id"
                      value={form.equipo_id}
                      onChange={handleChange}
                      className="input"
                    >
                      <option value="">Sin asignar</option>
                      {equipos.map((eq) => (
                        <option key={eq.id} value={eq.id}>
                          {eq.nombre} ({eq.area})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="punto_siembra_id" className="label">
                      Punto de Siembra
                    </label>
                    <select
                      id="punto_siembra_id"
                      name="punto_siembra_id"
                      value={form.punto_siembra_id}
                      onChange={handleChange}
                      className="input"
                    >
                      <option value="">Sin asignar</option>
                      {puntosSiembra.map((ps) => (
                        <option key={ps.id} value={ps.id}>
                          {ps.nombre} - {ps.ubicacion}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="estado" className="label">
                      Estado
                    </label>
                    <select
                      id="estado"
                      name="estado"
                      value={form.estado}
                      onChange={handleChange}
                      className="input"
                    >
                      <option value="activo">Activo</option>
                      <option value="inactivo">Inactivo</option>
                      <option value="licencia">En Licencia</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="fecha_ingreso" className="label">
                      Fecha de Ingreso
                    </label>
                    <input
                      id="fecha_ingreso"
                      name="fecha_ingreso"
                      type="date"
                      value={form.fecha_ingreso}
                      onChange={handleChange}
                      className="input"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Notas */}
              <div className="border-t border-dark-700 pt-4">
                <label htmlFor="notas" className="label">
                  Notas
                </label>
                <textarea
                  id="notas"
                  name="notas"
                  value={form.notas}
                  onChange={handleChange}
                  rows={3}
                  className="input resize-none"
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
                  {saving ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
