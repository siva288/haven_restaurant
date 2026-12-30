
@echo off
setlocal EnableExtensions

:: ==========================================
:: REQUEST ADMINISTRATOR PERMISSION
:: ==========================================
net session >nul 2>&1
if %errorlevel% neq 0 (
    powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
    exit /b
)

:: ==========================================
:: PROJECT CONFIGURATION
:: ==========================================
set "PROJECT_PATH=D:\your-project"
set "XAMPP_PATH=C:\xampp"

set "PORT=3000"
set "URL=http://localhost:%PORT%"

:: ==========================================
:: DATABASE CONFIGURATION
:: UPDATE THESE VALUES
:: ==========================================
set "DB_HOST=127.0.0.1"
set "DB_PORT=3306"
set "DB_USER=root"
set "DB_PASSWORD=YOUR_MYSQL_PASSWORD"
set "DB_NAME=your_database"

set "MYSQL_BIN=%XAMPP_PATH%\mysql\bin"
set "MYSQLDUMP=%MYSQL_BIN%\mysqldump.exe"
set "MYSQL=%MYSQL_BIN%\mysql.exe"

:: ==========================================
:: WINDOWS SERVICES
:: ==========================================
set "MYSQL_SERVICE=mysql"
set "APACHE_SERVICE=Apache2.4"

:: ==========================================
:: BACKUP CONFIGURATION
:: ==========================================
set "BACKUP_PATH=%PROJECT_PATH%\DatabaseBackups"

echo.
echo ==========================================
echo          DEPLOYMENT STARTED
echo ==========================================

:: ==========================================
:: VALIDATE PROJECT
:: ==========================================
if not exist "%PROJECT_PATH%\package.json" (
    echo ERROR: Project folder or package.json not found.
    pause
    exit /b 1
)

if not exist "%MYSQLDUMP%" (
    echo ERROR: mysqldump.exe not found.
    pause
    exit /b 1
)

cd /d "%PROJECT_PATH%"

:: ==========================================
:: START APACHE
:: ==========================================
echo.
echo [1/8] Starting Apache...

sc query "%APACHE_SERVICE%" | findstr /I "RUNNING" >nul
if errorlevel 1 net start "%APACHE_SERVICE%"

sc query "%APACHE_SERVICE%" | findstr /I "RUNNING" >nul
if errorlevel 1 (
    echo ERROR: Apache could not start.
    pause
    exit /b 1
)

:: ==========================================
:: START MYSQL
:: ==========================================
echo.
echo [2/8] Starting MySQL...

sc query "%MYSQL_SERVICE%" | findstr /I "RUNNING" >nul
if errorlevel 1 net start "%MYSQL_SERVICE%"

sc query "%MYSQL_SERVICE%" | findstr /I "RUNNING" >nul
if errorlevel 1 (
    echo ERROR: MySQL could not start.
    pause
    exit /b 1
)

:: ==========================================
:: CREATE BACKUP DIRECTORY
:: ==========================================
echo.
echo [3/8] Preparing database backup...

if not exist "%BACKUP_PATH%" mkdir "%BACKUP_PATH%"

if not exist "%BACKUP_PATH%" (
    echo ERROR: Could not create backup folder.
    pause
    exit /b 1
)

:: ==========================================
:: DATABASE BACKUP
:: ==========================================
echo.
echo Creating database backup...

for /f %%a in ('powershell -NoProfile -Command "Get-Date -Format yyyy-MM-dd_HH-mm-ss"') do set "TIMESTAMP=%%a"

set "BACKUP_FILE=%BACKUP_PATH%\%DB_NAME%_%TIMESTAMP%.sql"

"%MYSQLDUMP%" --host="%DB_HOST%" --port=%DB_PORT% --user="%DB_USER%" --password="%DB_PASSWORD%" --single-transaction --routines --triggers --events --databases "%DB_NAME%" --result-file="%BACKUP_FILE%"

if errorlevel 1 (
    echo ERROR: Database backup failed.
    if exist "%BACKUP_FILE%" del "%BACKUP_FILE%"
    pause
    exit /b 1
)

if not exist "%BACKUP_FILE%" (
    echo ERROR: Backup file was not created.
    pause
    exit /b 1
)

for %%F in ("%BACKUP_FILE%") do if %%~zF LEQ 0 (
    echo ERROR: Backup file is empty.
    del "%BACKUP_FILE%"
    pause
    exit /b 1
)

echo Backup successful: %BACKUP_FILE%

:: ==========================================
:: DELETE OLD BACKUPS
:: KEEP ONLY LATEST SUCCESSFUL BACKUP
:: ==========================================
echo Removing old backups...

for %%F in ("%BACKUP_PATH%\%DB_NAME%_*.sql") do (
    if exist "%%~fF" if /I not "%%~fF"=="%BACKUP_FILE%" del "%%~fF"
)

:: ==========================================
:: GIT PULL
:: ==========================================
echo.
echo [4/8] Pulling latest code...

git pull
if errorlevel 1 (
    echo ERROR: Git pull failed.
    pause
    exit /b 1
)

:: ==========================================
:: INSTALL DEPENDENCIES
:: ==========================================
echo.
echo [5/8] Installing dependencies...

call npm ci
if errorlevel 1 (
    echo ERROR: npm install failed.
    pause
    exit /b 1
)

:: ==========================================
:: BUILD APPLICATION
:: ==========================================
echo.
echo [6/8] Building application...

call npm run build
if errorlevel 1 (
    echo ERROR: Build failed.
    pause
    exit /b 1
)

:: ==========================================
:: STOP OLD NEXT.JS PROCESS
:: ==========================================
echo.
echo [7/8] Restarting Next.js server...

for /f "tokens=5" %%P in ('netstat -ano ^| findstr /R /C:":%PORT% .*LISTENING"') do (
    if not "%%P"=="0" taskkill /F /PID %%P >nul 2>&1
)

timeout /t 2 /nobreak >nul

:: ==========================================
:: START NEXT.JS
:: ==========================================
start "Next.js Server" /b cmd.exe /d /c "cd /d ""%PROJECT_PATH%"" && npm start"

echo Waiting for application...

set /a ATTEMPTS=0

:WAIT_SERVER
set /a ATTEMPTS+=1

curl.exe -s -o nul "%URL%"
if not errorlevel 1 goto SERVER_READY

if %ATTEMPTS% GEQ 60 (
    echo ERROR: Application did not start within 120 seconds.
    pause
    exit /b 1
)

timeout /t 2 /nobreak >nul
goto WAIT_SERVER

:SERVER_READY

:: ==========================================
:: OPEN CHROME
:: ==========================================
echo.
echo [8/8] Opening application...

open -a "Google Chrome" --args --kiosk --kiosk-printing "$URL"

echo.
echo ==========================================
echo        DEPLOYMENT COMPLETED
echo ==========================================
echo Application: %URL%
echo Backup: %BACKUP_FILE%
echo.

pause
exit /b 0
