"use client";

import styles from "./comissoesVisual.module.css";
import CardComissoesV2 from "@/components/comissoes-v2/CardComissoesV2";
import { consultaHabilitada } from "@/services/comissaoV2Contrato.mjs";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect, useMemo, useState } from "react";
import { listarComissoes } from "@/services/comissaoService";
import { listarBarbeiros } from "@/services/barbeiroService";

export default function ComissoesPage() {
  const { usuario } = useAuth();
  const [comissoes, setComissoes] = useState([]);
  const [barbeiros, setBarbeiros] = useState([]);
  const [busca, setBusca] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    carregarDados();
  }, []);

  async function carregarDados() {
    try {
      setErro("");
      setCarregando(true);

      const [dadosComissoes, dadosBarbeiros] = await Promise.all([
        listarComissoes(),
        listarBarbeiros(),
      ]);

      setComissoes(dadosComissoes || []);
      setBarbeiros(dadosBarbeiros || []);
    } catch (error) {
      console.error(error);
      setErro("Erro ao carregar comissões.");
    } finally {
      setCarregando(false);
    }
  }

  function nomeBarbeiro(id) {
    const barbeiro = barbeiros.find((b) => Number(b.id) === Number(id));
    return barbeiro?.nome || `Barbeiro #${id}`;
  }

  function formatarMoeda(valor) {
    return Number(valor || 0).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  }

  function formatarData(data) {
    if (!data) return "-";

    return new Date(data).toLocaleString("pt-BR", {
      dateStyle: "short",
      timeStyle: "short",
    });
  }

  const comissoesFiltradas = useMemo(() => {
    const termo = busca.toLowerCase().trim();

    if (!termo) return comissoes;

    return comissoes.filter((item) => {
      const barbeiro = nomeBarbeiro(item.barbeiro_id).toLowerCase();

      return (
        barbeiro.includes(termo) ||
        String(item.comanda_id).includes(termo) ||
        String(item.barbeiro_id).includes(termo)
      );
    });
  }, [comissoes, barbeiros, busca]);

  const resumo = useMemo(() => {
    const totalComissoes = comissoes.reduce(
      (soma, item) => soma + Number(item.valor_comissao || 0),
      0
    );

    const totalServicos = comissoes.reduce(
      (soma, item) => soma + Number(item.valor_servico || 0),
      0
    );

    return {
      quantidade: comissoes.length,
      totalComissoes,
      totalServicos,
    };
  }, [comissoes]);

  return (
    <main className={styles.pagina}>
      <header className={styles.cabecalho}>
        <h1>Comissões</h1>
        <p>Controle de comissões geradas a partir das comandas fechadas.</p>
      </header>

      {consultaHabilitada() && ["admin", "gerente"].includes(usuario?.perfil) && (
        <CardComissoesV2 />
      )}

      {mensagem && <div className={styles.sucesso} role="status">{mensagem}</div>}
      {erro && <div className={styles.erro} role="alert">{erro}</div>}

      <section aria-label="Resumo das comissões tradicionais" className={styles.resumo}>
        <article className={`${styles.indicador} ${styles.registros}`}>
          <span className={styles.rotulo}>Comissões geradas</span>
          <strong className={styles.valor}>{resumo.quantidade}</strong>
          <span className={styles.detalhe}>Registros tradicionais</span>
        </article>
        <article className={`${styles.indicador} ${styles.servicos}`}>
          <span className={styles.rotulo}>Total em serviços</span>
          <strong className={styles.valor}>{formatarMoeda(resumo.totalServicos)}</strong>
          <span className={styles.detalhe}>Base das comissões tradicionais</span>
        </article>
        <article className={`${styles.indicador} ${styles.comissao}`}>
          <span className={styles.rotulo}>Total de comissões</span>
          <strong className={styles.valor}>{formatarMoeda(resumo.totalComissoes)}</strong>
          <span className={styles.detalhe}>Somente comissões tradicionais</span>
        </article>
      </section>

      <section className={styles.lista} aria-label="Lista de comissões tradicionais">
        <div className={styles.topoLista}>
          <div>
            <h2>Histórico de comissões</h2>
            <p>{comissoesFiltradas.length} de {comissoes.length} registros</p>
          </div>
          <div className={styles.ferramentas}>
            <input
              type="search"
              aria-label="Pesquisar barbeiro ou comanda"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Pesquisar barbeiro ou comanda..."
              className={styles.busca}
            />
            <button type="button" onClick={carregarDados} disabled={carregando} className={styles.atualizar}>
              {carregando ? "Carregando..." : "Atualizar"}
            </button>
          </div>
        </div>

        <div className={styles.tabelaScroll}>
          <table className={`financeTableBarbSist ${styles.tabela}`}>
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">Data</th>
                <th scope="col">Barbeiro</th>
                <th scope="col">Comanda</th>
                <th scope="col" className={styles.numero}>Valor serviço</th>
                <th scope="col" className={styles.numero}>Percentual</th>
                <th scope="col" className={styles.numero}>Comissão</th>
              </tr>
            </thead>
            <tbody>
              {comissoesFiltradas.map((item) => (
                <tr key={item.id}>
                  <td className={styles.identificador}>{item.id}</td>
                  <td>{formatarData(item.data)}</td>
                  <td className={styles.profissional}>{nomeBarbeiro(item.barbeiro_id)}</td>
                  <td><span className={styles.comanda}>{item.comanda_id}</span></td>
                  <td className={styles.numero}>{formatarMoeda(item.valor_servico)}</td>
                  <td className={styles.numero}><span className={styles.percentual}>{Number(item.percentual || 0)}%</span></td>
                  <td className={`${styles.numero} ${styles.valorComissao}`}>{formatarMoeda(item.valor_comissao)}</td>
                </tr>
              ))}
              {comissoesFiltradas.length === 0 && (
                <tr><td colSpan="7" className={styles.vazio}>{carregando ? "Carregando comissões..." : "Nenhuma comissão encontrada."}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}