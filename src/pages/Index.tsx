import { useState, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sidebar, TabId } from '@/components/Sidebar';
import { Dashboard } from '@/components/Dashboard';
import { GeradorIA } from '@/components/GeradorIA';
import { CalculadoraBolao } from '@/components/CalculadoraBolao';
import { GeradorBolao } from '@/components/GeradorBolao';
import { Estatisticas } from '@/components/Estatisticas';
import { Historico } from '@/components/Historico';
import { AnalisadorJogos } from '@/components/AnalisadorJogos';
import { PadroesRepeticao } from '@/components/PadroesRepeticao';
import { Desdobramento } from '@/components/Desdobramento';
import { AnaliseQuadrantes } from '@/components/AnaliseQuadrantes';
import { HistoricoRecomendacoes } from '@/components/HistoricoRecomendacoes';
import { Toaster } from '@/components/ui/toaster';
import { AvisoRodape } from '@/components/AvisoRodape';
import { Loader2 } from 'lucide-react';

// Code-splitting das abas menos usadas — reduz o bundle inicial
const SimuladorEstrategias = lazy(() =>
  import('@/components/SimuladorEstrategias').then(m => ({ default: m.SimuladorEstrategias }))
);
const BacktestFiltros = lazy(() =>
  import('@/components/BacktestFiltros').then(m => ({ default: m.BacktestFiltros }))
);
const MatrizCorrelacao = lazy(() =>
  import('@/components/MatrizCorrelacao').then(m => ({ default: m.MatrizCorrelacao }))
);

const LazyFallback = () => (
  <div className="flex items-center justify-center py-20 text-muted-foreground">
    <Loader2 className="w-6 h-6 animate-spin mr-2" />
    Carregando módulo...
  </div>
);

const Index = () => {
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'recomendacoes':
        return <HistoricoRecomendacoes />;
      case 'gerador':
        return <GeradorIA />;
      case 'analisador':
        return <AnalisadorJogos />;
      case 'repeticao':
        return <PadroesRepeticao />;
      case 'correlacao':
        return <MatrizCorrelacao />;
      case 'desdobramento':
        return <Desdobramento />;
      case 'backtest':
        return <BacktestFiltros />;
      case 'quadrantes':
        return <AnaliseQuadrantes />;
      case 'simulador':
        return <SimuladorEstrategias />;
      case 'bolao':
        return <CalculadoraBolao />;
      case 'gerador-bolao':
        return <GeradorBolao />;
      case 'estatisticas':
        return <Estatisticas />;
      case 'historico':
        return <Historico />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />
      
      {/* Main content with top padding for mobile header */}
      <main className="flex-1 overflow-y-auto pt-14 md:pt-0 pb-20">
        <div className="p-4 md:p-6 max-w-7xl mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <Suspense fallback={<LazyFallback />}>
                {renderContent()}
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      <Toaster />
      <AvisoRodape />
    </div>
  );
};

export default Index;
