'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Network,
  Plus,
  Edit2,
  Trash2,
  ChevronDown,
  ChevronRight,
  User,
} from 'lucide-react';
import { Header } from '@/components/layout/header';
import { createClient } from '@/lib/supabase/client';
import { OrganigramaNodo } from '@/types/database';
import { OrganigramaModal } from './components/organigrama-modal';
import { DeleteConfirmModal } from '@/components/ui/delete-confirm-modal';
import { cn, getInitials } from '@/lib/utils';
import { useAuthStore } from '@/store/auth-store';

interface NodoConHijos extends OrganigramaNodo {
  hijos: NodoConHijos[];
}

export default function OrganigramaPage() {
  const [nodos, setNodos] = useState<OrganigramaNodo[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingNodo, setEditingNodo] = useState<OrganigramaNodo | null>(null);
  const [parentId, setParentId] = useState<string | undefined>(undefined);
  const [deleteTarget, setDeleteTarget] = useState<OrganigramaNodo | null>(null);
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
  const [viewMode, setViewMode] = useState<'tree' | 'list'>('tree');
  const { hasRole } = useAuthStore();
  const canManage = hasRole(['admin', 'pastor']);

  useEffect(() => {
    fetchNodos();
  }, []);

  const fetchNodos = async () => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('organigrama')
      .select(`
        *,
        persona:profiles!organigrama_persona_id_fkey(id, full_name, email, avatar_url)
      `)
      .order('orden');

    if (!error && data) {
      setNodos(data as any);
      // Expand root nodes by default
      const roots = data.filter((n: any) => !n.reporta_a_id);
      setExpandedNodes(new Set(roots.map((n: any) => n.id)));
    }
    setLoading(false);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const supabase = createClient();
    await supabase.from('organigrama').delete().eq('id', deleteTarget.id);
    setNodos((prev) => prev.filter((n) => n.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  const toggleExpand = (nodeId: string) => {
    setExpandedNodes((prev) => {
      const next = new Set(prev);
      if (next.has(nodeId)) {
        next.delete(nodeId);
      } else {
        next.add(nodeId);
      }
      return next;
    });
  };

  const expandAll = () => {
    setExpandedNodes(new Set(nodos.map((n) => n.id)));
  };

  const collapseAll = () => {
    const roots = nodos.filter((n) => !n.reporta_a_id);
    setExpandedNodes(new Set(roots.map((n) => n.id)));
  };

  // Build tree structure
  const buildTree = (nodes: OrganigramaNodo[]): NodoConHijos[] => {
    const map = new Map<string, NodoConHijos>();
    const roots: NodoConHijos[] = [];

    nodes.forEach((node) => {
      map.set(node.id, { ...node, hijos: [] });
    });

    nodes.forEach((node) => {
      const treeNode = map.get(node.id)!;
      if (node.reporta_a_id && map.has(node.reporta_a_id)) {
        map.get(node.reporta_a_id)!.hijos.push(treeNode);
      } else {
        roots.push(treeNode);
      }
    });

    return roots;
  };

  const tree = buildTree(nodos);

  // Get unique areas
  const areas = [...new Set(nodos.map((n) => n.area))].sort();

  // Area colors
  const areaColors: Record<string, string> = {};
  const palette = [
    '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6',
    '#ec4899', '#06b6d4', '#f97316', '#14b8a6', '#6366f1',
  ];
  areas.forEach((area, i) => {
    areaColors[area] = palette[i % palette.length];
  });

  const renderTreeNode = (node: NodoConHijos, depth: number = 0) => {
    const hasChildren = node.hijos.length > 0;
    const isExpanded = expandedNodes.has(node.id);
    const color = areaColors[node.area] || '#3b82f6';

    return (
      <div key={node.id}>
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className={cn(
            'group flex items-center gap-2 rounded-lg border border-transparent py-2 pr-2 transition-colors hover:border-dark-700 hover:bg-dark-800/50',
          )}
          style={{ paddingLeft: `${depth * 24 + 8}px` }}
        >
          {/* Expand button */}
          <button
            onClick={() => toggleExpand(node.id)}
            className={cn(
              'flex h-5 w-5 flex-shrink-0 items-center justify-center rounded text-dark-500',
              hasChildren && 'hover:bg-dark-700 hover:text-dark-300'
            )}
            disabled={!hasChildren}
          >
            {hasChildren &&
              (isExpanded ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              ))}
          </button>

          {/* Avatar */}
          <div
            className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold"
            style={{
              backgroundColor: `${color}20`,
              color: color,
            }}
          >
            {(node.persona as any)?.avatar_url ? (
              <img
                src={(node.persona as any).avatar_url}
                alt=""
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              getInitials((node.persona as any)?.full_name || 'NN')
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-dark-100 truncate">
                {(node.persona as any)?.full_name || 'Sin asignar'}
              </span>
              <span
                className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                style={{
                  backgroundColor: `${color}20`,
                  color: color,
                }}
              >
                {node.area}
              </span>
            </div>
            <p className="text-xs text-dark-400 truncate">{node.cargo}</p>
          </div>

          {/* Actions */}
          {canManage && (
            <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
              <button
                onClick={() => {
                  setParentId(node.id);
                  setEditingNodo(null);
                  setModalOpen(true);
                }}
                className="rounded p-1 text-dark-400 hover:text-emerald-400"
                title="Agregar subnodo"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => {
                  setEditingNodo(node);
                  setParentId(undefined);
                  setModalOpen(true);
                }}
                className="rounded p-1 text-dark-400 hover:text-primary-400"
                title="Editar"
              >
                <Edit2 className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => setDeleteTarget(node)}
                className="rounded p-1 text-dark-400 hover:text-red-400"
                title="Eliminar"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </motion.div>

        {/* Children */}
        {hasChildren && isExpanded && (
          <div className="relative">
            <div
              className="absolute left-0 top-0 bottom-0 w-px bg-dark-700"
              style={{ marginLeft: `${depth * 24 + 18}px` }}
            />
            {node.hijos.map((hijo) => renderTreeNode(hijo, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <Header title="Organigrama" subtitle="Estructura organizacional CPA" />
      <div className="p-6">
        {/* Toolbar */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex rounded-lg border border-dark-600 bg-dark-800">
              <button
                onClick={() => setViewMode('tree')}
                className={cn(
                  'rounded-l-lg px-3 py-1.5 text-sm',
                  viewMode === 'tree'
                    ? 'bg-primary-600 text-white'
                    : 'text-dark-400 hover:text-dark-200'
                )}
              >
                Árbol
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={cn(
                  'rounded-r-lg px-3 py-1.5 text-sm',
                  viewMode === 'list'
                    ? 'bg-primary-600 text-white'
                    : 'text-dark-400 hover:text-dark-200'
                )}
              >
                Lista
              </button>
            </div>
            <button onClick={expandAll} className="btn-secondary text-xs">
              Expandir todo
            </button>
            <button onClick={collapseAll} className="btn-secondary text-xs">
              Colapsar
            </button>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-xs text-dark-400">
              <span>Total: {nodos.length} cargos</span>
              <span>|</span>
              <span>{areas.length} áreas</span>
            </div>
            {canManage && (
              <button
                onClick={() => {
                  setEditingNodo(null);
                  setParentId(undefined);
                  setModalOpen(true);
                }}
                className="btn-primary gap-2"
              >
                <Plus className="h-4 w-4" />
                Nuevo Cargo
              </button>
            )}
          </div>
        </div>

        {/* Area Legend */}
        {areas.length > 0 && (
          <div className="mb-4 flex flex-wrap gap-3">
            {areas.map((area) => (
              <div key={area} className="flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: areaColors[area] }}
                />
                <span className="text-xs text-dark-300">{area}</span>
              </div>
            ))}
          </div>
        )}

        {/* Content */}
        {loading ? (
          <div className="card flex h-64 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" />
          </div>
        ) : nodos.length === 0 ? (
          <div className="card flex h-64 flex-col items-center justify-center text-dark-500">
            <Network className="mb-3 h-12 w-12" />
            <p>Aún no hay cargos en el organigrama</p>
            {canManage && (
              <button
                onClick={() => {
                  setEditingNodo(null);
                  setParentId(undefined);
                  setModalOpen(true);
                }}
                className="btn-primary mt-4 gap-2"
              >
                <Plus className="h-4 w-4" />
                Crear primer cargo
              </button>
            )}
          </div>
        ) : viewMode === 'tree' ? (
          <div className="card">
            {tree.map((node) => renderTreeNode(node, 0))}
          </div>
        ) : (
          /* List View */
          <div className="card overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-dark-700 text-left">
                    <th className="px-4 py-3 text-xs font-medium uppercase text-dark-400">
                      Persona
                    </th>
                    <th className="px-4 py-3 text-xs font-medium uppercase text-dark-400">
                      Cargo
                    </th>
                    <th className="px-4 py-3 text-xs font-medium uppercase text-dark-400">
                      Área
                    </th>
                    <th className="px-4 py-3 text-xs font-medium uppercase text-dark-400">
                      Reporta a
                    </th>
                    <th className="px-4 py-3 text-xs font-medium uppercase text-dark-400">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {nodos.map((nodo, idx) => {
                    const color = areaColors[nodo.area] || '#3b82f6';
                    const reportaA = nodos.find(
                      (n) => n.id === nodo.reporta_a_id
                    );

                    return (
                      <motion.tr
                        key={nodo.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.02 }}
                        className="border-b border-dark-700/50 hover:bg-dark-800/50"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div
                              className="flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold"
                              style={{
                                backgroundColor: `${color}20`,
                                color: color,
                              }}
                            >
                              {getInitials(
                                (nodo.persona as any)?.full_name || 'NN'
                              )}
                            </div>
                            <span className="text-sm text-dark-200">
                              {(nodo.persona as any)?.full_name || 'Sin asignar'}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-dark-300">
                          {nodo.cargo}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className="rounded-full px-2 py-0.5 text-xs font-medium"
                            style={{
                              backgroundColor: `${color}20`,
                              color: color,
                            }}
                          >
                            {nodo.area}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-dark-400">
                          {reportaA
                            ? (reportaA.persona as any)?.full_name
                            : '—'}
                        </td>
                        <td className="px-4 py-3">
                          {canManage && (
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => {
                                  setEditingNodo(nodo);
                                  setParentId(undefined);
                                  setModalOpen(true);
                                }}
                                className="rounded-lg p-1.5 text-dark-400 hover:bg-dark-700 hover:text-primary-400"
                              >
                                <Edit2 className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => setDeleteTarget(nodo)}
                                className="rounded-lg p-1.5 text-dark-400 hover:bg-dark-700 hover:text-red-400"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      <OrganigramaModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingNodo(null);
          setParentId(undefined);
        }}
        nodo={editingNodo}
        defaultParentId={parentId}
        nodos={nodos}
        onSaved={fetchNodos}
      />

      <DeleteConfirmModal
        open={!!deleteTarget}
        title="Eliminar cargo"
        message={`¿Estás seguro de eliminar el cargo "${deleteTarget?.cargo}" de ${(deleteTarget?.persona as any)?.full_name || 'este nodo'}? Los subnodos quedarán huérfanos.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
