'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Edit2, Trash2, Users } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Equipo } from '@/types/database';
import { useAuthStore } from '@/store/auth-store';

interface EquipoForm {
  nombre: string;
  descripcion: string;
  area: string;
  color: string;
}

export function EquiposSection() {
  const [equipos, setEquipos] = useState<Equipo[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Equipo | null>(null);
  const [form, setForm] = useState<EquipoForm>({
    nombre: '',
    descripcion: '',
    area: '',
    color: '#3b82f6',
  });
  const { hasRole } = useAuthStore();
  const canManage = hasRole(['admin', 'pastor', 'lider']);

  useEffect(() => {
    fetchEquipos();
  }, []);

  const fetchEquipos = async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from('equipos')
      .select('*, voluntarios:voluntarios(count)')
      .order('nombre');
    if (data) setEquipos(data as any);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();

    if (editing) {
      await supabase
        .from('equipos')
        .update({
          nombre: form.nombre,
          descripcion: form.descripcion || null,
          area: form.area,
          color: form.color,
        })
        .eq('id', editing.id);
    } else {
      await supabase.from('equipos').insert({
        nombre: form.nombre,
        descripcion: form.descripcion || null,
        area: form.area,
        color: form.color,
      });
    }

    setShowForm(false);
    setEditing(null);
    setForm({ nombre: '', descripcion: '', area: '', color: '#3b82f6' });
    fetchEquipos();
  };

  const handleEdit = (equipo: Equipo) => {
    setEditing(equipo);
    setForm({
      nombre: equipo.nombre,
      descripcion: equipo.descripcion || '',
      area: equipo.area,
      color: equipo.color || '#3b82f6',
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    const supabase = createClient();
    await supabase.from('equipos').delete().eq('id', id);
    fetchEquipos();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-dark-100">Equipos</h3>
        {canManage && (
          <button
            onClick={() => {
              setEditing(null);
              setForm({ nombre: '', descripcion: '', area: '', color: '#3b82f6' });
              setShowForm(!showForm);
            }}
            className="btn-secondary gap-2 text-sm"
          >
            <Plus className="h-3.5 w-3.5" />
            Nuevo Equipo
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
                required
              />
            </div>
            <div>
              <label className="label">Área *</label>
              <input
                type="text"
                value={form.area}
                onChange={(e) => setForm({ ...form, area: e.target.value })}
                className="input"
                placeholder="ej: Alabanza, Conexión, Kids..."
                required
              />
            </div>
            <div>
              <label className="label">Descripción</label>
              <input
                type="text"
                value={form.descripcion}
                onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="label">Color</label>
              <div className="flex gap-2">
                <input
                  type="color"
                  value={form.color}
                  onChange={(e) => setForm({ ...form, color: e.target.value })}
                  className="h-9 w-12 cursor-pointer rounded border border-dark-600 bg-dark-800"
                />
                <input
                  type="text"
                  value={form.color}
                  onChange={(e) => setForm({ ...form, color: e.target.value })}
                  className="input flex-1"
                />
              </div>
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

      {/* Lista de equipos */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {equipos.map((equipo) => (
          <div
            key={equipo.id}
            className="card flex items-center justify-between py-4"
          >
            <div className="flex items-center gap-3">
              <div
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: equipo.color || '#3b82f6' }}
              />
              <div>
                <p className="text-sm font-medium text-dark-100">
                  {equipo.nombre}
                </p>
                <p className="text-xs text-dark-400">{equipo.area}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1 text-xs text-dark-400">
                <Users className="h-3 w-3" />
                {(equipo as any).voluntarios?.[0]?.count || 0}
              </span>
              {canManage && (
                <>
                  <button
                    onClick={() => handleEdit(equipo)}
                    className="rounded p-1 text-dark-400 hover:text-primary-400"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(equipo.id)}
                    className="rounded p-1 text-dark-400 hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
        {equipos.length === 0 && (
          <p className="col-span-full text-center text-sm text-dark-500">
            No hay equipos creados aún
          </p>
        )}
      </div>
    </div>
  );
}
