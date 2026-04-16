# RotaSegura - Backend

Backend do projeto RotaSegura, focado em monitoramento de obstáculos, pontos de apoio e condições de viagem na BR-319. Este repositório serve como base para evolução do sistema, integração com apps e painéis de monitoramento.

## Features Principais

- API REST para cadastro e consulta de obstáculos na rodovia (acidentes, atoleiros, interdições, etc)
- Cadastro e consulta de pontos de apoio (cidades, alimentação, balsas, pousos seguros, abastecimento)
- Sistema de confirmação e remoção de obstáculos (curadoria)
- WebSocket para alertas em tempo real e monitoramento de usuários conectados
- Integração com API de clima para alertas meteorológicos automáticos
- Rotas para dicas de segurança
- Estrutura pronta para autenticação de motoristas (via AzureId)
- Banco de dados PostgreSQL gerenciado via Prisma ORM

## Entidades do Banco (Prisma)

### Motorista
- id, azureId, nome, email, fotoUrl, cnh, status (ATIVO/INATIVO), matricula
- Relação com obstáculos, viagens e confirmações

### Rota
- id, nome, origem, destino, ativa, pontos de apoio, obstáculos, viagens

### PontoDeApoio
- id, nome, latitude, longitude, tipo (REFERENCIA, CIDADE, ALIMENTACAO, BALSA, POUSO_SEGURO, ABASTECIMENTO), urlMapa, ativo

### Obstaculo
- id, tipo (ACIDENTE, ATOLEIRO, BURACO, etc), descricao, latitude, longitude, ativo, expiresAt, motoristaId, rotaId
- Confirmações de remoção (curadoria)

### Viagem
- id, motoristaId, rotaId, sentido (IDA/VOLTA), status (EM_ANDAMENTO, CONCLUIDA, CANCELADA), clima, documentos_transporte

### ConfirmacaoObstaculo
- id, obstaculoId, motoristaId, createdAt

### documentos_transporte
- id, numero, status (EM_ROTA, ENTREGUE, OCORRENCIA), viagemId

## Como rodar localmente

1. Instale as dependências:
	```bash
	npm install
	```
2. Configure o arquivo `.env` com as variáveis:
	- `DATABASE_URL` (PostgreSQL)
	- `WEATHER_API_KEY` (OpenWeatherMap)
3. Rode as migrations e o seed:
	```bash
	npx prisma migrate deploy
	npm run seed
	```
4. Inicie o servidor:
	```bash
	npm run dev
	```

## Principais Rotas

- `GET /api/obstaculos` — Lista obstáculos ativos
- `POST /api/obstaculos` — Cria novo obstáculo
- `PATCH /api/obstaculos/:id/confirmar` — Confirma remoção de obstáculo
- `GET /api/pontos-de-apoio` — Lista pontos de apoio
- `GET /api/dicas-seguranca` — Dicas de segurança para motoristas

## WebSocket

- Alerta em tempo real de novos obstáculos: evento `alerta_na_pista`
- Atualização de clima: evento `atualizacao_clima`
- Contagem de usuários conectados: evento `contagem_usuarios`

## Contribuindo

1. Faça um fork do projeto
2. Crie uma branch: `git checkout -b feature/nome-da-feature`
3. Commit suas alterações: `git commit -m 'feat: minha contribuição'`
4. Push para seu fork: `git push origin feature/nome-da-feature`
5. Abra um Pull Request

---
Este README é referência para evolução do backend do RotaSegura. Mantenha atualizado conforme novas features forem implementadas.