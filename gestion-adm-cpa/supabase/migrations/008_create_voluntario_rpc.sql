-- =============================================
-- MIGRACIÓN 008: Función RPC para crear voluntarios
-- Permite al admin crear voluntarios sin pasar por auth.signUp
-- =============================================

CREATE OR REPLACE FUNCTION create_voluntario(
  p_full_name TEXT,
  p_email TEXT,
  p_phone TEXT DEFAULT NULL,
  p_dni TEXT DEFAULT NULL,
  p_fecha_nacimiento DATE DEFAULT NULL,
  p_direccion TEXT DEFAULT NULL,
  p_equipo_id UUID DEFAULT NULL,
  p_punto_siembra_id UUID DEFAULT NULL,
  p_estado TEXT DEFAULT 'activo',
  p_fecha_ingreso DATE DEFAULT CURRENT_DATE,
  p_notas TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_user_id UUID;
  new_voluntario_id UUID;
BEGIN
  -- Verificar que el caller es admin o pastor
  IF NOT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role IN ('admin', 'pastor', 'lider')
  ) THEN
    RAISE EXCEPTION 'No tenés permisos para crear voluntarios';
  END IF;

  -- Crear usuario en auth.users con password temporal
  new_user_id := extensions.uuid_generate_v4();
  
  INSERT INTO auth.users (
    id,
    instance_id,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_user_meta_data,
    created_at,
    updated_at,
    role,
    aud
  ) VALUES (
    new_user_id,
    '00000000-0000-0000-0000-000000000000',
    p_email,
    crypt('temporal123!', gen_salt('bf')),
    NOW(),
    jsonb_build_object('full_name', p_full_name, 'role', 'voluntario'),
    NOW(),
    NOW(),
    'authenticated',
    'authenticated'
  );

  -- El trigger handle_new_user creará el profile automáticamente
  -- Actualizar phone si se proporcionó
  IF p_phone IS NOT NULL THEN
    UPDATE profiles SET phone = p_phone WHERE id = new_user_id;
  END IF;

  -- Crear registro de voluntario
  INSERT INTO voluntarios (
    profile_id, dni, fecha_nacimiento, direccion,
    equipo_id, punto_siembra_id, estado, fecha_ingreso, notas
  ) VALUES (
    new_user_id, p_dni, p_fecha_nacimiento, p_direccion,
    p_equipo_id, p_punto_siembra_id, p_estado, p_fecha_ingreso, p_notas
  ) RETURNING id INTO new_voluntario_id;

  RETURN new_voluntario_id;
END;
$$;
