'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Edit2, Trash2, MapPin, ToggleLeft, ToggleRight } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { PuntoSiembra } from '@/types/database';
import { useAuthStore } from '@/store/auth-store';

interface PuntoForm {
  nombre: string;
  ubicacion: string;
  descripcion: string;
}

export function PuntosSiembraSection() {
  const [puntos, setPuntos] = useState<PuntoSiembra[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<PuntoSiembra | null>(null);
  const [form, setForm] = useState<PuntoForm>({
    nombre: '',
    ubicacion: '',
    descripcion: '',
  });
  const { hasRole } = useAuthStore();
  const canManage = hasRole(['admin', 'pastor', 'lider']);

  useEffect(() => {
    fetchPuntos();
  }, []);

  const fetchPuntos = async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from('puntos_siembra')
      .select('*')
      .order('nombre');
    if (data) setPuntos(data as PuntoSiembra[]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();

    if (editing) {
      await supabase
        .from('puntos_siembra')
        .update({
          nombre: form.nombre,
          ubicacion: form.ubicacion,
          descripcion: form.descripcion || null,
        })
        .eq('id', editing.id);
    } else {
      await supabase.from('puntos_siembra').insert({
        nombre: form.nombre,
        ubicacion: form.ubicacion,
        descripcion: form.descripcion || null,
      });
    }

    setShowForm(false);
    setEditing(null);
    setForm({ nombre: '', ubicacion: '', descripcion: '' });
    fetchPuntos();
  };

  const handleEdit = (punto: PuntoSiembra) => {
    setEditing(punto);
    setForm({
      nombre: punto.nombre,
      ubicacion: punto.ubicacion,
      descripcion: punto.descripcion || '',
    });
    setShowForm(true);
  };

  const handleToggleActivo = async (punto: PuntoSiembra) => {
    const supabase = createClient();
    await supabase
      .from('puntos_siembra')
      .update({ activo: !punto.activo })
      .eq('id', punto.id);
    fetchPuntos();
  };

  const handleDelete = async (id: string) => {
    const supabase = createClient();
    await supabase.from('puntos_siembra').delete().eq('id', id);
    fetchPuntos();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-dark-100">Puntos de Siembra</h3>
        {canManage && (
          <button
            onClick={() => {
              setEditing(null);
              setForm({ nombre: '', ubicacion: '', descripcion: '' });
              setShowForm(!showForm);
            }}
            className="btn-secondary gap-2 text-sm"
          >
            <Plus className="h-3.5 w-3.5" />
            Nuevo Punto
          </button>
        )}
      </div>

      {/* Form */}
      {showForm && (
        <motion.form
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          onSubmit={handleSubmit}
          className="card space-y-3"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Nombre *</label>
              <input
                type="text"
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                className="input"
                placeholder="ej: Punto Norte"
                required
              />
            </div>
            <div>
              <label className="label">Ubicación *</label>
              <input
                type="text"
                value={form.ubicacion}
                onChange={(e) => setForm({ ...form, ubicacion: e.target.value })}
                className="input"
                placeholder="ej: Av. Siempreviva 742"
                required
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Descripción</label>
              <input
                type="text"
                value={form.descripcion}
                onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                className="input"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="btn-secondary text-sm"
            >
              Cancelar
            </button>
            <button type="submit" className="btn-primary text-sm">
              {editing ? 'Actualizar' : 'Crear'}
            </button>
          </div>
        </motion.form>
      )}

      {/* Lista */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {puntos.map((punto) => (
          <div
            key={punto.id}
            className={`card flex items-center justify-between py-4 ${
              !punto.activo ? 'opacity-50' : ''
            }`}
          >
            <div className="flex items-center gap-3">
              <MapPin className="h-4 w-4 text-primary-400" />
              <div>
                <p className="text-sm font-medium text-dark-100">{punto.nombre}</p>
                <p className="text-xs text-dark-400">{punto.ubicacion}</p>
              </div>
            </div>
            {canManage && (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleToggleActivo(punto)}
                  className="rounded p-1 text-dark-400 hover:text-primary-400"
                  title={punto.activo ? 'Desactivar' : 'Activar'}
                >
                  {punto.activo ? (
                    <ToggleRight className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <ToggleLeft className="h-4 w-4" />
                  )}
                </button>
                <button
                  onClick={() => handleEdit(punto)}
                  className="rounded p-1 text-dark-400 hover:text-primary-400"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(punto.id)}
                  className="rounded p-1 text-dark-400 hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        ))}
        {puntos.length === 0 && (
          <p className="col-span-full text-center text-sm text-dark-500">
            No hay puntos de siembra creados aún
          </p>
        )}
      </div>
    </div>
  );
}
