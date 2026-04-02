// Checklist Data - All inspection items organized by section
// Based on the updated checklist model (Feb 2026)

const CHECKLIST_DATA = {
    externa: {
        title: "🏠 ÁREA EXTERNA",
        icon: "🏠",
        items: [
            { id: 1, text: "Trocar fechadura de Portão", hasQty: true },
            { id: 2, text: "Pintura do Muro lado externo", hasQty: false },
            { id: 3, text: "Pintura do portão lado externo e interno", hasQty: false },
            { id: 4, text: "Revisão de Motor de Portão", hasQty: false },
            { id: 5, text: "Subst. de Motor de Portão", hasQty: true },
            { id: 6, text: "Pintura da calçada (Portão p/ fora)", hasQty: false },
            { id: 7, text: "Pintura da casa", hasQty: false },
            { id: 8, text: "Emassamento", hasQty: false },
            { id: 9, text: "Pintura da estr. metálica (Garagem, Lavanderia e Churrasqueira)", hasQty: false },
            { id: 10, text: "Pintura da churrasqueira", hasQty: false },
            { id: 11, text: "Subst. de chuveiro", hasQty: true },
            { id: 12, text: "Subst. tampa da caixa de gordura e/ou de passagens", hasQty: true },
            { id: 13, text: "Revisão componentes elétricos (Externo e Interno)", hasQty: false },
            { id: 14, text: "Subst. de pia (churrasqueira)", hasQty: true },
            { id: 15, text: "Subst. de torneira (Churrasqueira)", hasQty: true },
            { id: 16, text: "Subst. do sifão pia da (churrasqueira)", hasQty: true },
            { id: 17, text: "Subst. de torneira tanque de roupas", hasQty: true },
            { id: 18, text: "Subst. do tanque de roupas", hasQty: true },
            { id: 19, text: "Subst. de sifão tanque de roupas", hasQty: true },
            { id: 20, text: "Retirar Infraestrutura e alvenaria fora de projeto (interno e Externo)", hasQty: false },
            { id: 21, text: "Retirar ganchos, varal ou suportes fora de projeto", hasQty: false },
            { id: 22, text: "Retirar adesivos da casa (Interno e Externo)", hasQty: false },
            { id: 23, text: "Revisar Esgoto e Hidráulica", hasQty: false },
            { id: 24, text: "Limpeza das Caixas de Passagem", hasQty: false },
            { id: 25, text: "Reparo de piso ou revestimento", hasQty: false }
        ]
    },
    telhado: {
        title: "🏗️ MANUTENÇÃO DE TELHADO",
        icon: "🏗️",
        items: [
            { id: 26, text: "Montagem de Andaime", hasQty: false },
            { id: 27, text: "Limpeza do telhado, calhas, laje da caixa d'água, drenos e ralos", hasQty: false },
            { id: 28, text: "Aplicação de adesivo Selante PU (Rufos, parafusos e emendas)", hasQty: false },
            { id: 29, text: "Aplicar impermeabilizante (Laje Caixa D'água e Próximo aos Rufos)", hasQty: false },
            { id: 30, text: "Instalar ou substituir tampas de ralos", hasQty: true },
            { id: 31, text: "Apli. de Manta Asfaltica (Rufos, parafusos, emendas e Pingadeiras)", hasQty: false },
            { id: 32, text: "Manutenção de pingadeiras (Casa e Muros)", hasQty: false },
            { id: 33, text: "Manutenção nas tubulações de dreno (Descida e Laje)", hasQty: false },
            { id: 34, text: "Pintura de Grade Metalica da Caixa D'agua", hasQty: false },
            { id: 35, text: "Instalação de Chapa de Zinco sobre Grade da Caixa D'agua", hasQty: false },
            { id: 36, text: "Subs. Da Caixa D'agua, boia, tubulações e conexões.", hasQty: false },
            { id: 37, text: "Subs. De telhas fibrocimento", hasQty: false }
        ]
    },
    sala: {
        title: "🛋️ SALA DE ESTAR/JANTAR",
        icon: "🛋️",
        items: [
            { id: 38, text: "Subs. alisar", hasQty: true },
            { id: 39, text: "Subs. porta", hasQty: true },
            { id: 40, text: "Subs. portal e alisar", hasQty: true },
            { id: 41, text: "Subs. de portal, porta e alisar", hasQty: true },
            { id: 42, text: "Apertar parafuso dos disjuntores", hasQty: false }
        ]
    },
    cozinha: {
        title: "🍳 ÁREA INTERNA - COZINHA",
        icon: "🍳",
        items: [
            { id: 43, text: "Subs. alisar", hasQty: true },
            { id: 44, text: "Subs. porta", hasQty: true },
            { id: 45, text: "Subs. portal e alisar", hasQty: true },
            { id: 46, text: "Subs. de portal, porta e alisar", hasQty: true },
            { id: 47, text: "Reparo de piso ou revestimento", hasQty: false },
            { id: 48, text: "Revisão e Pintura Suporte da Bancada", hasQty: false },
            { id: 49, text: "Subst de torneira.", hasQty: true },
            { id: 50, text: "Subst. de Sifão", hasQty: true }
        ]
    },
    anotacoes: {
        title: "📋 ANOTAÇÕES",
        icon: "📋",
        items: [
            { id: 51, text: "Necessidade de Poda e Roço", hasQty: false },
            { id: 52, text: "Necessário religar Água na residência", hasQty: false },
            { id: 53, text: "Residência com Energia", hasQty: false },
            { id: 54, text: "Descarte de Moveis e Residuos", hasQty: false },
            { id: 55, text: "Instalar ganchos interno/externo para coleta seletiva", hasQty: false },
            { id: 56, text: "Instalar placas interna/externa para coleta seletiva", hasQty: false }
        ]
    },
    banheiros: {
        title: "🚿 ÁREA INTERNA - BANHEIROS",
        icon: "🚿",
        subsections: {
            social: {
                title: "BANHEIRO SOCIAL",
                items: [
                    { id: 57, text: "Subst. de Torneira", hasQty: true },
                    { id: 58, text: "Subst. de Sifão", hasQty: true },
                    { id: 59, text: "Subst. de Assento Sanitário", hasQty: true },
                    { id: 60, text: "Subst. de Chuveiro (pvc simples)", hasQty: true },
                    { id: 61, text: "Subst. Kit mecanismo", hasQty: true },
                    { id: 62, text: "Subst. do vaso sanitário", hasQty: true },
                    { id: 63, text: "Subs. alisar", hasQty: true },
                    { id: 64, text: "Subs. porta", hasQty: true },
                    { id: 65, text: "Subs. portal e alisar", hasQty: true },
                    { id: 66, text: "Subs. de portal, porta e alisar", hasQty: true },
                    { id: 67, text: "Manutenção do Box do WC", hasQty: false },
                    { id: 68, text: "Substituição vidro Box do WC", hasQty: true },
                    { id: 69, text: "Reparo de piso ou revestimento", hasQty: false }
                ]
            },
            suite: {
                title: "BANHEIRO SUÍTE",
                items: [
                    { id: 70, text: "Subst. de Torneira", hasQty: true },
                    { id: 71, text: "Subst. de Sifão", hasQty: true },
                    { id: 72, text: "Subst. de Assento Sanitário", hasQty: true },
                    { id: 73, text: "Subst. de Chuveiro (pvc simples)", hasQty: true },
                    { id: 74, text: "Subst. Kit mecanismo", hasQty: true },
                    { id: 75, text: "Subst. do vaso sanitário", hasQty: true },
                    { id: 76, text: "Subs. alisar", hasQty: true },
                    { id: 77, text: "Subs. porta", hasQty: true },
                    { id: 78, text: "Subs. portal e alisar", hasQty: true },
                    { id: 79, text: "Subs. de portal, porta e alisar", hasQty: true },
                    { id: 80, text: "Manutenção do Box do WC", hasQty: false },
                    { id: 81, text: "Substituição vidro Box do WC", hasQty: true },
                    { id: 82, text: "Reparo de piso ou revestimento", hasQty: false }
                ]
            }
        },
        items: [] // Empty for compatibility, subsections are used instead
    },
    quartos: {
        title: "🛏️ ÁREA INTERNA - QUARTOS",
        icon: "🛏️",
        subsections: {
            quarto01: {
                title: "QUARTO 01",
                items: [
                    { id: 83, text: "Subs. alisar", hasQty: true },
                    { id: 84, text: "Subs. porta", hasQty: true },
                    { id: 85, text: "Subs. portal e alisar", hasQty: true },
                    { id: 86, text: "Subs. de portal, porta e alisar", hasQty: true },
                    { id: 87, text: "Reparo na alvenaria", hasQty: false }
                ]
            },
            quarto02: {
                title: "QUARTO 02",
                items: [
                    { id: 88, text: "Subs. alisar", hasQty: true },
                    { id: 89, text: "Subs. porta", hasQty: true },
                    { id: 90, text: "Subs. portal e alisar", hasQty: true },
                    { id: 91, text: "Subs. de portal, porta e alisar", hasQty: true },
                    { id: 92, text: "Reparo na alvenaria", hasQty: false }
                ]
            },
            quarto03: {
                title: "QUARTO 03",
                items: [
                    { id: 93, text: "Subs. alisar", hasQty: true },
                    { id: 94, text: "Subs. porta", hasQty: true },
                    { id: 95, text: "Subs. portal e alisar", hasQty: true },
                    { id: 96, text: "Subs. de portal, porta e alisar", hasQty: true },
                    { id: 97, text: "Reparo na alvenaria", hasQty: false }
                ]
            },
            quarto04: {
                title: "QUARTO 04",
                items: [
                    { id: 98, text: "Subs. alisar", hasQty: true },
                    { id: 99, text: "Subs. porta", hasQty: true },
                    { id: 100, text: "Subs. portal e alisar", hasQty: true },
                    { id: 101, text: "Subs. de portal, porta e alisar", hasQty: true },
                    { id: 102, text: "Reparo na alvenaria", hasQty: false }
                ]
            }
        },
        items: [] // Empty for compatibility, subsections are used instead
    },
    geral: {
        title: "🔧 ÁREA INTERNA - GERAL",
        icon: "🔧",
        items: [
            { id: 103, text: "Retirar tela das Janelas/portas", hasQty: false },
            { id: 104, text: "Retirar Películas das Janelas", hasQty: false },
            { id: 105, text: "Rev. De Registros, engates, torneiras e válvulas (Interno/Externo)", hasQty: false },
            { id: 106, text: "Reparo de parede com infiltração teto/parede (Externos e Internos)", hasQty: false },
            { id: 107, text: "Reparar furos (Externos e Internos)", hasQty: false },
            { id: 108, text: "Revisão de todas as Janelas", hasQty: false },
            { id: 109, text: "Pintura da casa", hasQty: false },
            { id: 110, text: "Pintura da escada", hasQty: false },
            { id: 111, text: "Verniz em portas que não serão Substituídas", hasQty: false },
            { id: 112, text: "Aplicação de silicone (Janelas, Bancadas e Box's)", hasQty: false }
        ]
    }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CHECKLIST_DATA;
}
