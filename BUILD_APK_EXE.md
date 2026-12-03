# Guia para Gerar APK (Android) e EXE (PC Windows)

O projeto está preparado para ser empacotado tanto como **APK** (via Capacitor) quanto como **EXE** (via Electron).

---

## Opção 1: Gerar automático pelo GitHub Actions (Mais fácil)
1. Envie o projeto para o GitHub.
2. Abra a aba **Actions** → **Build APK & Windows EXE** → **Run workflow**.
   - *(Opcional)* Informe `server_url` se quiser o APK conectado direto ao seu servidor multiplayer online.
3. Ao finalizar, baixe os arquivos prontos em **Artifacts**:
   - `papa-pau-3d-android-apk` (`app-debug.apk`)
   - `papa-pau-3d-windows-exe` (`.exe` instalador e portátil)

---

## Opção 2: Gerar APK no seu PC (Android Studio / Gradle)
Requisitos: **Node.js 22+**, **JDK 21** e **Android Studio (Android SDK)**.

```bash
npm install
# (Opcional) Para multiplayer online no APK, defina VITE_SERVER_URL antes do build:
# VITE_SERVER_URL=https://seu-servidor.run.app npm run build
npm run apk:init
npm run build:apk:sync
npm run apk:debug
```
O APK será gerado em:
`android/app/build/outputs/apk/debug/app-debug.apk`

> No celular, é possível jogar **Solo Offline** imediatamente ou configurar a URL do servidor multiplayer na tela inicial do APK.

---

## Opção 3: Gerar EXE no seu PC (Windows)
Requisitos: **Node.js 22+** no Windows.

```bash
npm install
npm run exe:setup
npm run build:exe
```
Os executáveis `.exe` (instalador NSIS + versão portátil) serão gerados na pasta `release/`.

> O `.exe` já inclui o servidor Node/Express embutido: contas, ranking local e o jogo 3D funcionam offline no PC (salvando os dados em `%APPDATA%\Papa-Pau 3D`), e também aceitam F11 para tela cheia.
