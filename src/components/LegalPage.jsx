import Link from "next/link";
export default function LegalPage({title, sections}) {
 return <main style={{maxWidth: 850, margin: "32px auto", padding: "24px", background: "white", borderRadius: 12, color: "#111827"}}>
 <Link href="/" style={{color:"#2563eb"}}>BarbSist — início</Link>
 <h1 style={{fontSize:32,fontWeight:700,margin:"20px 0"}}>{title}</h1>
 {sections.map(([heading,body]) => <section key={heading} style={{margin:"24px 0"}}><h2 style={{fontSize:20,fontWeight:700}}>{heading}</h2><p style={{marginTop:8}}>{body}</p></section>)}
 <p><a style={{color:"#2563eb"}} href="mailto:rmr.solucoes.sistemas@gmail.com">Contato de privacidade</a></p>
 <nav aria-label="Documentos legais" style={{display:"flex",flexWrap:"wrap",gap:16,marginTop:24,color:"#2563eb"}}><Link href="/privacidade">Privacidade</Link><Link href="/termos">Termos</Link><Link href="/exclusao-de-dados">Exclusão de dados</Link></nav>
 </main>;
}
