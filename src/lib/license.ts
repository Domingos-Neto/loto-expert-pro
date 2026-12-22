// Licença do Loto Expert Pro: código individual (LOTO-XXXX-XXXX-XXXX), sem
// usuário e senha, validado no servidor de licenças da PrevTech.
// O aparelho recebe um token assinado (Ed25519) que permite uso offline por
// alguns dias; depois disso o app precisa revalidar online.

export const API_BASE = 'https://prevtech-license-server.onrender.com';
export const PRODUCT = 'loto-expert-pro';
export const CODE_PREFIX = 'LOTO';

const DEVICE_KEY = 'loto-expert-pro:device-id';
const TOKEN_KEY = 'loto-expert-pro:license-token';
const PUBKEY_KEY = 'loto-expert-pro:public-key';

export interface LicenseInfo {
  id: string;
  product: string;
  customerName: string;
  status: 'active' | 'revoked' | 'expired';
  maxDevices: number;
  deviceCount: number;
  expiresAt: string;
}

export interface TokenPayload {
  v: number;
  iss: string;
  licenseId: string;
  product?: string;
  deviceId: string;
  customerName: string;
  expiresAt: string;
  offlineUntil: string;
  iat: string;
}

export class LicenseError extends Error {
  code: string;
  /** true quando o servidor respondeu e recusou a licença (não é falha de rede) */
  definitive: boolean;
  constructor(code: string, message: string, definitive: boolean) {
    super(message);
    this.code = code;
    this.definitive = definitive;
  }
}

// ---------- armazenamento local (tudo em try/catch: pode estar bloqueado) ----------

function readStore(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeStore(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* sem armazenamento: o app pedirá o código de novo na próxima vez */
  }
}
function removeStore(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignora */
  }
}

export function getDeviceId(): string {
  let id = readStore(DEVICE_KEY);
  if (!id || id.length < 16) {
    id =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
    writeStore(DEVICE_KEY, id);
  }
  return id;
}

function getDeviceName(): string {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  if (/android/i.test(ua)) return 'Celular Android';
  if (/iphone|ipad|ipod/i.test(ua)) return 'iPhone/iPad';
  if (/windows/i.test(ua)) return 'Computador Windows';
  if (/macintosh|mac os/i.test(ua)) return 'Mac';
  if (/linux/i.test(ua)) return 'Computador Linux';
  return 'Aparelho do cliente';
}

export function getStoredToken(): string | null {
  return readStore(TOKEN_KEY);
}
export function clearLicense() {
  removeStore(TOKEN_KEY);
}

// ---------- código ----------

/** Aceita colado com ou sem traços/espaços, em minúsculas; devolve LOTO-XXXX-XXXX-XXXX. */
export function formatCode(raw: string): string {
  const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16);
  return clean.match(/.{1,4}/g)?.join('-') ?? '';
}

export function isValidCodeFormat(code: string): boolean {
  return new RegExp(`^${CODE_PREFIX}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$`).test(code);
}

// ---------- token ----------

function base64urlToBytes(value: string): Uint8Array {
  const b64 = value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '=');
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export function parseToken(token: string): TokenPayload | null {
  try {
    const [body] = token.split('.');
    if (!body) return null;
    const payload = JSON.parse(new TextDecoder().decode(base64urlToBytes(body))) as TokenPayload;
    if (typeof payload.deviceId !== 'string' || typeof payload.offlineUntil !== 'string') return null;
    return payload;
  } catch {
    return null;
  }
}

/** true = assinatura confere; false = não confere; null = este navegador não suporta Ed25519 */
async function verifySignature(token: string): Promise<boolean | null> {
  const pem = readStore(PUBKEY_KEY);
  if (!pem) return null;
  try {
    const [body, signature] = token.split('.');
    const der = base64urlToBytes(
      pem.replace(/-----(BEGIN|END) PUBLIC KEY-----/g, '').replace(/\s+/g, '').replace(/\+/g, '-').replace(/\//g, '_'),
    );
    const key = await crypto.subtle.importKey('spki', der as BufferSource, { name: 'Ed25519' } as any, false, ['verify']);
    return await crypto.subtle.verify(
      { name: 'Ed25519' } as any,
      key,
      base64urlToBytes(signature) as BufferSource,
      new TextEncoder().encode(body) as BufferSource,
    );
  } catch {
    return null;
  }
}

// ---------- rede ----------

async function api<T>(path: string, body: unknown, timeoutMs: number): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch {
    throw new LicenseError(
      'network',
      'Não foi possível falar com o servidor de licenças. Confira a internet e tente de novo. Se o servidor estava parado, a primeira tentativa pode demorar até 1 minuto.',
      false,
    );
  } finally {
    clearTimeout(timer);
  }
  let data: any = null;
  try {
    data = await response.json();
  } catch {
    /* resposta sem JSON */
  }
  if (!response.ok || !data?.ok) {
    const code = data?.error ?? `http_${response.status}`;
    const message = data?.message ?? 'O servidor recusou o pedido. Tente de novo em instantes.';
    // 429 (limite de pedidos) e 5xx não dizem nada sobre a licença: não bloqueiam o uso offline
    const definitive = response.status < 500 && response.status !== 429;
    throw new LicenseError(code, message, definitive);
  }
  return data as T;
}

async function fetchPublicKey() {
  try {
    const response = await fetch(`${API_BASE}/v1/public-key`);
    const data = await response.json();
    if (data?.ok && typeof data.publicKeyPem === 'string') writeStore(PUBKEY_KEY, data.publicKeyPem);
  } catch {
    /* sem chave pública: o token é aceito sem checar a assinatura */
  }
}

interface ServerOk {
  ok: true;
  license: LicenseInfo;
  token: string;
  offlineUntil: string;
}

export interface LicenseState {
  license: Pick<LicenseInfo, 'customerName' | 'expiresAt'>;
  /** true quando a liberação veio só do token guardado (sem internet agora) */
  offline: boolean;
  offlineUntil: string;
}

export async function activate(rawCode: string): Promise<LicenseState> {
  const code = formatCode(rawCode);
  if (!isValidCodeFormat(code)) {
    throw new LicenseError('invalid_code_format', `Digite o código completo, no formato ${CODE_PREFIX}-XXXX-XXXX-XXXX.`, true);
  }
  const data = await api<ServerOk>(
    '/v1/licenses/activate',
    { code, product: PRODUCT, deviceId: getDeviceId(), deviceName: getDeviceName() },
    70_000,
  );
  writeStore(TOKEN_KEY, data.token);
  await fetchPublicKey();
  return { license: data.license, offline: false, offlineUntil: data.offlineUntil };
}

/** Confere a licença guardada neste aparelho. Devolve null se não há licença. */
export async function checkStoredLicense(): Promise<LicenseState | null> {
  const token = getStoredToken();
  if (!token) return null;

  const payload = parseToken(token);
  if (!payload || payload.deviceId !== getDeviceId() || (payload.product && payload.product !== PRODUCT)) {
    clearLicense();
    return null;
  }

  try {
    const data = await api<ServerOk>('/v1/licenses/validate', { token, product: PRODUCT, deviceId: getDeviceId() }, 25_000);
    writeStore(TOKEN_KEY, data.token);
    return { license: data.license, offline: false, offlineUntil: data.offlineUntil };
  } catch (error) {
    if (error instanceof LicenseError && error.definitive) {
      clearLicense();
      throw error;
    }
    // Sem internet (ou servidor fora do ar): vale o token guardado até offlineUntil
    const now = Date.now();
    const signature = await verifySignature(token);
    const expired = new Date(payload.expiresAt).getTime() <= now;
    const offlineOver = new Date(payload.offlineUntil).getTime() <= now;
    if (signature === false) {
      clearLicense();
      throw new LicenseError('invalid_token', 'Sessão de licença inválida. Ative novamente com o código.', true);
    }
    if (expired) {
      clearLicense();
      throw new LicenseError('license_expired', 'Esta licença venceu. Renove para continuar usando.', true);
    }
    if (offlineOver) {
      throw new LicenseError(
        'offline_expired',
        'Faz alguns dias que o app não confere a licença. Conecte-se à internet para continuar usando.',
        false,
      );
    }
    return {
      license: { customerName: payload.customerName, expiresAt: payload.expiresAt },
      offline: true,
      offlineUntil: payload.offlineUntil,
    };
  }
}
