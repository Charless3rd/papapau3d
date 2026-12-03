# Guia para Gerar e Baixar APK (Android) e EXE (PC Windows)

O APK e o EXE carregam o jogo **direto ao vivo de `https://papapau3d.onrender.com`**.
Isso significa que **você só precisa gerar e instalar 1 vez**: sempre que você atualizar o site no Render, tanto o APK no celular quanto o EXE no PC puxam as novidades e atualizações automaticamente ao abrir!

---

## Opção 1 (Mais rápida no PC e Celular): Instalar direto pelo navegador
1. Acesse **`https://papapau3d.onrender.com`** no Chrome/Edge (PC) ou Chrome (Android).
2. Clique no botão **Instalar App** no menu do jogo (ou no ícone de instalar na barra de endereço).
3. Ele cria o aplicativo/atalho na hora, sem baixar arquivos grandes.

---

## Opção 2: Baixar APK e EXE prontos em GitHub Releases (Download direto, sem ZIP)
1. Envie o projeto para o GitHub e aguarde o workflow **Build APK & Windows EXE** finalizar na aba **Actions**.
2. Abra a seção **Releases** (na lateral direita do repositório no GitHub) → **`Papa-Pau 3D (Última Versão)`**.
3. Baixe diretamente:
   - **`Papa-Pau-3D.apk`** (Android)
   - **`Papa-Pau-3D-PC.exe`** (PC Windows portátil, arquivo único leve — basta abrir e jogar)

---

## Opção 3: Gerar direto no seu PC

Com o projeto no PC e **Node.js 22+** instalado, rode uma vez na pasta do projeto:
```bash
npm install
```

### Gerar EXE no Windows:
```bash
npm run exe:setup
npm run build:exe
```
Arquivo gerado em: `release\Papa-Pau-3D-PC.exe`

### Gerar APK (Android):
Requisitos: **Java JDK 21** e **Android Studio (Android SDK)**.
```bash
npm run build:apk:sync
cd android
.\gradlew.bat assembleDebug
```
Arquivo gerado em: `android\app\build\outputs\apk\debug\app-debug.apk`
