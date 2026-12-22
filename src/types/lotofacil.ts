// Lotofácil Types and Constants

export interface Concurso {
  concurso: number;
  data: string;
  dezenas: string[];
  premiacoes: Premiacao[];
  acumulou: boolean;
  acumuladaProxConcurso: number;
  dataProxConcurso: string;
  proximoConcurso?: number;
  dataProximoConcurso?: string;
  valorEstimadoProximoConcurso?: number;
  localGanhadores?: LocalGanhador[];
}

export interface Premiacao {
  descricao: string;
  faixa: number;
  ganhadores: number;
  valorPremio: number;
}

export interface LocalGanhador {
  ganhadores: number;
  municipio: string;
  uf: string;
}

export interface Participante {
  id: string;
  nome: string;
  cotas: number;
}

export interface ScoreConfianca {
  total: number; // 0-100
  filtros: number;
  temperatura: number;
  correlacao: number;
  repeticao: number;
  equilibrio: number;
  label: 'Excelente' | 'Bom' | 'Regular' | 'Fraco';
  cor: 'accent' | 'primary' | 'warning' | 'destructive';
}

export interface JogoGerado {
  id: string;
  dezenas: number[];
  parametros: JogoParametros;
  pontuacao?: number;
  score?: ScoreConfianca;
  timestamp: Date;
}

export interface JogoParametros {
  pares: number;
  impares: number;
  primos: number;
  moldura: number;
  soma: number;
  repetidas: number;
  fibonaccis: number;
  multiplos3: number;
}

export interface CicloInfo {
  status: 'ABERTO' | 'FECHADO';
  numeroCiclo: number;
  totalDezenas: number;
  dezenasQueJaSairam: number[];
  dezenasFaltantes: number[];
  concursosNoCiclo: number;
}

export interface TemperaturaAnalise {
  quentes: number[];
  mornas: number[];
  frias: number[];
  frequencias: Map<number, number>;
}

export interface FiltrosGeracao {
  paresMin: number;
  paresMax: number;
  somaMin: number;
  somaMax: number;
  molduraMin: number;
  molduraMax: number;
  primosMin: number;
  primosMax: number;
  usarQuentes: boolean;
  usarFrias: boolean;
  evitarRepeticao: boolean;
}

// Constants
export const NUMEROS_PRIMOS = [2, 3, 5, 7, 11, 13, 17, 19, 23];
export const NUMEROS_MOLDURA = [1, 2, 3, 4, 5, 6, 10, 11, 15, 16, 20, 21, 22, 23, 24, 25];
export const NUMEROS_FIBONACCI = [1, 2, 3, 5, 8, 13, 21];
export const MULTIPLOS_3 = [3, 6, 9, 12, 15, 18, 21, 24];

// 5x5 grid layout for quadrant/row/column analysis
export const GRID_LINHAS: number[][] = [
  [1, 2, 3, 4, 5],
  [6, 7, 8, 9, 10],
  [11, 12, 13, 14, 15],
  [16, 17, 18, 19, 20],
  [21, 22, 23, 24, 25],
];

export const GRID_COLUNAS: number[][] = [
  [1, 6, 11, 16, 21],
  [2, 7, 12, 17, 22],
  [3, 8, 13, 18, 23],
  [4, 9, 14, 19, 24],
  [5, 10, 15, 20, 25],
];

export const QUADRANTES: Record<string, number[]> = {
  Q1: [1, 2, 3, 6, 7, 8],       // top-left
  Q2: [4, 5, 9, 10],             // top-right
  Q3: [11, 12, 13, 16, 17, 18],  // middle
  Q4: [14, 15, 19, 20],          // mid-right
  Q5: [21, 22, 23, 24, 25],      // bottom
};

export const SOMA_MINIMA_HISTORICA = 152;
export const SOMA_MAXIMA_HISTORICA = 267;
export const SOMA_MEDIA = 195;

// Lotofácil pricing (R$) based on dezenas quantity
// Price = C(n, 15) * base_price where base = R$ 3,50
export const PRECOS_LOTOFACIL: Record<number, number> = {
  15: 3.50,
  16: 56.00,
  17: 476.00,
  18: 2856.00,
  19: 13566.00,
  20: 54264.00,
};

// Default filter values based on historical patterns
export const FILTROS_PADRAO: FiltrosGeracao = {
  paresMin: 5,
  paresMax: 10,
  somaMin: 170,
  somaMax: 220,
  molduraMin: 6,
  molduraMax: 12,
  primosMin: 3,
  primosMax: 7,
  usarQuentes: true,
  usarFrias: true,
  evitarRepeticao: true,
};

// Number status enum
export type NumeroStatus = 'default' | 'selected' | 'hot' | 'warm' | 'cold' | 'drawn' | 'missing';
