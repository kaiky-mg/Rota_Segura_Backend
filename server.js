// Importa as bibliotecas necessárias
import express from 'express';
import cors from 'cors';
import fs from 'fs/promises'; 
import { readFileSync } from 'fs'; 
import path from 'path';
import { fileURLToPath } from 'url';
import axios from 'axios'; // [NOVO] Importação do Axios

// --- NOVOS IMPORTS PARA WEBSOCKET E HTTPS ---
import { createServer } from 'https'; 
import { Server } from 'socket.io'; 
// ------------------------------------

// --- Configuração para ler arquivos (ES Modules) ---
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// -------------------------------------

// Inicializa o aplicativo Express
const app = express();
const PORT = 3001;

// --- CONFIGURAÇÃO CLIMA ---
const WEATHER_API_KEY = '7fc77f9d734b41fd777d1fa76681d15c'; // <--- COLOQUE SUA CHAVE AQUI
const LAT_MONITORAMENTO = -4.5; // Coordenada aproximada do "Meião" da BR-319
const LNG_MONITORAMENTO = -61.0;

// --- Middlewares ---
app.use(cors());
app.use(express.json());

// --- 1. CONFIGURAÇÃO DO SERVIDOR HTTPS ---
const httpsOptions = {
  key: readFileSync(path.join(__dirname, 'key.pem')),
  cert: readFileSync(path.join(__dirname, 'cert.pem'))
};

const httpsServer = createServer(httpsOptions, app);

const io = new Server(httpsServer, {
  cors: {
    origin: "*", 
    methods: ["GET", "POST"]
  }
});

// --- 2. ROTAS REST ---
app.get('/api/pontos-de-apoio', async (req, res) => {
  console.log('Recebida requisição para /api/pontos-de-apoio');
  try {
    const filePath = path.join(__dirname, 'pontosDeApoioAtualizados.json'); // Seu arquivo atualizado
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

function atualizarContagemGlobal() {
    const total = io.engine.clientsCount;
    io.emit('contagem_usuarios', { count: total });
    console.log(`📊 Usuários conectados agora: ${total}`);
}

// Lógica de análise do clima (Traduz códigos da API para nosso App)
const analisarClima = (data) => {
    if (!data.weather || !data.weather[0]) return null;

    const weatherId = data.weather[0].id; // ID da condição (ex: 200 = tempestade)
    const temp = Math.round(data.main.temp);
    
    let condition = 'sun';
    let isCritical = false;
    let mensagem = '';

    // Classificação baseada na OpenWeatherMap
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
    } else if (weatherId >= 800) { // 800 = Limpo, 80x = Nuvens
        condition = (weatherId === 800) ? 'sun' : 'cloud';
        isCritical = false;
    }

    return { temp, condition, isCritical, location: data.name, mensagem };
};

// Função que busca o clima e envia para todos
async function monitorarClimaGlobal() {
    if (WEATHER_API_KEY === '7fc77f9d734b41fd777d1fa76681d15c') {
        console.log("⚠️ AVISO: Chave da API de Clima não configurada.");
        return;
    }

    try {
        const url = `https://api.openweathermap.org/data/2.5/weather?lat=${LAT_MONITORAMENTO}&lon=${LNG_MONITORAMENTO}&units=metric&lang=pt_br&appid=${WEATHER_API_KEY}`;
        
        const response = await axios.get(url);
        const dadosClima = analisarClima(response.data);

        if (dadosClima) {
            console.log(`🌦️ Clima na BR-319: ${dadosClima.condition} | ${dadosClima.temp}°C`);
            // EMITIR PARA O FRONTEND VIA SOCKET
            io.emit('atualizacao_clima', dadosClima);
        }

    } catch (error) {
        console.error("Erro ao buscar clima:", error.message);
    }
}

const activeUsers = new Map(); // Mapeia userToken para socket IDs

io.on('connection', (socket) => {
  const userToken = socket.handshake.query.userToken;

  if (!userToken) {
    console.log('Conexão sem token identificador.');
    socket.disconnect();
    return;
  }

  // Adiciona ou atualiza o usuário na lista de ativos
  activeUsers.set(userToken, socket.id);
  console.log(`Usuário conectado: ${userToken}`);

  // Atualiza a contagem de usuários únicos
  socket.emit('contagem_usuarios', { count: activeUsers.size }); // envia só para o novo socket
  io.emit('contagem_usuarios', { count: activeUsers.size }); // envia para todos

  // Envia o clima imediatamente ao conectar (para não esperar o intervalo)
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
    // Remove o usuário da lista de ativos
    activeUsers.delete(userToken);
    console.log(`Usuário desconectado: ${userToken}`);

    // Atualiza a contagem de usuários únicos
    io.emit('contagem_usuarios', { count: activeUsers.size });
  });
});

// Loop de Monitoramento: Verifica o clima a cada 10 minutos
setInterval(monitorarClimaGlobal, 1000 * 60 * 10);

// --- Inicialização ---
httpsServer.listen(PORT, () => {
  console.log(`🔒 Servidor Seguro rodando em https://localhost:${PORT}`);
});