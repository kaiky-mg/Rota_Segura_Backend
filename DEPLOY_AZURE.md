# Deploy para Azure - Rota Segura Backend

## Opções de Deploy

### Opção 1: Azure Container Registry + App Service (Recomendado)

```bash
# 1. Login no Azure
az login

# 2. Criar Resource Group
az group create --name rg-rotasegura --location brazilsouth

# 3. Criar Azure Container Registry
az acr create --resource-group rg-rotasegura --name rotaseguraacr --sku Basic --admin-enabled true

# 4. Login no ACR
az acr login --name rotaseguraacr

# 5. Build e Push da imagem
az acr build --registry rotaseguraacr --image rotasegura:latest .

# 6. Criar App Service Plan
az appservice plan create --name plan-rotasegura --resource-group rg-rotasegura --is-linux --sku B1

# 7. Criar Web App com container
az webapp create --resource-group rg-rotasegura --plan plan-rotasegura --name rotasegura-api --deployment-container-image-name rotaseguraacr.azurecr.io/rotasegura:latest

# 8. Configurar variáveis de ambiente
az webapp config appsettings set --resource-group rg-rotasegura --name rotasegura-api --settings WEATHER_API_KEY="sua_chave_aqui" NODE_ENV="production"

# 9. Habilitar WebSockets
az webapp config set --resource-group rg-rotasegura --name rotasegura-api --web-sockets-enabled true

# 10. Configurar logging
az webapp log config --resource-group rg-rotasegura --name rotasegura-api --docker-container-logging filesystem
```

### Opção 2: Deploy Direto via Docker

```bash
# Build local
docker build -t rotasegura:latest .

# Tag para Azure
docker tag rotasegura:latest rotaseguraacr.azurecr.io/rotasegura:latest

# Push para ACR
docker push rotaseguraacr.azurecr.io/rotasegura:latest

# Restart do Web App
az webapp restart --resource-group rg-rotasegura --name rotasegura-api
```

### Opção 3: GitHub Actions (CI/CD)

Crie `.github/workflows/azure-deploy.yml`:

```yaml
name: Deploy to Azure

on:
  push:
    branches: [ main ]

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v2
    
    - name: Login Azure
      uses: azure/login@v1
      with:
        creds: ${{ secrets.AZURE_CREDENTIALS }}
    
    - name: Build and push image
      run: |
        az acr build --registry rotaseguraacr --image rotasegura:${{ github.sha }} .
        az acr build --registry rotaseguraacr --image rotasegura:latest .
    
    - name: Deploy to App Service
      run: |
        az webapp config container set --name rotasegura-api --resource-group rg-rotasegura --docker-custom-image-name rotaseguraacr.azurecr.io/rotasegura:latest
```

## Melhorias Aplicadas no Dockerfile

✅ **Multi-stage build** - Reduz tamanho da imagem  
✅ **Usuário não-root** - Segurança aumentada  
✅ **Porta dinâmica** - Compatível com Azure (8080)  
✅ **Health check** - Monitoramento automático  
✅ **HTTP em vez de HTTPS** - Azure gerencia SSL  
✅ **npm ci** - Builds reproduzíveis  
✅ **Cache otimizado** - Builds mais rápidos  

## Configurações Importantes no Azure

- **WebSockets**: Habilitado para Socket.IO
- **Always On**: Recomendado para manter conexões ativas
- **CORS**: Configurar domínios permitidos
- **Variáveis de Ambiente**: WEATHER_API_KEY via App Settings

## Verificação de Saúde

Endpoint: `GET /api/pontos-de-apoio`  
Status esperado: `200 OK`

## URLs após Deploy

- App: `https://rotasegura-api.azurewebsites.net`
- WebSocket: `wss://rotasegura-api.azurewebsites.net`
- API: `https://rotasegura-api.azurewebsites.net/api/pontos-de-apoio`
