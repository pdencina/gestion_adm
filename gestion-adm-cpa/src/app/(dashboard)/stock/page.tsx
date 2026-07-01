'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Package,
  Plus,
  Search,
  Filter,
  ChevronDown,
  Edit2,
  Trash2,
  ArrowUpCircle,
  ArrowDownCircle,
  AlertTriangle,
  TrendingDown,
  TrendingUp,
  BarChart3,
} from 'lucide-react';
import { Header } from '@/components/layout/header';
import { createClient } from '@/lib/supabase/client';
import { ProductoStock } from '@/types/database';
import { ProductoModal } from './components/producto-modal';
import { MovimientoModal } from './components/movimiento-modal';
import { StockHistory } from './components/stock-history';
import { DeleteConfirmModal } from '@/components/ui/delete-confirm-modal';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth-store';

type FilterCategoria = 'todas' | 'general' | 'aguas' | 'merchandising' | 'cafe' | 'otros';
type SortField = 'nombre' | 'cantidad' | 'categoria';

export default function StockPage() {
  const [productos, setProductos] = useState<ProductoStock[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCategoria, setFilterCategoria] = useState<FilterCategoria>('todas');
  const [showFilters, setShowFilters] = useState(false);
  const [sortField, setSortField] = useState<SortField>('nombre');
  const [sortAsc, setSortAsc] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProducto, setEditingProducto] = useState<ProductoStock | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProductoStock | null>(null);
  const [movimientoTarget, setMovimientoTarget] = useState<ProductoStock | null>(null);
  const [historyTarget, setHistoryTarget] = useState<ProductoStock | null>(null);
  const { hasRole } = useAuthStore();
  const canManage = hasRole(['admin', 'pastor', 'lider']);

  useEffect(() => {
    fetchProductos();
  }, []);

  const fetchProductos = async () => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('stock')
      .select('*')
      .order('nombre');

    if (!error && data) {
      setProductos(data as ProductoStock[]);
    }
    setLoading(false);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const supabase = createClient();
    await supabase.from('stock').delete().eq('id', deleteTarget.id);
    setProductos((prev) => prev.filter((p) => p.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  const filteredProductos = productos
    .filter((p) => {
      const matchSearch =
        p.nombre.toLowerCase().includes(search.toLowerCase()) ||
        p.ubicacion?.toLowerCase().includes(search.toLowerCase());
      const matchCategoria =
        filterCategoria === 'todas' || p.categoria === filterCategoria;
      return matchSearch && matchCategoria;
    })
    .sort((a, b) => {
      let cmp = 0;
      if (sortField === 'nombre') cmp = a.nombre.localeCompare(b.nombre);
      else if (sortField === 'cantidad') cmp = a.cantidad - b.cantidad;
      else if (sortField === 'categoria') cmp = a.categoria.localeCompare(b.categoria);
      return sortAsc ? cmp : -cmp;
    });

  const totalProductos = productos.length;
  const stockBajo = productos.filter((p) => p.cantidad <= p.cantidad_minima && p.cantidad > 0).length;
  const sinStock = productos.filter((p) => p.cantidad === 0).length;
  const totalUnidades = productos.reduce((sum, p) => sum + p.cantidad, 0);

  const categoriaColors: Record<string, string> = {
    general: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    aguas: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
    merchandising: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
    cafe: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
    otros: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  return (
    <>
      <Header title="Stock" subtitle="Inventario general, aguas y merchandising" />
      <div className="p-6">
        {/* Stats */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div className="card py-4">
            <div className="flex items-center gap-3">
              <Package className="h-5 w-5 text-blue-400" />
              <div>
                <p className="text-sm text-dark-400">Productos</p>
                <p className="text-2xl font-bold text-dark-50">{totalProductos}</p>
              </div>
            </div>
          </div>
          <div className="card py-4">
            <div className="flex items-center gap-3">
              <BarChart3 className="h-5 w-5 text-emerald-400" />
              <div>
                <p className="text-sm text-dark-400">Unidades Totales</p>
                <p className="text-2xl font-bold text-emerald-400">{totalUnidades}</p>
              </div>
            </div>
          </div>
          <div className="card py-4">
            <div className="flex items-center gap-3">
              <TrendingDown className="h-5 w-5 text-yellow-400" />
              <div>
                <p className="text-sm text-dark-400">Stock Bajo</p>
                <p className="text-2xl font-bold text-yellow-400">{stockBajo}</p>
              </div>
            </div>
          </div>
          <div className="card py-4">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-red-400" />
              <div>
                <p className="text-sm text-dark-400">Sin Stock</p>
                <p className="text-2xl font-bold text-red-400">{sinStock}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Toolbar */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-dark-400" />
              <input
                type="text"
                placeholder="Buscar producto o ubicación..."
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
                setEditingProducto(null);
                setModalOpen(true);
              }}
              className="btn-primary gap-2"
            >
              <Plus className="h-4 w-4" />
              Nuevo Producto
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
                <span className="text-sm text-dark-400">Categoría:</span>
                {(
                  ['todas', 'general', 'aguas', 'merchandising', 'cafe', 'otros'] as FilterCategoria[]
                ).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setFilterCategoria(cat)}
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                      filterCategoria === cat
                        ? 'border-primary-500 bg-primary-500/20 text-primary-400'
                        : 'border-dark-600 text-dark-400 hover:border-dark-500'
                    )}
                  >
                    {cat === 'todas' ? 'Todas' : cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Table */}
        {loading ? (
          <div className="card flex h-64 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" />
          </div>
        ) : filteredProductos.length === 0 ? (
          <div className="card flex h-64 flex-col items-center justify-center text-dark-500">
            <Package className="mb-3 h-12 w-12" />
            <p>
              {search || filterCategoria !== 'todas'
                ? 'No se encontraron productos con esos filtros'
                : 'Aún no hay productos en stock'}
            </p>
          </div>
        ) : (
          <div className="card overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-dark-700 text-left">
                    <th
                      className="cursor-pointer px-4 py-3 text-xs font-medium uppercase text-dark-400 hover:text-dark-200"
                      onClick={() => handleSort('nombre')}
                    >
                      Producto {sortField === 'nombre' && (sortAsc ? '↑' : '↓')}
                    </th>
                    <th
                      className="cursor-pointer px-4 py-3 text-xs font-medium uppercase text-dark-400 hover:text-dark-200"
                      onClick={() => handleSort('categoria')}
                    >
                      Categoría {sortField === 'categoria' && (sortAsc ? '↑' : '↓')}
                    </th>
                    <th
                      className="cursor-pointer px-4 py-3 text-center text-xs font-medium uppercase text-dark-400 hover:text-dark-200"
                      onClick={() => handleSort('cantidad')}
                    >
                      Cantidad {sortField === 'cantidad' && (sortAsc ? '↑' : '↓')}
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-medium uppercase text-dark-400">
                      Mínimo
                    </th>
                    <th className="px-4 py-3 text-xs font-medium uppercase text-dark-400">
                      Ubicación
                    </th>
                    <th className="px-4 py-3 text-xs font-medium uppercase text-dark-400">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProductos.map((producto, idx) => {
                    const isBajo =
                      producto.cantidad <= producto.cantidad_minima &&
                      producto.cantidad > 0;
                    const isSinStock = producto.cantidad === 0;

                    return (
                      <motion.tr
                        key={producto.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.02 }}
                        className={cn(
                          'border-b border-dark-700/50 hover:bg-dark-800/50',
                          isSinStock && 'bg-red-500/5',
                          isBajo && !isSinStock && 'bg-yellow-500/5'
                        )}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            {isSinStock && (
                              <AlertTriangle className="h-4 w-4 text-red-400" />
                            )}
                            {isBajo && !isSinStock && (
                              <TrendingDown className="h-4 w-4 text-yellow-400" />
                            )}
                            <div>
                              <p className="text-sm font-medium text-dark-100">
                                {producto.nombre}
                              </p>
                              {producto.notas && (
                                <p className="text-xs text-dark-500">
                                  {producto.notas}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={cn(
                              'inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium',
                              categoriaColors[producto.categoria]
                            )}
                          >
                            {producto.categoria}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={cn(
                              'text-sm font-bold',
                              isSinStock
                                ? 'text-red-400'
                                : isBajo
                                ? 'text-yellow-400'
                                : 'text-emerald-400'
                            )}
                          >
                            {producto.cantidad}
                          </span>
                          <span className="ml-1 text-xs text-dark-500">
                            {producto.unidad}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center text-sm text-dark-400">
                          {producto.cantidad_minima}
                        </td>
                        <td className="px-4 py-3 text-sm text-dark-300">
                          {producto.ubicacion || '—'}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            {canManage && (
                              <>
                                <button
                                  onClick={() => setMovimientoTarget(producto)}
                                  className="rounded-lg p-1.5 text-dark-400 hover:bg-dark-700 hover:text-emerald-400"
                                  title="Registrar movimiento"
                                >
                                  <ArrowUpCircle className="h-4 w-4" />
                                </button>
                                <button
                                  onClick={() => {
                                    setEditingProducto(producto);
                                    setModalOpen(true);
                                  }}
                                  className="rounded-lg p-1.5 text-dark-400 hover:bg-dark-700 hover:text-primary-400"
                                  title="Editar"
                                >
                                  <Edit2 className="h-4 w-4" />
                                </button>
                                <button
                                  onClick={() => setDeleteTarget(producto)}
                                  className="rounded-lg p-1.5 text-dark-400 hover:bg-dark-700 hover:text-red-400"
                                  title="Eliminar"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </>
                            )}
                            <button
                              onClick={() => setHistoryTarget(producto)}
                              className="rounded-lg p-1.5 text-dark-400 hover:bg-dark-700 hover:text-dark-200"
                              title="Ver historial"
                            >
                              <BarChart3 className="h-4 w-4" />
                            </button>
                          </div>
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
      <ProductoModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingProducto(null);
        }}
        producto={editingProducto}
        onSaved={fetchProductos}
      />

      <MovimientoModal
        producto={movimientoTarget}
        onClose={() => setMovimientoTarget(null)}
        onSaved={fetchProductos}
      />

      <StockHistory
        producto={historyTarget}
        onClose={() => setHistoryTarget(null)}
      />

      <DeleteConfirmModal
        open={!!deleteTarget}
        title="Eliminar producto"
        message={`¿Estás seguro de eliminar "${deleteTarget?.nombre}"? Se perderá todo el historial de movimientos.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
