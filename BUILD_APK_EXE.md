# Guia para Gerar APK (Android) e EXE (PC Windows)

O projeto já está configurado para conectar automaticamente ao servidor oficial **`https://papapau3d.onrender.com`** (login obrigatório, contas, ranking global e multiplayer em tempo real via WebSocket).

---

## Opção 1: Gerar automático pelo GitHub Actions (Mais fácil)
1. Envie o projeto para o GitHub.
2. Abra a aba **Actions** → **Build APK & Windows EXE** → **Run workflow**.
   - Por padrão ele já aponta para `https://papapau3d.onrender.com`.
3. Ao finalizar, baixe os arquivos prontos em **Artifacts**:
   - `papa-pau-3d-android-apk` (`app-debug.apk`)
   - `papa-pau-3d-windows-exe` (`.exe` instalador e portátil)

---

## Opção 2: Gerar APK no seu PC (Android Studio / Gradle)
Requisitos: **Node.js 22+**, **JDK 21** e **Android Studio (Android SDK)**.

```bash
npm install
npm run build:apk:sync
npm run apk:debug
```
O APK será gerado em:
`android/app/build/outputs/apk/debug/app-debug.apk`

---

## Opção 3: Gerar EXE no seu PC (Windows)
Requisitos: **Node.js 22+** no Windows.

```bash
npm install
npm run exe:setup
npm run build:exe
```
Os executáveis `.exe` (instalador NSIS + versão portátil) serão gerados na pasta `release/`.

> O `.exe` conecta ao servidor online `https://papapau3d.onrender.com` para login, contas, ranking e multiplayer (com `F11` para tela cheia).
