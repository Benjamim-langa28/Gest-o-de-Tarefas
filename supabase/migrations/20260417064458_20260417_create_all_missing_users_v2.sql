/*
  # Criar todos os utilizadores em falta

  1. Cria os utilizadores no auth.users
  2. Cria os correspondentes team_members
  3. Configura permissões do Moises Mangue
  4. Corrige o nome do Frederico Vicente
*/

DO $$
DECLARE
  v_paulo_id uuid;
  v_joao_id uuid;
  v_tomas_id uuid;
  v_vasco_id uuid;
  v_eugenio_id uuid;
  v_amelia_id uuid;
  v_moises_member_id uuid;
BEGIN

  -- Paulo Borges
  SELECT id INTO v_paulo_id FROM auth.users WHERE email = 'paulo.borges@multisis-mz.com';
  IF v_paulo_id IS NULL THEN
    INSERT INTO auth.users (
      id, instance_id, aud, role, email,
      encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, recovery_token,
      email_change_token_new, email_change
    ) VALUES (
      gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'paulo.borges@multisis-mz.com',
      crypt('123456', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{}',
      now(), now(), '', '', '', ''
    ) RETURNING id INTO v_paulo_id;
  END IF;

  -- João Martins
  SELECT id INTO v_joao_id FROM auth.users WHERE email = 'jlm@multisis-mz.com';
  IF v_joao_id IS NULL THEN
    INSERT INTO auth.users (
      id, instance_id, aud, role, email,
      encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, recovery_token,
      email_change_token_new, email_change
    ) VALUES (
      gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'jlm@multisis-mz.com',
      crypt('123456', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{}',
      now(), now(), '', '', '', ''
    ) RETURNING id INTO v_joao_id;
  END IF;

  -- Tomás Cossa
  SELECT id INTO v_tomas_id FROM auth.users WHERE email = 'tomas.cossa@multisis-mz.com';
  IF v_tomas_id IS NULL THEN
    INSERT INTO auth.users (
      id, instance_id, aud, role, email,
      encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, recovery_token,
      email_change_token_new, email_change
    ) VALUES (
      gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'tomas.cossa@multisis-mz.com',
      crypt('123456', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{}',
      now(), now(), '', '', '', ''
    ) RETURNING id INTO v_tomas_id;
  END IF;

  -- Vasco Cossa
  SELECT id INTO v_vasco_id FROM auth.users WHERE email = 'vasco.cossa@multisis-mz.com';
  IF v_vasco_id IS NULL THEN
    INSERT INTO auth.users (
      id, instance_id, aud, role, email,
      encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, recovery_token,
      email_change_token_new, email_change
    ) VALUES (
      gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'vasco.cossa@multisis-mz.com',
      crypt('123456', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{}',
      now(), now(), '', '', '', ''
    ) RETURNING id INTO v_vasco_id;
  END IF;

  -- Eugénio Luís
  SELECT id INTO v_eugenio_id FROM auth.users WHERE email = 'eugenio.luis@multisis-mz.com';
  IF v_eugenio_id IS NULL THEN
    INSERT INTO auth.users (
      id, instance_id, aud, role, email,
      encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, recovery_token,
      email_change_token_new, email_change
    ) VALUES (
      gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'eugenio.luis@multisis-mz.com',
      crypt('123456', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{}',
      now(), now(), '', '', '', ''
    ) RETURNING id INTO v_eugenio_id;
  END IF;

  -- Amélia Mahanguica
  SELECT id INTO v_amelia_id FROM auth.users WHERE email = 'amelia.mahanguica@multisis-mz.com';
  IF v_amelia_id IS NULL THEN
    INSERT INTO auth.users (
      id, instance_id, aud, role, email,
      encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, recovery_token,
      email_change_token_new, email_change
    ) VALUES (
      gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'amelia.mahanguica@multisis-mz.com',
      crypt('123456', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{}',
      now(), now(), '', '', '', ''
    ) RETURNING id INTO v_amelia_id;
  END IF;

  -- Corrigir nome do Frederico
  UPDATE team_members
  SET name = 'Frederico Vicente'
  WHERE email = 'frederico.vicente@multisis-mz.com';

  -- Criar team_members para os novos utilizadores
  IF v_paulo_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM team_members WHERE email = 'paulo.borges@multisis-mz.com') THEN
    INSERT INTO team_members (user_id, name, email, role, is_admin_user)
    VALUES (v_paulo_id, 'Paulo Borges', 'paulo.borges@multisis-mz.com', 'Administrador', true);
  END IF;

  IF v_joao_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM team_members WHERE email = 'jlm@multisis-mz.com') THEN
    INSERT INTO team_members (user_id, name, email, role, is_admin_user)
    VALUES (v_joao_id, 'João Martins', 'jlm@multisis-mz.com', 'Administrador', true);
  END IF;

  IF v_tomas_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM team_members WHERE email = 'tomas.cossa@multisis-mz.com') THEN
    INSERT INTO team_members (user_id, name, email, role, is_admin_user)
    VALUES (v_tomas_id, 'Tomás Cossa', 'tomas.cossa@multisis-mz.com', 'Administrativo', false);
  END IF;

  IF v_vasco_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM team_members WHERE email = 'vasco.cossa@multisis-mz.com') THEN
    INSERT INTO team_members (user_id, name, email, role, is_admin_user)
    VALUES (v_vasco_id, 'Vasco Cossa', 'vasco.cossa@multisis-mz.com', 'Administrativo', false);
  END IF;

  IF v_eugenio_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM team_members WHERE email = 'eugenio.luis@multisis-mz.com') THEN
    INSERT INTO team_members (user_id, name, email, role, is_admin_user)
    VALUES (v_eugenio_id, 'Eugénio Luís', 'eugenio.luis@multisis-mz.com', 'Administrativo', false);
  END IF;

  IF v_amelia_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM team_members WHERE email = 'amelia.mahanguica@multisis-mz.com') THEN
    INSERT INTO team_members (user_id, name, email, role, is_admin_user)
    VALUES (v_amelia_id, 'Amélia Mahanguica', 'amelia.mahanguica@multisis-mz.com', 'Contabilidade', false);
  END IF;

  -- Configurar permissões do Moises para acesso comercial completo
  SELECT id INTO v_moises_member_id FROM team_members WHERE email = 'moises.mangue@multisis-mz.com';

  IF v_moises_member_id IS NOT NULL THEN
    INSERT INTO user_roles (member_id, role_type, permissions)
    VALUES (
      v_moises_member_id,
      'sales_manager',
      jsonb_build_object(
        'can_manage_sales', true,
        'can_view_clients', true,
        'can_edit_clients', true,
        'can_manage_contacts', true,
        'can_export_data', true,
        'can_manage_team', false,
        'can_create_tasks', true,
        'can_delete_tasks', false,
        'can_view_reports', true,
        'can_edit_all_tasks', false
      )
    )
    ON CONFLICT (member_id) DO UPDATE SET
      role_type = 'sales_manager',
      permissions = jsonb_build_object(
        'can_manage_sales', true,
        'can_view_clients', true,
        'can_edit_clients', true,
        'can_manage_contacts', true,
        'can_export_data', true,
        'can_manage_team', false,
        'can_create_tasks', true,
        'can_delete_tasks', false,
        'can_view_reports', true,
        'can_edit_all_tasks', false
      );

    -- Actualizar role no team_members
    UPDATE team_members
    SET role = 'Comercial'
    WHERE id = v_moises_member_id;
  END IF;

END $$;
