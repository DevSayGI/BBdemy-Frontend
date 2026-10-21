/**
 * Configuração de integração com o backend.
 *
 * USE_MOCK_API = true  -> login e dados das Homes vêm de dados simulados
 *                         (útil enquanto o endpoint de autenticação do BE não está pronto).
 * USE_MOCK_API = false -> chamadas reais para API_URL.
 */
export const API_URL = 'http://localhost:8080';

export const USE_MOCK_API = true;

/**
 * URL de início do fluxo SSO corporativo (LDAP/SSO).
 * Enquanto for null, o botão "Entrar com SSO" exibe uma mensagem de indisponibilidade.
 */
export const SSO_URL: string | null = null;
