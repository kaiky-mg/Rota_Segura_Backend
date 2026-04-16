// src/lib/prisma.js
import { PrismaClient } from '@prisma/client';

// Isso garante que usaremos apenas UMA instância do Prisma no projeto todo
const prisma = new PrismaClient();

export { prisma };