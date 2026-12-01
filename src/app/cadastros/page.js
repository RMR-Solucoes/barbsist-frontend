"use client";

import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import styles from "./page.module.css";

const cadastros = [
  {
    titulo: "Clientes",
    descricao: "Cadastre e consulte clientes e suas assinaturas.",
    icone: "users",
    href: "/clientes",
    cor: "#2563eb",
    fundo: "#eff6ff",
    borda: "#bfdbfe",
  },
  {
    titulo: "Barbeiros",
    descricao: "Cadastre e consulte os profissionais da barbearia.",
    icone: "scissors",
    href: "/barbeiro",
    cor: "#7c3aed",
    fundo: "#f5f3ff",
    borda: "#ddd6fe",
  },
  {
    titulo: "Servi\u00e7os",
    descricao: "Cadastre e consulte os servi\u00e7os oferecidos.",
    icone: "clipboard",
    href: "/servicos",
    cor: "#ea580c",
    fundo: "#fff7ed",
    borda: "#fed7aa",
  },
  {
    titulo: "Produtos",
    descricao: "Cadastre e consulte produtos e estoque.",
    icone: "package",
    href: "/produtos",
    cor: "#15803d",
    fundo: "#f0fdf4",
    borda: "#bbf7d0",
  },
  {
    titulo: "Planos",
    descricao: "Cadastre e consulte os planos de atendimento.",
    icone: "credit",
    href: "/planos",
    cor: "#4f46e5",
    fundo: "#eef2ff",
    borda: "#c7d2fe",
  },
  {
    titulo: "Assinaturas",
    descricao: "Cadastre e consulte as assinaturas dos clientes.",
    icone: "calendar",
    href: "/assinaturas",
    cor: "#db2777",
    fundo: "#fdf2f8",
    borda: "#fbcfe8",
  },
  {
    titulo: "Usu\u00e1rios",
    descricao: "Cadastre e consulte usu\u00e1rios e seus acessos.",
    icone: "userCog",
    href: "/usuarios",
    cor: "#0891b2",
    fundo: "#ecfeff",
    borda: "#a5f3fc",
  },
  {
    titulo: "Estilos",
    descricao: "Cadastre e consulte os estilos da barbearia.",
    icone: "palette",
    href: "/estilos",
    cor: "#a16207",
    fundo: "#fefce8",
    borda: "#fde68a",
  },
];

const desenhos = {
  users: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  scissors: (
    <>
      <circle cx="6" cy="6" r="3" />
      <circle cx="6" cy="18" r="3" />
      <path d="M8.12 8.12 21 21M14.8 9.2 21 3 8.12 15.88" />
    </>
  ),
  clipboard: (
    <>
      <rect x="8" y="2" width="8" height="4" rx="1" />
      <path d="M16 4h3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h3" />
      <path d="m9 14 2 2 4-4" />
    </>
  ),
  package: (
    <>
      <path d="m12 2 9 5-9 5-9-5 9-5Z" />
      <path d="M3 7v10l9 5 9-5V7M12 12v10" />
    </>
  ),
  credit: (
    <>
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <path d="M2 10h20M6 15h4" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 10h18m-12 6 2 2 4-4" />
    </>
  ),
  userCog: (
    <>
      <circle cx="9" cy="7" r="4" />
      <path d="M3 21v-2a6 6 0 0 1 9-5.2" />
      <circle cx="18" cy="18" r="3" />
      <path d="M18 13v2m0 6v2m5-5h-2m-6 0h-2m8.5-3.5-1.4 1.4m-4.2 4.2-1.4 1.4m7 0-1.4-1.4m-4.2-4.2-1.4-1.4" />
    </>
  ),
  palette: (
    <>
      <path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.5-3.3 2 2 0 0 1 1.5-3.3H18a3 3 0 0 0 3-3A9 9 0 0 0 12 3Z" />
      <circle cx="7.5" cy="11.5" r="1" />
      <circle cx="10" cy="7.5" r="1" />
      <circle cx="15" cy="7.5" r="1" />
    </>
  ),
};

function Icone({ nome }) {
  return (
    <svg
      width="27"
      height="27"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {desenhos[nome]}
    </svg>
  );
}

export default function CentralCadastros() {
  const { usuario } = useAuth();

  const perfil = String(usuario?.perfil || "").toLowerCase();

  if (perfil === "barbeiro") {
    return null;
  }

  return (
    <section className={styles.pagina}>
      <header className={styles.cabecalho}>
        <div>
          <span className={styles.etiqueta}>
            {"GEST\u00c3O"}
          </span>
          <h1>Central de Cadastros</h1>
          <p>
            {"Encontre rapidamente as \u00e1reas de cadastro e gerenciamento da sua barbearia."}
          </p>
        </div>

        <Link href="/dashboard" className={styles.voltar}>
          {"\u2190 Dashboard"}
        </Link>
      </header>

      <div className={styles.grade}>
        {cadastros.map((item) => (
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