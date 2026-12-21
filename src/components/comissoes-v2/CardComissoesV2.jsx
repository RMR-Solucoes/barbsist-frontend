import Link from "next/link";
import { consultaProducao } from "@/services/comissaoV2Contrato.mjs";
import styles from "./cardComissoesV2.module.css";

export default function CardComissoesV2({ pessoal = false }) {
  return (
    <Link className={styles.card} href={pessoal ? "/meu-trabalho/comissoes" : "/comissoes/configuracao"}>
      <span className={styles.icone} aria-hidden="true">%</span>
      <span className={styles.conteudo}>
        <span className={styles.titulo}>
          {pessoal ? "Minhas comissões configuráveis" : "Comissões configuráveis"}
          <span className={styles.versao}>V2</span>
        </span>
        <span className={styles.descricao}>
          {pessoal ? "Consulte seus lançamentos e comissões." : consultaProducao() ? "Consulte os lançamentos das comissões V2." : "Gerencie regras, atribuições e lançamentos."}
        </span>
      </span>
      <span className={styles.acao}>
        {pessoal ? "Consultar comissões" : consultaProducao() ? "Consultar módulo" : "Acessar módulo"} <span aria-hidden="true">→</span>
      </span>
    </Link>
  );
}
