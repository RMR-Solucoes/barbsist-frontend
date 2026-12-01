"use client";

import { useEffect, useState } from "react";
import { obterBarbearia } from "@/services/barbeariaService";
import styles from "./HeaderBarbearia.module.css";

export default function HeaderBarbearia({ usuario, pathname }) {
  const [barbearia, setBarbearia] = useState(null);
  const [imagemFalhou, setImagemFalhou] = useState(false);

  const identificador =
    usuario?.contexto_barbearia_id ??
    usuario?.barbearia_id ??
    null;

  useEffect(() => {
    let ativa = true;

    setImagemFalhou(false);
    setBarbearia(null);

    // A consulta usa a sessao autenticada existente.
    // Nenhum ID de barbearia e passado pelo navegador.
    async function carregar() {
      try {
        const dados = await obterBarbearia();

        if (ativa) {
          setBarbearia(dados || null);
        }
      } catch {
        if (ativa) {
          setBarbearia(null);
        }
      }
    }

    if (usuario) {
      carregar();
    }

    return () => {
      ativa = false;
    };
  }, [usuario?.id, identificador, pathname]);

  const nome =
    barbearia?.nome ||
    "Sua barbearia";

  const slogan =
    barbearia?.slogan ||
    "Gest\u00e3o da sua barbearia";

  const capa = String(barbearia?.imagem_capa_url || "").trim();
  const logo = String(barbearia?.logo_url || "").trim();

  const imagem =
    !imagemFalhou ? (capa || logo) : "";

  return (
    <header className={styles.header} aria-label="Identidade da barbearia">
      {imagem ? (
        <img
          key={imagem}
          src={imagem}
          alt=""
          className={styles.imagem}
          onError={() => setImagemFalhou(true)}
        />
      ) : null}

      <div className={styles.sombra} aria-hidden="true" />

      <div className={styles.conteudo}>
        <div className={styles.identidade}>
          <span className={styles.simbolo} aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              width="23"
              height="23"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="6" cy="6" r="3" />
              <circle cx="6" cy="18" r="3" />
              <path d="M8.12 8.12 21 21M14.8 9.2 21 3 8.12 15.88" />
            </svg>
          </span>

          <div className={styles.textos}>
            <span className={styles.etiqueta}>
              BARBEARIA
            </span>
            <h2 className={styles.nome}>{nome}</h2>
            <p className={styles.slogan}>{slogan}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
