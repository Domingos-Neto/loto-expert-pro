import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import type { FiltrosGeracao } from '@/types/lotofacil';

interface PainelFiltrosProps {
  filtros: FiltrosGeracao;
  setFiltros: React.Dispatch<React.SetStateAction<FiltrosGeracao>>;
}

export function PainelFiltros({ filtros, setFiltros }: PainelFiltrosProps) {
  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
    >
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Filtros de Geração</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="space-y-2">
            <Label className="text-xs">Pares: {filtros.paresMin}-{filtros.paresMax}</Label>
            <Slider
              value={[filtros.paresMin, filtros.paresMax]}
              min={0}
              max={15}
              step={1}
              onValueChange={([min, max]) =>
                setFiltros(prev => ({ ...prev, paresMin: min, paresMax: max }))
              }
            />
          </div>
          <div className="space-y-2">
            <Label className="text-xs">Soma: {filtros.somaMin}-{filtros.somaMax}</Label>
            <Slider
              value={[filtros.somaMin, filtros.somaMax]}
              min={120}
              max={280}
              step={5}
              onValueChange={([min, max]) =>
                setFiltros(prev => ({ ...prev, somaMin: min, somaMax: max }))
              }
            />
          </div>
          <div className="space-y-2">
            <Label className="text-xs">Moldura: {filtros.molduraMin}-{filtros.molduraMax}</Label>
            <Slider
              value={[filtros.molduraMin, filtros.molduraMax]}
              min={0}
              max={16}
              step={1}
              onValueChange={([min, max]) =>
                setFiltros(prev => ({ ...prev, molduraMin: min, molduraMax: max }))
              }
            />
          </div>
          <div className="space-y-2">
            <Label className="text-xs">Primos: {filtros.primosMin}-{filtros.primosMax}</Label>
            <Slider
              value={[filtros.primosMin, filtros.primosMax]}
              min={0}
              max={9}
              step={1}
              onValueChange={([min, max]) =>
                setFiltros(prev => ({ ...prev, primosMin: min, primosMax: max }))
              }
            />
          </div>
          <div className="flex items-center gap-2">
            <Switch
              checked={filtros.evitarRepeticao}
              onCheckedChange={(checked) =>
                setFiltros(prev => ({ ...prev, evitarRepeticao: checked }))
              }
            />
            <Label className="text-xs">Evitar jogos similares</Label>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
