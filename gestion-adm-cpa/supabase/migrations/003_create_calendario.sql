-- =============================================
-- MIGRACIÓN 003: Calendario de Servicios
-- =============================================

CREATE TABLE calendario_servicios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fecha DATE NOT NULL,
  equipo_id UUID NOT NULL REFERENCES equipos(id) ON DELETE CASCADE,
  turno TEXT NOT NULL CHECK (turno IN ('mañana', 'tarde', 'noche')),
  ubicacion TEXT,
  notas TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_calendario_fecha ON calendario_servicios(fecha);
CREATE INDEX idx_calendario_equipo ON calendario_servicios(equipo_id);
CREATE INDEX idx_calendario_fecha_equipo ON calendario_servicios(fecha, equipo_id);

-- Tabla intermedia para voluntarios asignados a un servicio específico
CREATE TABLE calendario_voluntarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  calendario_id UUID NOT NULL REFERENCES calendario_servicios(id) ON DELETE CASCADE,
  voluntario_id UUID NOT NULL REFERENCES voluntarios(id) ON DELETE CASCADE,
  confirmado BOOLEAN NOT NULL DEFAULT false,
  notas TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(calendario_id, voluntario_id)
);

CREATE INDEX idx_cal_vol_calendario ON calendario_voluntarios(calendario_id);
CREATE INDEX idx_cal_vol_voluntario ON calendario_voluntarios(voluntario_id);

-- RLS
ALTER TABLE calendario_servicios ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Calendario viewable by authenticated"
  ON calendario_servicios FOR SELECT TO authenticated USING (true);

CREATE POLICY "Calendario manageable by admin/lider"
  ON calendario_servicios FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role IN ('admin', 'pastor', 'lider')
    )
  );

ALTER TABLE calendario_voluntarios ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Calendario voluntarios viewable by authenticated"
  ON calendario_voluntarios FOR SELECT TO authenticated USING (true);

CREATE POLICY "Calendario voluntarios manageable by admin/lider"
  ON calendario_voluntarios FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role IN ('admin', 'pastor', 'lider')
    )
  );
