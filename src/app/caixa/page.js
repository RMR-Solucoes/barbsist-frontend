"use client";

import { useEffect, useMemo, useState } from "react";
import t from "@/components/BarbSistTabelas.module.css";
import { resumirCaixa, rotuloOrigemCaixa } from "@/services/historicoEstornos.mjs";
import {
  listarCaixa,
  criarMovimentacaoCaixa,
} from "@/services/caixaService";

function descricaoVisual(valor) {
  if (typeof valor !== "string") return valor;
  return valor
    .replace(/^(Comanda|Venda) #(\d+)$/i, "$1 $2")
    .replace(/^(Pagamento plano .+ - assinatura) #(\d+)$/i, "$1 $2");
}

const movimentacaoInicial = {
  tipo: "entrada",
  descricao: "",
  valor: "",
  forma_pagamento: "pix",
};

export default function CaixaPage() {
  const [movimentacoes, setMovimentacoes] = useState([]);
  const [form, setForm] = useState(movimentacaoInicial);
  const [busca, setBusca] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    carregarCaixa();
  }, []);

  async function carregarCaixa() {
    try {
      setErro("");
      setCarregando(true);

      const dados = await listarCaixa();
      setMovimentacoes(dados || []);
    } catch (error) {
      console.error(error);
      setErro("Erro ao carregar movimentações do caixa.");
    } finally {
      setCarregando(false);
    }
  }

  function alterarCampo(campo, valor) {
    setForm((atual) => ({
      ...atual,
      [campo]: campo === "descricao" ? valor.toUpperCase() : valor,
    }));
  }

  function limparFormulario() {
    setForm(movimentacaoInicial);
  }

  async function salvarMovimentacao(e) {
    e.preventDefault();
    setMensagem("");
    setErro("");

    if (!form.descricao.trim()) {
      setErro("Informe a descrição da movimentação.");
      return;
    }

    if (!form.valor || Number(form.valor) <= 0) {
      setErro("Informe um valor maior que zero.");
      return;
    }

    const dados = {
      tipo: form.tipo,
      descricao: form.descricao.trim(),
      valor: Number(form.valor),
      forma_pagamento: form.forma_pagamento || null,
    };

    try {
      await criarMovimentacaoCaixa(dados);

      setMensagem("Movimentação registrada com sucesso.");
      limparFormulario();
      await carregarCaixa();
    } catch (error) {
      console.error(error);

      const detalhe =
        error?.response?.data?.detail ||
        "Erro ao registrar movimentação no caixa.";

      setErro(detalhe);
    }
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

  const movimentacoesFiltradas = useMemo(() => {
    const termo = busca.toLowerCase().trim();

    if (!termo) return movimentacoes;

    return movimentacoes.filter((item) => {
      return (
        item.tipo?.toLowerCase().includes(termo) ||
        item.descricao?.toLowerCase().includes(termo) ||
        descricaoVisual(item.descricao)?.toLowerCase().includes(termo) ||
        item.forma_pagamento?.toLowerCase().includes(termo) ||
        item.status?.toLowerCase().includes(termo) ||
        rotuloOrigemCaixa(item).toLowerCase().includes(termo)
      );
    });
  }, [movimentacoes, busca]);

  const resumo = useMemo(() => resumirCaixa(movimentacoes), [movimentacoes]);

  const inputStyle = {
    width: "100%",
    padding: "10px",
    borderRadius: "8px",
    border: "1px solid #d1d5db",
  };

  const buttonStyle = {
    background: "#111827",
    color: "#fff",
    border: "none",
    padding: "10px 14px",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "600",
  };

  const cardStyle = {
    background: "#fff",
    border: "1px solid #e5e7eb",
    borderRadius: "12px",
    padding: "18px",
    boxShadow: "0 2px 6px rgba(0,0,0,0.04)",
  };

  return (
    <main className={t.pagina}>
      <h1 className={t.titulo}>Caixa</h1>

      <p style={{ color: "#4b5563", marginBottom: "25px" }}>
        Controle de entradas, saídas e saldo operacional.
      </p>

      {mensagem && (
        <div
          style={{
            background: "#dcfce7",
            color: "#166534",
            padding: "12px",
            marginBottom: "15px",
            borderRadius: "8px",
          }}
        >
          {mensagem}
        </div>
      )}

      {erro && (
        <div
          style={{
            background: "#fee2e2",
            color: "#991b1b",
            padding: "12px",
            marginBottom: "15px",
            borderRadius: "8px",
          }}
        >
          {erro}
        </div>
      )}

      <section className={t.indicadores} aria-label="Resumo do caixa">
        <div className={`${t.indicador} ${t.verde}`}><p>Entradas</p><strong>{formatarMoeda(resumo.entradas)}</strong></div>
        <div className={`${t.indicador} ${t.vermelho}`}><p>Saídas</p><strong>{formatarMoeda(resumo.saidas)}</strong></div>
        <div className={`${t.indicador} ${resumo.saldo >= 0 ? t.verde : t.vermelho}`}><p>Saldo atual</p><strong>{formatarMoeda(resumo.saldo)}</strong></div>
        <div className={`${t.indicador} ${t.azul}`}><p>Movimentações ativas</p><strong>{resumo.totalMovimentacoes}</strong></div>
      </section>

      <section
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "20px",
        }}
      >
        <form
          onSubmit={salvarMovimentacao}
          style={cardStyle}
        >
          <h2 style={{ marginTop: 0 }}>
            Nova Movimentação
          </h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "150px minmax(300px, 1fr) 150px 190px auto",
              gap: "14px",
              alignItems: "end",
            }}
          >
            <div>
              <label
                style={{
                  display: "block",
                  marginBottom: "6px",
                  fontWeight: "600",
                }}
              >
                Tipo
              </label>

              <select
                value={form.tipo}
                onChange={(e) =>
                  alterarCampo("tipo", e.target.value)
                }
                style={inputStyle}
              >
                <option value="entrada">
                  Entrada
                </option>

                <option value="saida">
                  Saída
                </option>
              </select>
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  marginBottom: "6px",
                  fontWeight: "600",
                }}
              >
                Descrição
              </label>

              <input
                value={form.descricao}
                onChange={(e) =>
                  alterarCampo(
                    "descricao",
                    e.target.value
                  )
                }
                placeholder="EX: COMPRA DE TOALHAS"
                style={inputStyle}
              />
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  marginBottom: "6px",
                  fontWeight: "600",
                }}
              >
                Valor
              </label>

              <input
                type="number"
                step="0.01"
                value={form.valor}
                onChange={(e) =>
                  alterarCampo(
                    "valor",
                    e.target.value
                  )
                }
                style={inputStyle}
              />
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  marginBottom: "6px",
                  fontWeight: "600",
                }}
              >
                Forma de pagamento
              </label>

              <select
                value={form.forma_pagamento}
                onChange={(e) =>
                  alterarCampo(
                    "forma_pagamento",
                    e.target.value
                  )
                }
                style={inputStyle}
              >
                <option value="pix">
                  Pix
                </option>

                <option value="dinheiro">
                  Dinheiro
                </option>

                <option value="debito">
                  Débito
                </option>

                <option value="credito">
                  Crédito
                </option>

                <option value="transferencia">
                  Transferência
                </option>

                <option value="outro">
                  Outro
                </option>
              </select>
            </div>

            <button
              type="submit"
              style={{
                ...buttonStyle,
                minHeight: "42px",
                whiteSpace: "nowrap",
              }}
            >
              Registrar Movimentação
            </button>
          </div>
        </form>

        <div className={t.painel}>
          <div className={t.barra}>
            <div><h2>Movimentações do caixa</h2><p>{movimentacoesFiltradas.length} de {movimentacoes.length} registros</p></div>
            <div className={t.ferramentas}>
              <input type="search" aria-label="Pesquisar movimentações" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Pesquisar movimentação..." className={t.busca} />
              <button type="button" onClick={carregarCaixa} disabled={carregando} className={t.botao}>{carregando ? "Carregando..." : "Atualizar"}</button>
            </div>
          </div>
          <div className={t.rolagem}>
            <table className={t.tabela} aria-label="Movimentações do caixa">
              <thead>
                <tr>
                  <th scope="col">ID</th>
                  <th scope="col">Data</th>
                  <th scope="col">Tipo</th>
                  <th scope="col">Descrição</th>
                  <th scope="col">Origem</th>
                  <th scope="col">Status</th>
                  <th scope="col">Pagamento</th>
                  <th scope="col" className={t.numero}>Valor</th>
                </tr>
              </thead>
              <tbody>
                {movimentacoesFiltradas.map((item) => (
                  <tr key={item.id}>
                    <td className={t.id}>{item.id}</td>
                    <td className={t.fixo}>{formatarData(item.data)}</td>
                    <td><span className={`${t.etiqueta} ${item.tipo === "entrada" ? t.positivo : t.negativo}`}>{item.tipo?.toUpperCase()}</span></td>
                    <td className={t.descricao}>{descricaoVisual(item.descricao)}</td>
                    <td>{rotuloOrigemCaixa(item)}</td>
                    <td><span className={`${t.etiqueta} ${item.status === "ATIVO" ? t.positivo : t.negativo}`}>{item.status || "-"}</span></td>
                    <td className={t.fixo}>{String(item.forma_pagamento || "-").toLocaleUpperCase("pt-BR")}</td>
                    <td className={`${t.numero} ${t.fixo} ${t.valor} ${item.tipo === "entrada" ? t.textoVerde : t.textoVermelho}`}>{item.tipo === "entrada" ? "+" : "-"}{" "}{formatarMoeda(item.valor)}</td>
                  </tr>
                ))}
                {movimentacoesFiltradas.length === 0 && (
                  <tr><td colSpan="8" className={t.vazio}>{carregando ? "Carregando movimentações..." : "Nenhuma movimentação encontrada."}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </main>
  );
}