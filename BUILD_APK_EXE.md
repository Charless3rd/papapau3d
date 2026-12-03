# Guia para Gerar e Baixar APK (Android) e EXE (PC Windows)

O projeto conecta automaticamente ao servidor oficial **`https://papapau3d.onrender.com`** (login obrigatório, contas, ranking global e multiplayer em tempo real via WebSocket).

---

## Opção 1 (Mais rápida no PC e Celular): Instalar direto pelo navegador (sem baixar nada grande!)
1. Acesse **`https://papapau3d.onrender.com`** no Chrome/Edge (PC) ou Chrome (Android).
2. Clique no botão **Instalar App** no menu do jogo (ou no ícone de instalar na barra de endereço do navegador).
3. Ele cria um atalho/aplicativo nativo na Área de Trabalho ou tela inicial do celular em **2 segundos** (~5 MB, sem esperar GitHub).

---

## Opção 2: Baixar APK e EXE prontos em GitHub Releases (Download direto, sem ZIP lento!)
1. Envie o projeto para o GitHub e aguarde o workflow **Build APK & Windows EXE** finalizar na aba **Actions**.
2. Em vez de baixar os Artifacts em `.zip`, abra a seção **Releases** (na lateral direita do repositório no GitHub) → **`Papa-Pau 3D (Última Versão)`**.
3. Baixe diretamente os arquivos prontos pelo CDN rápido do GitHub:
   - **`Papa-Pau-3D.apk`** (Android)
   - **`Papa-Pau-3D-PC.exe`** (PC Windows portátil, arquivo único leve — basta abrir e jogar)

---

## Opção 3: Gerar direto no seu PC (Instantâneo, sem baixar da internet)

### Gerar EXE no Windows:
Requisitos: **Node.js 22+** instalado no Windows.
```bash
npm install
npm run exe:setup
npm run build:exe
```
Arquivo gerado em: `release/Papa-Pau-3D-PC.exe`

### Gerar APK (Android Studio / Gradle):
Requisitos: **Node.js 22+**, **JDK 21** e **Android Studio (Android SDK)**.
```bash
npm install
npm run build:apk:sync
npm run apk:debug
```
Arquivo gerado em: `android/app/build/outputs/apk/debug/app-debug.apk`
