# WorkHub Arosh — Painel de Ferramentas

Agregador de links de trabalho compacto com estética industrial-minimalista monocromática (*Aeonik Fono*), construído em **React + Vite + TypeScript**.

## Recursos

- **Lista pautada por categorias** com os links de trabalho (Suporte/TRE-CE, E-mail e agenda, Projetos, Design, Estudos e Ferramentas IA).
- **Mapa esquemático de módulos** interativo para filtrar categorias com um clique.
- **Busca rápida** (atalho `/`) por nome, domínio, categoria ou tag.
- **Favoritos (`ON` / `OFF`)** com contador percentual circular no topo.
- **Despertador configurável** com múltiplos alarmes, soneca (+5 min), chave `ON`/`OFF` e alerta sonoro via Web Audio API (funciona offline).
- **CRUD completo** (adicionar, editar, excluir e criar novas categorias) salvo no navegador (`localStorage`).
- **Notas rápidas** em buffer monospace local com ações de copiar e limpar.
- **Backup em JSON** (exportar e importar links, notas, alarmes e tema).
- **Tela de Descanso / Apresentação** (`DESCANSO` ou `?view=standby`) com relógio digital grande, ciclo do dia e previsão do tempo ao vivo via Open-Meteo (com fallback offline).
- **Chave seletora de tema** Claro (`#eef0e8`) / Escuro (`#141612`).
- **Tipografia:** `Space Grotesk` + `Space Mono`.

## Usar offline no PC

Abra diretamente o arquivo [`workhub-offline.html`](./workhub-offline.html) no seu navegador (não precisa instalar Node nem rodar servidor).

## Desenvolvimento local

```bash
npm install
npm run dev
```

## Gerar build de produção e página offline

```bash
npm run build
```

O design system está documentado em [`.stitch/DESIGN.md`](./.stitch/DESIGN.md).
