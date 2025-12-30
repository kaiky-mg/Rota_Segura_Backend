// Carrega as variáveis de ambiente logo no início
import 'dotenv/config';

import express from 'express';
import cors from 'cors';
import fs from 'fs/promises'; 
import path from 'path';
import { fileURLToPath } from 'url';
import axios from 'axios';

// Imports para Servidor HTTP e WebSocket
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

// --- 1. CONFIGURAÇÃO DO SERVIDOR HTTP ---
// Removido o HTTPS para evitar conflitos no domínio QSA


const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: "*", 
    methods: ["GET", "POST"]
  }
});

// --- 2. ROTAS REST ---
app.get('/api/pontos-de-apoio', async (req, res) => {
  console.log('Recebida requisição para /api/pontos-de-apoio');
  try {
    const filePath = path.join(__dirname, 'pontosDeApoioAtualizados.json'); 
    const data = await fs.readFile(filePath, 'utf-8');
    const jsonData = JSON.parse(data);
    res.json(jsonData);
  } catch (error) {
    console.error('Erro ao ler o arquivo pontosDeApoioAtualizados.json:', error);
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

// --- 3. LÓGICA DO WEBSOCKET & CLIMA ---

const activeUsers = new Map();

// Traduz códigos da API para o App
const analisarClima = (data) => {
    if (!data.weather || !data.weather[0]) return null;

    const weatherId = data.weather[0].id;
    const temp = Math.round(data.main.temp);
    
    let condition = 'sun';
    let isCritical = false;
    let mensagem = '';

    if (weatherId >= 200 && weatherId < 300) {
        condition = 'storm';
        isCritical = true;
        mensagem = '⛈️ Tempestade Severa na BR-319!';
    } else if (weatherId >= 500 && weatherId < 600) {
        condition = 'rain';
        isCritical = true; 
        mensagem = '🌧️ Chuva forte: Risco de atoleiro.';
    } else if (weatherId >= 700 && weatherId < 800) {
        condition = 'fog';
        isCritical = true;
        mensagem = '🌫️ Neblina intensa: Baixa visibilidade.';
    } else if (weatherId >= 800) {
        condition = (weatherId === 800) ? 'sun' : 'cloud';
        isCritical = false;
    }

    return { temp, condition, isCritical, location: data.name, mensagem };
};

async function monitorarClimaGlobal() {
    if (!WEATHER_API_KEY) {
        console.log("⚠️ AVISO: Chave da API de Clima não encontrada no .env");
        return;
    }

    try {
        const url = `https://api.openweathermap.org/data/2.5/weather?lat=${LAT_MONITORAMENTO}&lon=${LNG_MONITORAMENTO}&units=metric&lang=pt_br&appid=${WEATHER_API_KEY}`;
        const response = await axios.get(url);
        const dadosClima = analisarClima(response.data);

        if (dadosClima) {
            console.log(`🌦️ Clima na BR-319: ${dadosClima.condition} | ${dadosClima.temp}°C`);
            io.emit('atualizacao_clima', dadosClima);
        }
    } catch (error) {
        console.error("Erro ao buscar clima:", error.message);
    }
}

io.on('connection', (socket) => {
  const userToken = socket.handshake.query.userToken;

  if (!userToken) {
    console.log('Conexão sem token identificador.');
    socket.disconnect();
    return;
  }

  activeUsers.set(userToken, socket.id);
  console.log(`Usuário conectado: ${userToken}`);

  io.emit('contagem_usuarios', { count: activeUsers.size });

  // Envia clima imediato
  monitorarClimaGlobal();

  socket.on('atualizar_posicao', (dados) => {
    socket.broadcast.emit('nova_posicao_veiculo', {
      socketId: socket.id,
      ...dados
    });
  });

  socket.on('reportar_perigo', (dados) => {
    console.log(`⚠️ ALERTA: ${dados.tipo}`);
    io.emit('alerta_na_pista', {
      id: Date.now(), 
      horario: new Date().toISOString(),
      ...dados
    });
  });

  socket.on('disconnect', () => {
    activeUsers.delete(userToken);
    console.log(`Usuário desconectado: ${userToken}`);
    io.emit('contagem_usuarios', { count: activeUsers.size });
  });
});

// Intervalo de clima (10 min)
setInterval(monitorarClimaGlobal, 1000 * 60 * 10);


// --- 4. INICIALIZAÇÃO (IMPORTANTE PARA QSA) ---
httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Servidor HTTP rodando na porta ${PORT}`);
  console.log(`🌍 Disponível para conexões externas via 0.0.0.0`);
});
