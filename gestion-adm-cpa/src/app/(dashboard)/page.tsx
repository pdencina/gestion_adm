'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Users,
  Calendar,
  Package,
  ShoppingCart,
  Coffee,
  TrendingUp,
  AlertTriangle,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Header } from '@/components/layout/header';
import { createClient } from '@/lib/supabase/client';
import { formatCurrency } from '@/lib/utils';

interface DashboardStats {
  voluntariosActivos: number;
  serviciosMes: number;
  productosStock: number;
  pedidosPendientes: number;
  cafesServidos: number;
  recaudacionMes: number;
  stockBajo: number;
}

interface EquipoChart {
  name: string;
  servicios: number;
  color: string;
}

interface CategoriaChart {
  name: string;
  value: number;
  color: string;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({
    voluntariosActivos: 0,
    serviciosMes: 0,
    productosStock: 0,
    pedidosPendientes: 0,
    cafesServidos: 0,
    recaudacionMes: 0,
    stockBajo: 0,
  });
  const [equiposChart, setEquiposChart] = useState<EquipoChart[]>([]);
  const [categoriasChart, setCategoriasChart] = useState<CategoriaChart[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    const supabase = createClient();
    const now = new Date();
    const startOfMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    const endOfMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()}`;

    const [
      voluntariosRes,
      serviciosRes,
      stockRes,
      pedidosRes,
      cafeRes,
      equiposRes,
    ] = await Promise.all([
      supabase
        .from('voluntarios')
        .select('id', { count: 'exact' })
        .eq('estado', 'activo'),
      supabase
        .from('calendario_servicios')
        .select('id, equipo:equipos(nombre, color)', { count: 'exact' })
        .gte('fecha', startOfMonth)
        .lte('fecha', endOfMonth),
      supabase.from('stock').select('id, categoria, cantidad, cantidad_minima'),
      supabase
        .from('pedidos')
        .select('id', { count: 'exact' })
        .eq('estado', 'pendiente'),
      supabase
        .from('mesa_cafe')
        .select('cafe_vendido, recaudacion')
        .gte('fecha', startOfMonth)
        .lte('fecha', endOfMonth),
      supabase.from('equipos').select('id, nombre, color'),
    ]);

    // Stats
    const stockData = stockRes.data || [];
    const stockBajo = stockData.filter(
      (p: any) => p.cantidad <= p.cantidad_minima && p.cantidad > 0
    ).length;

    const cafesVendidos = (cafeRes.data || []).reduce(
      (sum: number, r: any) => sum + (r.cafe_vendido || 0),
      0
    );
    const recaudacion = (cafeRes.data || []).reduce(
      (sum: number, r: any) => sum + (r.recaudacion || 0),
      0
    );

    setStats({
      voluntariosActivos: voluntariosRes.count || 0,
      serviciosMes: serviciosRes.count || 0,
      productosStock: stockData.length,
      pedidosPendientes: pedidosRes.count || 0,
      cafesServidos: cafesVendidos,
      recaudacionMes: recaudacion,
      stockBajo,
    });

    // Equipos chart — count services per team
    const serviciosData = serviciosRes.data || [];
    const equipoCount: Record<string, { count: number; color: string }> = {};
    serviciosData.forEach((s: any) => {
      const nombre = s.equipo?.nombre || 'Sin equipo';
      const color = s.equipo?.color || '#3b82f6';
      if (!equipoCount[nombre]) equipoCount[nombre] = { count: 0, color };
      equipoCount[nombre].count++;
    });
    setEquiposChart(
      Object.entries(equipoCount).map(([name, { count, color }]) => ({
        name,
        servicios: count,
        color,
      }))
    );

    // Categorias stock chart
    const catCount: Record<string, number> = {};
    stockData.forEach((p: any) => {
      catCount[p.categoria] = (catCount[p.categoria] || 0) + p.cantidad;
    });
    const catColors: Record<string, string> = {
      general: '#3b82f6',
      aguas: '#06b6d4',
      merchandising: '#8b5cf6',
      cafe: '#f97316',
      otros: '#6b7280',
    };
    setCategoriasChart(
      Object.entries(catCount).map(([name, value]) => ({
        name,
        value,
        color: catColors[name] || '#6b7280',
      }))
    );

    setLoading(false);
  };

  const statCards = [
    { name: 'Voluntarios Activos', value: stats.voluntariosActivos, icon: Users, color: 'text-blue-400' },
    { name: 'Servicios este Mes', value: stats.serviciosMes, icon: Calendar, color: 'text-green-400' },
    { name: 'Productos en Stock', value: stats.productosStock, icon: Package, color: 'text-yellow-400' },
    { name: 'Pedidos Pendientes', value: stats.pedidosPendientes, icon: ShoppingCart, color: 'text-purple-400' },
    { name: 'Cafés Servidos (mes)', value: stats.cafesServidos, icon: Coffee, color: 'text-orange-400' },
    { name: 'Recaudación Café', value: formatCurrency(stats.recaudacionMes), icon: TrendingUp, color: 'text-emerald-400' },
  ];

  const container = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.1 } },
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 },
  };

  return (
    <>
      <Header title="Dashboard" subtitle="Resumen general de CPA" />
      <div className="p-6">
        {/* Alert — stock bajo */}
        {stats.stockBajo > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 flex items-center gap-3 rounded-lg border border-yellow-500/30 bg-yellow-500/10 p-3"
          >
            <AlertTriangle className="h-5 w-5 text-yellow-400" />
            <p className="text-sm text-yellow-300">
              Hay <span className="font-bold">{stats.stockBajo}</span> productos con stock bajo.
              Revisá el inventario.
            </p>
          </motion.div>
        )}

        {/* Stats Grid */}
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {statCards.map((stat) => (
            <motion.div
              key={stat.name}
              variants={item}
              className="card flex items-center gap-4"
            >
              <div className={`rounded-lg bg-dark-800 p-3 ${stat.color}`}>
                <stat.icon className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm text-dark-400">{stat.name}</p>
                <p className="text-2xl font-bold text-dark-50">{stat.value}</p>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Charts */}
        {!loading && (
          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Servicios por equipo */}
            <div className="card">
              <h3 className="mb-4 text-lg font-semibold text-dark-100">
                Servicios por Equipo (este mes)
              </h3>
              {equiposChart.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={equiposChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: '#94a3b8', fontSize: 12 }}
                      axisLine={{ stroke: '#334155' }}
                    />
                    <YAxis
                      tick={{ fill: '#94a3b8', fontSize: 12 }}
                      axisLine={{ stroke: '#334155' }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1e293b',
                        border: '1px solid #334155',
                        borderRadius: '8px',
                        color: '#f1f5f9',
                      }}
                    />
                    <Bar dataKey="servicios" radius={[4, 4, 0, 0]}>
                      {equiposChart.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-[250px] items-center justify-center text-dark-500">
                  Sin datos para este mes
                </div>
              )}
            </div>

            {/* Stock por categoría */}
            <div className="card">
              <h3 className="mb-4 text-lg font-semibold text-dark-100">
                Stock por Categoría
              </h3>
              {categoriasChart.length > 0 ? (
                <div className="flex items-center gap-4">
                  <ResponsiveContainer width="60%" height={250}>
                    <PieChart>
                      <Pie
                        data={categoriasChart}
                        cx="50%"
                        cy="50%"
                        outerRadius={90}
                        dataKey="value"
                        stroke="#0f172a"
                        strokeWidth={2}
                      >
                        {categoriasChart.map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#1e293b',
                          border: '1px solid #334155',
                          borderRadius: '8px',
                          color: '#f1f5f9',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-2">
                    {categoriasChart.map((cat) => (
                      <div key={cat.name} className="flex items-center gap-2">
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span className="text-xs text-dark-300 capitalize">
                          {cat.name}
                        </span>
                        <span className="text-xs font-medium text-dark-200">
                          {cat.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex h-[250px] items-center justify-center text-dark-500">
                  Sin productos en stock
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
