"use client";

import DevolucaoIntegral from "@/components/devolucoes/DevolucaoIntegral";
import AtribuicaoOperacional from "@/components/comissoes-v2/AtribuicaoOperacional";
import {contextosVenda} from "@/services/comissaoV2Contexto.mjs";
import { historicoOperacoes, operacaoAberta, rotuloStatusOperacao, rotuloTotalOperacao, resumirOperacoes } from "@/services/historicoEstornos.mjs";

import { useEffect, useMemo, useState } from "react";

import { listarClientes } from "@/services/clienteService";
import { listarBarbeiros } from "@/services/barbeiroService";
import { listarProdutos } from "@/services/produtoService";
import {
  adicionarProdutoVenda,
  buscarVenda,
  cancelarVenda,
  criarVenda,
  fecharVenda,
  listarVendas,
  removerItemVenda,
} from "@/services/vendaService";

import styles from "./vendas.module.css";

const formasPagamento = [
  "PIX",
  "DINHEIRO",
  "CARTAO_CREDITO",
  "CARTAO_DEBITO",
];

function detalheErro(error, fallback) {
  const detail = error?.response?.data?.detail;
  return typeof detail === "string" ? detail : fallback;
}

function moeda(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default function VendasPage() {
  const [vendas, setVendas] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [barbeiros, setBarbeiros] = useState([]);
  const [produtos, setProdutos] = useState([]);

  const [vendaAtual, setVendaAtual] = useState(null);
  const [filtroHistorico, setFiltroHistorico] = useState("todas");
  const [vendaHistoricoId, setVendaHistoricoId] = useState(null);
  const [clienteId, setClienteId] = useState("");
  const [barbeiroId, setBarbeiroId] = useState("");
  const [produtoId, setProdutoId] = useState("");
  const [quantidade, setQuantidade] = useState(1);
  const [formaPagamento, setFormaPagamento] = useState("PIX");

  const [carregando, setCarregando] = useState(true);
  const [processando, setProcessando] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");

  useEffect(() => {
    carregarBase();
  }, []);

  async function carregarBase() {
    setCarregando(true);
    setErro("");

    try {
      const [dadosVendas, dadosClientes, dadosBarbeiros, dadosProdutos] =
        await Promise.all([
          listarVendas(),
          listarClientes(),
          listarBarbeiros(),
          listarProdutos(),
        ]);

      setVendas(Array.isArray(dadosVendas) ? dadosVendas : []);
      setClientes(Array.isArray(dadosClientes) ? dadosClientes : []);
      setBarbeiros(Array.isArray(dadosBarbeiros) ? dadosBarbeiros : []);
      setProdutos(Array.isArray(dadosProdutos) ? dadosProdutos : []);

      const lista = Array.isArray(dadosVendas) ? dadosVendas : [];
      const aberta = lista.find(venda => venda.id === vendaAtual?.id && operacaoAberta(venda))
        || lista.find(operacaoAberta);

      if (aberta) {
        const atualizada = await buscarVenda(aberta.id);
        setVendaAtual(operacaoAberta(atualizada) ? atualizada : null);
      } else {
        setVendaAtual(null);
      }
    } catch (error) {
      console.error(error);
      setErro(
        detalheErro(
          error,
          "Não foi possível carregar a área de vendas."
        )
      );
    } finally {
      setCarregando(false);
    }
  }

  async function atualizarVendaAtual(id = vendaAtual?.id) {
    if (!id) return;

    const [venda, listaVendas, listaProdutos] = await Promise.all([
      buscarVenda(id),
      listarVendas(),
      listarProdutos(),
    ]);

    setVendaAtual(operacaoAberta(venda) ? venda : null);
    setVendas(Array.isArray(listaVendas) ? listaVendas : []);
    setProdutos(Array.isArray(listaProdutos) ? listaProdutos : []);
  }

  async function atualizarAposDevolucao(resultado) {
    setMensagem(`Devolução da venda #${resultado.origem_id} registrada.`);
    setErro("");
    try {
      const [listaVendas, listaProdutos] = await Promise.all([listarVendas(), listarProdutos()]);
      if (!Array.isArray(listaVendas) || !Array.isArray(listaProdutos)) throw Error();
      setVendas(listaVendas);
      setProdutos(listaProdutos);
      setVendaAtual(atual => atual && !listaVendas.some(v => v.id === atual.id && operacaoAberta(v)) ? null : atual);
    } catch {
      setErro("Devolução registrada. Atualize a página para consultar o histórico e o estoque.");
    }
  }

  async function iniciarVenda() {
    if (processando || operacaoAberta(vendaAtual)) return;

    setProcessando(true);
    setErro("");
    setMensagem("");

    try {
      const venda = await criarVenda({
        cliente_id: clienteId ? Number(clienteId) : null,
        barbeiro_id: barbeiroId ? Number(barbeiroId) : null,
      });

      const atualizada = await buscarVenda(venda.id);

      setVendaAtual(operacaoAberta(atualizada) ? atualizada : null);
      setMensagem(
        clienteId
          ? "Venda iniciada com sucesso."
          : "Venda avulsa iniciada sem cliente cadastrado."
      );

      const lista = await listarVendas();
      setVendas(Array.isArray(lista) ? lista : []);
    } catch (error) {
      console.error(error);
      setErro(detalheErro(error, "Não foi possível iniciar a venda."));
    } finally {
      setProcessando(false);
    }
  }

  async function adicionarProduto() {
    if (!operacaoAberta(vendaAtual) || !produtoId || processando) return;

    setProcessando(true);
    setErro("");
    setMensagem("");

    try {
      await adicionarProdutoVenda(vendaAtual.id, {
        produto_id: Number(produtoId),
        quantidade: Number(quantidade || 1),
      });

      await atualizarVendaAtual();
      setProdutoId("");
      setQuantidade(1);
      setMensagem("Produto adicionado à venda.");
    } catch (error) {
      console.error(error);
      setErro(detalheErro(error, "Não foi possível adicionar o produto."));
    } finally {
      setProcessando(false);
    }
  }

  async function removerItem(itemId) {
    if (!operacaoAberta(vendaAtual) || processando) return;

    setProcessando(true);
    setErro("");
    setMensagem("");

    try {
      await removerItemVenda(vendaAtual.id, itemId);
      await atualizarVendaAtual();
      setMensagem("Item removido e estoque devolvido.");
    } catch (error) {
      console.error(error);
      setErro(detalheErro(error, "Não foi possível remover o item."));
    } finally {
      setProcessando(false);
    }
  }

  async function finalizarVenda() {
    if (!operacaoAberta(vendaAtual) || processando) return;

    if (!(vendaAtual.itens || []).length) {
      setErro("Adicione ao menos um produto antes de finalizar.");
      return;
    }

    setProcessando(true);
    setErro("");
    setMensagem("");

    try {
      await fecharVenda(vendaAtual.id, {
        forma_pagamento: formaPagamento,
      });

      setMensagem(
        "Venda finalizada. O lançamento correspondente foi enviado ao Caixa."
      );

      setVendaAtual(null);
      setClienteId("");
      setBarbeiroId("");

      const [lista, listaProdutos] = await Promise.all([
        listarVendas(),
        listarProdutos(),
      ]);
      setVendas(Array.isArray(lista) ? lista : []);
      setProdutos(Array.isArray(listaProdutos) ? listaProdutos : []);
    } catch (error) {
      console.error(error);
      setErro(detalheErro(error, "Não foi possível finalizar a venda."));
    } finally {
      setProcessando(false);
    }
  }

  async function cancelarAtual() {
    if (!operacaoAberta(vendaAtual) || processando) return;

    if (!window.confirm("Cancelar esta venda e devolver os itens ao estoque?")) {
      return;
    }

    setProcessando(true);
    setErro("");
    setMensagem("");

    try {
      await cancelarVenda(vendaAtual.id);
      setVendaAtual(null);
      setClienteId("");
      setBarbeiroId("");
      setMensagem("Venda cancelada. Estoque devolvido.");

      const [lista, listaProdutos] = await Promise.all([
        listarVendas(),
        listarProdutos(),
      ]);

      setVendas(Array.isArray(lista) ? lista : []);
      setProdutos(Array.isArray(listaProdutos) ? listaProdutos : []);
    } catch (error) {
      console.error(error);
      setErro(detalheErro(error, "Não foi possível cancelar a venda."));
    } finally {
      setProcessando(false);
    }
  }

  const resumo = useMemo(() => resumirOperacoes(vendas), [vendas]);
  const historico = useMemo(() => historicoOperacoes(vendas, filtroHistorico), [vendas, filtroHistorico]);
  const vendaHistorico = historico.find(venda => venda.id === vendaHistoricoId);

  const produtosDisponiveis = useMemo(
    () =>
      produtos.filter(
        (produto) =>
          produto.ativo !== false && Number(produto.estoque || 0) > 0
      ),
    [produtos]
  );

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1>Vendas</h1>
          <p>
            Venda rápida de produtos, com cliente e barbeiro opcionais.
          </p>
        </div>
        <button
          className={styles.secondaryButton}
          type="button"
          onClick={carregarBase}
          disabled={carregando || processando}
        >
          Atualizar
        </button>
      </header>

      {mensagem && <div className={styles.success}>{mensagem}</div>}
      {erro && <div className={styles.error}>{erro}</div>}

      <section className={styles.metrics}>
        <article className={styles.metricCard}>
          <span>Vendas abertas</span>
          <strong>{resumo.abertas}</strong>
        </article>
        <article className={styles.metricCard}>
          <span>Vendas fechadas</span>
          <strong>{resumo.fechadas}</strong>
        </article>
        <article className={styles.metricCard}>
          <span>Vendas estornadas</span>
          <strong>{resumo.estornadas}</strong>
        </article>
        <article className={styles.metricCard}>
          <span>Total fechado</span>
          <strong>{moeda(resumo.totalFechado)}</strong>
        </article>
      </section>

      <section className={styles.workspace}>
        <article className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h2>Nova venda</h2>
              <p>Cliente e barbeiro são opcionais.</p>
            </div>
          </div>

          <label className={styles.field}>
            <span>Cliente</span>
            <select
              value={clienteId}
              onChange={(event) => setClienteId(event.target.value)}
              disabled={operacaoAberta(vendaAtual)}
            >
              <option value="">Venda sem cliente cadastrado</option>
              {clientes.map((cliente) => (
                <option key={cliente.id} value={cliente.id}>
                  {cliente.nome}
                </option>
              ))}
            </select>
          </label>

          <label className={styles.field}>
            <span>Barbeiro</span>
            <select
              value={barbeiroId}
              onChange={(event) => setBarbeiroId(event.target.value)}
              disabled={operacaoAberta(vendaAtual)}
            >
              <option value="">Sem barbeiro vinculado</option>
              {barbeiros.map((barbeiro) => (
                <option key={barbeiro.id} value={barbeiro.id}>
                  {barbeiro.nome}
                </option>
              ))}
            </select>
          </label>

          {!operacaoAberta(vendaAtual) ? (
            <button
              className={styles.primaryButton}
              type="button"
              onClick={iniciarVenda}
              disabled={processando}
            >
              {processando ? "Iniciando..." : "Iniciar venda"}
            </button>
          ) : (
            <div className={styles.activeSale}>
              <span>Venda em atendimento</span>
              <strong>#{vendaAtual.id}</strong>
            </div>
          )}
        </article>

        <article className={`${styles.card} ${styles.saleCard}`}>
          <div className={styles.cardHeader}>
            <div>
              <h2>Venda atual</h2>
              <p>
                {operacaoAberta(vendaAtual)
                  ? `Venda #${vendaAtual.id}`
                  : "Inicie uma venda para adicionar produtos."}
              </p>
            </div>
            {operacaoAberta(vendaAtual) && (
              <strong className={styles.total}>
                {moeda(vendaAtual.total)}
              </strong>
            )}
          </div>

          {operacaoAberta(vendaAtual) ? (
            <>
              <div className={styles.addRow}>
                <label className={styles.field}>
                  <span>Produto</span>
                  <select
                    value={produtoId}
                    onChange={(event) => setProdutoId(event.target.value)}
                  >
                    <option value="">Selecione...</option>
                    {produtosDisponiveis.map((produto) => (
                      <option key={produto.id} value={produto.id}>
                        {produto.nome} — estoque {produto.estoque} —{" "}
                        {moeda(produto.preco_venda)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className={`${styles.field} ${styles.quantity}`}>
                  <span>Qtd.</span>
                  <input
                    type="number"
                    min="1"
                    value={quantidade}
                    onChange={(event) => setQuantidade(event.target.value)}
                  />
                </label>

                <button
                  className={styles.primaryButton}
                  type="button"
                  onClick={adicionarProduto}
                  disabled={!produtoId || processando}
                >
                  Adicionar
                </button>
              </div>

              <div className={styles.tableWrap}>
                <table>
                  <thead>
                    <tr>
                      <th>Produto</th>
                      <th>Qtd.</th>
                      <th>Unitário</th>
                      <th>Subtotal</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {(vendaAtual.itens || []).length ? (
                      vendaAtual.itens.map((item) => (
                        <tr key={item.id}>
                          <td>{item.descricao}</td>
                          <td>{item.quantidade}</td>
                          <td>{moeda(item.valor_unitario)}</td>
                          <td>{moeda(item.subtotal)}</td>
                          <td>
                            <button
                              className={styles.linkDanger}
                              type="button"
                              onClick={() => removerItem(item.id)}
                              disabled={processando}
                            >
                              Remover
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="5" className={styles.empty}>
                          Nenhum produto adicionado.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <AtribuicaoOperacional contextos={contextosVenda(vendaAtual)} />

              <div className={styles.checkout}>
                <label className={styles.field}>
                  <span>Forma de pagamento</span>
                  <select
                    value={formaPagamento}
                    onChange={(event) =>
                      setFormaPagamento(event.target.value)
                    }
                  >
                    {formasPagamento.map((forma) => (
                      <option key={forma} value={forma}>
                        {forma.replaceAll("_", " ")}
                      </option>
                    ))}
                  </select>
                </label>

                <div className={styles.actions}>
                  <button
                    className={styles.cancelButton}
                    type="button"
                    onClick={cancelarAtual}
                    disabled={processando}
                  >
                    Cancelar venda
                  </button>

                  <button
                    className={styles.finishButton}
                    type="button"
                    onClick={finalizarVenda}
                    disabled={processando || !(vendaAtual.itens || []).length}
                  >
                    {processando ? "Processando..." : "Finalizar venda"}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className={styles.blankState}>
              <span>🛒</span>
              <h3>Nenhuma venda aberta</h3>
              <p>
                Use o formulário ao lado para iniciar uma venda avulsa.
              </p>
            </div>
          )}
        </article>
      </section>

      <section className={`${styles.card} ${styles.history}`} aria-label="Histórico de vendas">
        <div className={styles.cardHeader}>
          <div><h2>Histórico de vendas</h2><p>{historico.length} registros</p></div>
          <label className={styles.field}>
            <span>Status</span>
            <select aria-label="Filtrar histórico de vendas" value={filtroHistorico}
              onChange={event => { setFiltroHistorico(event.target.value); setVendaHistoricoId(null); }}>
              <option value="todas">Todos os status</option>
              <option value="fechada">Fechadas</option>
              <option value="cancelada">Canceladas</option>
              <option value="estornada">Estornadas</option>
            </select>
          </label>
        </div>
        <div className={styles.tableWrap}>
          <table>
            <thead><tr><th>Venda</th><th>Cliente</th><th>Barbeiro</th><th>Status</th><th>Total registrado</th><th>Detalhes</th></tr></thead>
            <tbody>
              {historico.map(venda => <tr key={venda.id}>
                <td>#{venda.id}</td>
                <td>{venda.cliente_nome || "Cliente avulso"}</td>
                <td>{venda.barbeiro_nome || "-"}</td>
                <td>{rotuloStatusOperacao(venda.status)}</td>
                <td>{moeda(venda.total)}</td>
                <td><button type="button" className={styles.secondaryButton}
                  aria-expanded={vendaHistoricoId === venda.id}
                  onClick={() => setVendaHistoricoId(atual => atual === venda.id ? null : venda.id)}>
                  {vendaHistoricoId === venda.id ? "Fechar" : "Visualizar"}
                </button></td>
              </tr>)}
              {!historico.length && <tr><td colSpan={6} className={styles.empty}>Nenhuma venda encontrada.</td></tr>}
            </tbody>
          </table>
        </div>
        {vendaHistorico && <section className={styles.historyDetail} aria-label={`Detalhes da venda ${vendaHistorico.id}`}>
          <h3>Venda #{vendaHistorico.id} — {rotuloStatusOperacao(vendaHistorico.status)}</h3>
          {vendaHistorico.status === "estornada" && <p role="status">Venda estornada. Os valores e itens originais foram preservados; nenhuma nova operação está disponível.</p>}
          <p><strong>{rotuloTotalOperacao(vendaHistorico)}:</strong> {moeda(vendaHistorico.total)}</p>
          <p><strong>Pagamento registrado:</strong> {vendaHistorico.forma_pagamento || "-"}</p>
          <p><strong>Fechamento registrado:</strong> {vendaHistorico.data_fechamento ? new Date(vendaHistorico.data_fechamento).toLocaleString("pt-BR") : "-"}</p>
          <div className={styles.tableWrap}><table>
            <thead><tr><th>Produto</th><th>Qtd.</th><th>Unitário</th><th>Subtotal</th></tr></thead>
            <tbody>{(vendaHistorico.itens || []).map(item => <tr key={item.id}>
              <td>{item.descricao}</td><td>{item.quantidade}</td><td>{moeda(item.valor_unitario)}</td><td>{moeda(item.subtotal)}</td>
            </tr>)}</tbody>
          </table></div>
          <DevolucaoIntegral tipo="VENDA" operacao={vendaHistorico} onConcluido={atualizarAposDevolucao}/>
        </section>}
      </section>
    </main>
  );
}
