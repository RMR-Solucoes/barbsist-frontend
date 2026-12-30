"use client";
import Link from "next/link";
import {useAuth} from "@/contexts/AuthContext";
import ComunicacaoInstitucional from "@/components/ComunicacaoInstitucional";
import S from "@/components/PainelPlataforma.module.css";

const areas = [
    ["Barbearias", "/admin-plataforma/barbearias", "🏪"],
    ["Planos SaaS", "/admin-plataforma/planos", "📦"],
    ["Assinaturas SaaS", "/admin-plataforma/assinaturas", "🧾"],
    ["Pagamentos", "/admin-plataforma/pagamentos", "💰"],
    ["Financeiro", "/admin-plataforma/financeiro", "\uD83D\uDCC8"],
    ["Parceiros", "/admin-plataforma/parceiros", "\uD83E\uDD1D"],
    ["Auditoria", "/admin-plataforma/auditoria", "🧭"],
    ["Mercado Pago", "/admin-plataforma/mercado-pago", "💳"],
  ];
function GestaoGlobal(){
 return <div className={S.shell}>
 <header className={S.hero}><h1>Administração da plataforma</h1><p>Gerencie as barbearias, assinaturas, pagamentos e atendimento.</p></header>
 <div className={S.actions}><Link className={S.secondary} href="/admin-plataforma/dashboard">📊 Dashboard e indicadores</Link><Link className={S.secondary} href="/ajuda">Central de ajuda</Link></div>
 <h2 className={S.title}>Gerenciar a plataforma</h2>
 <div className={S.grid}>{areas.map(([titulo,href,icone])=><Link key={href} href={href} className={S.card+" "+S.link} style={{minHeight:106,display:"flex",flexDirection:"column",justifyContent:"center",gap:8,boxShadow:"0 8px 22px rgba(15,23,42,.05)"}}><div aria-hidden="true" style={{fontSize:30,lineHeight:1.15}}>{icone}</div><strong>{titulo}</strong></Link>)}</div>
 <ComunicacaoInstitucional/>
 </div>
}
export default function AdminPlataformaPage(){
 const {usuario,carregando}=useAuth();
 if(carregando||!usuario)return <p role="status">Verificando acesso...</p>;
 if(String(usuario.perfil||"").toLowerCase()!=="superadmin")return <p role="alert">Acesso restrito ao Superadmin.</p>;
 if(usuario.contexto_barbearia_id!=null)return <div className={S.shell}><h1 className={S.title}>Administração global</h1><p>Use “Voltar à Plataforma” para sair do contexto da barbearia e consultar os indicadores globais.</p></div>;
 return <GestaoGlobal/>;
}
