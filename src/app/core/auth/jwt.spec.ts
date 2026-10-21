import { expiracaoDoToken, tokenExpirado } from './jwt';

function jwt(payload: object): string {
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '');
  return `${b64({ alg: 'none' })}.${b64(payload)}.x`;
}

describe('jwt', () => {
  it('lê o exp em milissegundos', () => {
    expect(expiracaoDoToken(jwt({ exp: 100 }))).toBe(100_000);
  });

  it('retorna null para token malformado', () => {
    expect(expiracaoDoToken('abc')).toBeNull();
  });

  it('detecta token expirado', () => {
    expect(tokenExpirado(jwt({ exp: 10 }), 20_000)).toBe(true);
    expect(tokenExpirado(jwt({ exp: 30 }), 20_000)).toBe(false);
  });
});
