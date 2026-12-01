"use client";

import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import styles from "./page.module.css";

const cadastros = [
  {
    titulo: "Financeiro",
    descricao: "Consulte receitas, despesas e relat\u00f3rios para acompanhar a sa\u00fade financeira.",
    icone: "financeIcon",
    href: "/financeiro",
    cor: "#2563eb",
    fundo: "#eff6ff",
    borda: "#bfdbfe",
  },
  {
    titulo: "Caixa",
    descricao: "Acompanhe entradas, sa\u00eddas, movimenta\u00e7\u00f5es e fechamentos do caixa.",
    icone: "cashIcon",
    href: "/caixa",
    cor: "#15803d",
    fundo: "#f0fdf4",
    borda: "#bbf7d0",
  },
  {
    titulo: "Comiss\u00f5es",
    descricao: "Consulte comiss\u00f5es, valores calculados e repasses aos profissionais.",
    icone: "users",
    href: "/comissoes",
    cor: "#7c3aed",
    fundo: "#f5f3ff",
    borda: "#ddd6fe",
  },
  {
    titulo: "Mercado Pago",
    descricao: "Gerencie a integra\u00e7\u00e3o de pagamentos e consulte transa\u00e7\u00f5es.",
    icone: "credit",
    href: "/mercado-pago",
    cor: "#d97706",
    fundo: "#fffbeb",
    borda: "#fde68a",
  },
];

const desenhos = {
  financeIcon: (
    <>
      <path d="M3 3v18h18" />
      <path d="m7 15 4-4 3 2 6-7" />
      <path d="M16 6h4v4" />
    </>
  ),
  cashIcon: (
    <>
      <rect x="2" y="6" width="20" height="15" rx="2" />
      <path d="M16 6V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v2" />
      <path d="M16 13h6v5h-6a2.5 2.5 0 0 1 0-5Z" />
    </>
  ),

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

export default function CentralFinanceira() {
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
            {"FINAN\u00c7AS"}
          </span>
          <h1>Central Financeira</h1>
          <p>
            {"Acesse rapidamente as \u00e1reas financeiras da sua barbearia."}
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