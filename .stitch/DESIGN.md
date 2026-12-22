# AmberDeck — Design System

Painel de ferramentas e cyberdeck portátil inspirado no display eletroluminescente **GRiD Compass (1987)** combinado com a filosofia monocromática tátil de [`arosh_papercraft`](../README.md).

## Princípios

- **Terminal CRT tátil:** todos os elementos vivem dentro de uma moldura contínua de `2px` com *scanlines* horizontais, grade vertical RGB sutil (*aperture grille*), vinheta de vidro curvo e *glow/blur* em dupla camada calibrado para temas escuros e claros.
- **Zero sombras decorativas / zero cards dentro de cards:** separação apenas por bordas sólidas (`1px`–`2px`) e blocos invertidos de alto contraste (`--inv-bg` / `--inv-fg`).
- **Tipografia técnica:** `Space Grotesk` (display/datas extensas) + `Space Mono` (todo o restante, com `tabular-nums`).
- **Cartuchos externos de tema (`themes/*.theme.json`):** cada tema é um arquivo JSON independente que pode ser ativado, customizado (3 cores + efeitos), exportado, ejetado (`EJETAR TEMA`) ou recarregado (`CARREGAR TEMA`).

## Tipografia

- `--font-display`: `'Space Grotesk', 'Space Mono', -apple-system, sans-serif`
- `--font-mono`: `'Space Mono', ui-monospace, SFMono-Regular, Menlo, monospace`
- Pesos: `400` para listas/textos de apoio; `700` para cabeçalho, item selecionado, chaves `ON/OFF`, rótulos de comando e barra de status.

## Cartuchos de Tema Pré-Carregados

| Cartucho | Arquivo | Fundo (`bg`) | Texto/Linha (`fg`) | Destaque (`accent`) | Efeitos |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **AMBAR** | `themes/ambar.theme.json` | `#090703` | `#f6b93b` | `#f6b93b` | `scanlines`, `glow` |
| **PAPEL** | `themes/papel.theme.json` | `#eef0e8` | `#1c1f1a` | `#1c1f1a` | `scanlines`, `paperGrain`, `glow` |
| **CRYO** | `themes/cryo.theme.json` | `#deeff4` | `#0b0c0e` | `#0b0c0e` | `scanlines`, `glow` |
| **OLIVA** | `themes/oliva.theme.json` | `#9bb75c` | `#11150a` | `#11150a` | `scanlines`, `paperGrain`, `glow`, `lcdMatrix` |
| **SINAL** | `themes/sinal.theme.json` | `#050505` | `#efefef` | `#00e676` | `scanlines`, `glow` |

## Efeitos de Tela

- **CRT Overlay (`body::after`):** `scanlines` (`repeating-linear-gradient` `0deg`), grade RGB (`90deg`) e vinheta radial (`--scan-opacity`: `0.34` escuro / `0.22` claro).
- **Blur / Glow Dinâmico (`--glow`, `--glow-strong`):** dupla camada (`10px/22px` e `18px/38px` em temas escuros; `5px/12px` e `10px/22px` em temas claros).
- **Textura Papel (`paperGrain`):** SVG `feTurbulence` com `mix-blend-mode: multiply`.
- **Matriz LCD de celular antigo (`lcdMatrix`):** grade *dot-matrix* `4px × 4px` + vinheta de retroiluminação interna (padrão no tema **`OLIVA`**).

## Arquitetura de Telas & Atalhos

- **Diretório Principal (`dashboard`):** cabeçalho `data | AMBERDECK | relógio`, abas de categoria + prompt `FILTER>`, lista pautada com linha selecionada invertida, inspetor `Device / Subject / Title / Kind / Action`, resumo com barra ASCII de favoritos e rodapé invertido de 2 linhas.
- **`[F2]` Buffer de Notas:** modal monospace local.
- **`[F3]` Despertador:** múltiplos alarmes com soneca `+5m` e chime Web Audio API.
- **`[F4]` Tela de Descanso (`standby`):** relógio digital grande, clima Open-Meteo (Fortaleza, CE) e **4 visualizações reativas da soundtrack** (`WAVE`, `BARS`, `ASCII`, `RADAR` — tecla `V`).
- **`[F5]` Backup JSON:** exportação e importação compatível com `localStorage`.
- **`[F6]` Gerenciador de Temas (`themes`):** slots de cartuchos (`ATIVAR` / `EJETAR TEMA` / `RESTAURAR`), `CARREGAR TEMA` (`.theme.json`), editor ao vivo de 3 cores + 4 efeitos (`SCANLINES`, `PAPEL`, `GLOW`, `LCD`), preview em tempo real e `EXPORTAR .THEME.JSON`.
- **`[F7]` SFX Eletrônico:** toques sutis Web Audio API (`tick` / `page` / `confirm`).
- **`[F8]` Soundtrack Deck:** `01 · AMBIENTE` (synth generativo por tema), `02 · ARQUIVO` (`.mp3`/`.wav`/`.ogg`/`.m4a`/`.flac` com loop) e `03 · WEBRADIO` (URL direta + upload de playlists `.M3U`/`.M3U8`).
