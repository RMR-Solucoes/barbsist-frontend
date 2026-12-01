"use client";

import Link from "next/link";
import styles from "./AtalhosSistema.module.css";

const itens = [
  {
    nome: "Configura\u00e7\u00f5es",
    href: "/configuracoes",
    cor: "#2563eb",
    icone: "config",
  },
  {
    nome: "Minha Conta",
    href: "/minha-conta",
    cor: "#7c3aed",
    icone: "conta",
  },
  {
    nome: "Minha Assinatura",
    href: "/minha-assinatura",
    cor: "#15803d",
    icone: "assinatura",
  },
];

const desenhos = {
  config: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v3m0 14v3M2 12h3m14 0h3M4.9 4.9 7 7m10 10 2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1" />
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
      <path d="M2 10h20m-14 5h4" />
    </>
  ),
};

function Icone({ nome }) {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true" focusable="false">
      {desenhos[nome]}
    </svg>
  );
}

export default function AtalhosSistema({ pathname }) {
  const rota = pathname || "";

  const exibir = itens.some(
    (item) => rota === item.href ||
      rota.startsWith(item.href + "/")
  );

  if (!exibir) return null;

  return (
    <nav className={styles.barra}
      aria-label={"Acesso r\u00e1pido do sistema"}>
      <span className={styles.titulo}>
        {"ACESSO R\u00c1PIDO"}
      </span>
      <div className={styles.links}>
        {itens.map((item) => {
          const ativo = rota === item.href ||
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
