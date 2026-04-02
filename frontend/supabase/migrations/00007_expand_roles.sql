-- ==========================================
-- MIGRATION: 00007_expand_roles.sql
-- DESC: Expansão dos roles para os 5 perfis de acesso
-- ==========================================

-- Adiciona os novos valores ao enum existente (Postgres permite isso)
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'STAFF';
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'COMPRADOR';

-- Confirma os 5 perfis disponíveis:
-- ADMIN      -> Controle total do sistema
-- ENGENHEIRO -> Acesso ao Dashboard BI, OS, RDO, Estoque
-- STAFF      -> Acesso operacional básico
-- FISCAL     -> Inspeção e checklists de campo  
-- COMPRADOR  -> Módulo de suprimentos e cotações
-- PRESTADOR  -> Acesso mínimo (finalizações)
