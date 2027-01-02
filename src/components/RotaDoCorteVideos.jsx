"use client";
import {useState} from "react";
import S from "@/components/PainelPlataforma.module.css";

const EPISODIOS = [
  {
    id: "DorrsuICf_I",
    numero: "01",
    titulo: "Conheça o BarbSist",
    descricao: "Conheça Davi, Caio e Beatriz e descubra como o BarbSist ajuda na gestão da barbearia.",
    duracao: "1 min 21 s",
    miniatura: "/academia/rota-do-corte/ep01.jpg",
  },
];

export default function RotaDoCorteVideos() {
  const [ativo, setAtivo] = useState(null);
  return (
    <section id="rota-do-corte" className={S.card} style={{marginBottom:20,scrollMarginTop:20}} aria-labelledby="rota-do-corte-titulo">
      <h2 id="rota-do-corte-titulo" className={S.title}>Rota do Corte</h2>
      <p className={S.sub}>Aprenda a utilizar o BarbSist com Davi, Caio e Beatriz.</p>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,300px),1fr))",gap:16}}>
        {EPISODIOS.map(ep=>{
          const aberto=ativo===ep.id;
          return (
            <article key={ep.id} style={{border:"1px solid #dbe3ed",borderRadius:14,overflow:"hidden",maxWidth:620,background:"#fff",color:"#172033"}}>
              <div style={{position:"relative",aspectRatio:"16 / 9",background:"#101827"}}>
                {aberto?
                  <iframe
                    title={"Rota do Corte – "+ep.titulo}
                    src={"https://www.youtube-nocookie.com/embed/"+ep.id+"?autoplay=1&rel=0"}
                    style={{display:"block",width:"100%",height:"100%",border:0}}
                    allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                  />:
                  <button type="button" onClick={()=>setAtivo(ep.id)}
                    aria-label={"Assistir episódio "+ep.numero+": "+ep.titulo}
                    style={{display:"block",width:"100%",height:"100%",padding:0,background:"none",border:0,cursor:"pointer",position:"relative"}}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={ep.miniatura} alt={"Miniatura do episódio "+ep.numero+" da série Rota do Corte"} width={1672} height={941}
                      style={{display:"block",width:"100%",height:"100%",objectFit:"contain"}}/>
                    <span aria-hidden="true" style={{position:"absolute",inset:0,display:"grid",placeItems:"center"}}>
                      <span style={{borderRadius:"50%",width:62,height:62,display:"grid",placeItems:"center",background:"rgba(15,23,42,.86)",color:"#fff",fontSize:25,border:"2px solid #fff",boxShadow:"0 3px 15px #0005"}}>▶</span>
                    </span>
                  </button>}
              </div>
              <div style={{padding:16}}>
                <p style={{fontSize:13,fontWeight:700,color:"#166534",margin:"0 0 6px"}}>Episódio {ep.numero} · {ep.duracao}</p>
                <h3 style={{fontSize:20,fontWeight:750,margin:"0 0 8px"}}>{ep.titulo}</h3>
                <p style={{margin:"0 0 14px",lineHeight:1.5,color:"#475569"}}>{ep.descricao}</p>
                <div className={S.actions}>
                  <button type="button" className={S.btn} onClick={()=>setAtivo(aberto?null:ep.id)}>{aberto?"Fechar vídeo":"Assistir episódio"}</button>
                  <a className={S.secondary} href={"https://www.youtube.com/watch?v="+ep.id} target="_blank" rel="noopener noreferrer">Abrir no YouTube</a>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
