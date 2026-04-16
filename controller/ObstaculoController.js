export const ObstaculoController = {
  
  async criar(req, res, io, prisma) { // Adicionamos o prisma como argumento aqui
    try {
      const { tipo, descricao, latitude, longitude, motoristaId, rotaId } = req.body;

      if (!tipo || !latitude || !longitude || !motoristaId) {
        return res.status(400).json({ error: "Campos obrigatórios ausentes." });
      }

      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 4);

      const novo = await prisma.obstaculo.create({
        data: {
          tipo,
          descricao: descricao || '',
          latitude: parseFloat(latitude),
          longitude: parseFloat(longitude),
          motoristaId,
          rotaId: rotaId || null,
          expiresAt,
          ativo: true
        }
      });

      if (io) {
        io.emit('alerta_na_pista', {
          id: novo.id,
          tipo: novo.tipo,
          descricao: novo.descricao,
          latitude: novo.latitude,
          longitude: novo.longitude,
          horario: novo.createdAt
        });
      }

      return res.status(201).json(novo);
    } catch (error) {
      console.error("Erro no Controller:", error);
      return res.status(500).json({ error: "Erro ao salvar no banco." });
    }
  }, // <--- FALTAVA ESSA VÍRGULA AQUI PARA SEPARAR AS FUNÇÕES

  async listar(req, res, prisma) {
    try {
      const obstaculos = await prisma.obstaculo.findMany({
        where: {
          ativo: true,
          // expiresAt: {
          //   gt: new Date() // traz apenas os que ainda não venceram
          // }
        },
        orderBy: {
          createdAt: 'desc' // Mais recentes primeiro
        }
      });
      return res.status(200).json(obstaculos);
    } catch (error) {
      console.error("Erro ao listar:", error);
      return res.status(500).json({ error: "Erro ao buscar histórico." });
    }
  }, // <--- VÍRGULA AQUI TAMBÉM

  // Função para desativar o perigo (Botão Confirmar)
  async confirmar(req, res, io, prisma) {
    try {
      const { id } = req.params;

      const obstaculoAtualizado = await prisma.obstaculo.update({
        where: { id: String(id) },
        data: { ativo: false }
      });

      if (io) {
        io.emit('remover_obstaculo', { id: obstaculoAtualizado.id });
      }

      return res.status(200).json({ message: "Pista liberada com sucesso!", obstaculo: obstaculoAtualizado });
    } catch (error) {
      console.error("Erro ao confirmar obstáculo:", error);
      return res.status(500).json({ error: "Erro ao atualizar o banco de dados." });
    }
  }
};