"use client";

import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import styles from "./page.module.css";

const itens = [
  {
    titulo: "Configura\u00e7\u00f5es",
    descricao: "Configure dados da barbearia, funcionamento, disponibilidade e alertas.",
    href: "/configuracoes",
    cor: "#2563eb",
    fundo: "#eff6ff",
    borda: "#bfdbfe",
    icone: "config",
  },
  {
    titulo: "Minha Conta",
    descricao: "Consulte e atualize seus dados pessoais e informa\u00e7\u00f5es da conta.",
    href: "/minha-conta",
    cor: "#7c3aed",
    fundo: "#f5f3ff",
    borda: "#ddd6fe",
    icone: "conta",
  },
  {
    titulo: "Minha Assinatura BarbSist",
    descricao: "Consulte seu plano BarbSist, situa\u00e7\u00e3o da assinatura e vencimento.",
    href: "/minha-assinatura",
    cor: "#15803d",
    fundo: "#f0fdf4",
    borda: "#bbf7d0",
    icone: "assinatura",
  },
];

export const desenhos = {
  config: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.8 2.8-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 1.56V21h-4v-.04A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06-2.8-2.8.06-.06A1.7 1.7 0 0 0 4.6 15 1.7 1.7 0 0 0 3.04 14H3v-4h.04A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.8-2.8.06.06A1.7 1.7 0 0 0 9 4.6 1.7 1.7 0 0 0 10 3.04V3h4v.04A1.7 1.7 0 0 0 15 4.6a1.7 1.7 0 0 0 1.88-.34l.06-.06 2.8 2.8-.06.06A1.7 1.7 0 0 0 19.4 9a1.7 1.7 0 0 0 1.56 1H21v4h-.04A1.7 1.7 0 0 0 19.4 15Z" />
    </>
  ),
  conta: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
    </>
  ),
  assinatura: (
    <>
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <path d="M2 10h20M6 15h4" />
      <path d="m15 15 2 2 4-4" />
    </>
  ),
};

function Icone({ nome }) {
  return (
    <svg width="27" height="27" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true" focusable="false">
      {desenhos[nome]}
    </svg>
  );
}

export default function CentralSistema() {
  const { usuario } = useAuth();
  const perfil = String(usuario?.perfil || "").toLowerCase();

  if (perfil === "barbeiro") return null;
  if (perfil === "superadmin" &&
      usuario?.contexto_barbearia_id == null) return null;

  return (
    <section className={styles.pagina}>
      <header className={styles.cabecalho}>
        <div>
          <span className={styles.etiqueta}>SISTEMA</span>
          <h1>Central do Sistema</h1>
          <p>
            {"Acesse as configura\u00e7\u00f5es, os dados da sua conta e sua assinatura BarbSist."}
          </p>
        </div>
        <Link href="/dashboard" className={styles.voltar}>
          {"\u2190 Dashboard"}
        </Link>
      </header>

      <div className={styles.grade}>
        {itens.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={styles.card}
            style={{
              "--cor-card": item.cor,
              "--fundo-card": item.fundo,
              "--borda-card": item.borda,
            }}
            aria-label={`Acessar ${item.titulo}`}
          >
            <div className={styles.topoCard}>
              <span className={styles.icone}>
                <Icone nome={item.icone} />
              </span>
              <span className={styles.seta} aria-hidden="true">
                {"\u2197"}
              </span>
            </div>
            <h2>{item.titulo}</h2>
            <p>{item.descricao}</p>
            <span className={styles.acao}>
              {"Acessar \u00e1rea \u2192"}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
