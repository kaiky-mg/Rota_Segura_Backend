# Stage 1: Build dependencies
FROM node:20-alpine AS dependencies
WORKDIR /app

# Copia apenas arquivos de dependências primeiro (cache layer)
COPY package*.json ./
RUN npm install --production && \
    npm cache clean --force

# Stage 2: Imagem final otimizada
FROM node:20-alpine AS production
WORKDIR /app

# Cria usuário não-root para segurança
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Copia dependências do stage anterior
COPY --from=dependencies --chown=nodejs:nodejs /app/node_modules ./node_modules

# Copia código da aplicação
COPY --chown=nodejs:nodejs . .

# Azure App Service define PORT dinamicamente (geralmente 8080 ou 80)
# Mantenha flexível para aceitar a porta do Azure
ENV NODE_ENV=production \
    PORT=8080

# Expõe a porta padrão (Azure pode sobrescrever)
EXPOSE 8080

# Troca para usuário não-root
USER nodejs

# Health check para Azure
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
    CMD node -e "require('http').get('http://localhost:' + (process.env.PORT || 8080) + '/api/pontos-de-apoio', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Inicia o servidor
CMD ["node", "server.js"]
