import axios from 'axios';

const LAT_MONITORAMENTO = -4.5;
const LNG_MONITORAMENTO = -61.0;

function analisarClima(data) {
  if (!data.weather || !data.weather[0] || !data.main) {
    return null;
  }

  const weatherId = data.weather[0].id;
  const temp = Math.round(data.main.temp);

  let condition = 'sun';
  let isCritical = false;
  let mensagem = '';

  if (weatherId < 300) {
    condition = 'storm';
    isCritical = true;
    mensagem = 'Tempestade severa na BR-319!';
  } else if (weatherId < 600) {
    condition = 'rain';
    isCritical = true;
    mensagem = 'Chuva forte: risco de atoleiro.';
  } else if (weatherId < 800) {
    condition = 'fog';
    isCritical = true;
    mensagem = 'Neblina intensa: baixa visibilidade.';
  } else {
    condition = weatherId === 800 ? 'sun' : 'cloud';
  }

  return {
    temp,
    condition,
    isCritical,
    location: data.name,
    mensagem,
  };
}

export function setupSocketServer(io, { prisma, logger, weatherApiKey }) {
  const activeUsers = new Map();

  const monitorarClimaGlobal = async () => {
    if (!weatherApiKey) {
      return;
    }

    try {
      const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${LAT_MONITORAMENTO}&lon=${LNG_MONITORAMENTO}&units=metric&lang=pt_br&appid=${weatherApiKey}`;
      const response = await axios.get(weatherUrl);
      const dadosClima = analisarClima(response.data);

      if (dadosClima) {
        io.emit('atualizacao_clima', dadosClima);
      }
    } catch (error) {
      logger.error({ err: error }, 'Erro ao buscar clima global');
    }
  };

  io.on('connection', (socket) => {
    const userToken = socket.handshake.query.userToken;

    if (typeof userToken !== 'string' || userToken.trim().length === 0) {
      logger.warn({ socketId: socket.id }, 'Conexao socket sem userToken');
      socket.disconnect(true);
      return;
    }

    activeUsers.set(userToken, socket.id);
    logger.info({ userToken }, 'Usuario conectado via socket');
    io.emit('contagem_usuarios', { count: activeUsers.size });
    monitorarClimaGlobal();

    socket.on('atualizar_posicao', (dados = {}) => {
      socket.broadcast.emit('nova_posicao_veiculo', {
        socketId: socket.id,
        ...dados,
      });
    });

    socket.on('reportar_perigo', async (dados = {}) => {
      try {
        const latitude = Number.parseFloat(dados.latitude);
        const longitude = Number.parseFloat(dados.longitude);

        if (!dados.tipo || Number.isNaN(latitude) || Number.isNaN(longitude) || !dados.motoristaId) {
          logger.warn({ dados }, 'Payload invalido no evento reportar_perigo');
          return;
        }

        const novo = await prisma.obstaculo.create({
          data: {
            tipo: dados.tipo,
            descricao: dados.descricao || '',
            latitude,
            longitude,
            motoristaId: dados.motoristaId,
            expiresAt: new Date(Date.now() + 4 * 60 * 60 * 1000),
            ativo: true,
          },
        });

        io.emit('alerta_na_pista', {
          id: novo.id,
          tipo: novo.tipo,
          descricao: novo.descricao,
          latitude: novo.latitude,
          longitude: novo.longitude,
          horario: novo.createdAt,
        });
      } catch (error) {
        logger.error({ err: error, dados }, 'Erro no reporte de perigo via socket');
      }
    });

    socket.on('disconnect', () => {
      activeUsers.delete(userToken);
      io.emit('contagem_usuarios', { count: activeUsers.size });
      logger.info({ userToken }, 'Usuario desconectado do socket');
    });
  });

  const intervalId = setInterval(monitorarClimaGlobal, 1000 * 60 * 10);

  return {
    stop: () => clearInterval(intervalId),
  };
}
