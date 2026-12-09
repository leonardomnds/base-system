import { NextApiRequest, NextApiResponse } from "next";

import prisma from "../../../prisma/PrismaInstance";
import { salvarSetor } from ".";
import { SetorInstrumento } from ".prisma/client";
import cors from "../../../util/Cors";
import { ValidateAuth } from "../../../util/functions";

export default async function SetorInstrumentoId(
  req: NextApiRequest,
  res: NextApiResponse
) {
  try {
    await cors(req, res);

    const usuarioId = ValidateAuth(req, "user");
    if (!usuarioId) {
      res.status(401).json({ error: "Acesso não autorizado!" });
      return;
    }

    const id = req.query.id.toString();

    switch (req.method) {
      case "PUT":
        const setorSalvar: SetorInstrumento = req.body;
        setorSalvar.id = id;

        const retPost = await salvarSetor(setorSalvar);

        res.status(200).json(retPost.setor);
        return;

      case "DELETE":
        // Não apaga o setor fisicamente: um setor usado em alguma
        // movimentação precisa continuar existindo para não quebrar o
        // histórico. Em vez disso, é apenas inativado (deixa de aparecer
        // no quadro e na lista para novas movimentações).
        const json = await inativarSetor(id);
        res.status(202).json(json);
        return;

      default:
        res.status(405).json({ error: "Método não suportado!" });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

const inativarSetor = async (id: string) => {
  const atualizado = await prisma.setorInstrumento.update({
    where: { id },
    data: { ativo: false },
  });
  return Boolean(atualizado);
};
