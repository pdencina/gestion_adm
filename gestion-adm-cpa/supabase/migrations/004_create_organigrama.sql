-- =============================================
-- MIGRACIÓN 004: Organigrama
-- =============================================

CREATE TABLE organigrama (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  persona_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  cargo TEXT NOT NULL,
  area TEXT NOT NULL,
  reporta_a_id UUID REFERENCES organigrama(id) ON DELETE SET NULL,
  orden INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_organigrama_persona ON organigrama(persona_id);
CREATE INDEX idx_organigrama_reporta ON organigrama(reporta_a_id);
CREATE INDEX idx_organigrama_area ON organigrama(area);

CREATE TRIGGER organigrama_updated_at
  BEFORE UPDATE ON organigrama
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- RLS
ALTER TABLE organigrama ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Organigrama viewable by authenticated"
  ON organigrama FOR SELECT TO authenticated USING (true);

CREATE POLICY "Organigrama manageable by admin"
  ON organigrama FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role IN ('admin', 'pastor')
    )
  );
