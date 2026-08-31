# Configuração de Utilizadores

Para adicionar todos os utilizadores do sistema, siga os passos abaixo:

## Opção 1: Via Interface do Admin (Recomendado)

1. Aceda ao Dashboard
2. Clique no seu perfil (canto superior direito)
3. Selecione a aba "Admin"
4. Clique no botão "Configurar Utilizadores"
5. O sistema criará automaticamente todos os utilizadores com seus papéis

## Opção 2: Via Supabase Console

1. Aceda a https://supabase.com/dashboard
2. Selecione o seu projeto
3. Vá para "Authentication" > "Users"
4. Clique em "Add user"
5. Adicione cada utilizador com:
   - Email: conforme especificado abaixo
   - Password: 123456
   - Auto confirm email (se disponível)

## Utilizadores a Criar

### Administradores (Full Access)
- **Agnaldo Aguiar**
  - Email: Agnaldo.aguiar@multisis-mz.com
  - Password: 123456
  - Papel: admin

- **Paulo Borges**
  - Email: Paulo.borges@multisis-mz.co
  - Password: 123456
  - Papel: admin

- **João Martins**
  - Email: jlm@multisis-mz.com
  - Password: 123456
  - Papel: admin

### Departamento de Vendas
- **Moises Mangue**
  - Email: moises.mangue@multisis-mz.com
  - Password: 123456
  - Papel: comercial
  - Acesso: Gestão Comercial e Clientes

### Departamento Administrativo
- **Estevao Pedro**
  - Email: Estevao.pedro@multisis-mz.com
  - Password: 123456
  - Papel: user

- **Tomas Cossa**
  - Email: Tomas.cossa@multisis-mz.com
  - Password: 123456
  - Papel: user

- **Vasco Cossa**
  - Email: Vasco.cossa@multisis-mz.com
  - Password: 123456
  - Papel: user

- **Eugenio Luis**
  - Email: Eugenio.Luis@multisis-mz.com
  - Password: 123456
  - Papel: user

### Contabilidade
- **Amelia Mahanguica**
  - Email: Amelia.Mahanguica@multisis-mz.com
  - Password: 123456
  - Papel: contabilista

## Após Adicionar Utilizadores

Após adicionar os utilizadores, verifique:

1. Cada utilizador consegue fazer login com seu email e password
2. Os administradores têm acesso a todas as funcionalidades
3. Moises Mangue consegue aceder à "Gestão de Clientes"
4. Amelia Mahanguica consegue aceder às funcionalidades de contabilidade

## Notas Importantes

- As senhas iniciais são todas "123456" - recomenda-se alterá-las no primeiro login
- Os utilizadores podem alterar suas senhas na seção "Perfil" > "Senha"
- Os administradores podem gerir permissões e criar novos utilizadores
