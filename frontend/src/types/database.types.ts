// types/database.types.ts

// 1. Enums Base
export type PropertyModel = 'MILÃO' | 'VERONA' | 'NÁPOLES' | 'NÁPOLES_PLUS' | 'APARTAMENTOS' | 'IMPERIAL';
export type PropertyStatus = 'Pendente' | 'Andamento' | 'Concluído';
export type OSStatus = 'pendente' | 'andamento' | 'finalizada';
export type ServiceUnit = 'un' | 'm2' | 'm' | 'h' | 'vb' | 'kg' | 'l';
export type UserRole = 'ADMIN' | 'ENGENHEIRO' | 'FISCAL' | 'PRESTADOR';

// 2. Imóveis / CRM
export interface IProperty {
  id: string; // UUID
  block_lot: string; // Complemento/Loc (Ex: Q 29 L 32)
  model: PropertyModel;
  status: PropertyStatus;
  address?: string;
  metadata?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

// 3. Service Orders (OS)
export interface ISafetyInfo {
  required_epis: string[];
  height_work: string[];
}

export interface IVerificationData {
  executed_as_planned: 'sim' | 'nao' | 'parcial';
  planning_ok: 'sim' | 'nao';
  cleanup_5s_done: 'sim' | 'nao';
}

export interface IServiceOrder {
  id: string; // UUID
  property_id: string; // Referência ao Imóvel
  company_id: string; // Referência à Empresa Executora
  os_number: string;
  status: OSStatus;
  open_date: string; // ISO Date
  deadline_date?: string;
  completion_date?: string;
  total_value?: number;
  safety_info: ISafetyInfo; // JSONB no Supabase
  scope_description: string;
  verification_data?: IVerificationData; // JSONB no Supabase
  technical_observations?: string;
  executors_names?: string;
  created_at: string;
  updated_at: string;
}

// 4. Itens de Serviço (One-to-Many form on OS)
export interface IServiceOrderItem {
  id: string; // UUID
  os_id: string; // Referência à OS
  description: string;
  quantity: number;
  unit: ServiceUnit;
  responsible: string;
  is_completed: boolean;
  created_at: string;
}

// 5. Checklist Dinâmico
export interface IChecklistTemplate {
  id: string; // UUID
  name: string;
  is_active: boolean;
}

export interface IChecklistSection {
  id: string; // UUID
  template_id: string;
  title: string;
  icon: string;
  sort_order: number;
}

export interface IChecklistItem {
  id: string; // UUID
  section_id: string;
  text: string;
  has_qty: boolean;
  sort_order: number;
}

// 6. Respostas do Checklist por OS
export interface IOSChecklist {
  id: string; // UUID
  os_id: string;
  template_id: string;
  started_at: string;
  completed_at?: string;
}

export interface IOSChecklistAnswer {
  id: string; // UUID
  os_checklist_id: string;
  item_id: string;
  is_checked: boolean;
  quantity?: number;
  notes?: string;
  photo_url?: string; // Bucket path no Supabase Storage
  updated_at: string;
}

// 7. Sistema de Usuários e Perfis
export interface IProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  allowed_tabs: string[];
  created_at: string;
  updated_at?: string;
}
// 8. Módulo de Inspeções Escolares (Nova Estrutura)
export interface ISchoolInspection {
  id: string;
  num_inspeccao: string;
  sap_id?: string;
  escola_nome: string;
  data_inspecao: string;
  tipo_inspecao: 'Rotina' | 'Técnica' | 'Urgente';
  status: 'pendente' | 'resolvido' | 'concluido';
  fiscal_id: string;
  fiscal_nome?: string;
  rep_nome?: string;
  signature_fiscal?: string;
  signature_rep?: string;
  created_at: string;
  updated_at?: string;
}

export interface ISchoolEvidence {
  url: string;
  local: string;
  comentario: string;
}

export interface ISchoolInspectionItem {
  id: string;
  inspeccao_id: string;
  bloco: 'Infantil' | 'Fundamental 01' | 'Fundamental 02' | 'Ensino Médio' | string;
  local: string;
  descricao_problema: string;
  data_limite: string;
  fotos_antes: (string | ISchoolEvidence)[];
  descricao_solucao?: string;
  fotos_depois?: (string | ISchoolEvidence)[];
  data_solucao?: string;
  concluido: boolean;
  created_at: string;
}
