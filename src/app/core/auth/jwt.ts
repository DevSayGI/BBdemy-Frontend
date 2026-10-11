/** Lê o campo `exp` do payload de um JWT e devolve o instante de expiração em ms (ou null). */
export function expiracaoDoToken(token: string): number | null {
  const partes = token.split('.');
  if (partes.length !== 3) return null;
  try {
    const base64 = partes[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '='))
        .split('')
        .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
        .join(''),
    );
    const payload = JSON.parse(json) as { exp?: unknown };
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

export function tokenExpirado(token: string, agora = Date.now()): boolean {
  const exp = expiracaoDoToken(token);
  return exp !== null && exp <= agora;
}
