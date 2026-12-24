@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Publicar Un cielo para ti
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo Falta instalar Node.js. Se abrira su pagina: descarga la version LTS, instalala
  echo y vuelve a hacer doble clic en este archivo.
  start https://nodejs.org/es/download
  pause
  exit /b 1
)
for /f "tokens=1 delims=." %%v in ('node -p "process.versions.node"') do if %%v LSS 22 (
  echo.
  echo Tu Node.js es antiguo. Se abrira su pagina: instala la version LTS y vuelve a intentarlo.
  start https://nodejs.org/es/download
  pause
  exit /b 1
)
echo.
echo 1 de 2: preparando la herramienta de Cloudflare...
call npm install --no-fund --no-audit
if errorlevel 1 goto mal
echo.
echo 2 de 2: publicando. Si se abre el navegador, entra a tu cuenta de Cloudflare y acepta.
call npx wrangler deploy
if errorlevel 1 goto mal
echo.
echo Listo. Tu pagina ya esta en internet, en la direccion que termina en workers.dev
pause
exit /b 0
:mal
echo.
echo No se pudo publicar. Copia el texto de esta ventana y enviaselo a Claude.
pause
exit /b 1
