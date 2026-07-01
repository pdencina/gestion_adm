-- =============================================
-- MIGRACIÓN 005: Stock / Inventario
-- =============================================

CREATE TABLE stock (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL,
  categoria TEXT NOT NULL CHECK (categoria IN ('general', 'aguas', 'merchandising', 'cafe', 'otros')),
  cantidad INTEGER NOT NULL DEFAULT 0,
  cantidad_minima INTEGER NOT NULL DEFAULT 0,
  unidad TEXT NOT NULL DEFAULT 'unidad',
  ubicacion TEXT,
  notas TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_stock_categoria ON stock(categoria);
CREATE INDEX idx_stock_cantidad ON stock(cantidad);

CREATE TRIGGER stock_updated_at
  BEFORE UPDATE ON stock
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Historial de movimientos de stock
CREATE TABLE stock_movimientos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  producto_id UUID NOT NULL REFERENCES stock(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL CHECK (tipo IN ('entrada', 'salida', 'ajuste')),
  cantidad INTEGER NOT NULL,
  cantidad_anterior INTEGER NOT NULL,
  cantidad_nueva INTEGER NOT NULL,
  motivo TEXT,
  usuario_id UUID NOT NULL REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_mov_producto ON stock_movimientos(producto_id);
CREATE INDEX idx_mov_fecha ON stock_movimientos(created_at);

-- RLS
ALTER TABLE stock ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Stock viewable by authenticated"
  ON stock FOR SELECT TO authenticated USING (true);

CREATE POLICY "Stock manageable by admin/lider"
  ON stock FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role IN ('admin', 'pastor', 'lider')
    )
  );

ALTER TABLE stock_movimientos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Movimientos viewable by authenticated"
  ON stock_movimientos FOR SELECT TO authenticated USING (true);

CREATE POLICY "Movimientos insertable by admin/lider"
  ON stock_movimientos FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role IN ('admin', 'pastor', 'lider')
    )
  );
