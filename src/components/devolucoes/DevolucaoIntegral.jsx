"use client";
import {useEffect,useRef,useState} from "react";
import {useAuth} from "@/contexts/AuthContext";
import api from "@/services/api";
import {criarClienteDevolucao,escopoDevolucao,montarConfirmacao} from "@/services/devolucaoContrato.mjs";
import styles from "./devolucao.module.css";

const cliente=criarClienteDevolucao(api);
const moeda=x=>Number(x).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const dadosIniciais=()=>({referencia:"",motivo:"",devolucao_confirmada:false,produtos_recebidos:false});

export default function DevolucaoIntegral({tipo,operacao,onConcluido}) {
  const {usuario,carregando}=useAuth();
  const escopo=carregando ? null : escopoDevolucao(usuario,tipo,operacao);
  if (!escopo) return null;
  return <Formulario key={JSON.stringify(escopo)} escopo={escopo} onConcluido={onConcluido}/>;
}
function Formulario({escopo,onConcluido}) {
  const [estado,setEstado]=useState("inicial");
  const [aviso,setAviso]=useState("");
  const [elegibilidade,setElegibilidade]=useState(null);
  const [formulario,setFormulario]=useState(dadosIniciais);
  const bloqueio=useRef(false);
  const ativo=useRef(false);
  const consulta=useRef(null);
  useEffect(()=>{
    ativo.current=true;
    return ()=>{ativo.current=false;consulta.current?.abort();};
  },[]);
  const alterar=(campo,valor)=>setFormulario(atual=>({...atual,[campo]:valor}));
  const ocupado=estado==="consultando" || estado==="enviando";
  let podeConfirmar=false;
  if (estado==="permitida") {
    try { montarConfirmacao(escopo,formulario,elegibilidade); podeConfirmar=true; } catch {}
  }
  async function consultar() {
    if (bloqueio.current || !["inicial","bloqueada"].includes(estado)) return;
    bloqueio.current=true;
    setEstado("consultando");setAviso("");setElegibilidade(null);setFormulario(dadosIniciais());
    const controller=new AbortController();consulta.current=controller;
    try {
      const resposta=await cliente.consultar(escopo,controller.signal);
      if (!ativo.current || controller.signal.aborted) return;
      setElegibilidade(resposta);
      setEstado(resposta.permitida?"permitida":"bloqueada");
      if (!resposta.permitida) setAviso(resposta.motivo);
    } catch {
      if (ativo.current && !controller.signal.aborted) {
        setEstado("bloqueada");
        setAviso("A devolução não está disponível para este registro. Nenhuma alteração foi solicitada.");
      }
    } finally {
      bloqueio.current=false;
      if (consulta.current===controller) consulta.current=null;
    }
  }
  async function confirmar(event) {
    event.preventDefault();
    if (bloqueio.current || !podeConfirmar || estado!=="permitida") return;
    bloqueio.current=true;
    setEstado("enviando");setAviso("");
    try {
      const resultado=await cliente.registrar(escopo,formulario,elegibilidade);
      if (!ativo.current) return;
      setEstado("concluida");
      setAviso("Devolução registrada. Consulte o histórico para verificar o estorno.");
      try {
        await onConcluido?.(resultado);
      } catch {
        if (ativo.current) setAviso("Devolução registrada. Atualize a página para consultar o histórico.");
      }
    } catch {
      // A timeout or invalid response does not prove rollback. Never auto-repeat a POST.
      if (ativo.current) {
        setEstado("incerto");
        setAviso("Não foi possível confirmar o resultado. Confira o histórico e a referência informada antes de qualquer nova tentativa. Não devolva o dinheiro novamente.");
      }
    } finally {bloqueio.current=false;}
  }
  function cancelar() {
    if (bloqueio.current) return;
    setEstado("inicial");setFormulario(dadosIniciais());setElegibilidade(null);setAviso("");
  }
  return <section className={styles.painel} aria-label="Devolução integral">
    <h3>Devolução integral de produtos</h3>
    {["inicial","consultando","bloqueada"].includes(estado) && <>
      <p>Consulte a disponibilidade antes de registrar uma devolução.</p>
      <button type="button" className={styles.secundario} disabled={ocupado} onClick={consultar}>
        {estado==="consultando"?"Consultando...":"Verificar devolução"}
      </button>
    </>}
    {(estado==="permitida" || estado==="enviando") && <form onSubmit={confirmar} className={styles.formulario}>
      <p><strong>Valor integral:</strong> {moeda(elegibilidade.valor)}</p>
      <p>Registre apenas uma devolução de valor já realizada fora do sistema e os produtos efetivamente recebidos. O BarbSist não transfere dinheiro nem solicita reembolso ao meio de pagamento.</p>
      <label>Referência da devolução
        <input required minLength={5} maxLength={94} disabled={ocupado} value={formulario.referencia}
          onChange={e=>alterar("referencia",e.target.value)} placeholder="Ex.: DEV-12345" autoComplete="off"/>
      </label>
      <label>Motivo
        <textarea required minLength={3} maxLength={500} rows={3} disabled={ocupado} value={formulario.motivo}
          onChange={e=>alterar("motivo",e.target.value)}/>
      </label>
      <label className={styles.check}>
        <input type="checkbox" required disabled={ocupado} checked={formulario.produtos_recebidos}
          onChange={e=>alterar("produtos_recebidos",e.target.checked)}/>
        Todos os produtos foram recebidos integralmente.
      </label>
      <label className={styles.check}>
        <input type="checkbox" required disabled={ocupado} checked={formulario.devolucao_confirmada}
          onChange={e=>alterar("devolucao_confirmada",e.target.checked)}/>
        Confirmo que o valor integral já foi devolvido ao cliente.
      </label>
      <p>O registro gera a saída vinculada no Caixa, devolve o estoque e estorna os créditos V2 originais, sem excluir o histórico.</p>
      <div className={styles.acoes}>
        <button type="button" className={styles.secundario} onClick={cancelar} disabled={ocupado}>Voltar</button>
        <button type="submit" className={styles.confirmar} disabled={!podeConfirmar||ocupado}>
          {estado==="enviando"?"Registrando...":"Registrar devolução integral"}
        </button>
      </div>
    </form>}
    {aviso && <p className={styles.aviso} role={estado==="incerto"?"alert":"status"}>{aviso}</p>}
  </section>;
}
