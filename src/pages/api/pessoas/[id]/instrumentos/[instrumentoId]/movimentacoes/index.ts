import { NextApiRequest, NextApiResponse } from "next";

import prisma from "../../../../../../../prisma/PrismaInstance";
import cors from "../../../../../../../util/Cors";
import { ValidateAuth } from "../../../../../../../util/functions";

// Histórico de movimentações entre setores de um instrumento, e o registro
// de uma nova movimentação (mover para outro setor, ou devolver ao setor
// de origem). Cada chamada de POST gera uma linha nova no histórico; nada
// aqui edita ou apaga uma movimentação já registrada.
export default async function Movimentacoes(
  req: NextApiRequest,
  res: NextApiResponse
) {
  try {
    await cors(req, res);

    const usuarioId = ValidateAuth(req, "user");
    const pessoaIdAuth = ValidateAuth(req, "person");
    const pessoaId = req.query.id.toString();
    const instrumentoId = req.query.instrumentoId.toString();

    if (!usuarioId && pessoaIdAuth !== pessoaId) {
      res.status(401).json({ error: "Acesso não autorizado!" });
      return;
    }

    switch (req.method) {
      case "GET":
        const historico = await listarMovimentacoes(instrumentoId, pessoaId);
        res.status(200).json(historico);
        return;

      case "POST":
        // Registrar: por ora, só um funcionário da Mensure (login de
        // usuário) pode mover um instrumento entre setores — é um
        // controle interno. Veja a observação sobre isso na
        // especificação, caso a regra deva mudar.
        if (!usuarioId) {
          res.status(401).json({ error: "Acesso não autorizado!" });
          return;
        }

        const movimentacao = await registrarMovimentacao(
          instrumentoId,
          pessoaId,
          usuarioId,
          req.body
        );
        res.status(201).json(movimentacao);
        return;

      default:
        res.status(405).json({ error: "Método não suportado!" });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

const listarMovimentacoes = async (
  instrumentoId: string,
  pessoaId: string
) => {
  const instrumento = await prisma.instrumento.findFirst({
    where: { id: instrumentoId, pessoa_id: pessoaId },
    select: { id: true },
  });
  if (!instrumento) {
    throw new Error("Instrumento não encontrado!");
  }

  return prisma.movimentacaoInstrumento.findMany({
    where: { instrumento_id: instrumentoId },
    orderBy: { data_cadastro: "desc" },
    select: {
      id: true,
      data_cadastro: true,
      quem: true,
      local_exato: true,
      setorOrigem: { select: { descricao: true } },
      setorDestino: { select: { descricao: true } },
      usuario: { select: { nome: true } },
    },
  });
};

type RegistrarMovimentacaoBody = {
  setor_destino_id: string;
  quem: string;
  local_exato?: string;
  retorno_previsto?: string; // yyyy-mm-dd
};

const registrarMovimentacao = async (
  instrumentoId: string,
  pessoaId: string,
  usuarioId: string,
  body: RegistrarMovimentacaoBody
) => {
  const { setor_destino_id, quem, local_exato, retorno_previsto } = body;

  if (!setor_destino_id) {
    throw new Error("Selecione o setor de destino!");
  }
  if (!quem?.trim()) {
    throw new Error("Informe quem pegou ou devolveu o instrumento!");
  }

  const instrumento = await prisma.instrumento.findFirst({
    where: { id: instrumentoId, pessoa_id: pessoaId },
  });
  if (!instrumento) {
    throw new Error("Instrumento não encontrado!");
  }

  const setorDestino = await prisma.setorInstrumento.findFirst({
    where: { id: setor_destino_id, ativo: true },
  });
  if (!setorDestino) {
    throw new Error("Setor de destino inválido!");
  }

  // Setor de onde o instrumento está saindo agora. Se ainda não tinha
  // setor atual definido (primeiro uso do módulo para este instrumento),
  // este próprio movimento também fixa o setor de origem.
  const setorOrigemAtual = instrumento.setor_atual_id || instrumento.setor_origem_id;
  const primeiraMovimentacao = !instrumento.setor_origem_id;
  const voltandoParaOrigem =
    !primeiraMovimentacao && setor_destino_id === instrumento.setor_origem_id;

  if (
    !primeiraMovimentacao &&
    !voltandoParaOrigem &&
    setor_destino_id === instrumento.setor_atual_id &&
    !local_exato?.trim()
  ) {
    throw new Error(
      "O instrumento já está nesse setor. Informe o novo local exato, se for só uma troca de local."
    );
  }

  let retornoPrevistoDate: Date | null = null;
  if (!voltandoParaOrigem && retorno_previsto) {
    retornoPrevistoDate = new Date(retorno_previsto + "T00:00:00");
    const hoje = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00");
    if (retornoPrevistoDate < hoje) {
      throw new Error("A previsão de retorno não pode estar no passado!");
    }
  }

  const [movimentacao] = await prisma.$transaction([
    prisma.movimentacaoInstrumento.create({
      data: {
        instrumento_id: instrumentoId,
        setor_origem_id: setorOrigemAtual || null,
        setor_destino_id,
        quem: quem.trim(),
        local_exato: local_exato?.trim() || null,
        usuario_id: usuarioId,
      },
    }),
    prisma.instrumento.update({
      where: { id: instrumentoId },
      data: {
        setor_origem_id: instrumento.setor_origem_id || setor_destino_id,
        setor_atual_id: setor_destino_id,
        com_quem: voltandoParaOrigem ? null : quem.trim(),
        local_exato: local_exato?.trim() || null,
        movimentado_em: new Date(),
        retorno_previsto: voltandoParaOrigem ? null : retornoPrevistoDate,
      },
    }),
  ]);

  return movimentacao;
};
