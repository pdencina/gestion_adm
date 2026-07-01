export type UserRole = 'admin' | 'pastor' | 'lider' | 'voluntario';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  avatar_url?: string;
  phone?: string;
  created_at: string;
  updated_at: string;
}

export interface Voluntario {
  id: string;
  profile_id: string;
  dni: string;
  fecha_nacimiento?: string;
  direccion?: string;
  equipo_id?: string;
  punto_siembra_id?: string;
  estado: 'activo' | 'inactivo' | 'licencia';
  fecha_ingreso: string;
  notas?: string;
  created_at: string;
  updated_at: string;
  // Relations
  profile?: Profile;
  equipo?: Equipo;
  punto_siembra?: PuntoSiembra;
}

export interface Equipo {
  id: string;
  nombre: string;
  descripcion?: string;
  lider_id?: string;
  area: string;
  color?: string;
  created_at: string;
  updated_at: string;
  // Relations
  lider?: Profile;
  voluntarios?: Voluntario[];
}

export interface CalendarioServicio {
  id: string;
  fecha: string;
  equipo_id: string;
  turno: 'mañana' | 'tarde' | 'noche';
  ubicacion?: string;
  notas?: string;
  created_at: string;
  // Relations
  equipo?: Equipo;
}

export interface PuntoSiembra {
  id: string;
  nombre: string;
  ubicacion: string;
  descripcion?: string;
  activo: boolean;
  created_at: string;
  updated_at: string;
  // Relations
  voluntarios?: Voluntario[];
}

export interface OrganigramaNodo {
  id: string;
  persona_id: string;
  cargo: string;
  area: string;
  reporta_a_id?: string;
  orden: number;
  created_at: string;
  updated_at: string;
  // Relations
  persona?: Profile;
  reporta_a?: OrganigramaNodo;
}

export interface ProductoStock {
  id: string;
  nombre: string;
  categoria: 'general' | 'aguas' | 'merchandising' | 'cafe' | 'otros';
  cantidad: number;
  cantidad_minima: number;
  unidad: string;
  ubicacion?: string;
  notas?: string;
  created_at: string;
  updated_at: string;
}

export interface Pedido {
  id: string;
  proveedor: string;
  fecha_pedido: string;
  fecha_entrega?: string;
  estado: 'pendiente' | 'aprobado' | 'enviado' | 'recibido' | 'cancelado';
  total: number;
  notas?: string;
  creado_por_id: string;
  created_at: string;
  updated_at: string;
  // Relations
  items?: PedidoItem[];
  creado_por?: Profile;
}

export interface PedidoItem {
  id: string;
  pedido_id: string;
  producto_id?: string;
  descripcion: string;
  cantidad: number;
  precio_unitario: number;
  subtotal: number;
  // Relations
  producto?: ProductoStock;
}

export interface RegistroMesaCafe {
  id: string;
  fecha: string;
  turno: 'mañana' | 'tarde' | 'noche';
  responsable_id: string;
  cafe_preparado: number;
  cafe_vendido: number;
  recaudacion: number;
  notas?: string;
  created_at: string;
  // Relations
  responsable?: Profile;
}
