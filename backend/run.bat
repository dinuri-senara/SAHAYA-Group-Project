@echo off
title SAHAYA Backend Services
echo ====================================================
echo Starting SAHAYA Backend Microservices Architecture
echo Connected to Neon Serverless PostgreSQL Cloud Database
echo ====================================================

cd /d "%~dp0"

echo [1/7] Starting Sahaya.Identity.API (Port 5001)...
start "Sahaya.Identity.API (5001)" cmd /k "cd src\Services\Identity.API && dotnet run"

timeout /t 2 /nobreak >nul

echo [2/7] Starting Sahaya.Assistance.API (Port 5002)...
start "Sahaya.Assistance.API (5002)" cmd /k "cd src\Services\Assistance.API && dotnet run"

timeout /t 2 /nobreak >nul

echo [3/7] Starting Sahaya.Coordination.API (Port 5003)...
start "Sahaya.Coordination.API (5003)" cmd /k "cd src\Services\Coordination.API && dotnet run"

timeout /t 2 /nobreak >nul

echo [4/7] Starting Sahaya.Logistics.API (Port 5004)...
start "Sahaya.Logistics.API (5004)" cmd /k "cd src\Services\Logistics.API && dotnet run"

timeout /t 2 /nobreak >nul

echo [5/7] Starting Sahaya.AIIntelligence.API (Port 5005) - Member 5...
start "Sahaya.AIIntelligence.API (5005)" cmd /k "cd src\Services\AIIntelligence.API && dotnet run"

timeout /t 2 /nobreak >nul

echo [6/7] Starting Sahaya.Operations.API (Port 5006)...
start "Sahaya.Operations.API (5006)" cmd /k "cd src\Services\Operations.API && dotnet run"

timeout /t 2 /nobreak >nul

echo [7/7] Starting Sahaya.Gateway (Port 5000)...
start "Sahaya.Gateway (5000)" cmd /k "cd src\Sahaya.Gateway && dotnet run"

echo.
echo ====================================================
echo All 7 SAHAYA Services are running!
echo Gateway URL:            http://localhost:5000
echo Identity Swagger:       http://localhost:5001/swagger
echo Assistance Swagger:     http://localhost:5002/swagger
echo Coordination Swagger:   http://localhost:5003/swagger
echo Logistics Swagger:      http://localhost:5004/swagger
echo AI Intelligence Swagger:http://localhost:5005/swagger
echo Operations Swagger:     http://localhost:5006/swagger
echo ====================================================
