// ============================================================================
// FUNÇÃO DE TESTE — sync-te-work-orders-test
// ----------------------------------------------------------------------------
// Objetivo: confirmar que conseguimos, a partir do servidor (sem navegador),
// fazer login no portal Daisy Worldwide e buscar a lista de pedidos de
// trabalho abertos. NÃO grava nada no Multisis ainda — só devolve o
// resultado em JSON para conferirmos se bateu com o que aparece no portal.
//
// Como testar (depois de fazer deploy desta função no Supabase):
//   curl -X POST https://<seu-projeto>.supabase.co/functions/v1/sync-te-work-orders-test \
//     -H "Authorization: Bearer <SUPABASE_ANON_KEY>"
//
// Variáveis de ambiente necessárias (configurar via `supabase secrets set`):
//   TE_USERNAME  -> paulo.borges@multisis-mz.com
//   TE_PASSWORD  -> a senha NOVA (depois de trocar a que foi exposta no chat)
// ============================================================================

const BASE_URL = "https://ftsfc.outsystemsenterprise.com/TOC_FO";

// ----------------------------------------------------------------------------
// Cookie jar simples: o fetch do Deno não gerencia cookies automaticamente
// como um navegador, então guardamos e reenviamos nós mesmos.
// ----------------------------------------------------------------------------
class CookieJar {
  private cookies = new Map<string, string>();

  absorb(response: Response) {
    // Deno agrupa múltiplos Set-Cookie; getSetCookie() retorna um array
    const setCookies = (response.headers as any).getSetCookie?.() ??
      [response.headers.get("set-cookie")].filter(Boolean) as string[];

    for (const raw of setCookies) {
      const [pair] = raw.split(";");
      const eq = pair.indexOf("=");
      if (eq === -1) continue;
      const name = pair.slice(0, eq).trim();
      const value = pair.slice(eq + 1).trim();
      this.cookies.set(name, value);
    }
  }

  header(): string {
    return Array.from(this.cookies.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join("; ");
  }

  get(name: string): string | undefined {
    return this.cookies.get(name);
  }
}

// O token CSRF vem embutido (url-encoded) dentro do valor do cookie nr2Users,
// no campo "crf". Ex: nr2Users=crf%3dABC123%3buid%3d9115...
function extractCsrfFromNr2Users(nr2UsersValue: string | undefined): string | null {
  if (!nr2UsersValue) return null;
  const decoded = decodeURIComponent(nr2UsersValue);
  const match = decoded.match(/crf=([^;]+)/);
  return match ? match[1] : null;
}

async function loginAndFetchWorkOrders() {
  const username = Deno.env.get("TE_USERNAME");
  const password = Deno.env.get("TE_PASSWORD");

  if (!username || !password) {
    throw new Error("TE_USERNAME ou TE_PASSWORD não configurados nas variáveis de ambiente.");
  }

  const jar = new CookieJar();

  // ---- Passo 1: visitar a tela de login para obter cookies iniciais (osVisitor, osVisit) ----
  const loginPageResp = await fetch(`${BASE_URL}/Login`, {
    headers: { "User-Agent": "Mozilla/5.0" },
  });
  jar.absorb(loginPageResp);

  // ---- Passo 2: enviar as credenciais para ActionDoLogin ----
  const loginResp = await fetch(
    `${BASE_URL}/screenservices/TOC_FO/Common/Login/ActionDoLogin`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json; charset=UTF-8",
        "Accept": "application/json",
        "Cookie": jar.header(),
        "Referer": `${BASE_URL}/Login`,
      },
      body: JSON.stringify({
        inputParameters: {
          Username: username,
          Password: password,
          RememberLogin: false,
        },
        viewName: "Common.Login",
      }),
    },
  );
  jar.absorb(loginResp);

  if (!loginResp.ok) {
    const text = await loginResp.text();
    throw new Error(`Login falhou (status ${loginResp.status}): ${text.slice(0, 300)}`);
  }

  const loginData = await loginResp.json();
  // Se o login falhar por credenciais erradas, o OutSystems normalmente
  // devolve status 200 mas com um erro dentro do JSON — vale inspecionar
  // `loginData` no resultado do teste se a lista vier vazia.

  const csrfToken = extractCsrfFromNr2Users(jar.get("nr2Users"));
  if (!csrfToken) {
    throw new Error(
      "Não foi possível extrair o token CSRF do cookie nr2Users após o login. " +
      "Login provavelmente falhou — ver loginData no retorno para diagnosticar.",
    );
  }

  // ---- Passo 3: buscar a lista de pedidos de trabalho abertos ----
  const listResp = await fetch(
    `${BASE_URL}/screenservices/TOC_FO/MainFlow/WO/DataActionGet_WOList`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json; charset=UTF-8",
        "Accept": "application/json",
        "Cookie": jar.header(),
        "x-csrftoken": csrfToken,
        "Referer": `${BASE_URL}/WO`,
      },
      body: JSON.stringify({
        viewName: "MainFlow.WO",
        screenData: {
          variables: {
            StartIndex: 0,
            MaxRecordsId: 50,
            TableSort: "OpenedAt DESC",
            WO_Search: {
              ButtonGroupState: "open",
              ButtonGroupMantType: "all",
              SelectSLAColor: "allsla",
              SearchKeyword: "",
              SearchKeyword_Site: "",
              SearchKeyword_WO: "",
            },
          },
        },
      }),
    },
  );

  if (!listResp.ok) {
    const text = await listResp.text();
    throw new Error(`Busca da lista falhou (status ${listResp.status}): ${text.slice(0, 300)}`);
  }

  const listData = await listResp.json();
  const workOrders = listData?.data?.WOList?.List ?? [];

  return {
    loginOk: true,
    csrfTokenFound: Boolean(csrfToken),
    recordCount: listData?.data?.RecordCount ?? workOrders.length,
    workOrders,
    // Descomente a linha abaixo temporariamente se precisar depurar a resposta crua:
    // rawListData: listData,
  };
}

Deno.serve(async (_req) => {
  try {
    const result = await loginAndFetchWorkOrders();
    return new Response(JSON.stringify(result, null, 2), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : String(err) }, null, 2),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
});
