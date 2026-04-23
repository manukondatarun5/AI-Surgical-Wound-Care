@echo off
setlocal enabledelayedexpansion

echo ====================================
echo  Surgical Wound Care - Django Backend
echo ====================================
echo.

:: Ensure we are in the script's directory
cd /d "%~dp0"

:: ─── Ollama Automation ──────────────────────────────────────────────────────
echo [1/3] Checking Ollama service...
tasklist /fi "imagename eq ollama.exe" 2>NUL | find /i "ollama.exe" >NUL
if not errorlevel 1 goto OLLAMA_OK
echo [WAIT] Starting Ollama in the background...
start /min "" ollama serve
timeout /t 5 /nobreak >NUL

:OLLAMA_OK
echo [OK] Ollama is active.

:: Check for llama3.2 model
echo [2/3] Checking AI Model (llama3.2)...
ollama list 2>NUL | find /i "llama3.2" >NUL
if not errorlevel 1 goto MODEL_OK
echo [WAIT] Model 'llama3.2' not found. Pulling now...
ollama pull llama3.2

:MODEL_OK
echo [OK] AI Model 'llama3.2' found.
echo.

:: ─── Django Server ──────────────────────────────────────────────────────────
echo [3/3] Preparing Django Server...

:: Navigate to backend directory
if not exist "backend" goto NO_BACKEND
cd backend

:: Activate virtual environment
if exist "venv_new" (
    set "VENV_DIR=venv_new"
) else if exist "venv" (
    set "VENV_DIR=venv"
) else (
    goto NO_VENV
)

echo [OK] Activating virtual environment (!VENV_DIR!)...
:: Use call to run the activation script
call "!VENV_DIR!\Scripts\activate.bat"

:: Start the Django server
echo Starting Django backend server...
echo Server will be available at: http://localhost:8108
echo.

:: Run server
python manage.py runserver 0.0.0.0:8108

if errorlevel 1 goto SERVER_ERROR
goto END

:NO_BACKEND
echo [ERROR] 'backend' folder not found.
pause
exit /b 1

:NO_VENV
echo [ERROR] venv not found in backend directory!
pause
exit /b 1

:SERVER_ERROR
echo.
echo [CRASH] Django server stopped unexpectedly (Error Level: %ERRORLEVEL%)
pause
goto END

:END
pause
