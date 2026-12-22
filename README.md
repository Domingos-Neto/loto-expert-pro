# Loto Expert Pro

Aplicativo web (PWA) de análise estatística e geração de jogos para a Lotofácil, da PrevTech Sistemas.

- Funciona no navegador e pode ser instalado no celular.
- Os jogos salvos ficam apenas no aparelho do usuário (localStorage). Não há conta nem banco de dados na nuvem.
- O sorteio da Lotofácil é aleatório. O aplicativo não garante prêmios.

## Desenvolvimento

```bash
npm install
npm run dev     # servidor local
npm test        # testes do motor estatístico
npm run build   # gera a pasta dist
```

## Estado da migração

Código trazido do projeto "Loto Expert Evolution" (Lovable), sem o Supabase.
Ainda por fazer: tela de ativação por código (`LOTO-`, produto `loto-expert-pro`), manifesto, ícones, service worker e publicação no GitHub Pages.
