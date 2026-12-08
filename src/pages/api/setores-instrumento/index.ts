import { SetorInstrumento } from ".prisma/client";
import { NextApiRequest, NextApiResponse } from "next";

import prisma from "../../../prisma/PrismaInstance";
import cors from "../../../util/Cors";
import { ValidateAuth } from "../../../util/functions";

// Catálogo de setores internos usado no módulo de Localização de Instrumentos.
// Segue o mesmo padrão de /api/pessoas/categorias.
export default async function SetoresInstrumento(
  req: NextApiRequest,
  res: NextApiResponse
) {
  try {
    await cors(req, res);

    const usuarioId = ValidateAuth(req, "user");
    const pessoaId = ValidateAuth(req, "person");

    if (!usuarioId && !pessoaId) {
      res.status(401).json({ error: "Acesso não autorizado!" });
      return;
    }

    switch (req.method) {
      case "POST":
        if (!usuarioId) {
          res.status(401).json({ error: "Acesso não autorizado!" });
          return;
        }

        const setorSalvar: SetorInstrumento = req.body;
        const retPost = await salvarSetor(setorSalvar);

        res.status(201).json(retPost.setor);
        return;

      case "GET":
        const json = await listarSetores();
        res.status(200).json(json);
        return;

      default:
        res.status(405).json({ error: "Método não suportado!" });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

const listarSetores = async () => {
  const setores = await prisma.setorInstrumento.findMany({
    where: { ativo: true },
    orderBy: { descricao: "asc" },
  });
  return setores;
};

export const salvarSetor = async (setor: SetorInstrumento) => {
  if (!setor?.descricao?.trim()) {
    throw new Error("A descrição do setor é obrigatória!");
  }

  let json;
  if (!setor.id) {
    json = await prisma.setorInstrumento.create({
      data: { descricao: setor.descricao.trim() },
    });
  } else {
    json = await prisma.setorInstrumento.update({
      data: { descricao: setor.descricao.trim() },
      where: { id: setor.id },
    });
  }

  return { setor: json };
};
