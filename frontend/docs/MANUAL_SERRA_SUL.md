# Serra Sul Enterprise: Manual de Operação & Tecnologia

Este documento é o guia definitivo para o uso do ecossistema Serra Sul, cobrindo desde a engenharia de campo até o controle executivo.

---

## 1. Introdução & Conceito
O **Serra Sul Enterprise** não é apenas um software de checklist; é um sistema de **Gestão Proativa de Ativos**. Ele une mobilidade, inteligência geográfica e controle financeiro em uma única plataforma.

---

## 2. Tecnologia de Ponta (O Core do Sistema)
### 📶 Offline-First (Modo PWA)
O sistema funciona 100% sem internet no canteiro. O engenheiro preenche o RDO ou Checklist, e o sistema armazena os dados localmente. Assim que o celular detecta sinal (4G/Wi-Fi), a sincronização é automática.
- **Vantagem**: Zero perda de dados em locais remotos.

### ☀️ Inteligência Climática Automática
Ao iniciar um Diário de Obra (RDO), o sistema utiliza o GPS para detectar a cidade e as condições climáticas exatas do momento, preenchendo o formulário sozinho.

### ✍️ Assinatura Digital & Geo-stamp
Toda validação técnica exige uma assinatura na tela do celular. O sistema grava as coordenadas GPS da assinatura, garantindo que o responsável estava, de fato, na obra.

---

## 3. Segurança de Dados & Privacidade
### 🛡️ Criptografia de Ponta a Ponta
Os dados são armazenados no **Supabase (Arquitetura Google/AWS)**, com backups diários e criptografia de tráfego (SSL/TLS).

### 🔑 Controle de Acesso (RBAC)
O sistema é segmentado por cargos:
- **Administrador**: Visão 360º (Financeiro, BI, Gestão de Usuários).
- **Engenheiro**: Foco em Campo (Checklists, OS, RDO).
- **Suprimentos**: Foco em Compras e Estoque.
> *Por que não vejo todas as abas?* Para evitar poluição visual e garantir que dados sensíveis (custos globais) fiquem apenas com a diretoria.

---

## 4. Passo a Passo: O Fluxo Perfeito

### Passo 1: O Checklist (A Inspeção) 📋
1. O técnico vai até o imóvel.
2. Marca os itens conforme a conformidade.
3. Se houver erro, o sistema gera automaticamente uma "Pendente".

### Passo 2: Ordem de Serviço (O.S.) 🛠️
1. As pendências do Checklist são agrupadas em uma O.S.
2. Define-se o prestador de serviço e os prazos.
3. O sistema calcula o progresso conforme os itens são finalizados.

### Passo 3: Diário de Obra (RDO) 🏗️
1. Ao final do dia, o engenheiro registra o efetivo e as atividades.
2. Anexa fotos georreferenciadas.
3. **Assina digitalmente** para validar a produção do dia.

---

## 5. Gestão de Suprimentos & Estoque 📦
- **Requisições**: O campo pede material.
- **Cotação**: O escritório cota e compra.
- **Estoque**: O sistema dá baixa automática conforme os materiais são usados no RDO.

---

## 6. Dashboard & BI (A Visão Executiva) 📊
Onde o gestor vê a **Curva S**, o progresso de cada casa e o valor total investido em tempo real.

---

**Serra Sul Enterprise | Engenharia de Alta Performance**
