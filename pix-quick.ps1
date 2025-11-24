#!/usr/bin/env pwsh

# Script PowerShell para gerar PIX rapidamente
param(
    [decimal]$Amount = 100,
    [string]$Description = "Pagamento PIX via PowerShell"
)

$baseUrl = "http://localhost:4004"

Write-Host "💸 Criando PIX de R$ $Amount..." -ForegroundColor Yellow

$payload = @{
    transaction_amount = $Amount
    description = $Description
    payer = @{
        email = "test@test.com"
        first_name = "Test"
        last_name = "User"
        identification = @{
            type = "CPF"
            number = "19119119100"
        }
    }
    external_reference = "quick_pix_$(Get-Date -UFormat %s)"
} | ConvertTo-Json -Depth 10

try {
    $response = Invoke-RestMethod -Uri "$baseUrl/payment/pix" -Method POST -Body $payload -ContentType "application/json"
    
    if ($response.success) {
        Write-Host "✅ PIX criado com sucesso!" -ForegroundColor Green
        Write-Host "🆔 ID: $($response.data.id)" -ForegroundColor Cyan
        Write-Host "💰 Valor: R$ $($response.data.transaction_amount)" -ForegroundColor Green
        Write-Host "📊 Status: $($response.data.status)" -ForegroundColor Yellow
        Write-Host ""
        Write-Host "📱 QR CODE PIX:" -ForegroundColor Magenta
        Write-Host $response.data.point_of_interaction.transaction_data.qr_code -ForegroundColor White
        
        if ($response.data.point_of_interaction.transaction_data.ticket_url) {
            Write-Host ""
            Write-Host "🔗 Comprovante: $($response.data.point_of_interaction.transaction_data.ticket_url)" -ForegroundColor Blue
        }
    } else {
        Write-Host "❌ Erro: $($response.error.message)" -ForegroundColor Red
    }
} catch {
    Write-Host "❌ Erro de conexão: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "💡 Certifique-se que o servidor está rodando na porta 4004" -ForegroundColor Yellow
}
