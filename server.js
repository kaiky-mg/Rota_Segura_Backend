// 1. Carrega as variáveis de ambiente
import 'dotenv/config';

import express from 'express';
import cors from 'cors';
import fs from 'fs/promises'; 
import path from 'path';
import { fileURLToPath } from 'url';
import axios from 'axios';

// 2. Instância Única do Prisma (Evita o erro de inicialização)
import { PrismaClient } from '@prisma/client';
import pg from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';

// Cria a conexão com o banco usando o adaptador oficial
const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

// 3. Controller de Obstáculos (Agora ele gerencia TUDO)
import { ObstaculoController } from './controller/ObstaculoController.js';

// 4. Imports para Servidor HTTP e WebSocket
import { createServer } from 'http'; 
import { Server } from 'socket.io'; 

// --- Configuração de caminhos (ES Modules) ---
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Inicializa o Express e a Porta
const app = express();
const PORT = process.env.PORT || 8080;

// --- CONFIGURAÇÃO CLIMA (Via .env) ---
const WEATHER_API_KEY = process.env.WEATHER_API_KEY;
const LAT_MONITORAMENTO = -4.5; // "Meião" da BR-319
const LNG_MONITORAMENTO = -61.0;

// --- Middlewares ---
app.use(cors());
app.use(express.json());

// --- 5. CONFIGURAÇÃO DO SERVIDOR HTTP ---
const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: "*", 
    methods: ["GET", "POST", "PATCH"] // Adicionado PATCH para a confirmação
  }
});

// --- 6. ROTAS REST ---

app.get('/api/pontos-de-apoio', async (req, res) => {
  try {
    const filePath = path.join(__dirname, 'pontosDeApoioAtualizados.json'); 
    const data = await fs.readFile(filePath, 'utf-8');
    const jsonData = JSON.parse(data);
    res.json(jsonData);
  } catch (error) {
    console.error('Erro ao ler arquivo de pontos de apoio:', error);
    res.status(500).json({ message: 'Erro interno no servidor.' });
  }
});

app.get('/api/dicas-seguranca', (req, res) => {
  const dicas = [
    { id: 1, dica: 'Verifique os pneus e estepe antes de iniciar o trecho de terra.' },
    { id: 2, dica: 'Leve água potável e alimentos não perecíveis para pelo menos 2 dias.' },
    { id: 3, dica: 'Evite viajar durante a noite no "trecho do meio".' },
    { id: 4, dica: 'Em época de chuva, informe-se sobre as condições das pontes.' },
    { id: 5, dica: 'Mantenha o tanque cheio. Postos são escassos.' }
  ];
  res.json(dicas);
});

// ==========================================
// ROTAS DE OBSTÁCULOS (Apontando para o Controller)
// ==========================================

// GET: Carrega os obstáculos ativos no mapa
app.get('/api/obstaculos', (req, res) => ObstaculoController.listar(req, res, prisma));

// POST: Cria um novo obstáculo (App/Motorista reporta)
app.post('/api/obstaculos', (req, res) => ObstaculoController.criar(req, res, io, prisma));

// PATCH: Confirma que o perigo foi removido (Curadoria)
app.patch('/api/obstaculos/:id/confirmar', (req, res) => ObstaculoController.confirmar(req, res, io, prisma));


// --- 7. LÓGICA DO WEBSOCKET & CLIMA ---

const activeUsers = new Map();

const analisarClima = (data) => {
    if (!data.weather || !data.weather[0]) return null;
    const weatherId = data.weather[0].id;
    const temp = Math.round(data.main.temp);
    
    let condition = 'sun';
    let isCritical = false;
    let mensagem = '';

    if (weatherId < 300) {
        condition = 'storm'; isCritical = true; mensagem = '⛈️ Tempestade Severa na BR-319!';
    } else if (weatherId < 600) {
        condition = 'rain'; isCritical = true; mensagem = '🌧️ Chuva forte: Risco de atoleiro.';
    } else if (weatherId < 800) {
        condition = 'fog'; isCritical = true; mensagem = '🌫️ Neblina intensa: Baixa visibilidade.';
    } else {
        condition = (weatherId === 800) ? 'sun' : 'cloud';
    }

    return { temp, condition, isCritical, location: data.name, mensagem };
};

async function monitorarClimaGlobal() {
    if (!WEATHER_API_KEY) return;
    try {
        const url = `https://api.openweathermap.org/data/2.5/weather?lat=${LAT_MONITORAMENTO}&lon=${LNG_MONITORAMENTO}&units=metric&lang=pt_br&appid=${WEATHER_API_KEY}`;
        const response = await axios.get(url);
        const dadosClima = analisarClima(response.data);
        if (dadosClima) io.emit('atualizacao_clima', dadosClima);
    } catch (error) {
        console.error("Erro ao buscar clima:", error.message);
    }
}

io.on('connection', (socket) => {
  const userToken = socket.handshake.query.userToken;
  if (!userToken) {
    socket.disconnect();
    return;
  }

  activeUsers.set(userToken, socket.id);
  console.log(`Usuário conectado: ${userToken}`);
  io.emit('contagem_usuarios', { count: activeUsers.size });
  monitorarClimaGlobal();

  socket.on('atualizar_posicao', (dados) => {
    socket.broadcast.emit('nova_posicao_veiculo', { socketId: socket.id, ...dados });
  });

  // Reporte via Socket salvando no banco
  socket.on('reportar_perigo', async (dados) => {
    try {
      const novo = await prisma.obstaculo.create({
        data: {
          tipo: dados.tipo,
          descricao: dados.descricao || '',
          latitude: parseFloat(dados.latitude),
          longitude: parseFloat(dados.longitude),
          motoristaId: dados.motoristaId,
          expiresAt: new Date(Date.now() + 4 * 60 * 60 * 1000), // +4h
          ativo: true
        }
      });
      io.emit('alerta_na_pista', { id: novo.id, horario: novo.createdAt, ...dados });
    } catch (error) {
      console.error("Erro no reporte via socket:", error);
    }
  });

  socket.on('disconnect', () => {
    activeUsers.delete(userToken);
    io.emit('contagem_usuarios', { count: activeUsers.size });
  });
});

setInterval(monitorarClimaGlobal, 1000 * 60 * 10);

// --- 8. INICIALIZAÇÃO ---
httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Servidor Rota Segura rodando na porta ${PORT}`);
});