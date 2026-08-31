/*
  # Create Moises Mangue Team Member
  
  Creates a team member record in the database for the user Moises Mangue.
  This links the authentication user (created in Supabase Auth) to the application's team_members table.
  
  User Details:
  - Email: moises.mangue@multisis-mz.com
  - User ID: bf853506-bf26-4b45-a8e8-310c22a1842f
  - Name: Moises Mangue
*/

INSERT INTO public.team_members (
  user_id,
  name,
  email,
  role,
  is_admin_user
) VALUES (
  'bf853506-bf26-4b45-a8e8-310c22a1842f',
  'Moises Mangue',
  'moises.mangue@multisis-mz.com',
  'Membro da Equipe',
  false
) ON CONFLICT (email) DO NOTHING;
