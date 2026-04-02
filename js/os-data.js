// OS (Ordem de Serviço) Data Structure
// Number format: 202601001 (YEAR + MONTH + SEQUENTIAL - no prefix)

const OS_CONFIG = {
    prefix: '', // Removed prefix as per user request
    // Get current year and month for number generation
    getCurrentYearMonth: () => {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        return { year, month, yearMonth: `${year}${month}` };
    }
};

// EPI Options
const EPI_OPTIONS = [
    { id: 'capacete', text: 'Capacete de Segurança' },
    { id: 'oculos', text: 'Óculos de Proteção' },
    { id: 'luvas', text: 'Luvas de Proteção' },
    { id: 'botina', text: 'Botina de Segurança' },
    { id: 'protetor_auricular', text: 'Protetor Auricular' },
    { id: 'mascara', text: 'Máscara de Proteção' },
    { id: 'cinto_seguranca', text: 'Cinto de Segurança (Altura)' },
    { id: 'trava_quedas', text: 'Trava-Quedas' },
    { id: 'talabarte', text: 'Talabarte' },
    { id: 'uniforme', text: 'Uniforme Completo' },
    { id: 'colete', text: 'Colete Refletivo' }
];

// Trabalho em Altura Options
const ALTURA_OPTIONS = [
    { id: 'nao_aplica', text: 'Não se aplica (sem trabalho em altura)' },
    { id: 'escada', text: 'Escada (até 2m)' },
    { id: 'andaime', text: 'Andaime' },
    { id: 'plataforma', text: 'Plataforma Elevatória' },
    { id: 'telhado', text: 'Trabalho em Telhado' },
    { id: 'fachada', text: 'Trabalho em Fachada' }
];

// Service Units
const UNIDADES_SERVICO = [
    { value: 'un', text: 'Unidade (un)' },
    { value: 'm2', text: 'Metro² (m²)' },
    { value: 'm', text: 'Metro (m)' },
    { value: 'h', text: 'Hora (h)' },
    { value: 'vb', text: 'Verba (vb)' },
    { value: 'kg', text: 'Quilograma (kg)' },
    { value: 'l', text: 'Litro (L)' }
];

// OS Status Options
const STATUS_OS = [
    { value: 'pendente', text: '📋 Pendente', color: '#e74c3c' },
    { value: 'andamento', text: '🔧 Em Andamento', color: '#f39c12' },
    { value: 'finalizada', text: '✅ Finalizada', color: '#27ae60' }
];

// Model Options (derived from property categories)
// Model Options (derived from property categories)
// Model Options (derived from property categories)
const MODELO_OPTIONS = [
    { value: 'MILÃO', text: '🏛️ MILÃO' },
    { value: 'VERONA', text: '🏘️ VERONA' },
    { value: 'NÁPOLES', text: '🏡 NÁPOLES' },
    { value: 'NÁPOLES PLUS', text: '🏡➕ NÁPOLES PLUS' },
    { value: 'APARTAMENTOS', text: '🏢 APARTAMENTOS' },
    { value: 'IMPERIAL', text: '👑 IMPERIAL' }
];

// OS Form Structure

const OS_FORM_STRUCTURE = {
    dadosOS: {
        title: '📋 Dados da Ordem de Serviço',
        fields: [
            { id: 'numeroOS', type: 'readonly', label: 'Número da OS', auto: true },
            { id: 'dataAbertura', type: 'date', label: 'Data de Abertura', auto: true },
            { id: 'complementoOS', type: 'select', label: 'Localização (Complemento)', required: true },
            { id: 'checklistVinculado', type: 'select', label: 'N° do Checklist', required: true, fullWidth: true },
            { id: 'prazoEstimado', type: 'date', label: 'Prazo Estimado' },
            { id: 'valorOS', type: 'currency', label: 'Valor da OS (R$)' },
            {
                id: 'empresaExecutora', type: 'select', label: 'Empresa Executora', required: true,
                options: [
                    { value: 'JC PROJETOS E CONSTRUCOES LTDA', text: 'JC PROJETOS E CONSTRUCOES LTDA' },
                    { value: 'K2 ENGENHARIA E CONSTRUCAO INDUSTRIAL LTDA', text: 'K2 ENGENHARIA E CONSTRUCAO INDUSTRIAL LTDA' },
                    { value: 'JN MATERIAIS E SERVICOS LTDA', text: 'JN MATERIAIS E SERVICOS LTDA' }
                ]
            },

            { id: 'statusOS', type: 'status', label: 'Status da OS', required: true }
        ]
    },
    seguranca: {
        title: '🦺 Segurança do Trabalho',
        fields: [
            { id: 'epiNecessarios', type: 'checkboxGroup', label: 'EPIs Necessários', options: EPI_OPTIONS },
            { id: 'trabalhoAltura', type: 'checkboxGroup', label: 'Trabalho em Altura', options: ALTURA_OPTIONS },
            { id: 'observacoesSeguranca', type: 'textarea', label: 'Observações de Segurança' }
        ]
    },
    escopo: {
        title: '📝 Escopo dos Serviços',
        fields: [
            { id: 'descricaoEscopo', type: 'textarea', label: 'Descrição Detalhada do Escopo', rows: 5 }
        ]
    },
    itensServico: {
        title: '🔧 Itens de Serviço',
        dynamic: true,
        itemStructure: {
            descricao: { type: 'text', placeholder: 'Descrição do serviço' },
            quantidade: { type: 'number', placeholder: 'Qtd' },
            unidade: { type: 'select', options: UNIDADES_SERVICO },
            responsavel: { type: 'text', placeholder: 'Responsável' },
            concluido: { type: 'checkbox' }
        }
    },
    verificacao: {
        title: '✅ Verificação de Execução',
        fields: [
            {
                id: 'executadoConforme', type: 'radio', label: 'Executado conforme programado?', options: [
                    { value: 'sim', text: 'SIM' },
                    { value: 'nao', text: 'NÃO' },
                    { value: 'parcial', text: 'PARCIALMENTE' }
                ]
            },
            {
                id: 'planejamentoOK', type: 'radio', label: 'Planejamento de acordo com a atividade?', options: [
                    { value: 'sim', text: 'SIM' },
                    { value: 'nao', text: 'NÃO' }
                ]
            },
            {
                id: 'limpeza5S', type: 'radio', label: 'Limpeza/5S realizada após o término?', options: [
                    { value: 'sim', text: 'SIM' },
                    { value: 'nao', text: 'NÃO' }
                ]
            },
            { id: 'dataConclusao', type: 'date', label: 'Data de Conclusão' }
        ]
    },
    observacoes: {
        title: '💬 Observações Técnicas',
        fields: [
            { id: 'nomeExecutantes', type: 'text', label: 'Nome dos Executantes' },
            { id: 'observacoesTecnicas', type: 'textarea', label: 'Comentários / Observações Técnicas', rows: 4 }
        ]
    }
};

// Helper to generate OS number
function generateOSNumber(lastSequential = 0) {
    const { yearMonth } = OS_CONFIG.getCurrentYearMonth();
    const nextSequential = String(lastSequential + 1).padStart(3, '0');

    // Suporte ao Modo de Teste
    if (typeof appState !== 'undefined' && appState.isTestMode) {
        const randomStr = Math.random().toString(36).substring(7).toUpperCase();
        return `TEST-OS${yearMonth}${randomStr}`;
    }

    return `${OS_CONFIG.prefix}${yearMonth}${nextSequential}`;
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { OS_CONFIG, EPI_OPTIONS, ALTURA_OPTIONS, UNIDADES_SERVICO, STATUS_OS, MODELO_OPTIONS, OS_FORM_STRUCTURE, generateOSNumber };
}
