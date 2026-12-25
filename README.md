<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="apps/desktop/renderer/src/assets/logo-dark.png">
  <img src="apps/desktop/renderer/src/assets/logo.png" alt="McLiCS" width="460">
</picture>

### Simulador de Monte Carlo para Cristais Líquidos

Um ambiente desktop completo — física, computação de alto desempenho e visualização científica —
para simular, explorar e entender sistemas de cristais líquidos nemáticos.

[![Desenvolvido por Eric Kamakawa](https://img.shields.io/badge/Desenvolvido_por-Eric_Kamakawa-e63946?style=for-the-badge&logo=github&logoColor=white)](https://github.com/kamakawa)

[![Platform](https://img.shields.io/badge/plataforma-Linux-4a3aa7?style=flat-square&logo=linux&logoColor=white)](#-como-rodar-localmente)
[![GPU](https://img.shields.io/badge/GPU-CUDA-76B900?style=flat-square&logo=nvidia&logoColor=white)](#-tecnologias)
[![Languages](https://img.shields.io/badge/idiomas-6-e63946?style=flat-square)](#-internacionalização)
[![Made with React](https://img.shields.io/badge/renderer-React_19-149ECA?style=flat-square&logo=react&logoColor=white)](#-tecnologias)
[![Made with Electron](https://img.shields.io/badge/desktop-Electron-47848F?style=flat-square&logo=electron&logoColor=white)](#-tecnologias)

**[Funcionalidades](#-funcionalidades)** ·
**[Arquitetura](#-arquitetura)** ·
**[Como rodar](#-como-rodar-localmente)**

</div>

<br>

## 🔬 Sobre o projeto

**McLiCS** (*Monte Carlo simulator for Liquid Crystal Systems*) é um software científico que simula
a física de cristais líquidos nemáticos em rede, usando métodos de **Monte Carlo** e **minimização de
energia**. Ele nasceu como projeto de **Iniciação Científica** e cresceu para um ambiente completo:
configurar uma simulação, rodá-la em CPU ou GPU, acompanhar sua execução ao vivo, e explorar os
resultados — inclusive a rede de diretores inteira em **3D**, interativamente — tudo em um único app.

Cristais líquidos ocupam o espaço entre líquidos comuns e sólidos cristalinos, e são a base de
tecnologias como displays (LCD) e sensores ópticos. O McLiCS modela esse comportamento em nível
microscópico — orientação molecular, parâmetro de ordem, transições de fase — e traduz os resultados
em algo que se pode literalmente girar na tela e entender.

<br>

## ⚙️ Funcionalidades

| | |
|---|---|
| 🧊 **Visualização 3D interativa** | O campo diretor completo renderizado em WebGL — órbita, zoom, cortes por plano, setas para moléculas polares, filtro só de defeitos e uma linha do tempo. O corte 2D mostra qualquer camada em qualquer plano. |
| ⚡ **CPU e GPU** | O mesmo modelo físico compilado para rodar tanto em CPU (OpenMP) quanto em GPU (CUDA), com um clique. |
| 🧪 **Todos os recursos do simulador** | Potenciais, campo elétrico, *quench*, semente, colunas radiais e geometrias próprias (com gerador de cilindros e cascas), com os erros apontados no campo antes de executar. |
| 📖 **Exemplos prontos** | Seis sistemas do artigo do McLics, a um clique da tela inicial. |
| ⏱️ **Acompanhamento ao vivo** | Pontos concluídos, tempo restante, S e E e o campo diretor enquanto a simulação roda. |
| 📊 **Análise automática** | Gráfico de cada coluna do `po.dat`, calor específico C_V em bulk e um resumo que segue o sentido da varredura. |
| 🔁 **Comparação e réplicas** | Curvas de várias execuções no mesmo gráfico, e a média das que só diferem na semente. |
| 📁 **Organização por execução** | Cada simulação vira uma pasta própria, que pode ser reaberta na tela inicial, editada e usada como condição inicial de outra. |
| 📝 **Notas + relatório em PDF** | Anotações do pesquisador exportadas junto com gráficos e parâmetros em um relatório pronto para compartilhar. |
| 🌍 **Multilíngue** | Interface completa em 6 idiomas: Português, Inglês, Espanhol, Francês, Japonês e Chinês. |
| 🌙 **Modo escuro/claro** | Tema adaptado em todas as telas, incluindo a própria visualização 3D. |
| 🧭 **Guia de parâmetros embutido** | Explicação de cada parâmetro físico direto no formulário, sem precisar sair do app. |

<br>

## ⚙️ Núcleo científico

A pasta `backend/` traz o **McLics 0.1** (GPL-3.0 ou posterior; veja `backend/LICENSE` e `backend/AUTHORS`), com a
referência completa dos parâmetros em [backend/README.md](backend/README.md). O que muda para quem usava a versão anterior:

- `nk` não existe mais, e as ancoragens `strong` e `strong_ghrl` deram lugar a `rp`, que tem a mesma energia. Arquivos
  antigos continuam abrindo: o app faz a conversão.
- O campo elétrico usa `Ei`, `Ef` e `dE`.
- Direções periódicas precisam de um número **par** de sítios.
- Parâmetros inválidos interrompem a execução com uma mensagem que diz o que corrigir.

<br>

## 🧬 Sobre a física

O McLiCS trabalha com um modelo de rede (*lattice model*) onde cada sítio guarda um **diretor**
molecular. A evolução do sistema segue **mecânica estatística** via Monte Carlo, sob diferentes
potenciais de interação e geometrias:

- **Potenciais:** Lebwohl–Lasher, GHRL (elástico generalizado) e Selinger/Pear
- **Geometrias:** bulk, slab, esfera e geometrias customizadas via arquivo de contorno
- **Ancoragem de superfície:** homeotrópica, planar e variantes acopladas ao GHRL
- **Modos de evolução:** variação térmica, degraus de temperatura, *quench* e campo elétrico

Grandezas analisadas: **parâmetro de ordem (S)**, **energia (E)**, **temperatura** e **transições de
fase** — tudo exportado em `po.dat` e nos snapshots `director_field_*.csv` que alimentam a
visualização 3D.

<br>

## 🏗️ Arquitetura

Três camadas independentes, cada uma fazendo só o que faz de melhor:

```mermaid
flowchart LR
    subgraph Backend["⚙️ Núcleo científico"]
        A["C++ / CUDA<br/>mc_sim · mc_sim_cpu"]
    end
    subgraph Main["🖥️ Processo principal"]
        B["Electron + Node<br/>IPC, arquivos, execução"]
    end
    subgraph Renderer["🎨 Interface"]
        C["React + Vite<br/>Setup · Running · Results"]
    end

    C <-- "IPC (contextBridge)" --> B
    B -- "spawn / arquivos" --> A
    A -- "po.dat · director_field_*.csv" --> B
```

O backend não sabe nada sobre interface — ele só lê um `param.txt` e escreve `.dat`/`.csv`. O processo
principal do Electron orquestra a execução e faz a ponte segura com o sistema de arquivos. O
renderer nunca toca em disco ou processos diretamente: tudo passa pela API exposta via
`contextBridge`, com verificação de caminho em toda leitura de arquivo.

<br>

## 🧱 Tecnologias

<table>
<tr>
<td valign="top">

**Núcleo científico**
<p>
<img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/cplusplus/cplusplus-original.svg" width="36" title="C++">
<img src="https://raw.githubusercontent.com/devicons/devicon/master/icons/cuda/cuda-original.svg" width="36" title="CUDA">
</p>
GSL · OpenMP · Makefile

</td>
<td valign="top">

**Desktop**
<p>
<img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/electron/electron-original.svg" width="36" title="Electron">
<img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/nodejs/nodejs-original.svg" width="36" title="Node.js">
</p>
electron-builder · IPC seguro (contextBridge)

</td>
<td valign="top">

**Interface**
<p>
<img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/react/react-original.svg" width="36" title="React">
<img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/javascript/javascript-original.svg" width="36" title="JavaScript">
<img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/vitejs/vitejs-original.svg" width="36" title="Vite">
</p>
React Router · Three.js (WebGL) · CSS custom properties

</td>
</tr>
</table>

<br>

## 🚀 Como rodar localmente

### Pré-requisitos

- **Node.js** 20.19+ (ou 22.12+) — exigido pelo Vite 7
- **g++** e **GNU Make**
- **GSL** (`libgsl-dev`) e **OpenMP** — para o núcleo científico
- **CUDA Toolkit** (`nvcc`) — opcional, só para o build de GPU; sem ele o Makefile cai para CPU automaticamente

### Passo a passo

```bash
# 1. Clonar o repositório
git clone https://github.com/kamakawa/McLiCS.git
cd McLiCS

# 2. Compilar o núcleo científico (gera mc_sim_cpu e, se houver nvcc, mc_sim)
cd backend
make          # build de GPU (cai para CPU se não houver nvcc)
make CPU      # build explícito de CPU
make test     # opcional: confere o simulador contra resultados conhecidos (usa Python)
cd ..

# 3. Instalar e rodar a interface (renderer)
cd apps/desktop/renderer
npm install
npm test                 # opcional: testa os cálculos da interface
npm run dev              # deixe rodando neste terminal

# 4. Em outro terminal, instalar e rodar o app desktop
cd apps/desktop/main
npm install
npm start
```

Em modo de desenvolvimento, cada execução recompila o backend automaticamente antes de rodar. Para
gerar um instalável (`.AppImage`/`.deb`), veja os scripts `dist:linux` e `dist:dir` em
`apps/desktop/main/package.json`.

**No Windows** (só CPU), instale o [MSYS2](https://www.msys2.org/) com os pacotes `make`, `mingw-w64-x86_64-gcc` e
`mingw-w64-x86_64-gsl`. O app usa `C:\msys64` ou a pasta indicada em `MSYS2_ROOT`, e o instalador é gerado com
`npm run dist:win`.

<br>

## 🌍 Internacionalização

| 🇺🇸 Inglês | 🇧🇷 Português | 🇪🇸 Espanhol | 🇫🇷 Francês | 🇯🇵 Japonês | 🇨🇳 Chinês |
|---|---|---|---|---|---|

Toda a interface — incluindo o guia de parâmetros e o relatório em PDF — está traduzida nos seis
idiomas acima, com detecção automática do idioma do sistema.

<br>

## 🗺️ Estado atual

- [x] Simulação em CPU e GPU (CUDA)
- [x] Múltiplas geometrias, potenciais e condições de ancoragem
- [x] Visualização 3D interativa do campo diretor
- [x] Relatórios em PDF com análise automática
- [x] Interface em 6 idiomas, modo claro/escuro
- [x] Suporte a Windows em CPU
- [ ] Modo GPU no Windows
- [ ] Empacotamento para macOS

<br>

---

<div align="center">

### 👨‍💻 Desenvolvido por [Eric Kamakawa](https://github.com/kamakawa)

**Engenharia de Computação — UTFPR**

👨‍🏫 Orientação: **Dr. Rafael Zola** e **Dr. Rodolfo Teixeira**

<br>

*Física + Computação + Engenharia.*

</div>
