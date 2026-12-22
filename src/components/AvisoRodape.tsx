import { Info } from 'lucide-react';
import { useLicense } from '@/components/license/LicenseGate';

function formatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('pt-BR');
}

/** Aviso fixo, sempre visível: o sorteio é aleatório e o app não garante prêmio. */
export function AvisoRodape() {
  const license = useLicense();
  const until = license ? formatDate(license.license.expiresAt) : '';

  return (
    <footer
      role="note"
      className="fixed bottom-0 inset-x-0 z-40 border-t border-border bg-card/95 backdrop-blur px-3 py-1.5 text-[11px] leading-snug text-muted-foreground"
    >
      <div className="max-w-7xl mx-auto flex items-start gap-2">
        <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-primary" />
        <p>
          <strong className="text-foreground">Sorteio aleatório:</strong> os jogos gerados aqui vêm de análise
          estatística de resultados passados e não aumentam a chance de ganhar nem garantem prêmio. Jogue com
          responsabilidade.
          {until && (
            <span className="hidden sm:inline">
              {' '}
              · Licença válida até {until}
              {license?.offline ? ' (modo offline)' : ''}
            </span>
          )}
        </p>
      </div>
    </footer>
  );
}
