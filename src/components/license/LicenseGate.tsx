import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { KeyRound, Loader2, ShieldAlert, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  LicenseError,
  activate,
  checkStoredLicense,
  clearLicense,
  formatCode,
  type LicenseState,
} from '@/lib/license';

const LicenseContext = createContext<LicenseState | null>(null);

/** Dados da licença ativa (nome do cliente, validade). Só existe dentro do LicenseGate. */
export function useLicense(): LicenseState | null {
  return useContext(LicenseContext);
}

type Phase = { kind: 'checking' } | { kind: 'locked'; message?: string; offlineBlock?: boolean } | { kind: 'open'; state: LicenseState };

export function LicenseGate({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<Phase>({ kind: 'checking' });

  const verify = useCallback(async () => {
    setPhase({ kind: 'checking' });
    try {
      const state = await checkStoredLicense();
      setPhase(state ? { kind: 'open', state } : { kind: 'locked' });
    } catch (error) {
      const e = error as LicenseError;
      setPhase({ kind: 'locked', message: e.message, offlineBlock: e.code === 'offline_expired' });
    }
  }, []);

  useEffect(() => {
    verify();
  }, [verify]);

  if (phase.kind === 'checking') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-muted-foreground">
        <Loader2 className="w-6 h-6 animate-spin mr-2" />
        Conferindo a licença...
      </div>
    );
  }

  if (phase.kind === 'locked') {
    return (
      <ActivationScreen
        message={phase.message}
        offlineBlock={phase.offlineBlock}
        onRetry={verify}
        onActivated={(state) => setPhase({ kind: 'open', state })}
      />
    );
  }

  return <LicenseContext.Provider value={phase.state}>{children}</LicenseContext.Provider>;
}

function ActivationScreen({
  message,
  offlineBlock,
  onRetry,
  onActivated,
}: {
  message?: string;
  offlineBlock?: boolean;
  onRetry: () => void;
  onActivated: (state: LicenseState) => void;
}) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(message ?? null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const state = await activate(code);
      onActivated(state);
    } catch (e) {
      setError((e as LicenseError).message ?? 'Não foi possível ativar. Tente de novo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardContent className="p-6 space-y-5">
          <div className="text-center space-y-2">
            <div className="mx-auto w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
              {offlineBlock ? <WifiOff className="w-6 h-6 text-primary" /> : <KeyRound className="w-6 h-6 text-primary" />}
            </div>
            <h1 className="text-2xl font-bold">Loto Expert Pro</h1>
            <p className="text-sm text-muted-foreground">
              {offlineBlock
                ? 'É preciso internet para conferir sua licença.'
                : 'Digite o código de licença que você recebeu na compra para ativar este aparelho.'}
            </p>
          </div>

          {offlineBlock ? (
            <Button className="w-full" onClick={onRetry}>
              Tentar de novo
            </Button>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="codigo">Código de licença</Label>
                <Input
                  id="codigo"
                  value={code}
                  onChange={(e) => setCode(formatCode(e.target.value))}
                  placeholder="LOTO-XXXX-XXXX-XXXX"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  inputMode="text"
                  maxLength={19}
                  className="font-mono tracking-wider text-center"
                />
              </div>
              <Button type="submit" className="w-full" disabled={busy || code.length < 19}>
                {busy ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Ativando... pode levar até 1 minuto
                  </>
                ) : (
                  'Ativar'
                )}
              </Button>
            </form>
          )}

          {error && (
            <div role="alert" className="flex gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm">
              <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0 text-destructive" />
              <span>{error}</span>
            </div>
          )}

          <p className="text-xs text-muted-foreground text-center">
            Cada código vale por 12 meses e funciona em até 2 aparelhos. O Loto Expert Pro faz análise estatística; o
            sorteio da Lotofácil é aleatório e o aplicativo não garante prêmios.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

/** Usado se um dia houver botão "sair deste aparelho". */
export function signOutLicense() {
  clearLicense();
  window.location.reload();
}
