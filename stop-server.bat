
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
echo          SERVER SHUTDOWN STARTED
echo ==========================================

:: ==========================================
:: STOP NEXT.JS
:: ==========================================
echo.
echo [1/5] Stopping Next.js server...

set "FOUND_PROCESS="

for /f "tokens=5" %%P in ('netstat -ano ^| findstr /R /C:":%PORT% .*LISTENING"') do (
    set "FOUND_PROCESS=1"
    taskkill /F /PID %%P >nul 2>&1
)

if not defined FOUND_PROCESS (
    echo No application found on port %PORT%.
) else (
    echo Application stopped.
)

:: ==========================================
:: CHECK MYSQL
:: ==========================================
echo.
echo [2/5] Checking MySQL...

sc query "%MYSQL_SERVICE%" | findstr /I "RUNNING" >nul
if errorlevel 1 (
    echo ERROR: MySQL is not running.
    echo Backup cannot be created.
    pause
    exit /b 1
)

:: ==========================================
:: CREATE BACKUP DIRECTORY
:: ==========================================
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
echo [3/5] Creating database backup...

for /f %%a in ('powershell -NoProfile -Command "Get-Date -Format yyyy-MM-dd_HH-mm-ss"') do set "TIMESTAMP=%%a"

set "BACKUP_FILE=%BACKUP_PATH%\%DB_NAME%_%TIMESTAMP%.sql"

"%MYSQLDUMP%" --host="%DB_HOST%" --port=%DB_PORT% --user="%DB_USER%" --password="%DB_PASSWORD%" --single-transaction --routines --triggers --events --databases "%DB_NAME%" --result-file="%BACKUP_FILE%"

if errorlevel 1 (
    echo ERROR: Database backup failed.
    if exist "%BACKUP_FILE%" del "%BACKUP_FILE%"
    echo Apache and MySQL will remain running.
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
:: STOP APACHE
:: ==========================================
echo.
echo [4/5] Stopping Apache...

sc query "%APACHE_SERVICE%" | findstr /I "RUNNING" >nul
if not errorlevel 1 (
    net stop "%APACHE_SERVICE%" /y
    if errorlevel 1 (
        echo ERROR: Apache could not be stopped.
        echo MySQL will remain running.
        pause
        exit /b 1
    )
)

:: ==========================================
:: STOP MYSQL
:: ==========================================
echo.
echo [5/5] Stopping MySQL...

net stop "%MYSQL_SERVICE%" /y

if errorlevel 1 (
    echo ERROR: MySQL could not be stopped.
    pause
    exit /b 1
)

echo.
echo ==========================================
echo        SERVER STOPPED SUCCESSFULLY
echo ==========================================
echo Latest backup: %BACKUP_FILE%
echo.

pause
exit /b 0
