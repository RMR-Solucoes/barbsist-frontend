"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useAuth } from "@/contexts/AuthContext";
import { salvarToken } from "@/services/authStorage";
import { sairContextoBarbearia } from "@/services/adminPlataformaService";
import SinoNotificacoes from "./SinoNotificacoes";
import { PushEquipe } from "./PushControle";
import AtalhosFinanceiros from "./AtalhosFinanceiros";
import AtalhosSistema from "./AtalhosSistema";
import AtalhosCadastros from "./AtalhosCadastros";
import HeaderBarbearia from "./HeaderBarbearia";
import {PrimeirosPassosAtalho} from "./PrimeirosPassosBarbsist";
import styles from "./LayoutAdmin.module.css";

export default function LayoutAdmin({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { usuario, sair, recarregarUsuario } = useAuth();
  const [menuAberto, setMenuAberto] = useState(false);

  const perfilAtual = String(
    usuario?.perfil || ""
  ).toLowerCase();

  const ehSuperadmin = perfilAtual === "superadmin";
  const ehBarbeiro = perfilAtual === "barbeiro";

  const superadminGlobal =
    ehSuperadmin &&
    usuario?.contexto_barbearia_id == null;

  const superadminContextual =
    ehSuperadmin &&
    usuario?.contexto_barbearia_id != null;

  useEffect(() => {
    if (usuario && superadminGlobal && pathname === "/dashboard") {
      router.replace("/admin-plataforma/dashboard");
    }
  }, [usuario, superadminGlobal, pathname, router]);

  useEffect(() => {
    setMenuAberto(false);
  }, [pathname]);

  useEffect(() => {
    if (!usuario || !ehBarbeiro) return;

    const rotasPermitidas = [
      "/meu-trabalho",
      "/agenda",
      "/comandas",
      "/minha-conta",
    ];

    const rotaPermitida = rotasPermitidas.some(
      (rota) =>
        pathname === rota || pathname.startsWith(`${rota}/`)
    );

    if (!rotaPermitida) {
      router.replace("/meu-trabalho");
    }
  }, [usuario, ehBarbeiro, pathname, router]);

  useEffect(() => {
    if (!menuAberto) return undefined;

    function fecharComEscape(event) {
      if (event.key === "Escape") setMenuAberto(false);
    }

    document.addEventListener("keydown", fecharComEscape);
    return () => document.removeEventListener("keydown", fecharComEscape);
  }, [menuAberto]);

  function realizarLogout() {
    sair();
    router.replace("/login");
  }

  async function voltarAdministracaoPlataforma() {
    try {
      const resultado =
        await sairContextoBarbearia();

      if (!resultado?.access_token) {
        throw new Error(
          "Token global nao recebido."
        );
      }

      salvarToken(resultado.access_token);

      await recarregarUsuario();

      router.replace("/admin-plataforma");
    } catch (erro) {
      console.error(
        "Erro ao sair do contexto da barbearia:",
        erro
      );
    }
  }



  function itemEstaAtivo(href) {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  function classesLink(base, href) {
    return `${base} ${itemEstaAtivo(href) ? styles.active : ""}`;
  }

  return (
    <div className={styles.shell}>
      <header className={styles.mobileHeader}>
        <span className={styles.mobileTitle}>💈 BarbSist</span>
        <button
          type="button"
          className={styles.menuButton}
          onClick={() => setMenuAberto((aberto) => !aberto)}
          aria-label={menuAberto ? "Fechar menu" : "Abrir menu"}
          aria-expanded={menuAberto}
          aria-controls="menu-administrativo"
        >
          {menuAberto ? "×" : "☰"}
        </button>
      </header>

      {menuAberto && (
        <button
          type="button"
          className={styles.backdrop}
          aria-label="Fechar menu"
          onClick={() => setMenuAberto(false)}
        />
      )}

      <aside
        id="menu-administrativo"
        className={`${styles.sidebar} ${menuAberto ? styles.sidebarOpen : ""}`}
      >
        <h2 className={styles.brand}>💈 BarbSist</h2>
        <p className={styles.brandCaption}>RMR Soluções de Sistemas</p>
        <hr className={styles.divider} />

        <nav aria-label="Menu administrativo">
          {superadminGlobal ? (
            <>
              <Link href="/admin-plataforma/dashboard"
                aria-current={pathname === "/admin-plataforma/dashboard" ? "page" : undefined}
                className={`${styles.dashboardLink} ${pathname === "/admin-plataforma/dashboard" ? styles.active : ""}`}>
                📊 Dashboard da plataforma
              </Link>
              <Link href="/admin-plataforma"
                aria-current={pathname === "/admin-plataforma" ? "page" : undefined}
                className={`${styles.dashboardLink} ${itemEstaAtivo("/admin-plataforma") && !itemEstaAtivo("/admin-plataforma/dashboard") ? styles.active : ""}`}>
                🏢 Admin Plataforma
              </Link>

              <div className={styles.systemGroup}>
                <div className={styles.groupTitle}>
                  ADMINISTRACAO
                </div>

                <Link
                  href="/minha-conta"
                  className={classesLink(
                    styles.menuLink,
                    "/minha-conta"
                  )}
                >
                  &#128274; Minha Conta
                </Link>
              </div>
            </>
          ) : ehBarbeiro ? (
            <>
              <Link
                href="/meu-trabalho"
                className={classesLink(
                  styles.dashboardLink,
                  "/meu-trabalho"
                )}
              >
                &#128188; Meu Painel
              </Link>

              <div className={styles.menuGroup} style={{ background: "#1e293b" }}>
                <div className={styles.groupTitle}>MINHA ROTINA</div>

                <Link
                  href="/agenda"
                  className={classesLink(styles.menuLink, "/agenda")}
                >
                  &#128197; Minha Agenda
                </Link>

                <Link
                  href="/comandas"
                  className={classesLink(styles.menuLink, "/comandas")}
                >
                  &#129534; Minhas Comandas
                </Link>
              </div>

              <div className={styles.systemGroup}>
                <div className={styles.groupTitle}>MINHA CONTA</div>

                <Link
                  href="/minha-conta"
                  className={classesLink(styles.menuLink, "/minha-conta")}
                >
                  &#128274; Meus Dados
                </Link>
              </div>
            </>
          ) : (
            <>
              <Link
                href="/dashboard"
                className={`${classesLink(styles.dashboardLink, "/dashboard")} ${styles.navDashboard}`}
              >
                📊 Dashboard
              </Link>

              <Link
                href="/cadastros"
                className={`${classesLink(styles.dashboardLink, "/cadastros")} ${styles.navCadastros}`}
              >
                Cadastros
              </Link>

              <Link
                href="/central-financeira"
                className={`${classesLink(styles.dashboardLink, "/central-financeira")} ${styles.navFinanceiro}`}
              >
                Financeiro
              </Link>

              <Link
                href="/central-sistema"
                className={`${classesLink(styles.dashboardLink, "/central-sistema")} ${styles.navSistema}`}
              >
                Sistema
              </Link>


              <Link
                href="/agenda"
                className={`${classesLink(
                  styles.dashboardLink,
                  "/agenda"
                )} ${styles.navAgenda}`}
              >
                Agenda
              </Link>

              <Link
                href="/comandas"
                className={`${classesLink(
                  styles.dashboardLink,
                  "/comandas"
                )} ${styles.navComandas}`}
              >
                Comandas
              </Link>


              {superadminContextual && (
                <div className={styles.systemGroup}>
                  <div className={styles.groupTitle}>
                    ADMINISTRACAO
                  </div>
                  <Link
                    href="/admin-plataforma"
                    className={classesLink(
                      styles.menuLink,
                      "/admin-plataforma"
                    )}
                  >
                    Admin Plataforma
                  </Link>
                </div>
              )}
            </>
          )}
          <Link href="/ajuda" className={classesLink(styles.menuLink, "/ajuda")}>
            ❔ Ajuda e suporte
          </Link>
        </nav>

        <div className={styles.userArea}>
          <div className={styles.userCard}>
            <div className={styles.userName} title={usuario?.nome || ""}>
              👤 {usuario?.nome || "Usuário"}
            </div>
            <div className={styles.userEmail} title={usuario?.email || ""}>
              {usuario?.email || ""}
            </div>
            <div className={styles.userRole}>{usuario?.perfil || ""}</div>
          </div>
          {superadminContextual && (
            <button
              type="button"
              onClick={voltarAdministracaoPlataforma}
              className={styles.logoutButton}
              style={{
                marginBottom: 8,
                background: "#2563eb",
              }}
            >
              {"Voltar \u00e0 Plataforma"}
            </button>
          )}

          <button
            type="button"
            onClick={realizarLogout}
            className={styles.logoutButton}
          >
            🚪 Sair
          </button>
        </div>
      </aside>

      <main className={styles.main}>
        {!superadminGlobal && !ehBarbeiro && (
          <HeaderBarbearia usuario={usuario} pathname={pathname} />
        )}
        <div className={styles.controlesCabecalho}>
          <SinoNotificacoes usuario={usuario} />
          <PushEquipe usuario={usuario} />
          {pathname === "/dashboard" && (
            <div
              id="barbsist-dashboard-graficos-slot"
              className={styles.espacoGraficos}
            />
          )}
        </div>
        {!superadminGlobal && !ehBarbeiro && <AtalhosFinanceiros pathname={pathname} />}
        {!superadminGlobal && !ehBarbeiro && <AtalhosSistema pathname={pathname} />}
        {!superadminGlobal && !ehBarbeiro && <AtalhosCadastros pathname={pathname} />}
        {usuario && perfilAtual === "admin" && !superadminGlobal && !superadminContextual && pathname === "/dashboard" && (
          <PrimeirosPassosAtalho usuario={usuario}/>
        )}
        {children}
        <footer className={styles.footer}>
          Desenvolvido por <strong>RMR Soluções de Sistemas</strong>
        </footer>
      </main>
    </div>
  );
}
