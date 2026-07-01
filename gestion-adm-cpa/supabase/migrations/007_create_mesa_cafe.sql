-- =============================================
-- MIGRACIÓN 007: Mesa de Café
-- =============================================

CREATE TABLE mesa_cafe (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fecha DATE NOT NULL,
  turno TEXT NOT NULL CHECK (turno IN ('mañana', 'tarde', 'noche')),
  responsable_id UUID NOT NULL REFERENCES profiles(id),
  cafe_preparado INTEGER NOT NULL DEFAULT 0,
  cafe_vendido INTEGER NOT NULL DEFAULT 0,
  recaudacion DECIMAL(10,2) NOT NULL DEFAULT 0,
  notas TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_mesa_cafe_fecha ON mesa_cafe(fecha);
CREATE INDEX idx_mesa_cafe_responsable ON mesa_cafe(responsable_id);

-- RLS
ALTER TABLE mesa_cafe ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Mesa cafe viewable by authenticated"
  ON mesa_cafe FOR SELECT TO authenticated USING (true);

CREATE POLICY "Mesa cafe manageable by admin/lider"
  ON mesa_cafe FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role IN ('admin', 'pastor', 'lider')
    )
  );
