import { NextApiRequest, NextApiResponse } from "next";

import prisma from "../../../../../prisma/PrismaInstance";
import cors from "../../../../../util/Cors";
import { ValidateAuth } from "../../../../../util/functions";

// Lista os instrumentos ativos de uma pessoa (empresa) com sua localização
// atual, para o quadro (Kanban) e a lista do módulo de Localização de
// Instrumentos. Somente leitura: a movimentação é feita em
// /instrumentos/[instrumentoId]/movimentacoes.
export default async function Localizacao(
  req: NextApiRequest,
  res: NextApiResponse
) {
  try {
    await cors(req, res);

    const usuarioId = ValidateAuth(req, "user");
    const pessoaIdAuth = ValidateAuth(req, "person");
    const pessoaId = req.query.id.toString();

    if (!usuarioId && pessoaIdAuth !== pessoaId) {
      res.status(401).json({ error: "Acesso não autorizado!" });
      return;
    }

    if (req.method !== "GET") {
      res.status(405).json({ error: "Método não suportado!" });
      return;
    }

    const instrumentos = await prisma.instrumento.findMany({
      where: { pessoa_id: pessoaId, ativo: true },
      orderBy: { tag: "asc" },
      select: {
        id: true,
        tag: true,
        descricao: true,
        setor_origem_id: true,
        setorOrigem: { select: { id: true, descricao: true } },
        setor_atual_id: true,
        setorAtual: { select: { id: true, descricao: true } },
        com_quem: true,
        local_exato: true,
        movimentado_em: true,
        retorno_previsto: true,
      },
    });

    res.status(200).json(instrumentos);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
