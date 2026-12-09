import { NextApiRequest, NextApiResponse } from "next";

import prisma from "../../../prisma/PrismaInstance";
import ConsultasComuns from "../../../util/ConsultasComuns";
import cors from "../../../util/Cors";
import { ValidateAuth } from "../../../util/functions";

export type IndicadoresType = {
  clientes_ativos?: number;
  instrumentos_ativos?: number;
  calibracoes_vencidas?: number;
  calibracoes_vencer_7?: number;
  calibracoes_vencer_15?: number;
  calibracoes_vencer_30?: number;
  instrumentos_fora_setor?: number;
  instrumentos_retorno_atrasado?: number;
};

export default async function Indicadores(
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

    if (req.method === "GET") {
      let sqlResult: any[];
      const json: IndicadoresType = {};
      const toNumber = (val: any) => Number(val ?? 0);

      // Quantidade de Clientes Ativos
      sqlResult = await prisma.$queryRawUnsafe(
        `select count(1) qtde from pessoas where ativo = 1 and ${
          pessoaId ? `id = '${pessoaId}'` : "1=1"
        }`
      );
      json.clientes_ativos = toNumber(sqlResult[0].qtde);

      // Quantidade de Instrumentos Ativos
      sqlResult = await prisma.$queryRawUnsafe(
        `select count(1) qtde from instrumentos where ativo = 1 and ${
          pessoaId ? `pessoa_id = '${pessoaId}'` : "1=1"
        }`
      );
      json.instrumentos_ativos = toNumber(sqlResult[0].qtde);

      // Quantidade de Calibrações Vencidas
      sqlResult =
        await prisma.$queryRawUnsafe(`select count(1) qtde from (${ConsultasComuns.vencimentosCalibracoes()}) as v
        where v.ativo = 1 and v.dias_vencer < 0 and ${
          pessoaId ? `v.pessoa_id = '${pessoaId}'` : "1=1"
        }`);
      json.calibracoes_vencidas = toNumber(sqlResult[0].qtde);

      // Quantidade de Calibrações a Vencer em 7 dias
      sqlResult =
        await prisma.$queryRawUnsafe(`select count(1) qtde from (${ConsultasComuns.vencimentosCalibracoes()}) as v
        where v.ativo = 1 and v.dias_vencer between 0 and 7 and ${
          pessoaId ? `v.pessoa_id = '${pessoaId}'` : "1=1"
        }`);
      json.calibracoes_vencer_7 = toNumber(sqlResult[0].qtde);

      // Quantidade de Calibrações a Vencer em 15 dias
      sqlResult =
        await prisma.$queryRawUnsafe(`select count(1) qtde from (${ConsultasComuns.vencimentosCalibracoes()}) as v
        where v.ativo = 1 and v.dias_vencer between 0 and 15 and ${
          pessoaId ? `v.pessoa_id = '${pessoaId}'` : "1=1"
        }`);
      json.calibracoes_vencer_15 = toNumber(sqlResult[0].qtde);

      // Quantidade de Calibrações a Vencer em 30 dias
      sqlResult =
        await prisma.$queryRawUnsafe(`select count(1) qtde from (${ConsultasComuns.vencimentosCalibracoes()}) as v
        where v.ativo = 1 and v.dias_vencer between 0 and 30 and ${
          pessoaId ? `v.pessoa_id = '${pessoaId}'` : "1=1"
        }`);
      json.calibracoes_vencer_30 = toNumber(sqlResult[0].qtde);

      // Quantidade de Instrumentos Fora do Setor de Origem
      sqlResult = await prisma.$queryRawUnsafe(
        `select count(1) qtde from instrumentos where ativo = 1
          and setor_origem_id is not null
          and setor_atual_id <> setor_origem_id
          and ${pessoaId ? `pessoa_id = '${pessoaId}'` : "1=1"}`
      );
      json.instrumentos_fora_setor = toNumber(sqlResult[0].qtde);

      // Quantidade de Instrumentos com Retorno em Atraso
      sqlResult = await prisma.$queryRawUnsafe(
        `select count(1) qtde from instrumentos where ativo = 1
          and retorno_previsto is not null and retorno_previsto < curdate()
          and ${pessoaId ? `pessoa_id = '${pessoaId}'` : "1=1"}`
      );
      json.instrumentos_retorno_atrasado = toNumber(sqlResult[0].qtde);

      res.status(200).json(json);
      return;
    } else {
      res.status(405).json({ error: "Método não suportado!" });
      return;
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
