import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  LayoutDashboard, 
  Users, 
  History, 
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Target,
  BarChart3,
  Play,
  Menu,
  X,
  Repeat,
  GitBranch,
  Layers,
  FlaskConical,
  Grid3X3,
  Dices,
  ExternalLink,
  Sun,
  Moon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { useIsMobile } from '@/hooks/use-mobile';
import { useTheme } from '@/hooks/useTheme';

export type TabId = 'dashboard' | 'gerador' | 'analisador' | 'bolao' | 'gerador-bolao' | 'historico' | 'estatisticas' | 'simulador' | 'repeticao' | 'correlacao' | 'desdobramento' | 'backtest' | 'quadrantes' | 'recomendacoes';

interface SidebarProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
}

interface NavItem {
  id: TabId;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: string;
}

const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'recomendacoes', label: 'Recomendações', icon: Sparkles, badge: 'NOVO' },
  { id: 'gerador', label: 'Gerador IA', icon: Sparkles, badge: 'IA' },
  { id: 'analisador', label: 'Analisador', icon: Target },
  { id: 'repeticao', label: 'Padrões Repetição', icon: Repeat, badge: 'NOVO' },
  { id: 'correlacao', label: 'Correlação', icon: GitBranch, badge: 'NOVO' },
  { id: 'desdobramento', label: 'Desdobramento', icon: Layers, badge: 'NOVO' },
  { id: 'backtest', label: 'Backtest Filtros', icon: FlaskConical, badge: 'NOVO' },
  { id: 'quadrantes', label: 'Quadrantes', icon: Grid3X3, badge: 'NOVO' },
  { id: 'simulador', label: 'Simulador', icon: Play },
  { id: 'gerador-bolao', label: 'Gerador Bolão', icon: Dices, badge: 'NOVO' },
  { id: 'bolao', label: 'Calculadora Bolão', icon: Users },
  { id: 'estatisticas', label: 'Estatísticas', icon: BarChart3 },
  { id: 'historico', label: 'Histórico', icon: History },
];

const outrasLoterias = [
  { label: 'Mega-Sena', url: 'https://loterias.caixa.gov.br/Paginas/Mega-Sena.aspx' },
  { label: 'Lotomania', url: 'https://loterias.caixa.gov.br/Paginas/Lotomania.aspx' },
  { label: 'Quina', url: 'https://loterias.caixa.gov.br/Paginas/Quina.aspx' },
  { label: 'Dupla Sena', url: 'https://loterias.caixa.gov.br/Paginas/Dupla-Sena.aspx' },
  { label: 'Timemania', url: 'https://loterias.caixa.gov.br/Paginas/Timemania.aspx' },
  { label: 'Dia de Sorte', url: 'https://loterias.caixa.gov.br/Paginas/Dia-de-Sorte.aspx' },
  { label: '+Milionária', url: 'https://loterias.caixa.gov.br/Paginas/Mais-Milionaria.aspx' },
];

function NavContent({ 
  activeTab, 
  onTabChange, 
  isCollapsed = false,
  onItemClick,
}: { 
  activeTab: TabId; 
  onTabChange: (tab: TabId) => void;
  isCollapsed?: boolean;
  onItemClick?: () => void;
}) {
  const { theme, toggleTheme } = useTheme();

  return (
    <nav className="flex-1 p-3 space-y-1 overflow-y-auto min-h-0">
      {navItems.map((item) => {
        const isActive = activeTab === item.id;
        const Icon = item.icon;

        return (
          <Button
            key={item.id}
            variant="ghost"
            onClick={() => {
              onTabChange(item.id);
              onItemClick?.();
            }}
            className={cn(
              'w-full justify-start gap-3 h-11 px-3',
              'transition-all duration-200',
              isActive 
                ? 'bg-primary text-primary-foreground hover:bg-primary/90' 
                : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
            )}
          >
            <Icon className="w-5 h-5 flex-shrink-0" />
            {!isCollapsed && (
              <span className="font-medium whitespace-nowrap overflow-hidden flex-1 text-left">
                {item.label}
              </span>
            )}
            {item.badge && !isCollapsed && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-accent text-accent-foreground">
                {item.badge}
              </span>
            )}
          </Button>
        );
      })}

      {/* Theme Toggle */}
      <div className="pt-3 mt-3 border-t border-sidebar-border">
        <Button
          variant="ghost"
          onClick={toggleTheme}
          className={cn(
            'w-full justify-start gap-3 h-11 px-3',
            'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
          )}
        >
          {theme === 'dark' ? (
            <Sun className="w-5 h-5 flex-shrink-0 text-warning" />
          ) : (
            <Moon className="w-5 h-5 flex-shrink-0 text-primary" />
          )}
          {!isCollapsed && (
            <span className="font-medium whitespace-nowrap overflow-hidden flex-1 text-left">
              {theme === 'dark' ? 'Modo Claro' : 'Modo Escuro'}
            </span>
          )}
        </Button>
      </div>

      {/* Outras Loterias */}
      {!isCollapsed && (
        <div className="pt-4 mt-4 border-t border-sidebar-border">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground px-3">
            Outras Loterias
          </span>
          <div className="mt-2 space-y-0.5">
            {outrasLoterias.map((loteria) => (
              <a
                key={loteria.label}
                href={loteria.url}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  'flex items-center gap-3 h-9 px-3 rounded-md text-sm',
                  'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors'
                )}
              >
                <ExternalLink className="w-4 h-4 flex-shrink-0 opacity-50" />
                <span className="flex-1">{loteria.label}</span>
              </a>
            ))}
          </div>
        </div>
      )}
    </nav>
  );
}

// Mobile Sidebar (Sheet/Drawer)
function MobileSidebar({ activeTab, onTabChange }: SidebarProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Mobile Header */}
      <div className="fixed top-0 left-0 right-0 z-50 h-14 bg-sidebar border-b border-sidebar-border flex items-center px-4 md:hidden">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="text-sidebar-foreground">
              <Menu className="w-6 h-6" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 p-0 bg-sidebar border-sidebar-border flex flex-col overflow-hidden">
            {/* Logo */}
            <div className="p-4 border-b border-sidebar-border">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center flex-shrink-0">
                  <Target className="w-6 h-6 text-primary-foreground" />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-foreground whitespace-nowrap">
                    LOTO EXPERT
                  </h1>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    Pro V12 • Senior Edition
                  </span>
                </div>
              </div>
            </div>

            <NavContent 
              activeTab={activeTab} 
              onTabChange={onTabChange} 
              onItemClick={() => setOpen(false)}
            />
          </SheetContent>
        </Sheet>

        {/* Logo in header */}
        <div className="flex items-center gap-2 ml-3">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <Target className="w-4 h-4 text-primary-foreground" />
          </div>
          <span className="font-bold text-foreground">LOTO EXPERT</span>
        </div>
      </div>
    </>
  );
}

// Desktop Sidebar
function DesktopSidebar({ activeTab, onTabChange }: SidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <motion.aside
      initial={{ width: 260 }}
      animate={{ width: isCollapsed ? 72 : 260 }}
      transition={{ duration: 0.3, ease: 'easeInOut' }}
      className="hidden md:flex h-screen sticky top-0 bg-sidebar border-r border-sidebar-border flex-col flex-shrink-0"
    >
      {/* Logo */}
      <div className="p-4 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center flex-shrink-0">
            <Target className="w-6 h-6 text-primary-foreground" />
          </div>
          <AnimatePresence>
            {!isCollapsed && (
              <motion.div
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: 'auto' }}
                exit={{ opacity: 0, width: 0 }}
                className="overflow-hidden"
              >
                <h1 className="text-lg font-bold text-foreground whitespace-nowrap">
                  LOTO EXPERT
                </h1>
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  Pro V12 • Senior Edition
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <NavContent 
        activeTab={activeTab} 
        onTabChange={onTabChange} 
        isCollapsed={isCollapsed}
      />

      {/* Footer */}
      <div className="p-3 border-t border-sidebar-border">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="w-full h-10 text-sidebar-foreground hover:bg-sidebar-accent"
        >
          {isCollapsed ? (
            <ChevronRight className="w-5 h-5" />
          ) : (
            <div className="flex items-center gap-2 w-full justify-center">
              <ChevronLeft className="w-5 h-5" />
              <span className="text-sm">Recolher</span>
            </div>
          )}
        </Button>
      </div>
    </motion.aside>
  );
}

export function Sidebar({ activeTab, onTabChange }: SidebarProps) {
  const isMobile = useIsMobile();

  return (
    <>
      <MobileSidebar activeTab={activeTab} onTabChange={onTabChange} />
      <DesktopSidebar activeTab={activeTab} onTabChange={onTabChange} />
    </>
  );
}
