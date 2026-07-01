-- =============================================
-- MIGRACIÓN 002: Equipos y Voluntarios
-- =============================================

-- Tabla de equipos
CREATE TABLE equipos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL,
  descripcion TEXT,
  lider_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  area TEXT NOT NULL,
  color TEXT DEFAULT '#3b82f6',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_equipos_area ON equipos(area);
CREATE INDEX idx_equipos_lider ON equipos(lider_id);

CREATE TRIGGER equipos_updated_at
  BEFORE UPDATE ON equipos
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Tabla de puntos de siembra
CREATE TABLE puntos_siembra (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL,
  ubicacion TEXT NOT NULL,
  descripcion TEXT,
  activo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER puntos_siembra_updated_at
  BEFORE UPDATE ON puntos_siembra
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Tabla de voluntarios
CREATE TABLE voluntarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  dni TEXT,
  fecha_nacimiento DATE,
  direccion TEXT,
  equipo_id UUID REFERENCES equipos(id) ON DELETE SET NULL,
  punto_siembra_id UUID REFERENCES puntos_siembra(id) ON DELETE SET NULL,
  estado TEXT NOT NULL DEFAULT 'activo' CHECK (estado IN ('activo', 'inactivo', 'licencia')),
  fecha_ingreso DATE NOT NULL DEFAULT CURRENT_DATE,
  notas TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(profile_id)
);

CREATE INDEX idx_voluntarios_equipo ON voluntarios(equipo_id);
CREATE INDEX idx_voluntarios_punto_siembra ON voluntarios(punto_siembra_id);
CREATE INDEX idx_voluntarios_estado ON voluntarios(estado);

CREATE TRIGGER voluntarios_updated_at
  BEFORE UPDATE ON voluntarios
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- RLS para equipos
ALTER TABLE equipos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Equipos viewable by authenticated"
  ON equipos FOR SELECT TO authenticated USING (true);

CREATE POLICY "Equipos manageable by admin/lider"
  ON equipos FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role IN ('admin', 'pastor', 'lider')
    )
  );

-- RLS para puntos_siembra
ALTER TABLE puntos_siembra ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Puntos siembra viewable by authenticated"
  ON puntos_siembra FOR SELECT TO authenticated USING (true);

CREATE POLICY "Puntos siembra manageable by admin/lider"
  ON puntos_siembra FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role IN ('admin', 'pastor', 'lider')
    )
  );

-- RLS para voluntarios
ALTER TABLE voluntarios ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Voluntarios viewable by authenticated"
  ON voluntarios FOR SELECT TO authenticated USING (true);

CREATE POLICY "Voluntarios can view own record"
  ON voluntarios FOR SELECT TO authenticated
  USING (profile_id = auth.uid());

CREATE POLICY "Voluntarios manageable by admin/lider"
  ON voluntarios FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role IN ('admin', 'pastor', 'lider')
    )
  );
