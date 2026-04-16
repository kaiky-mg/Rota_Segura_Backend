import { HttpError } from '../utils/HttpError.js';

export function createObstaculoController({ prisma, getIO }) {
  const getSocket = () => (typeof getIO === 'function' ? getIO() : undefined);

  return {
    async criar(req, res, next) {
      try {
        const { tipo, descricao, latitude, longitude, motoristaId, rotaId } = req.body;

        if (!tipo || latitude === undefined || longitude === undefined || !motoristaId) {
          throw new HttpError(400, 'Campos obrigatorios ausentes.');
        }

        const latitudeNumber = Number.parseFloat(latitude);
        const longitudeNumber = Number.parseFloat(longitude);

        if (Number.isNaN(latitudeNumber) || Number.isNaN(longitudeNumber)) {
          throw new HttpError(400, 'Latitude e longitude precisam ser numeros validos.');
        }

        const expiresAt = new Date(Date.now() + 4 * 60 * 60 * 1000);

        const novo = await prisma.obstaculo.create({
          data: {
            tipo,
            descricao: descricao || '',
            latitude: latitudeNumber,
            longitude: longitudeNumber,
            motoristaId,
            rotaId: rotaId || null,
            expiresAt,
            ativo: true,
          },
        });

        const io = getSocket();
        io?.emit('alerta_na_pista', {
          id: novo.id,
          tipo: novo.tipo,
          descricao: novo.descricao,
          latitude: novo.latitude,
          longitude: novo.longitude,
          horario: novo.createdAt,
        });

        return res.status(201).json(novo);
      } catch (error) {
        return next(error);
      }
    },

    async listar(_req, res, next) {
      try {
        const obstaculos = await prisma.obstaculo.findMany({
          where: {
            ativo: true,
          },
          orderBy: {
            createdAt: 'desc',
          },
        });

        return res.status(200).json(obstaculos);
      } catch (error) {
        return next(error);
      }
    },

    async confirmar(req, res, next) {
      try {
        const { id } = req.params;

        const obstaculoAtualizado = await prisma.obstaculo.update({
          where: { id: String(id) },
          data: { ativo: false },
        });

        const io = getSocket();
        io?.emit('remover_obstaculo', { id: obstaculoAtualizado.id });

        return res.status(200).json({
          message: 'Pista liberada com sucesso!',
          obstaculo: obstaculoAtualizado,
        });
      } catch (error) {
        if (error?.code === 'P2025') {
          return next(new HttpError(404, 'Obstaculo nao encontrado.'));
        }

        return next(error);
      }
    },
  };
}