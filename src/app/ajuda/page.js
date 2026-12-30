"use client";
import Link from "next/link";
import {useEffect,useMemo,useState} from "react";
import {useAuth} from "@/contexts/AuthContext";
import {buscarSuportePush} from "@/services/pushService";
import {numeroWhatsAppBrasil} from "@/utils/telefoneBrasil";
import S from "@/components/PainelPlataforma.module.css";
import {PrimeirosPassosGuia} from "@/components/PrimeirosPassosBarbsist";

const faq=[
 ["Primeiros passos","Como começo a usar o BarbSist?","Cadastre os dados da empresa, os profissionais, os serviços e os horários. Depois, confira a agenda e o link público em Configurações."],
 ["Primeiros passos","Como personalizo minha barbearia?","Em Configurações > Empresa, consulte os dados cadastrais e a identidade visual. Salve as alterações e confira como seu estabelecimento aparece no sistema."],
 ["Agenda","Como compartilho meu link de agendamento?","Em Configurações > Empresa, copie o link público de agendamento. Compartilhe-o com seus clientes pelo canal que preferir."],
 ["Agenda","Como recebo avisos de novos agendamentos?","Na configuração de comunicação, selecione o fuso horário, habilite Web Push e salve. No painel, autorize os avisos no navegador. O recebimento depende da disponibilidade do serviço, do navegador e da permissão."],
 ["Agenda","Como configuro meu horário de funcionamento?","Abra Configurações > Funcionamento e confira também a disponibilidade dos barbeiros. Revise os horários antes de divulgar o link de agenda."],
 ["Clientes e portal","Como meus clientes acessam o portal?","Em Configurações > Empresa, copie o link do Portal do Cliente. Pelo portal da barbearia, o cliente pode consultar as opções disponíveis para sua conta."],
 ["Clientes e portal","Preciso remarcar ou cancelar meu atendimento.","Acesse o link de agendamento ou o portal da sua barbearia. Se a opção não estiver disponível, fale diretamente com o estabelecimento."],
 ["Comandas e financeiro","Como começo a trabalhar com comandas?","Cadastre serviços e produtos, abra uma comanda, registre os itens e confira os dados antes de finalizar o atendimento. Consulte os lançamentos na área financeira."],
 ["Planos e assinatura","Onde consulto minha assinatura do BarbSist?","No sistema da barbearia, abra Minha Assinatura para verificar a situação do plano e as opções disponíveis."],
 ["Comunicação","O BarbSist envia mensagens automáticas pelo WhatsApp?","O modelo atual usa o WhatsApp Business do estabelecimento. Os textos de saudação, ausência e respostas rápidas podem ser configurados no aplicativo. O BarbSist não usa a API paga da Meta para esses envios."],
 ["Conta e segurança","Esqueci minha senha. O que faço?","Na página de login, use Esqueci minha senha. Nunca compartilhe senhas, tokens ou códigos de acesso com o suporte."],
 ["Conta e segurança","Como solicito exclusão de dados?","Consulte a página Exclusão de dados e siga as instruções do canal oficial indicado."],
 ["Primeiros passos","O que devo cadastrar primeiro?","Preencha os dados da empresa, depois os barbeiros, os serviços e os horários. Siga o roteiro de primeiros passos acima e revise a agenda antes de divulgá-la."],
 ["Agenda","Por que não aparecem horários na minha agenda online?","Confira se a modalidade de agendamento está habilitada, se existem serviços e profissionais ativos, e se os horários de funcionamento e a disponibilidade de cada barbeiro foram cadastrados. Salve e abra novamente o link público. Se persistir, contate o suporte."],
 ["Agenda","Como deixo a agenda disponível apenas para assinantes?","Em Configurações > Empresa, no Portal do Cliente, escolha a opção de agendamento somente para assinantes de pacotes e salve. Antes, confira os planos, assinaturas e direitos dos clientes. Teste o acesso pelo próprio portal, pois a elegibilidade depende das regras do sistema."],
 ["Clientes e portal","Como divulgo meu link de agenda ou portal?","Abra Configurações > Empresa, copie o link público de agendamento ou do portal da sua unidade e compartilhe no perfil do WhatsApp Business, redes sociais e com clientes interessados. Use o endereço próprio da sua barbearia, nunca o de outro estabelecimento."],
 ["Planos e assinatura","Qual a diferença entre meu plano BarbSist e os planos dos clientes?","Minha Assinatura é o serviço contratado pela sua barbearia junto ao BarbSist. Já Cadastros > Planos e Assinaturas contém os pacotes que você oferece aos clientes da barbearia."],
 ["Planos e assinatura","Como começo a oferecer pacotes aos meus clientes?","Cadastre primeiro os serviços. Abra Cadastros > Planos, configure o pacote conforme os campos e regras disponíveis e depois use Assinaturas para vincular o cliente. Confira valores, vigência, serviços e condições exibidas antes de confirmar qualquer contratação."],
 ["Comandas e financeiro","Como aprender a usar a área financeira?","Comece conhecendo a agenda e comandas. Confira os lançamentos decorrentes dos atendimentos reais no menu Financeiro. Antes de fechar, cobrar ou estornar uma comanda, revise todos os valores e a operação. Não utilize cobranças de teste em produção."],
 ["Comunicação","Tenho que contratar a API paga do WhatsApp?","Não para o modelo de contato manual e textos sugeridos pelo BarbSist. Configure saudação, ausência e respostas rápidas no WhatsApp Business da sua barbearia. Os alertas Web Push usam um canal separado e dependem de autorização e disponibilidade do serviço."],
 ["Comunicação","Como contato a equipe de suporte do BarbSist?","Use os canais exibidos nesta Central de Ajuda. Informe o módulo, a ação que tentou executar e o que apareceu na tela. Nunca compartilhe senha, código de verificação, token ou dados de cartão."],
 ["Primeiros passos","Posso aprender sem alterar os dados de clientes reais?","Sim. Você pode navegar pelos módulos, conferir as orientações e abrir os links da sua própria unidade. Evite confirmar reservas, cobranças, vendas ou excluir registros apenas para experimentar. Peça orientação ao suporte se precisar de um teste específico."]
];
export default function AjudaPage(){
 const {usuario,autenticado}=useAuth();
 const team=autenticado&&["admin","gerente","recepcao","barbeiro"].includes(String(usuario?.perfil||"").toLowerCase());
 const [query,setQuery]=useState(""),[category,setCategory]=useState("Todas"),[support,setSupport]=useState({state:"off",number:""}),[refresh,setRefresh]=useState(0);
 useEffect(()=>{let live=true;setSupport({state:team?"loading":"off",number:""});
 if(team)buscarSuportePush().then(d=>{if(live)setSupport({state:"ok",number:numeroWhatsAppBrasil(d?.whatsapp)||""})}).catch(()=>{if(live)setSupport({state:"error",number:""})});
 return()=>{live=false};},[team,usuario?.id,usuario?.barbearia_id,refresh]);
 const norm=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 const cats=["Todas",...new Set(faq.map(f=>f[0]))];
 const matches=useMemo(()=>faq.filter(f=>(category==="Todas"||category===f[0])&&norm(f.join(" ")).includes(norm(query.trim()))),[query,category]);
 return <main className={S.shell}>
 <header className={S.hero}><h1>Central de ajuda BarbSist</h1><p>Encontre orientações passo a passo, configure sua barbearia e fale com nossa equipe de suporte.</p></header>
 <div className={S.actions}><Link className={S.secondary} href={autenticado?String(usuario?.perfil).toLowerCase()==="barbeiro"?"/meu-trabalho":String(usuario?.perfil).toLowerCase()==="superadmin"&&usuario?.contexto_barbearia_id==null?"/admin-plataforma":"/dashboard":"/"}>{autenticado?"Voltar ao sistema":"Página inicial"}</Link>{!autenticado&&<Link className={S.secondary} href="/login">Entrar</Link>}</div>
 <section id="fale-com-suporte" className={S.card} style={{marginBottom:20,scrollMarginTop:20}}><h2 className={S.title}>Fale com o BarbSist</h2><p className={S.sub}>Dúvidas de uso, configuração ou assinatura? Use um dos canais oficiais. Para questões de um agendamento, procure a própria barbearia.</p>
 <div className={S.actions}>{team&&support.number&&<a className={S.btn} href={"https://wa.me/"+support.number+"?text="+encodeURIComponent("Olá! Preciso de ajuda com o BarbSist.")} target="_blank" rel="noopener noreferrer">WhatsApp do suporte</a>}<Link className={S.secondary} href="/contato">Canal oficial de contato</Link></div>
 {team&&support.state==="loading"&&<p role="status" className={S.sub}>Consultando contato institucional...</p>}
 {team&&support.state==="ok"&&!support.number&&<p className={S.sub}>WhatsApp institucional ainda não cadastrado. Utilize o canal de contato.</p>}
 {team&&support.state==="error"&&<div><p className={S.sub}>Não foi possível consultar o WhatsApp. O canal de contato permanece disponível.</p><button type="button" className={S.secondary} onClick={()=>setRefresh(n=>n+1)}>Tentar novamente</button></div>}
 <p className={S.sub}>Nunca envie senha, código de recuperação, dados de cartão ou token de acesso.</p></section>
 <PrimeirosPassosGuia usuario={usuario} autenticado={autenticado}/>
 <section className={S.card}><h2 className={S.title}>Perguntas frequentes</h2><div className={S.two}><label className={S.label}>Pesquisar dúvida<input className={S.field} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Ex.: agendamento, senha, notificações"/></label><label className={S.label}>Assunto<select className={S.field} value={category} onChange={e=>setCategory(e.target.value)}>{cats.map(c=><option key={c}>{c}</option>)}</select></label></div>
 <p role="status" className={S.sub}>{matches.length} orientação(ões)</p>
 {matches.length?matches.map(([c,q,a])=><details className={S.faq} key={q}><summary>{q}</summary><p>{a}</p></details>):<p>Nenhuma orientação encontrada. Tente outra palavra ou fale com o suporte.</p>}
 <nav className={S.actions} aria-label="Informações legais"><Link href="/privacidade">Privacidade</Link><Link href="/termos">Termos</Link><Link href="/exclusao-de-dados">Exclusão de dados</Link></nav></section></main>
}
