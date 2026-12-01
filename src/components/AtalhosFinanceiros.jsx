"use client";

import Link from "next/link";
import styles from "./AtalhosFinanceiros.module.css";

const atalhos = [
  {
    nome: "Financeiro",
    href: "/financeiro",
    cor: "#2563eb",
    icone: "grafico",
  },
  {
    nome: "Caixa",
    href: "/caixa",
    cor: "#15803d",
    icone: "caixa",
  },
  {
    nome: "Comiss\u00f5es",
    href: "/comissoes",
    cor: "#7c3aed",
    icone: "pessoas",
  },
  {
    nome: "Mercado Pago",
    href: "/mercado-pago",
    cor: "#d97706",
    icone: "cartao",
  },
];

const desenhos = {
  grafico: (
    <>
      <path d="M3 3v18h18" />
      <path d="m7 15 4-4 3 2 6-7" />
      <path d="M16 6h4v4" />
    </>
  ),
  caixa: (
    <>
      <rect x="2" y="6" width="20" height="15" rx="2" />
      <path d="M16 6V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v2" />
      <path d="M16 13h6v5h-6a2.5 2.5 0 0 1 0-5Z" />
    </>
  ),
  pessoas: (
    <>
      <circle cx="9" cy="7" r="4" />
      <path d="M2 21v-2a6 6 0 0 1 10-4.5" />
      <circle cx="18" cy="17" r="4" />
      <path d="M18 14v6M16 17h4" />
    </>
  ),
  cartao: (
    <>
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <path d="M2 10h20M6 15h4" />
    </>
  ),
};

function Icone({ nome }) {
  return (
    <svg
      width="19"
      height="19"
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

export default function AtalhosFinanceiros({ pathname }) {
  const rota = pathname || "";

  const exibir =
    rota === "/financeiro" ||
    rota.startsWith("/financeiro/") ||
    rota === "/caixa" ||
    rota.startsWith("/caixa/") ||
    rota === "/comissoes" ||
    rota.startsWith("/comissoes/") ||
    rota === "/mercado-pago" ||
    rota.startsWith("/mercado-pago/");

  if (!exibir) return null;

  return (
    <nav
      className={styles.barra}
      aria-label="Acesso r\u00e1pido financeiro"
    >
      <span className={styles.titulo}>
        ACESSO R\u00c1PIDO
      </span>

      <div className={styles.links}>
        {atalhos.map((item) => {
          const ativo =
            rota === item.href ||
            rota.startsWith(item.href + "/");

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`${styles.atalho} ${
                ativo ? styles.ativo : ""
              }`}
              style={{ "--cor-atalho": item.cor }}
              aria-current={ativo ? "page" : undefined}
            >
              <Icone nome={item.icone} />
              <span>{item.nome}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
