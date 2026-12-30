"use client";
import { useEffect, useRef, useState } from "react";
import { numeroWhatsAppBrasil } from "@/utils/telefoneBrasil";
import { buscarConfiguracaoPush, salvarConfiguracaoPush, buscarSuportePush } from "@/services/pushService";

const S = {
  shell: { border: "1px solid #cbd5e1", borderRadius: 16, padding: "clamp(14px, 2vw, 24px)", margin: "20px 0", background: "#fff", color: "#0f172a", minWidth: 0 },
  section: { border: "1px solid #dbe4ee", borderRadius: 12, padding: "clamp(12px, 1.5vw, 18px)", background: "#f8fafc", minWidth: 0 },
  title: { fontSize: 22, fontWeight: 800, margin: "0 0 14px", lineHeight: 1.3 },
  heading: { fontSize: 17, fontWeight: 750, margin: "0 0 8px", lineHeight: 1.4 },
  description: { color: "#475569", fontSize: 14, lineHeight: 1.55, margin: "0 0 14px", overflowWrap: "anywhere" },
  label: { display: "block", fontSize: 14, fontWeight: 650, margin: "0 0 7px" },
  field: { boxSizing: "border-box", display: "block", width: "100%", border: "1px solid #cbd5e1", borderRadius: 8, background: "#fff", padding: "10px 12px", color: "#0f172a", font: "inherit", fontSize: 14, lineHeight: 1.5 },
  button: { display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: 42, maxWidth: "100%", boxSizing: "border-box", padding: "10px 15px", border: "1px solid transparent", borderRadius: 8, font: "inherit", fontSize: 14, fontWeight: 700, cursor: "pointer", textDecoration: "none", whiteSpace: "normal", textAlign: "center" },
  primary: { background: "#166534", color: "#fff", border: "1px solid #166534" },
  secondary: { background: "#fff", color: "#1d4ed8", border: "1px solid #93c5fd" },
  disabled: { opacity: 0.55, cursor: "not-allowed" },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))", gap: 12 },
  card: { minWidth: 0, border: "1px solid #dbe4ee", background: "#fff", borderRadius: 10, padding: 12 },
  row: { display: "flex", alignItems: "center", flexWrap: "wrap", gap: 10, marginTop: 10 },
  check: { display: "flex", alignItems: "flex-start", gap: 10, margin: "8px 0", padding: "10px 12px", background: "#fff", border: "1px solid #e2e8f0", borderRadius: 8, cursor: "pointer", fontSize: 14, lineHeight: 1.4 },
  metric: { padding: "8px 12px", margin: 0, border: "1px solid #dbe4ee", borderRadius: 8, background: "#fff", fontSize: 14 },
};

const CHECKS = [
  ["ativo", "Habilitar notificações automáticas"],
  ["lembrete24", "Lembrete de 24 horas"],
  ["lembrete1", "Lembrete de 1 hora"],
];

function preferencias(c) {
  return { fuso: c?.fuso || "", ativo: c?.ativo === true, lembrete24: c?.lembrete24 === true, lembrete1: c?.lembrete1 === true };
}

function respostaValida(c) {
  return Boolean(c && (c.fuso === null || typeof c.fuso === "string") &&
    typeof c.ativo === "boolean" && typeof c.lembrete24 === "boolean" &&
    typeof c.lembrete1 === "boolean" && Array.isArray(c.fusos));
}

function mesmasPreferencias(a, b) {
  if (!a || !b) return false;
  const x = preferencias(a), y = preferencias(b);
  return Object.keys(x).every((k) => x[k] === y[k]);
}

function mensagemErro(e, fallback) {
  const detail = e?.response?.data?.detail;
  return typeof detail === "string" && detail.trim() ? detail : fallback;
}

function Aviso({ aviso }) {
  if (!aviso) return null;
  const ok = aviso.tipo === "ok";
  const erro = aviso.tipo === "erro";
  return (
    <p role={erro ? "alert" : "status"} style={{
      margin: "10px 0 0", padding: "10px 12px", borderRadius: 8, fontSize: 14, fontWeight: 600,
      overflowWrap: "anywhere", background: ok ? "#dcfce7" : erro ? "#fef2f2" : "#eff6ff",
      color: ok ? "#166534" : erro ? "#991b1b" : "#1e40af",
      border: "1px solid " + (ok ? "#86efac" : erro ? "#fecaca" : "#bfdbfe"),
    }}>{aviso.texto}</p>
  );
}

function CampoCopia({ label, text, action, rows = 3 }) {
  const [aviso, setAviso] = useState(null);
  async function copiar() {
    try {
      await navigator.clipboard.writeText(text);
      setAviso({ tipo: "ok", texto: "Texto copiado." });
    } catch {
      setAviso({ tipo: "erro", texto: "Selecione e copie o texto manualmente." });
    }
  }
  return (
    <div style={S.card}>
      <label style={S.label}>
        {label}
        <textarea readOnly rows={rows} style={{ ...S.field, marginTop: 7, resize: "vertical" }} value={text} />
      </label>
      <button type="button" style={{ ...S.button, ...S.secondary }} onClick={copiar}>{action}</button>
      <Aviso aviso={aviso} />
    </div>
  );
}

export default function ComunicacaoBarbearia({ barbearia, linkAgendamento }) {
  const [cfg, setCfg] = useState(null);
  const [gravada, setGravada] = useState(null);
  const [apoio, setApoio] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [busy, setBusy] = useState(false);
  const [origem, setOrigem] = useState("");
  const salvando = useRef(false);

  async function carregar() {
    setCarregando(true);
    setAviso(null);
    try {
      const atual = await buscarConfiguracaoPush();
      if (!respostaValida(atual)) throw new Error("Configuração indisponível.");
      setCfg(atual);
      setGravada(preferencias(atual));
    } catch (e) {
      setGravada(null);
      setAviso({ tipo: "erro", texto: mensagemErro(e, "Não foi possível consultar as preferências.") });
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    setOrigem(window.location.origin);
    carregar();
    buscarSuportePush().then(setApoio).catch(() => {});
  }, []);

  const telefone = numeroWhatsAppBrasil(barbearia?.telefone_whatsapp);
  const link = linkAgendamento || (origem && barbearia?.slug ? origem + "/agendar?barbearia=" + encodeURIComponent(barbearia.slug) : "");
  const saudacao = "Olá! Seja bem-vindo(a) à " + (barbearia?.nome || "nossa barbearia") + ". " + (link ? "Agende ou acompanhe seu atendimento: " + link : "Em breve enviaremos o link de agendamento.");
  const ausencia = "Olá! No momento estamos em atendimento ou fora do horário. " + (link ? "Você pode acessar nossa agenda online: " + link : "Retornaremos assim que possível.");
  const portal = origem && barbearia?.slug ? origem + "/portal-cliente?barbearia=" + encodeURIComponent(barbearia.slug) : "";
  const respostas = [
    ["/agendar", "Escolha o serviço, profissional e horário em nossa agenda online: " + link],
    ["/servicos", "Consulte os serviços disponíveis e seus valores na nossa agenda online: " + link],
    ["/portal", "Acesse seu Portal do Cliente: " + portal],
  ].filter(([atalho]) => atalho === "/portal" ? Boolean(portal) : Boolean(link));

  function atualizar(key, value) {
    setCfg((prev) => ({ ...prev, [key]: value }));
    setAviso(null);
  }

  async function salvar() {
    if (!cfg?.fuso || salvando.current) return;
    salvando.current = true;
    setBusy(true);
    setAviso(null);
    const pedido = preferencias(cfg);
    let putOk = false;
    try {
      await salvarConfiguracaoPush(pedido);
      putOk = true;
      const confirmado = await buscarConfiguracaoPush();
      if (!respostaValida(confirmado)) throw new Error("Confirmação indisponível.");
      setCfg(confirmado);
      setGravada(preferencias(confirmado));
      if (!mesmasPreferencias(pedido, confirmado)) {
        setAviso({ tipo: "erro", texto: "O servidor retornou preferências diferentes. Confira os valores e tente novamente." });
        return;
      }
      setAviso({ tipo: "ok", texto: "Preferências salvas e confirmadas pelo servidor." });
    } catch (e) {
      setGravada(null);
      setAviso({ tipo: "erro", texto: mensagemErro(e, putOk
        ? "Preferências enviadas, mas não foi possível confirmar a gravação. Consulte novamente antes de ativar o dispositivo."
        : "Não foi possível confirmar o salvamento. Consulte novamente ou tente salvar.") });
    } finally {
      salvando.current = false;
      setBusy(false);
    }
  }

  const pendente = cfg && !mesmasPreferencias(cfg, gravada);
  const bloqueado = busy || carregando;
  return (
    <section style={S.shell} aria-label="Comunicação com clientes">
      <h3 style={S.title}>Comunicação com clientes</h3>
      <div style={{ ...S.section, borderTop: "3px solid #16a34a" }}>
        <h4 style={S.heading}>WhatsApp Business gratuito</h4>
        <p style={S.description}>Use o número cadastrado no WhatsApp Business. Copie os textos para configurar saudação, ausência e respostas rápidas no aplicativo. O BarbSist não envia mensagens automáticas pelo WhatsApp.</p>
        {telefone ? (
          <a target="_blank" rel="noopener noreferrer" href={"https://wa.me/" + telefone + "?text=" + encodeURIComponent("Olá, gostaria de informações sobre " + (barbearia?.nome || "a barbearia") + ".")}
            style={{ ...S.button, ...S.primary, marginBottom: 14 }}>Testar contato pelo número cadastrado</a>
        ) : <p style={S.description}>Cadastre e salve o número do WhatsApp nos dados da barbearia.</p>}
        <div style={S.grid}>
          <CampoCopia label="Saudação" text={saudacao} action="Copiar saudação" />
          <CampoCopia label="Ausência" text={ausencia} action="Copiar ausência" />
        </div>
        {respostas.length > 0 && (
          <div style={{ marginTop: 20 }}>
            <h4 style={S.heading}>Respostas rápidas</h4>
            <p style={S.description}>Em Ferramentas do WhatsApp Business, cadastre os atalhos abaixo. A saudação e a ausência são automáticas conforme a configuração do aplicativo; os atalhos são usados pelo atendente.</p>
            <div style={S.grid}>
              {respostas.map(([atalho, txt]) => <CampoCopia key={atalho} label={atalho} text={txt} action="Copiar resposta" rows={4} />)}
            </div>
          </div>
        )}
      </div>

      <div style={{ ...S.section, marginTop: 16, borderTop: "3px solid #2563eb" }}>
        <h4 style={S.heading}>Notificações automáticas (Web Push)</h4>
        {carregando && <p role="status" style={S.description}>Consultando preferências...</p>}
        {!cfg && !carregando && (
          <button type="button" onClick={carregar} style={{ ...S.button, ...S.secondary }}>Consultar novamente</button>
        )}
        {cfg && (
          <>
            <p style={S.description}>
              {gravada ? (
                <>Configuração no servidor: <strong style={{ color: gravada.ativo ? "#166534" : "#475569" }}>{gravada.ativo ? "Ativada" : "Desativada"}</strong>.</>
              ) : "Configuração no servidor ainda não confirmada."}
              {pendente && <strong style={{ display: "block", color: "#92400e", marginTop: 4 }}>Existem alterações ainda não confirmadas.</strong>}
            </p>
            <label style={{ ...S.label, maxWidth: 420 }}>
              Fuso horário da barbearia
              <select disabled={bloqueado} style={{ ...S.field, marginTop: 7 }} value={cfg.fuso || ""} onChange={(e) => atualizar("fuso", e.target.value)}>
                <option value="">Selecione</option>
                {(cfg.fusos || []).map((f) => <option value={f} key={f}>{f}</option>)}
              </select>
            </label>
            <div style={{ marginTop: 14 }}>
              {CHECKS.map(([key, label]) => (
                <label key={key} style={S.check}>
                  <input disabled={bloqueado} type="checkbox" checked={Boolean(cfg[key])}
                    style={{ accentColor: "#166534", width: 18, height: 18, flexShrink: 0, margin: "1px 0 0" }}
                    onChange={(e) => atualizar(key, e.target.checked)} />
                  <span>{label}</span>
                </label>
              ))}
            </div>
            <div style={S.row}>
              <button type="button" disabled={bloqueado || !cfg.fuso} onClick={salvar}
                style={{ ...S.button, ...S.primary, ...(bloqueado || !cfg.fuso ? S.disabled : {}) }}>
                {busy ? "Salvando e verificando..." : "Salvar preferências"}
              </button>
              {!gravada && !bloqueado && <button type="button" onClick={carregar} style={{ ...S.button, ...S.secondary }}>Consultar novamente</button>}
              {!cfg.fuso && <span style={{ color: "#92400e", fontSize: 14 }}>Selecione o fuso horário para salvar.</span>}
            </div>
          </>
        )}
        <Aviso aviso={aviso} />
        {cfg && (
          <div style={{ borderTop: "1px solid #dbe4ee", marginTop: 18, paddingTop: 14 }}>
            <h4 style={S.heading}>Histórico operacional — últimos 30 dias</h4>
            {Object.entries(cfg.estados_30d || {}).length > 0 ? (
              <dl style={{ ...S.grid, margin: "10px 0" }}>
                {Object.entries(cfg.estados_30d || {}).map(([k, v]) => <div key={k} style={S.metric}><dt>{k}</dt><dd style={{ margin: "3px 0 0", fontWeight: 800 }}>{v}</dd></div>)}
              </dl>
            ) : <p style={S.description}>Nenhum registro no período.</p>}
            <p style={{ ...S.description, marginBottom: 0 }}>ACEITO indica aceitação pelo serviço de push, não leitura. Não há tarifa de mensagem Meta. A infraestrutura existente continua sujeita à capacidade contratada.</p>
          </div>
        )}
      </div>
      {(apoio?.whatsapp || apoio?.avisos?.length > 0) && (
        <div style={{ ...S.section, marginTop: 16 }}>
          <h4 style={S.heading}>Suporte BarbSist</h4>
          {apoio?.whatsapp && <a href={"https://wa.me/" + numeroWhatsAppBrasil(apoio.whatsapp) + "?text=" + encodeURIComponent("Olá, preciso de apoio com o BarbSist.")}
            target="_blank" rel="noopener noreferrer" style={{ ...S.button, ...S.secondary }}>Contato com BarbSist</a>}
          {apoio?.avisos?.length > 0 && <div style={{ marginTop: 12 }}><h4 style={S.heading}>Avisos do BarbSist</h4>{apoio.avisos.map((a) => <p key={a.id} style={S.description}>{a.mensagem}</p>)}</div>}
        </div>
      )}
    </section>
  );
}
