import React, { useState, useEffect, useMemo } from "react";
import { useToasts } from "react-toast-notifications";

import {
  Box,
  Paper,
  Grid,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Chip,
} from "@mui/material";
import { makeStyles } from "@mui/styles";
import { Theme } from "@mui/material/styles";
import SearchIcon from "@mui/icons-material/SearchRounded";
import CloseIcon from "@mui/icons-material/CloseRounded";
import AddCircleIcon from "@mui/icons-material/AddCircleOutlineRounded";

import { GetServerSideProps, NextPage } from "next";

import PageHeader from "../../../../components/Layout/PageHeader";
import TextField, {
  getEndItemIconButton,
} from "../../../../components/FormControl/TextField";
import Select, { getSelectItem } from "../../../../components/FormControl/Select";
import DatePicker from "../../../../components/FormControl/DatePicker";
import ConsultaPessoas from "../../../../components/CustomDialog/ConsultaPessoas";

import api from "../../../../util/Api";
import {
  FormatUtcDate,
  FormatarCpfCnpj,
  GetDataFromJwtToken,
} from "../../../../util/functions";

const useStyles = makeStyles((theme: Theme) => ({
  paper: {
    padding: 20,
    marginBottom: 25,
  },
  quadro: {
    display: "flex",
    gap: 16,
    overflowX: "auto",
    alignItems: "flex-start",
    paddingBottom: 8,
  },
  coluna: {
    flex: "0 0 260px",
    background: theme.palette.grey[100],
    borderRadius: 6,
    padding: 10,
    minHeight: 160,
  },
  colunaTitulo: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    fontWeight: theme.typography.fontWeightMedium,
  },
  item: {
    background: "#fff",
    borderRadius: 4,
    boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
    padding: 10,
    marginBottom: 10,
    fontSize: 13,
  },
  itemFora: {
    borderLeft: "4px solid #fd7e14",
  },
  itemAtrasado: {
    borderLeft: "4px solid #dc3545",
  },
  itemNormal: {
    borderLeft: "4px solid #28a745",
  },
  itemLinha: {
    marginTop: 3,
  },
  itemAcoes: {
    marginTop: 8,
    display: "flex",
    gap: 6,
  },
}));

type Setor = {
  id: string;
  descricao: string;
};

type InstrumentoLocalizacao = {
  id: string;
  tag: string;
  descricao: string;
  setor_origem_id: string | null;
  setorOrigem: Setor | null;
  setor_atual_id: string | null;
  setorAtual: Setor | null;
  com_quem: string | null;
  local_exato: string | null;
  movimentado_em: string | null;
  retorno_previsto: string | null;
};

type Movimentacao = {
  id: string;
  data_cadastro: string;
  quem: string;
  local_exato: string | null;
  setorOrigem: { descricao: string } | null;
  setorDestino: { descricao: string };
  usuario: { nome: string } | null;
};

type Props = {
  usuarioId: string;
  pessoaId: string;
};

const SEM_SETOR = "__sem_setor__";

const hoje = () => new Date().toISOString().slice(0, 10);

const Localizacao: NextPage<Props> = (props: Props) => {
  const classes = useStyles();
  const { addToast } = useToasts();
  const { usuarioId, pessoaId } = props;

  const [uuidPessoa, setUuidPessoa] = useState<string>(pessoaId);
  const [codPessoa, setCodPessoa] = useState<number>(null);
  const [cpfCnpjPessoa, setCpfCnpjPessoa] = useState<string>("");
  const [nomePessoa, setNomePessoa] = useState<string>("");
  const [consultandoPessoa, setConsultandoPessoa] = useState<boolean>(false);

  const [setores, setSetores] = useState<Setor[]>([]);
  const [instrumentos, setInstrumentos] = useState<InstrumentoLocalizacao[]>(
    []
  );
  const [busca, setBusca] = useState<string>("");
  const [isLoading, setLoading] = useState<boolean>(false);

  // Diálogo de mover/devolver
  const [movendo, setMovendo] = useState<InstrumentoLocalizacao>(null);
  const [setorDestinoId, setSetorDestinoId] = useState<string>("");
  const [quem, setQuem] = useState<string>("");
  const [localExato, setLocalExato] = useState<string>("");
  const [retornoPrevisto, setRetornoPrevisto] = useState<Date | null>(null);
  const [erroMovimentar, setErroMovimentar] = useState<string>("");
  const [salvandoMovimentacao, setSalvandoMovimentacao] = useState(false);

  // Diálogo de histórico
  const [historicoDe, setHistoricoDe] = useState<InstrumentoLocalizacao>(null);
  const [historico, setHistorico] = useState<Movimentacao[]>([]);

  // Diálogo de novo setor
  const [criandoSetor, setCriandoSetor] = useState(false);
  const [novoSetorNome, setNovoSetorNome] = useState("");

  const limparCamposPessoa = () => {
    setUuidPessoa("");
    setCodPessoa(null);
    setCpfCnpjPessoa("");
    setNomePessoa("");
  };

  const getDataPessoa = async (pesId: string) => {
    try {
      const response = await api.get(`/pessoas/${pesId}`);
      if (!response?.data?.error) {
        const { codigo, cpf_cnpj, nome } = response.data;
        setCodPessoa(codigo);
        setCpfCnpjPessoa(cpf_cnpj);
        setNomePessoa(nome);
      } else {
        throw new Error(response.data.error);
      }
    } catch (err) {
      addToast(err.message, { appearance: "error" });
    }
  };

  const getEndItemBuscarCliente = () => {
    return getEndItemIconButton(
      uuidPessoa ? <CloseIcon /> : <SearchIcon />,
      uuidPessoa ? limparCamposPessoa : () => setConsultandoPessoa(true),
      uuidPessoa ? "Remover seleção" : "Consultar"
    );
  };

  const carregarSetores = async () => {
    try {
      const response = await api.get("/setores-instrumento");
      if (!response?.data?.error) {
        setSetores(response.data);
      } else {
        throw new Error(response.data.error);
      }
    } catch (err) {
      addToast(err.message, { appearance: "error" });
    }
  };

  const carregarInstrumentos = async () => {
    if (!uuidPessoa) {
      setInstrumentos([]);
      return;
    }
    setLoading(true);
    try {
      const response = await api.get(
        `/pessoas/${uuidPessoa}/instrumentos/localizacao`
      );
      if (!response?.data?.error) {
        setInstrumentos(response.data);
      } else {
        throw new Error(response.data.error);
      }
    } catch (err) {
      addToast(err.message, { appearance: "error" });
    }
    setLoading(false);
  };

  useEffect(() => {
    carregarSetores();
  }, []);

  useEffect(() => {
    carregarInstrumentos();
  }, [uuidPessoa]);

  const isFora = (i: InstrumentoLocalizacao) =>
    Boolean(
      i.setor_origem_id &&
        i.setor_atual_id &&
        i.setor_atual_id !== i.setor_origem_id
    );

  const isAtrasado = (i: InstrumentoLocalizacao) =>
    isFora(i) && Boolean(i.retorno_previsto) && i.retorno_previsto < hoje();

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return instrumentos;
    return instrumentos.filter((i) =>
      `${i.tag} ${i.descricao} ${i.com_quem || ""}`
        .toLowerCase()
        .includes(termo)
    );
  }, [instrumentos, busca]);

  const colunas = useMemo(() => {
    const porSetor: Record<string, InstrumentoLocalizacao[]> = {};
    setores.forEach((s) => (porSetor[s.id] = []));
    porSetor[SEM_SETOR] = [];

    filtrados.forEach((i) => {
      const chave = i.setor_atual_id || SEM_SETOR;
      if (!porSetor[chave]) porSetor[chave] = [];
      porSetor[chave].push(i);
    });

    return [
      ...setores.map((s) => ({ id: s.id, titulo: s.descricao, itens: porSetor[s.id] })),
      { id: SEM_SETOR, titulo: "Sem setor definido", itens: porSetor[SEM_SETOR] },
    ];
  }, [setores, filtrados]);

  const abrirMover = (instrumento: InstrumentoLocalizacao, destinoSugerido?: string) => {
    setMovendo(instrumento);
    setSetorDestinoId(destinoSugerido || "");
    setQuem("");
    setLocalExato("");
    setRetornoPrevisto(null);
    setErroMovimentar("");
  };

  const abrirDevolver = (instrumento: InstrumentoLocalizacao) => {
    abrirMover(instrumento, instrumento.setor_origem_id || "");
  };

  const confirmarMovimentacao = async () => {
    setErroMovimentar("");

    if (!setorDestinoId) {
      setErroMovimentar("Escolha o setor de destino.");
      return;
    }
    if (!quem.trim()) {
      setErroMovimentar("Informe quem pegou ou devolveu o instrumento.");
      return;
    }

    setSalvandoMovimentacao(true);
    try {
      const response = await api.post(
        `/pessoas/${uuidPessoa}/instrumentos/${movendo.id}/movimentacoes`,
        {
          setor_destino_id: setorDestinoId,
          quem: quem.trim(),
          local_exato: localExato.trim() || null,
          retorno_previsto: retornoPrevisto
            ? retornoPrevisto.toISOString().slice(0, 10)
            : null,
        }
      );
      if (!response?.data?.error) {
        addToast("Movimentação registrada com sucesso!", {
          appearance: "success",
        });
        setMovendo(null);
        carregarInstrumentos();
      } else {
        throw new Error(response.data.error);
      }
    } catch (err) {
      setErroMovimentar(err.message || err?.error || "Não foi possível registrar.");
    }
    setSalvandoMovimentacao(false);
  };

  const abrirHistorico = async (instrumento: InstrumentoLocalizacao) => {
    setHistoricoDe(instrumento);
    setHistorico([]);
    try {
      const response = await api.get(
        `/pessoas/${uuidPessoa}/instrumentos/${instrumento.id}/movimentacoes`
      );
      if (!response?.data?.error) {
        setHistorico(response.data);
      } else {
        throw new Error(response.data.error);
      }
    } catch (err) {
      addToast(err.message, { appearance: "error" });
    }
  };

  const confirmarNovoSetor = async () => {
    if (!novoSetorNome.trim()) {
      addToast("Informe o nome do setor.", { appearance: "warning" });
      return;
    }
    try {
      const response = await api.post("/setores-instrumento", {
        descricao: novoSetorNome.trim(),
      });
      if (!response?.data?.error) {
        setNovoSetorNome("");
        setCriandoSetor(false);
        carregarSetores();
      } else {
        throw new Error(response.data.error);
      }
    } catch (err) {
      addToast(err.message, { appearance: "error" });
    }
  };

  const getCamposBuscaCliente = () => {
    return (
      <Paper className={classes.paper}>
        <Grid container spacing={2}>
          <Grid item xs={4} sm={3} md={2}>
            <TextField
              label="Cliente"
              value={nomePessoa ? (codPessoa || "").toString() : ""}
              setValue={setCodPessoa}
              disabled
              endItem={getEndItemBuscarCliente()}
            />
          </Grid>
          <Grid item xs={8} sm={5} md={3} lg={2}>
            <TextField
              label="CPF / CNPJ"
              value={cpfCnpjPessoa}
              setValue={setCpfCnpjPessoa}
              disabled
            />
          </Grid>
          <Grid item xs={12} sm={12} md={7} lg={8}>
            <TextField
              label="Nome do cliente"
              value={nomePessoa}
              setValue={setNomePessoa}
              disabled
            />
          </Grid>
        </Grid>
      </Paper>
    );
  };

  const renderItem = (i: InstrumentoLocalizacao) => {
    const fora = isFora(i);
    const atrasado = isAtrasado(i);
    return (
      <Box
        key={i.id}
        className={`${classes.item} ${
          atrasado
            ? classes.itemAtrasado
            : fora
            ? classes.itemFora
            : classes.itemNormal
        }`}
      >
        <Typography variant="body2">
          <b>{i.tag}</b> · {i.descricao}
        </Typography>
        {fora && (
          <>
            <Typography variant="caption" display="block" className={classes.itemLinha}>
              Pertence a: <b>{i.setorOrigem?.descricao}</b>
            </Typography>
            <Typography variant="caption" display="block" className={classes.itemLinha}>
              Com: {i.com_quem} desde {FormatUtcDate(i.movimentado_em)}
            </Typography>
          </>
        )}
        {i.local_exato && (
          <Typography variant="caption" display="block" className={classes.itemLinha}>
            Local: {i.local_exato}
          </Typography>
        )}
        {i.retorno_previsto && (
          <Typography variant="caption" display="block" className={classes.itemLinha}>
            Retorno previsto: {FormatUtcDate(i.retorno_previsto)}
            {atrasado && (
              <Chip size="small" label="Atrasado" color="error" sx={{ ml: 1 }} />
            )}
          </Typography>
        )}
        <Box className={classes.itemAcoes}>
          <Button size="small" variant="contained" onClick={() => abrirMover(i)}>
            Mover
          </Button>
          {fora && (
            <Button size="small" variant="outlined" onClick={() => abrirDevolver(i)}>
              Devolver
            </Button>
          )}
          <Button size="small" onClick={() => abrirHistorico(i)}>
            Histórico
          </Button>
        </Box>
      </Box>
    );
  };

  return (
    <Box>
      <PageHeader title="Localização de Instrumentos" />
      {usuarioId && getCamposBuscaCliente()}

      {!uuidPessoa && (
        <Paper className={classes.paper}>
          <Typography>
            Selecione o cliente para ver a localização dos instrumentos.
          </Typography>
        </Paper>
      )}

      {uuidPessoa && (
        <>
          <Paper className={classes.paper}>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} sm={7} md={5}>
                <TextField
                  label="Pesquisar TAG, descrição ou pessoa"
                  value={busca}
                  setValue={setBusca}
                />
              </Grid>
              <Grid item xs={12} sm={5} md={4}>
                <Button
                  startIcon={<AddCircleIcon />}
                  onClick={() => setCriandoSetor(true)}
                >
                  Novo setor
                </Button>
              </Grid>
            </Grid>
          </Paper>

          <Box className={classes.quadro}>
            {colunas.map((c) => (
              <Box key={c.id} className={classes.coluna}>
                <Box className={classes.colunaTitulo}>
                  <span>{c.titulo}</span>
                  <Chip size="small" label={c.itens.length} />
                </Box>
                {c.itens.map(renderItem)}
              </Box>
            ))}
          </Box>
        </>
      )}

      {consultandoPessoa && (
        <ConsultaPessoas
          isOpen={consultandoPessoa}
          onClose={() => setConsultandoPessoa(false)}
          setSelectedId={(id) => {
            setUuidPessoa(id);
            getDataPessoa(id);
            setConsultandoPessoa(false);
          }}
        />
      )}

      {/* Mover / devolver */}
      <Dialog open={Boolean(movendo)} onClose={() => setMovendo(null)} maxWidth="xs" fullWidth>
        <DialogTitle>
          {movendo?.setor_atual_id && movendo?.setor_atual_id === movendo?.setor_origem_id
            ? "Mover"
            : "Mover"}{" "}
          {movendo?.tag}
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 2 }}>
            Está em: <b>{movendo?.setorAtual?.descricao || "—"}</b> · Pertence a:{" "}
            <b>{movendo?.setorOrigem?.descricao || "—"}</b>
          </Typography>
          <Select
            label="Setor de destino"
            value={setorDestinoId}
            setValue={setSetorDestinoId}
            items={setores.map((s) => getSelectItem(s.id, s.descricao))}
            itemZero
          />
          <TextField label="Quem pegou ou devolveu" value={quem} setValue={setQuem} />
          <TextField
            label="Local exato (bancada, armário, gaveta)"
            value={localExato}
            setValue={setLocalExato}
          />
          {setorDestinoId && setorDestinoId !== movendo?.setor_origem_id && (
            <DatePicker
              label="Previsão de retorno (opcional)"
              value={retornoPrevisto}
              setValue={setRetornoPrevisto}
            />
          )}
          {erroMovimentar && (
            <Typography color="error" variant="body2" sx={{ mt: 1 }}>
              {erroMovimentar}
            </Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setMovendo(null)}>Cancelar</Button>
          <Button
            variant="contained"
            disabled={salvandoMovimentacao}
            onClick={confirmarMovimentacao}
          >
            Confirmar
          </Button>
        </DialogActions>
      </Dialog>

      {/* Histórico */}
      <Dialog open={Boolean(historicoDe)} onClose={() => setHistoricoDe(null)} maxWidth="sm" fullWidth>
        <DialogTitle>
          Histórico de Movimentações · {historicoDe?.tag}
        </DialogTitle>
        <DialogContent>
          {historico.length === 0 && (
            <Typography variant="body2">Sem movimentações registradas.</Typography>
          )}
          {historico.map((h) => (
            <Typography variant="body2" key={h.id} sx={{ mb: 1 }}>
              {FormatUtcDate(h.data_cadastro)} · {h.setorOrigem?.descricao || "—"} →{" "}
              {h.setorDestino.descricao} · {h.quem}
              {h.local_exato ? ` · ${h.local_exato}` : ""}
              {h.usuario?.nome ? ` · registrado por ${h.usuario.nome}` : ""}
            </Typography>
          ))}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setHistoricoDe(null)}>Fechar</Button>
        </DialogActions>
      </Dialog>

      {/* Novo setor */}
      <Dialog open={criandoSetor} onClose={() => setCriandoSetor(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Novo setor</DialogTitle>
        <DialogContent>
          <TextField label="Nome do setor" value={novoSetorNome} setValue={setNovoSetorNome} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCriandoSetor(false)}>Cancelar</Button>
          <Button variant="contained" onClick={confirmarNovoSetor}>
            Salvar
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Localizacao;

export const getServerSideProps: GetServerSideProps = async ({ req, query }) => {
  const { pessoaId } = query;
  const jwt = GetDataFromJwtToken(req.cookies.token);

  return {
    props: {
      usuarioId: jwt?.usuarioId || null,
      pessoaId: jwt?.pessoaId ? jwt.pessoaId : pessoaId || null,
    },
  };
};
