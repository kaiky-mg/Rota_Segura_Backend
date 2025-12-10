# Imagem base do Node.js
FROM node:20-alpine AS base
WORKDIR /app
EXPOSE 80

# Instala dependências
COPY package*.json ./
RUN npm install

# Copia o restante do código
COPY . .

# Define a variável de ambiente para a porta
ENV PORT=80

# Inicia o servidor
CMD ["npm", "start"]
