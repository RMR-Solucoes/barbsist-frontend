"use client";

import Link from "next/link";
import styles from "./AtalhosSistema.module.css";

const itens = [
  {
    nome: "Clientes",
    href: "/clientes",
    cor: "#2563eb",
    icone: "clientes",
  },
  {
    nome: "Barbeiros",
    href: "/barbeiro",
    cor: "#7c3aed",
    icone: "barbeiros",
  },
  {
    nome: "Servi\u00e7os",
    href: "/servicos",
    cor: "#ea580c",
    icone: "servicos",
  },
  {
    nome: "Produtos",
    href: "/produtos",
    cor: "#15803d",
    icone: "produtos",
  },
  {
    nome: "Planos",
    href: "/planos",
    cor: "#4f46e5",
    icone: "planos",
  },
  {
    nome: "Assinaturas",
    href: "/assinaturas",
    cor: "#db2777",
    icone: "assinaturas",
  },
  {
    nome: "Usu\u00e1rios",
    href: "/usuarios",
    cor: "#0891b2",
    icone: "usuarios",
  },
  {
    nome: "Estilos",
    href: "/estilos",
    cor: "#a16207",
    icone: "estilos",
  },
];

const desenhos = {
  clientes: (
    <>
      <circle cx="9" cy="7" r="4" />
      <path d="M2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2" />
      <path d="M17 4a4 4 0 0 1 0 8M20 15a5 5 0 0 1 2 4v2" />
    </>
  ),
  barbeiros: (
    <>
      <circle cx="6" cy="6" r="3" />
      <circle cx="6" cy="18" r="3" />
      <path d="M8.12 8.12 21 21M14.8 9.2 21 3 8.12 15.88" />
    </>
  ),
  servicos: (
    <>
      <rect x="5" y="4" width="14" height="18" rx="2" />
      <path d="M9 4V2h6v2m-6 9 2 2 4-4" />
    </>
  ),
  produtos: (
    <>
      <path d="m12 2 9 5-9 5-9-5 9-5Z" />
      <path d="M3 7v10l9 5 9-5V7M12 12v10" />
    </>
  ),
  planos: (
    <>
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <path d="M2 10h20M6 15h4" />
    </>
  ),
  assinaturas: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 10h18m-12 6 2 2 4-4" />
    </>
  ),
  usuarios: (
    <>
      <circle cx="9" cy="7" r="4" />
      <path d="M3 21v-2a6 6 0 0 1 9-5.2" />
      <circle cx="18" cy="18" r="3" />
      <path d="M18 13v2m0 6v2m5-5h-2m-6 0h-2" />
    </>
  ),
  estilos: (
    <>
      <path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.5-3.3 2 2 0 0 1 1.5-3.3H18a3 3 0 0 0 3-3A9 9 0 0 0 12 3Z" />
      <circle cx="7" cy="11" r="1" />
      <circle cx="10" cy="7" r="1" />
      <circle cx="15" cy="7" r="1" />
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

export default function AtalhosCadastros({ pathname }) {
  const rota = pathname || "";

  const exibir = itens.some(
    (item) =>
      rota === item.href ||
      rota.startsWith(item.href + "/")
  );

  if (!exibir) return null;

  return (
    <nav
      className={styles.barra}
      aria-label={"Acesso r\u00e1pido aos cadastros"}
    >
      <span className={styles.titulo}>
        {"ACESSO R\u00c1PIDO"}
      </span>

      <div className={styles.links}>
        {itens.map((item) => {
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
