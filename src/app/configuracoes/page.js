"use client";
import ComunicacaoBarbearia from "@/components/ComunicacaoBarbearia";

import { useEffect, useState } from "react";
import api from "@/services/api";
import PreferenciasAlertasBarbSist from "@/components/PreferenciasAlertasBarbSist"; // F2.4C3B

import { listarBarbeiros } from "@/services/barbeiroService";

import {
  obterBarbearia,
  criarBarbearia,
  atualizarBarbearia,
  geocodificarEnderecoBarbearia,
} from "@/services/barbeariaService";

import {
  listarConfiguracoesFuncionamento,
  atualizarConfiguracaoFuncionamento,
} from "@/services/configuracaoFuncionamentoService";

import {
  listarDisponibilidadeBarbeiro,
  atualizarDisponibilidadeBarbeiro,
} from "@/services/barbeiroDisponibilidadeService";

import {
  obterConfiguracaoPortalAdmin,
} from "@/services/portalClienteService";

export default function ConfiguracoesPage() {
  const [abaAtiva, setAbaAtiva] = useState("barbearia");

  const [configuracoes, setConfiguracoes] = useState([]);
  const [barbeiros, setBarbeiros] = useState([]);
  const [barbeiroSelecionado, setBarbeiroSelecionado] = useState("");
  const [disponibilidades, setDisponibilidades] = useState([]);

  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");

  const [barbearia, setBarbearia] = useState({

  id: null,
  slug: "",
  nome: "",
  responsavel: "",
  email: "",
  telefone: "",
  telefone_whatsapp: "",
  cnpj: "",
  endereco: "",
  cidade: "",
  estado: "",
  cep: "",
  instagram: "",
  logo_url: "",
  slogan: "",
  imagem_capa_url: "",
  catalogo_publico_ativo: false,
  latitude: null,
  longitude: null,
  ativa: true,
  created_at: null,
});

const [capturandoLocalizacao, setCapturandoLocalizacao] = useState(false);
const [localizandoEndereco, setLocalizandoEndereco] = useState(false);
const [resultadoGeocodificacao, setResultadoGeocodificacao] = useState(null);

const [barbeariaExiste, setBarbeariaExiste] = useState(false);
const [salvandoBarbearia, setSalvandoBarbearia] = useState(false);
const [linkAgendamento, setLinkAgendamento] = useState("");
const [linkPortalCliente, setLinkPortalCliente] = useState("");
const [configuracaoPortal, setConfiguracaoPortal] = useState({
  permitir_agendamento_portal: false,
  agendamento_exige_plano_cliente: false,
});
const [salvandoConfiguracaoPortal, setSalvandoConfiguracaoPortal] = useState(false);

  const diasSemana = [
    "SEGUNDA",
    "TERÇA",
    "QUARTA",
    "QUINTA",
    "SEXTA",
    "SÁBADO",
    "DOMINGO",
  ];

  useEffect(() => {
    carregarConfiguracoes();
    carregarBarbeiros();
    carregarBarbearia();
    carregarConfiguracaoPortal();
  }, []);

  useEffect(() => {
    if (barbeiroSelecionado) {
      carregarDisponibilidadeBarbeiro(barbeiroSelecionado);
    }
  }, [barbeiroSelecionado]);

  useEffect(() => {
    if (typeof window !== "undefined" && barbearia.slug) {
      const slugSeguro = encodeURIComponent(barbearia.slug);

      setLinkAgendamento(
        `${window.location.origin}/agendar?barbearia=${slugSeguro}`
      );
      setLinkPortalCliente(
        `${window.location.origin}/portal-cliente?barbearia=${slugSeguro}`
      );
    } else {
      setLinkAgendamento("");
      setLinkPortalCliente("");
    }
  }, [barbearia.slug]);

  function limparMensagens() {
    setMensagem("");
    setErro("");
  }

  async function copiarLinkAgendamento() {
    limparMensagens();

    if (!linkAgendamento) {
      setErro(
        "O link ainda não está disponível. Salve primeiro os dados da barbearia."
      );
      return;
    }

    try {
      await navigator.clipboard.writeText(linkAgendamento);
      setMensagem("Link público de agendamento copiado com sucesso.");
    } catch {
      setErro(
        "Não foi possível copiar o link automaticamente. Selecione e copie o endereço manualmente."
      );
    }
  }

  async function copiarLinkPortalCliente() {
    limparMensagens();
    if (!linkPortalCliente) {
      setErro("O link ainda não está disponível. Salve primeiro os dados da barbearia.");
      return;
    }
    try {
      await navigator.clipboard.writeText(linkPortalCliente);
      setMensagem("Link do Portal do Cliente copiado com sucesso.");
    } catch {
      setErro("Não foi possível copiar o link automaticamente. Selecione e copie o endereço manualmente.");
    }
  }

  function compartilharPortalClienteWhatsApp() {
    limparMensagens();
    if (!linkPortalCliente) {
      setErro("O link ainda não está disponível. Salve primeiro os dados da barbearia.");
      return;
    }
    const nomeBarbearia = barbearia.nome || "nossa barbearia";
    const texto = `Olá! Acesse o Portal do Cliente da ${nomeBarbearia} para consultar seus dados, agendamentos, planos e comandas:\n\n${linkPortalCliente}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, "_blank", "noopener,noreferrer");
  }

  function compartilharLinkWhatsApp() {
    limparMensagens();

    if (!linkAgendamento) {
      setErro(
        "O link ainda não está disponível. Salve primeiro os dados da barbearia."
      );
      return;
    }

    const nomeBarbearia =
      barbearia.nome || "nossa barbearia";

    const mensagemWhatsApp =
      `Olá! Agende seu horário na ${nomeBarbearia} pelo link:\n\n` +
      linkAgendamento;

    const urlWhatsApp =
      `https://wa.me/?text=${encodeURIComponent(mensagemWhatsApp)}`;

    window.open(
      urlWhatsApp,
      "_blank",
      "noopener,noreferrer"
    );
  }

  async function carregarConfiguracaoPortal() {
    try {
      const dados = await obterConfiguracaoPortalAdmin();
      setConfiguracaoPortal({
        permitir_agendamento_portal:
          Boolean(dados?.permitir_agendamento_portal),
        agendamento_exige_plano_cliente:
          Boolean(dados?.agendamento_exige_plano_cliente),
      });
    } catch {
      setErro(
        "Não foi possível carregar a configuração do Portal do Cliente.",
      );
    }
  }

  async function salvarConfiguracaoPortal() {
    limparMensagens();
    setSalvandoConfiguracaoPortal(true);

    try {
      const { data: dados } = await api.put(
        "/portal-cliente/admin/configuracao",
        {
          permitir_agendamento_portal:
            configuracaoPortal.permitir_agendamento_portal,
          agendamento_exige_plano_cliente:
            configuracaoPortal.agendamento_exige_plano_cliente,
        },
      );

      setConfiguracaoPortal({
        permitir_agendamento_portal:
          Boolean(dados?.permitir_agendamento_portal),
        agendamento_exige_plano_cliente:
          Boolean(dados?.agendamento_exige_plano_cliente),
      });

      setMensagem(
        "Configuração do Portal do Cliente salva com sucesso.",
      );
    } catch (error) {
      setErro(
        error?.response?.data?.detail ||
          "Não foi possível salvar a configuração do Portal do Cliente.",
      );
    } finally {
      setSalvandoConfiguracaoPortal(false);
    }
  }

  async function carregarConfiguracoes() {
    try {
      const dados = await listarConfiguracoesFuncionamento();
      setConfiguracoes(dados);
    } catch {
      setErro("Erro ao carregar configurações.");
    }
  }

  async function carregarBarbeiros() {
    try {
      const dados = await listarBarbeiros();
      setBarbeiros(dados.filter((b) => b.ativo !== false));
    } catch {
      setErro("Erro ao carregar barbeiros.");
    }
  }

  async function carregarDisponibilidadeBarbeiro(barbeiroId) {
    limparMensagens();

    try {
      const dados = await listarDisponibilidadeBarbeiro(barbeiroId);
      setDisponibilidades(dados);
    } catch {
      setErro("Erro ao carregar disponibilidade do barbeiro.");
    }
  }

  function alterarCampoFuncionamento(index, campo, valor) {
    const copia = [...configuracoes];

    copia[index] = {
      ...copia[index],
      [campo]: valor,
    };

    setConfiguracoes(copia);
  }

  function alterarCampoDisponibilidade(index, campo, valor) {
    const copia = [...disponibilidades];

    copia[index] = {
      ...copia[index],
      [campo]: valor,
    };

    setDisponibilidades(copia);
  }

  async function salvarFuncionamento() {
    limparMensagens();

    try {
      for (const config of configuracoes) {
        await atualizarConfiguracaoFuncionamento(config.id, {
          trabalha: config.trabalha,
          hora_inicio: config.hora_inicio,
          hora_fim: config.hora_fim,
        });
      }

      setMensagem("Configurações de funcionamento salvas com sucesso.");
    } catch {
      setErro("Erro ao salvar configurações de funcionamento.");
    }
  }

  async function salvarDisponibilidadeBarbeiro() {
    limparMensagens();

    if (!barbeiroSelecionado) {
      setErro("Selecione um barbeiro.");
      return;
    }

    try {
      for (const item of disponibilidades) {
        await atualizarDisponibilidadeBarbeiro(item.id, {
          usa_padrao: item.usa_padrao,
          trabalha: item.trabalha,
          hora_inicio: item.hora_inicio,
          hora_fim: item.hora_fim,
        });
      }

      setMensagem("Disponibilidade do barbeiro salva com sucesso.");
    } catch {
      setErro("Erro ao salvar disponibilidade do barbeiro.");
    }
  }

  function aplicarUsoPadraoTodos(valor) {
    const atualizadas = disponibilidades.map((item) => ({
      ...item,
      usa_padrao: valor,
    }));

    setDisponibilidades(atualizadas);
  }

  async function carregarBarbearia() {
  try {
    const dados = await obterBarbearia();

    setBarbearia({
  id: dados.id || null,
  slug: dados.slug || "",
  nome: dados.nome || "",
  responsavel: dados.responsavel || "",
  email: dados.email || "",
  telefone: dados.telefone || "",
  telefone_whatsapp: dados.telefone_whatsapp || "",
  cnpj: dados.cnpj || "",
  endereco: dados.endereco || "",
  cidade: dados.cidade || "",
  estado: dados.estado || "",
  cep: dados.cep || "",
  instagram: dados.instagram || "",
  logo_url: dados.logo_url || "",
  slogan: dados.slogan || "",
  imagem_capa_url: dados.imagem_capa_url || "",
  catalogo_publico_ativo: Boolean(dados.catalogo_publico_ativo),
  latitude: dados.latitude ?? null,
  longitude: dados.longitude ?? null,
  ativa: dados.ativa !== false,
  created_at: dados.created_at || null,
});

    setBarbeariaExiste(true);
  } catch (error) {
    if (error?.response?.status === 404) {
      setBarbeariaExiste(false);
      return;
    }

    setErro("Erro ao carregar os dados da barbearia.");
  }
}


function alterarCampoBarbearia(campo, valor) {
  const camposEndereco = [
    "endereco",
    "cidade",
    "estado",
    "cep",
  ];

  setBarbearia((atual) => {
    const proximo = {
      ...atual,
      [campo]: valor,
    };

    if (
      camposEndereco.includes(campo) &&
      atual[campo] !== valor
    ) {
      proximo.latitude = null;
      proximo.longitude = null;
      proximo.catalogo_publico_ativo = false;
    }

    return proximo;
  });

  if (camposEndereco.includes(campo)) {
    setResultadoGeocodificacao(null);
  }
}


async function localizarBarbeariaPeloEndereco() {
  limparMensagens();

  if (
    !barbearia.endereco.trim() ||
    !barbearia.cidade.trim() ||
    !barbearia.estado.trim()
  ) {
    setErro(
      "Preencha endereço, cidade e estado antes de localizar a barbearia."
    );
    return;
  }

  setLocalizandoEndereco(true);

  try {
    const resultado = await geocodificarEnderecoBarbearia({
      endereco: barbearia.endereco,
      cidade: barbearia.cidade,
      estado: barbearia.estado,
      cep: barbearia.cep || null,
    });

    const latitude = Number(resultado.latitude);
    const longitude = Number(resultado.longitude);

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude)
    ) {
      throw new Error("Coordenadas inválidas.");
    }

    setResultadoGeocodificacao(resultado);

    if (resultado.catalogo_permitido === true) {
      setBarbearia((atual) => ({
        ...atual,
        latitude,
        longitude,
      }));

      setMensagem(
        "Endereço postal validado e localização aprovada para o catálogo público. Confira o resultado e clique em Salvar Alterações para confirmar."
      );
    } else {
      setBarbearia((atual) => ({
        ...atual,
        latitude: null,
        longitude: null,
        catalogo_publico_ativo: false,
      }));

      setErro(
        resultado.nivel_confianca === "CONFERIR"
          ? "O endereço foi encontrado, mas precisa de conferência. Use a localização atual da barbearia se necessário."
          : "A localização encontrada é imprecisa e não será usada no catálogo público. Revise o endereço ou use a localização atual da barbearia."
      );
    }
  } catch (error) {
    const detalhe = error?.response?.data?.detail;

    setErro(
      typeof detalhe === "string"
        ? detalhe
        : "Não foi possível localizar este endereço."
    );
  } finally {
    setLocalizandoEndereco(false);
  }
}


function capturarLocalizacaoBarbearia() {
  limparMensagens();

  if (typeof navigator === "undefined" || !navigator.geolocation) {
    setErro("Este navegador não permite obter a localização atual.");
    return;
  }

  setCapturandoLocalizacao(true);

  navigator.geolocation.getCurrentPosition(
    (posicao) => {
      const latitude = Number(
        posicao.coords.latitude.toFixed(6)
      );
      const longitude = Number(
        posicao.coords.longitude.toFixed(6)
      );

      setBarbearia((atual) => ({
        ...atual,
        latitude,
        longitude,
      }));

      setResultadoGeocodificacao(null);

      setMensagem(
        "Localização capturada. Clique em Salvar Alterações para confirmar."
      );
      setCapturandoLocalizacao(false);
    },
    (falha) => {
      let detalhe =
        "Não foi possível obter a localização atual da barbearia.";

      if (falha?.code === 1) {
        detalhe =
          "Permissão de localização negada. Autorize a localização no navegador e tente novamente.";
      } else if (falha?.code === 2) {
        detalhe =
          "A localização não pôde ser determinada neste dispositivo.";
      } else if (falha?.code === 3) {
        detalhe =
          "A tentativa de obter a localização demorou demais. Tente novamente.";
      }

      setErro(detalhe);
      setCapturandoLocalizacao(false);
    },
    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0,
    }
  );
}


async function salvarBarbearia() {
  limparMensagens();

  if (!barbearia.nome.trim()) {
    setErro("Informe o nome da barbearia.");
    return;
  }

  if (
    barbearia.email &&
    !barbearia.email.includes("@")
  ) {
    setErro("Informe um e-mail válido.");
    return;
  }

  if (
    barbearia.catalogo_publico_ativo &&
    (
      barbearia.latitude == null ||
      barbearia.longitude == null
    )
  ) {
    setErro(
      "Para aparecer no catálogo público, registre primeiro a localização da barbearia."
    );
    return;
  }

  try {
    setSalvandoBarbearia(true);

    let dadosSalvos;

    const {
      id,
      slug,
      created_at,
      ...dadosParaSalvar
    } = barbearia;

    if (barbeariaExiste) {
      dadosSalvos = await atualizarBarbearia(dadosParaSalvar);
    } else {
      dadosSalvos = await criarBarbearia(dadosParaSalvar);
      setBarbeariaExiste(true);
    }

    setBarbearia({
  id: dadosSalvos.id || null,
  slug: dadosSalvos.slug || "",
  nome: dadosSalvos.nome || "",
  responsavel: dadosSalvos.responsavel || "",
  email: dadosSalvos.email || "",
  telefone: dadosSalvos.telefone || "",
  telefone_whatsapp: dadosSalvos.telefone_whatsapp || "",
  cnpj: dadosSalvos.cnpj || "",
  endereco: dadosSalvos.endereco || "",
  cidade: dadosSalvos.cidade || "",
  estado: dadosSalvos.estado || "",
  cep: dadosSalvos.cep || "",
  instagram: dadosSalvos.instagram || "",
  logo_url: dadosSalvos.logo_url || "",
  slogan: dadosSalvos.slogan || "",
  imagem_capa_url: dadosSalvos.imagem_capa_url || "",
  catalogo_publico_ativo: Boolean(dadosSalvos.catalogo_publico_ativo),
  latitude: dadosSalvos.latitude ?? null,
  longitude: dadosSalvos.longitude ?? null,
  ativa: dadosSalvos.ativa !== false,
  created_at: dadosSalvos.created_at || null,
});

    setMensagem("Dados da barbearia salvos com sucesso.");
  } catch (error) {
    const detalhe =
      error?.response?.data?.detail;

    setErro(
      typeof detalhe === "string"
        ? detalhe
        : "Erro ao salvar os dados da barbearia."
    );
  } finally {
    setSalvandoBarbearia(false);
  }
}

  

  const todosUsamPadrao =
    disponibilidades.length > 0 &&
    disponibilidades.every((item) => item.usa_padrao === true);

  const inputTimeStyle = {
    padding: "8px",
    border: "1px solid #d1d5db",
    borderRadius: "6px",
    fontSize: "15px",
  };

  const cardStyle = {
    border: "1px solid #d1d5db",
    borderRadius: "10px",
    padding: "20px",
    marginBottom: "15px",
    background: "#ffffff",
  };

  const buttonStyle = {
    background: "#111827",
    color: "#fff",
    border: "none",
    padding: "12px 20px",
    borderRadius: "8px",
    cursor: "pointer",
  };

  const tabButtonStyle = (ativa) => ({
    border: ativa ? "2px solid #2563eb" : "1px solid #d1d5db",
    background: ativa ? "#eff6ff" : "#ffffff",
    color: "#111827",
    padding: "12px 18px",
    borderRadius: "10px",
    cursor: "pointer",
    fontWeight: ativa ? "bold" : "normal",
  });

  const inputPadraoStyle = {
    width: "100%",
    padding: "10px",
    marginTop: "8px",
    marginBottom: "15px",
    border: "1px solid #d1d5db",
    borderRadius: "6px",
    fontSize: "15px",
   };


   function somenteNumeros(valor) {
  return valor.replace(/\D/g, "");
}


function formatarTelefone(valor) {
  const numeros = somenteNumeros(valor).slice(0, 11);

  if (numeros.length <= 10) {
    return numeros
      .replace(/^(\d{2})(\d)/, "($1) $2")
      .replace(/(\d{4})(\d)/, "$1-$2");
  }

  return numeros
    .replace(/^(\d{2})(\d)/, "($1) $2")
    .replace(/(\d{5})(\d)/, "$1-$2");
}


function formatarWhatsApp(valor) {
  let numeros = somenteNumeros(String(valor ?? "")).slice(0, 13);

  if (numeros.startsWith("55") && numeros.length > 11) {
    numeros = numeros.slice(2);
  }

  numeros = numeros.slice(0, 11);

  if (!numeros) {
    return "";
  }

  const ddd = numeros.slice(0, 2);
  const local = numeros.slice(2);

  if (!local) {
    return `+55 (${ddd}`;
  }

  if (local.length <= 4) {
    return `+55 (${ddd}) ${local}`;
  }

  if (local.length <= 8) {
    return `+55 (${ddd}) ${local.slice(0, 4)}-${local.slice(4)}`;
  }

  return `+55 (${ddd}) ${local.slice(0, 5)}-${local.slice(5)}`;
}


function formatarCnpj(valor) {
  return somenteNumeros(valor)
    .slice(0, 14)
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d)/, "$1-$2");
}


function formatarCep(valor) {
  return somenteNumeros(valor)
    .slice(0, 8)
    .replace(/^(\d{5})(\d)/, "$1-$2");
}


function formatarData(valor) {
  if (!valor) {
    return "Não informado";
  }

  return new Date(valor).toLocaleDateString("pt-BR");
}

const estadosBrasil = [
  "AC",
  "AL",
  "AP",
  "AM",
  "BA",
  "CE",
  "DF",
  "ES",
  "GO",
  "MA",
  "MT",
  "MS",
  "MG",
  "PA",
  "PB",
  "PR",
  "PE",
  "PI",
  "RJ",
  "RN",
  "RS",
  "RO",
  "RR",
  "SC",
  "SP",
  "SE",
  "TO",
];


  return (
    <main style={{ padding: "30px" }}>
      <h1>Configurações</h1>

      <div
        style={{
          display: "flex",
          gap: "12px",
          marginBottom: "25px",
          flexWrap: "wrap",
        }}
      >
        <button
          type="button"
          onClick={() => setAbaAtiva("barbearia")}
          style={tabButtonStyle(abaAtiva === "barbearia")}
        >
          🏢 Empresa
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("funcionamento")}
          style={tabButtonStyle(abaAtiva === "funcionamento")}
        >
          🕒 Funcionamento
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("disponibilidade")}
          style={tabButtonStyle(abaAtiva === "disponibilidade")}
        >
          ✂️ Disponibilidade dos Barbeiros
        </button>
        <button type="button" onClick={() => setAbaAtiva("alertas")}
          style={tabButtonStyle(abaAtiva === "alertas")}>
          🔔 Alertas sonoros
        </button>
      </div>

      {mensagem && (
        <div
          style={{
            background: "#d1fae5",
            padding: "12px",
            marginBottom: "20px",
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
            padding: "12px",
            marginBottom: "20px",
            borderRadius: "8px",
          }}
        >
          {erro}
        </div>
      )}

      {abaAtiva === "alertas" && <PreferenciasAlertasBarbSist />}

      {abaAtiva === "barbearia" && (
  <section>
    <h2>Empresa / Barbearia</h2>

    <p
      style={{
        color: "#6b7280",
        marginTop: "-6px",
        marginBottom: "20px",
      }}
    >
      Cadastre e mantenha atualizadas as informações da empresa, utilizadas na agenda online, relatórios, identidade visual e comunicação com os clientes.
    </p>

    <div
      style={{
        display: "grid",
        gridTemplateColumns:
          "repeat(auto-fit, minmax(180px, 1fr))",
        gap: "12px",
        maxWidth: "1000px",
        marginBottom: "20px",
      }}
    >
      <div
        style={{
          ...cardStyle,
          marginBottom: 0,
          padding: "16px",
        }}
      >
        <div style={{ color: "#6b7280", fontSize: "13px" }}>
          Empresa
        </div>

        <strong>{barbearia.nome || "Não cadastrada"}</strong>
      </div>

      <div
        style={{
          ...cardStyle,
          marginBottom: 0,
          padding: "16px",
        }}
      >
        <div style={{ color: "#6b7280", fontSize: "13px" }}>
          Status
        </div>

        <strong
          style={{
            color: barbearia.ativa
              ? "#15803d"
              : "#b91c1c",
          }}
        >
          {barbearia.ativa ? "● Ativa" : "● Inativa"}
        </strong>
      </div>

      <div
        style={{
          ...cardStyle,
          marginBottom: 0,
          padding: "16px",
        }}
      >
        <div style={{ color: "#6b7280", fontSize: "13px" }}>
          Cadastro
        </div>

        <strong>{formatarData(barbearia.created_at)}</strong>
      </div>

      <div
        style={{
          ...cardStyle,
          marginBottom: 0,
          padding: "16px",
        }}
      >
        <div style={{ color: "#6b7280", fontSize: "13px" }}>
          Identificador
        </div>

        <strong>{barbearia.id || "—"}</strong>
      </div>
    </div>

        <div
          style={{
            ...cardStyle,
            maxWidth: "1000px",
            background: "#f8fafc",
            border: "1px solid #bfdbfe",
          }}
        >
          <h3 style={{ marginTop: 0, marginBottom: "8px" }}>
            🌐 Link Público de Agendamento
          </h3>

          <p
            style={{
              color: "#6b7280",
              marginTop: 0,
              marginBottom: "16px",
              lineHeight: 1.5,
            }}
          >
            Copie este endereço e envie aos clientes para que eles possam
            realizar agendamentos online.
          </p>

          {linkAgendamento ? (
            <>
              <input
                type="text"
                value={linkAgendamento}
                readOnly
                onFocus={(e) => e.target.select()}
                style={{
                  ...inputPadraoStyle,
                  marginBottom: "12px",
                  background: "#ffffff",
                  cursor: "text",
                }}
              />

              <div
                style={{
                  display: "flex",
                  gap: "10px",
                  flexWrap: "wrap",
                }}
              >
                <button
                  type="button"
                  onClick={copiarLinkAgendamento}
                  style={buttonStyle}
                >
                  📋 Copiar Link
                </button>

                <button
                  type="button"
                  onClick={() =>
                    window.open(
                      linkAgendamento,
                      "_blank",
                      "noopener,noreferrer"
                    )
                  }
                  style={{
                    ...buttonStyle,
                    background: "#2563eb",
                  }}
                >
                  🌐 Abrir Link
                </button>
                <button
                  type="button"
                  onClick={compartilharLinkWhatsApp}
                  style={{
                    ...buttonStyle,
                    background: "#16a34a",
                  }}
                >
                  📱 Compartilhar no WhatsApp
                </button>
              </div>
            </>
          ) : (
            <div
              style={{
                padding: "14px",
                borderRadius: "8px",
                background: "#fef3c7",
                color: "#92400e",
              }}
            >
              O link será gerado após o cadastro da barbearia possuir um
              identificador público.
            </div>
          )}
        </div>

        <div
          style={{
            ...cardStyle,
            maxWidth: "1000px",
            background: "#eff6ff",
            border: "1px solid #93c5fd",
          }}
        >
          <h3 style={{ marginTop: 0, marginBottom: "8px" }}>
            👤 Portal do Cliente
          </h3>
          <p style={{ color: "#475569", marginTop: 0, marginBottom: "16px", lineHeight: 1.5 }}>
            Compartilhe este link para seus clientes acessarem agendamentos,
            planos, pagamentos e comandas da {barbearia.nome || "barbearia"}.
          </p>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
              padding: "14px",
              marginBottom: "16px",
              borderRadius: "10px",
              border: "1px solid #bae6fd",
              background: "#f0f9ff",
            }}
          >
            <div style={{
  display: "flex",
  flexDirection: "column",
  gap: "12px",
  flex: "1 1 320px",
}}>
  {/* BARBSIST_F6B_MODO_UNICO_AGENDAMENTO */}
  <strong style={{ fontSize: "14px" }}>
    Modalidade de agendamento online
  </strong>

  {[
    {
      valor: "desativado",
      titulo: "Não permitir agendamento online",
      descricao: "A agenda permanece disponível para uso interno.",
    },
    {
      valor: "aberto",
      titulo: "Permitir agendamento online para todos os clientes",
      descricao: "Mantém o agendamento público tradicional.",
    },
    {
      valor: "assinantes",
      titulo: "Permitir agendamento online somente para assinantes de pacotes",
      descricao: "Exige cliente autenticado e pacote de serviços válido.",
    },
  ].map((opcao) => {
    const modoAtual = !configuracaoPortal.permitir_agendamento_portal
      ? "desativado"
      : configuracaoPortal.agendamento_exige_plano_cliente
        ? "assinantes"
        : "aberto";

    return (
      <label
        key={opcao.valor}
        style={{
          display: "flex",
          alignItems: "flex-start",
          gap: "10px",
          cursor: "pointer",
        }}
      >
        <input
          type="radio"
          name="modalidade_agendamento_portal"
          value={opcao.valor}
          checked={modoAtual === opcao.valor}
          onChange={() =>
            setConfiguracaoPortal((anterior) => ({
              ...anterior,
              permitir_agendamento_portal:
                opcao.valor !== "desativado",
              agendamento_exige_plano_cliente:
                opcao.valor === "assinantes",
            }))
          }
        />
        <span style={{
          display: "flex",
          flexDirection: "column",
          gap: "4px",
        }}>
          <span style={{ fontWeight: 600 }}>
            {opcao.titulo}
          </span>
          <span style={{
            fontSize: "13px",
            color: "#475569",
            lineHeight: 1.5,
          }}>
            {opcao.descricao}
          </span>
        </span>
      </label>
    );
  })}
</div>

            <button
              type="button"
              onClick={salvarConfiguracaoPortal}
              disabled={salvandoConfiguracaoPortal}
              style={{
                ...buttonStyle,
                background: "#0284c7",
                opacity: salvandoConfiguracaoPortal ? 0.65 : 1,
              }}
            >
              {salvandoConfiguracaoPortal
                ? "Salvando..."
                : "Salvar configuração do Portal"}
            </button>
          </div>

          {linkPortalCliente ? (
            <>
              <input
                type="text"
                value={linkPortalCliente}
                readOnly
                onFocus={(e) => e.target.select()}
                style={{ ...inputPadraoStyle, marginBottom: "12px", background: "#ffffff", cursor: "text" }}
              />
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <button type="button" onClick={copiarLinkPortalCliente} style={buttonStyle}>
                  📋 Copiar Portal do Cliente
                </button>
                <button
                  type="button"
                  onClick={() => window.open(linkPortalCliente, "_blank", "noopener,noreferrer")}
                  style={{ ...buttonStyle, background: "#2563eb" }}
                >
                  🌐 Abrir Portal
                </button>
                <button
                  type="button"
                  onClick={compartilharPortalClienteWhatsApp}
                  style={{ ...buttonStyle, background: "#16a34a" }}
                >
                  📱 Compartilhar no WhatsApp
                </button>
              </div>
            </>
          ) : (
            <div style={{ padding: "14px", borderRadius: "8px", background: "#fef3c7", color: "#92400e" }}>
              O link será gerado após o cadastro da barbearia possuir um identificador público.
            </div>
          )}
        </div>

    <div
      style={{
        ...cardStyle,
        maxWidth: "1000px",
        border: "1px solid #bfdbfe",
        background: "#f8fbff",
      }}
    >
      <h3 style={{ marginTop: 0, marginBottom: "8px" }}>
        📍 Presença pública no BarbSist
      </h3>

      <p
        style={{
          color: "#475569",
          marginTop: 0,
          marginBottom: "16px",
          lineHeight: 1.5,
        }}
      >
        Defina se clientes próximos poderão encontrar sua barbearia
        no catálogo público do BarbSist. A localização é usada para
        ordenar as barbearias pela distância em quilômetros.
      </p>

      <label
        style={{
          display: "flex",
          alignItems: "flex-start",
          gap: "10px",
          marginBottom: "16px",
          cursor: barbeariaExiste ? "pointer" : "not-allowed",
        }}
      >
        <input
          type="checkbox"
          checked={Boolean(barbearia.catalogo_publico_ativo)}
          disabled={
            !barbeariaExiste ||
            barbearia.latitude == null ||
            barbearia.longitude == null
          }
          onChange={(evento) =>
            alterarCampoBarbearia(
              "catalogo_publico_ativo",
              evento.target.checked
            )
          }
        />

        <span>
          <strong>Exibir minha barbearia no catálogo público</strong>
          <br />
          <span style={{ color: "#64748b", fontSize: "14px" }}>
            Ative somente depois de confirmar a localização.
            Desmarcado, seu estabelecimento não aparecerá na busca
            pública por proximidade.
          </span>
        </span>
      </label>

      <div
        style={{
          display: "flex",
          gap: "12px",
          flexWrap: "wrap",
          alignItems: "center",
          marginBottom: "12px",
        }}
      >
        <button
          type="button"
          onClick={localizarBarbeariaPeloEndereco}
          disabled={localizandoEndereco || !barbeariaExiste}
          style={{
            ...buttonStyle,
            background: "#2563eb",
            opacity:
              localizandoEndereco || !barbeariaExiste ? 0.65 : 1,
          }}
        >
          {localizandoEndereco
            ? "Localizando endereço..."
            : "🔎 Localizar pelo endereço"}
        </button>

        <button
          type="button"
          onClick={capturarLocalizacaoBarbearia}
          disabled={capturandoLocalizacao || !barbeariaExiste}
          style={{
            ...buttonStyle,
            background: "#475569",
            opacity:
              capturandoLocalizacao || !barbeariaExiste ? 0.65 : 1,
          }}
        >
          {capturandoLocalizacao
            ? "Obtendo localização..."
            : "📌 Usar minha localização atual"}
        </button>

        <strong
          style={{
            color:
              barbearia.latitude != null &&
              barbearia.longitude != null
                ? "#15803d"
                : "#92400e",
          }}
        >
          {barbearia.latitude != null &&
          barbearia.longitude != null
            ? "● Localização definida"
            : "● Localização ainda não definida"}
        </strong>
      </div>

      <p
        style={{
          color: "#64748b",
          fontSize: "13px",
          marginTop: 0,
          marginBottom: "12px",
          lineHeight: 1.45,
        }}
      >
        Recomendado: localize pelo endereço cadastrado. Se usar a
        localização atual, faça a captura estando fisicamente na
        barbearia. Depois clique em Salvar Alterações.
      </p>

      {resultadoGeocodificacao && (
        <div
          style={{
            padding: "12px",
            borderRadius: "8px",
            background:
              resultadoGeocodificacao.catalogo_permitido === true
                ? "#ecfdf5"
                : resultadoGeocodificacao.nivel_confianca === "CONFERIR"
                  ? "#fffbeb"
                  : "#fef2f2",
            color:
              resultadoGeocodificacao.catalogo_permitido === true
                ? "#166534"
                : resultadoGeocodificacao.nivel_confianca === "CONFERIR"
                  ? "#92400e"
                  : "#991b1b",
            marginBottom: "12px",
            lineHeight: 1.45,
          }}
        >
          <strong>Endereço postal validado (ViaCEP):</strong>
          <br />
          {resultadoGeocodificacao.endereco_postal}

          <strong
            style={{
              display: "block",
              marginTop: "8px",
            }}
          >
            Coordenada encontrada (Geoapify):
          </strong>
          {resultadoGeocodificacao.endereco_formatado}

          {resultadoGeocodificacao.confianca != null && (
            <>
              <br />
              <span style={{ fontSize: "13px" }}>
                Confiança técnica da Geoapify (informativa):{" "}
                {Math.round(
                  Number(resultadoGeocodificacao.confianca) * 100
                )}%
                {" — "}
                {resultadoGeocodificacao.nivel_confianca}
              </span>
            </>
          )}

          {Array.isArray(resultadoGeocodificacao.validacoes) &&
            resultadoGeocodificacao.validacoes.length > 0 && (
              <div style={{ marginTop: "8px", fontSize: "13px" }}>
                {resultadoGeocodificacao.validacoes.map(
                  (validacao) => (
                    <div key={validacao}>
                      {validacao}
                    </div>
                  )
                )}
              </div>
            )}

          <div style={{ marginTop: "8px", fontWeight: 700 }}>
            {resultadoGeocodificacao.catalogo_permitido === true
              ? "✓ Endereço postal validado e localização aprovada para o catálogo público"
              : "⚠ Localização não liberada para o catálogo público"}
          </div>
        </div>
      )}

      {barbearia.catalogo_publico_ativo &&
        (
          barbearia.latitude == null ||
          barbearia.longitude == null
        ) && (
          <div
            style={{
              padding: "12px",
              borderRadius: "8px",
              background: "#fef3c7",
              color: "#92400e",
              marginBottom: "12px",
            }}
          >
            Para ativar o catálogo público, registre a localização
            da barbearia.
          </div>
        )}

      <div
        style={{
          padding: "12px",
          borderRadius: "8px",
          background: "#eff6ff",
          color: "#1e3a8a",
          lineHeight: 1.45,
        }}
      >
        <strong>Agendamento online é uma configuração independente.</strong>
        {" "}A barbearia pode aparecer no catálogo público mesmo com
        o agendamento online desativado.
      </div>
    </div>

    <ComunicacaoBarbearia barbearia={barbearia} linkAgendamento={linkAgendamento}/>
    <div style={{ ...cardStyle, maxWidth: "1000px" }}>
      <h3 style={{ marginTop: 0 }}>Dados cadastrais</h3>

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(280px, 1fr))",
          gap: "0 20px",
        }}
      >
        <div>
          <label>Nome da Barbearia *</label>
          <input
            value={barbearia.nome}
            onChange={(e) =>
              alterarCampoBarbearia(
                "nome",
                e.target.value
              )
            }
            placeholder="Nome fantasia da barbearia"
            style={inputPadraoStyle}
          />
        </div>

        <div>
          <label>Responsável</label>
          <input
            value={barbearia.responsavel}
            onChange={(e) =>
              alterarCampoBarbearia(
                "responsavel",
                e.target.value
              )
            }
            placeholder="Nome do proprietário ou responsável"
            style={inputPadraoStyle}
          />
        </div>

        <div>
          <label>E-mail</label>
          <input
            type="email"
            value={barbearia.email}
            onChange={(e) =>
              alterarCampoBarbearia(
                "email",
                e.target.value
              )
            }
            placeholder="contato@barbearia.com.br"
            style={inputPadraoStyle}
          />
        </div>

        <div>
          <label>Telefone</label>
          <input
            value={barbearia.telefone}
            onChange={(e) =>
              alterarCampoBarbearia(
                "telefone",
                formatarTelefone(e.target.value)
              )
            }
            placeholder="Ex.: 11999999999"
            style={inputPadraoStyle}
          />
        </div>

        <div>
          <label>Telefone WhatsApp</label>
          <input
            value={barbearia.telefone_whatsapp}
            onChange={(e) =>
              alterarCampoBarbearia(
                "telefone_whatsapp",
                formatarWhatsApp(e.target.value)
              )
            }
            placeholder="Ex.: +55 (11) 99999-9999"
            style={inputPadraoStyle}
          />
        </div>

        <div>
          <label>CNPJ</label>
          <input
            value={barbearia.cnpj}
            onChange={(e) =>
              alterarCampoBarbearia(
                "cnpj",
                formatarCnpj(e.target.value)
              )
            }
            placeholder="00.000.000/0001-00"
            style={inputPadraoStyle}
          />
        </div>
      </div>

      <hr
        style={{
          border: 0,
          borderTop: "1px solid #e5e7eb",
          margin: "15px 0 25px",
        }}
      />

      <h3>Endereço</h3>

      <div>
        <label>Endereço completo</label>
        <input
          value={barbearia.endereco}
          onChange={(e) =>
            alterarCampoBarbearia(
              "endereco",
              e.target.value
            )
          }
          placeholder="Rua, número e complemento"
          style={inputPadraoStyle}
        />
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "0 20px",
        }}
      >
        <div>
          <label>Cidade</label>
          <input
            value={barbearia.cidade}
            onChange={(e) =>
              alterarCampoBarbearia(
                "cidade",
                e.target.value
              )
            }
            placeholder="Cidade"
            style={inputPadraoStyle}
          />
        </div>

        <div>
          <label>Estado</label>
          <select
            value={barbearia.estado}
            onChange={(e) =>
              alterarCampoBarbearia(
                "estado",
                e.target.value
              )
            }
            style={inputPadraoStyle}
          >
            <option value="">Selecione</option>

            {estadosBrasil.map((estado) => (
              <option key={estado} value={estado}>
                {estado}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label>CEP</label>
          <input
            value={barbearia.cep}
            onChange={(e) =>
              alterarCampoBarbearia(
                "cep",
                formatarCep(e.target.value)
              )
            }
            placeholder="00000-000"
            style={inputPadraoStyle}
          />
        </div>
      </div>

      <hr
        style={{
          border: 0,
          borderTop: "1px solid #e5e7eb",
          margin: "15px 0 25px",
        }}
      />

      <h3>Identidade visual</h3>

      <label>Slogan da Barbearia</label>
      <input
        value={barbearia.slogan}
        onChange={(e) =>
          alterarCampoBarbearia(
            "slogan",
            e.target.value
          )
        }
        placeholder="Ex.: Corte, barba e estilo para quem valoriza presença."
        style={inputPadraoStyle}
      />

      <label>Instagram</label>
      <input
        value={barbearia.instagram}
        onChange={(e) =>
          alterarCampoBarbearia(
            "instagram",
            e.target.value
          )
        }
        placeholder="@suaBarbearia"
        style={inputPadraoStyle}
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(300px, 1fr))",
          gap: "20px",
          alignItems: "start",
        }}
      >
        <div>
          <label>Logo URL</label>

          <input
            value={barbearia.logo_url}
            onChange={(e) =>
              alterarCampoBarbearia(
                "logo_url",
                e.target.value
              )
            }
            placeholder="Informe a URL da logo"
            style={inputPadraoStyle}
          />

          <div
            style={{
              minHeight: "220px",
              border: "1px dashed #d1d5db",
              borderRadius: "10px",
              padding: "15px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "#f9fafb",
            }}
          >
            {barbearia.logo_url ? (
              <img
                src={barbearia.logo_url}
                alt="Logo da barbearia"
                style={{
                  maxWidth: "220px",
                  maxHeight: "180px",
                  objectFit: "contain",
                }}
              />
            ) : (
              <span style={{ color: "#9ca3af" }}>
                🖼️

                Nenhuma logo informada
              </span>
            )}
          </div>
        </div>

        <div>
          <label>Imagem de Capa URL</label>

          <input
            value={barbearia.imagem_capa_url}
            onChange={(e) =>
              alterarCampoBarbearia(
                "imagem_capa_url",
                e.target.value
              )
            }
            placeholder="Informe a URL da imagem de capa"
            style={inputPadraoStyle}
          />

          <div
            style={{
              minHeight: "150px",
              border: "1px dashed #d1d5db",
              borderRadius: "10px",
              overflow: "hidden",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "#f9fafb",
            }}
          >
            {barbearia.imagem_capa_url ? (
              <img
                src={barbearia.imagem_capa_url}
                alt="Imagem de capa da barbearia"
                style={{
                  width: "100%",
                  height: "180px",
                  objectFit: "cover",
                }}
              />
            ) : (
              <span style={{ color: "#9ca3af" }}>
                Nenhuma imagem de capa informada
              </span>
            )}
          </div>
        </div>
      </div>

      <p
        style={{
          color: "#6b7280",
          fontSize: "13px",
          marginTop: "25px",
          marginBottom: "18px",
        }}
      >
        * Campo obrigatório.
      </p>

      <button
        type="button"
        onClick={salvarBarbearia}
        disabled={salvandoBarbearia}
        style={{
          ...buttonStyle,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "8px",
          minWidth: "230px",
          opacity: salvandoBarbearia ? 0.65 : 1,
          cursor: salvandoBarbearia
            ? "not-allowed"
            : "pointer",
        }}
      >
        {salvandoBarbearia
          ? "Salvando alterações..."
          : "💾 Salvar Alterações"}
      </button>

      </div>
      </section>
      )}

      {abaAtiva === "funcionamento" && (
        <section>
          <h2>Funcionamento da Barbearia</h2>

          {configuracoes.map((config, index) => (
            <div key={config.id} style={cardStyle}>
              <h3>{diasSemana[config.dia_semana]}</h3>

              <label>
                <input
                  type="checkbox"
                  checked={config.trabalha}
                  onChange={(e) =>
                    alterarCampoFuncionamento(
                      index,
                      "trabalha",
                      e.target.checked
                    )
                  }
                />
                {" "}Trabalha neste dia
              </label>

              <div
                style={{
                  display: "flex",
                  gap: "20px",
                  marginTop: "15px",
                }}
              >
                <div>
                  <label>Início</label>
                  <br />

                  <input
                    type="time"
                    value={config.hora_inicio}
                    disabled={!config.trabalha}
                    onChange={(e) =>
                      alterarCampoFuncionamento(
                        index,
                        "hora_inicio",
                        e.target.value
                      )
                    }
                    style={inputTimeStyle}
                  />
                </div>

                <div>
                  <label>Fim</label>
                  <br />

                  <input
                    type="time"
                    value={config.hora_fim}
                    disabled={!config.trabalha}
                    onChange={(e) =>
                      alterarCampoFuncionamento(
                        index,
                        "hora_fim",
                        e.target.value
                      )
                    }
                    style={inputTimeStyle}
                  />
                </div>
              </div>
            </div>
          ))}

          <button onClick={salvarFuncionamento} style={buttonStyle}>
            Salvar Funcionamento
          </button>
        </section>
      )}

      {abaAtiva === "disponibilidade" && (
        <section>
          <h2>Disponibilidade dos Barbeiros</h2>

          <div style={{ ...cardStyle, maxWidth: "700px" }}>
            <label>Selecione o barbeiro</label>
            <br />

            <select
              value={barbeiroSelecionado}
              onChange={(e) => setBarbeiroSelecionado(e.target.value)}
              style={{
                width: "100%",
                padding: "10px",
                marginTop: "8px",
                border: "1px solid #d1d5db",
                borderRadius: "6px",
                fontSize: "15px",
              }}
            >
              <option value="">Selecione</option>

              {barbeiros.map((barbeiro) => (
                <option key={barbeiro.id} value={barbeiro.id}>
                  {barbeiro.nome}
                </option>
              ))}
            </select>
          </div>

          {barbeiroSelecionado && disponibilidades.length > 0 && (
            <>
              <div style={{ ...cardStyle, background: "#f9fafb" }}>
                <label>
                  <input
                    type="checkbox"
                    checked={todosUsamPadrao}
                    onChange={(e) => aplicarUsoPadraoTodos(e.target.checked)}
                  />
                  {" "}Usar horário padrão da barbearia para todos os dias
                </label>

                <p style={{ color: "#6b7280", marginTop: "8px" }}>
                  Se marcado, este barbeiro seguirá automaticamente os horários
                  definidos em Funcionamento da Barbearia.
                </p>
              </div>

              {!todosUsamPadrao &&
                disponibilidades.map((item, index) => (
                  <div key={item.id} style={cardStyle}>
                    <h3>{diasSemana[item.dia_semana]}</h3>

                    <label>
                      <input
                        type="checkbox"
                        checked={item.usa_padrao}
                        onChange={(e) =>
                          alterarCampoDisponibilidade(
                            index,
                            "usa_padrao",
                            e.target.checked
                          )
                        }
                      />
                      {" "}Usar horário padrão neste dia
                    </label>

                    {!item.usa_padrao && (
                      <>
                        <br />
                        <br />

                        <label>
                          <input
                            type="checkbox"
                            checked={item.trabalha}
                            onChange={(e) =>
                              alterarCampoDisponibilidade(
                                index,
                                "trabalha",
                                e.target.checked
                              )
                            }
                          />
                          {" "}Trabalha neste dia
                        </label>

                        <div
                          style={{
                            display: "flex",
                            gap: "20px",
                            marginTop: "15px",
                          }}
                        >
                          <div>
                            <label>Início</label>
                            <br />

                            <input
                              type="time"
                              value={item.hora_inicio}
                              disabled={!item.trabalha}
                              onChange={(e) =>
                                alterarCampoDisponibilidade(
                                  index,
                                  "hora_inicio",
                                  e.target.value
                                )
                              }
                              style={inputTimeStyle}
                            />
                          </div>

                          <div>
                            <label>Fim</label>
                            <br />

                            <input
                              type="time"
                              value={item.hora_fim}
                              disabled={!item.trabalha}
                              onChange={(e) =>
                                alterarCampoDisponibilidade(
                                  index,
                                  "hora_fim",
                                  e.target.value
                                )
                              }
                              style={inputTimeStyle}
                            />
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                ))}

              <button onClick={salvarDisponibilidadeBarbeiro} style={buttonStyle}>
                Salvar Disponibilidade do Barbeiro
              </button>
            </>
          )}
        </section>
      )}
    </main>
  );
}
