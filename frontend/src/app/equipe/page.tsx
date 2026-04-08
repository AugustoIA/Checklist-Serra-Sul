'use client';

import React, { useState, useEffect } from 'react';
import { 
  Users, 
  UserPlus, 
  Shield, 
  Trash2, 
  Mail, 
  BadgeCheck, 
  Settings2,
  Lock,
  Unlock,
  ChevronDown,
  Loader2,
  CheckCircle2,
  Copy,
  MessageCircle,
  Search,
  School,
} from 'lucide-react';
import { 
  Building,
  Package,
  ShoppingCart,
  ClipboardList,
  Sparkles,
  BarChart3 as ChartIcon,
  FileText as OSIcon,
  Settings,
} from 'lucide-react';
import { getProfiles, updateProfileRole, toggleProfileStatus, createProfile, updateProfilePermissions } from '@/app/actions/user.actions';
import { UserRole } from '@/hooks/useAuth';

export default function EquipePage() {
  const [profiles, setProfiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newUserData, setNewUserData] = useState({
    full_name: '',
    email: '',
    role: 'FISCAL' as UserRole
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Permissions Modal State
  const [isPermissionsModalOpen, setIsPermissionsModalOpen] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<any>(null);
  const [tempPermissions, setTempPermissions] = useState<string[]>([]);

  const AVAILABLE_TABS = [
    { id: 'dashboard', label: 'Dashboard / BI', icon: ChartIcon },
    { id: 'checklists', label: 'Checklists', icon: CheckCircle2 },
    { id: 'os', label: 'Ordens de Serviço', icon: OSIcon },
    { id: 'rdo', label: 'Diário de Obra (RDO)', icon: ClipboardList },
    { id: 'suprimentos', label: 'Suprimentos & Compras', icon: ShoppingCart },
    { id: 'estoque', label: 'Estoque Central', icon: Package },
    { id: 'data-hub', label: 'Gestão de Dados I.A.', icon: Sparkles },
    { id: 'ai-analytics', label: 'BI Inteligente', icon: ChartIcon },
    { id: 'escolas', label: 'Inspeção Escolar', icon: School },
    { id: 'finalizacao', label: 'Finalização', icon: CheckCircle2 },
    { id: 'imoveis', label: 'Imóveis', icon: Building },
    { id: 'equipe', label: 'Equipe', icon: Users },
    { id: 'configuracoes', label: 'Configurações', icon: Settings },
  ];

  useEffect(() => {
    loadProfiles();
  }, []);

  const loadProfiles = async () => {
    setLoading(true);
    const data = await getProfiles();
    setProfiles(data);
    setLoading(false);
  };

  const handleRoleChange = async (id: string, role: UserRole) => {
    setUpdating(id);
    const result = await updateProfileRole(id, role);
    if (result.success) {
      setProfiles(profiles.map(p => p.id === id ? { ...p, role } : p));
    }
    setUpdating(null);
  };

  const handleStatusToggle = async (id: string, currentStatus: boolean) => {
    setUpdating(id);
    const result = await toggleProfileStatus(id, !currentStatus);
    if (result.success) {
      setProfiles(profiles.map(p => p.id === id ? { ...p, is_active: !currentStatus } : p));
    }
    setUpdating(null);
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserData.full_name || !newUserData.email) return;
    
    setIsSubmitting(true);
    const result = await createProfile(newUserData);
    if (result.success) {
      await loadProfiles();
      setIsModalOpen(false);
      setNewUserData({ full_name: '', email: '', role: 'FISCAL' });
    } else {
      alert('Erro ao criar usuário: ' + result.error);
    }
    setIsSubmitting(false);
  };

  const copyInviteLink = (p: any) => {
    const url = window.location.origin; // In a real app, this might be a specific invite link
    navigator.clipboard.writeText(url);
    alert('Link de acesso copiado para a área de transferência!');
  };

  const shareViaWhatsApp = (p: any) => {
    const url = window.location.origin;
    const message = `Olá ${p.full_name}! Você foi convidado para a nossa plataforma Serra Sul como ${p.role}. Acesse aqui: ${url}`;
    const encodedMessage = encodeURIComponent(message);
    window.open(`https://wa.me/?text=${encodedMessage}`, '_blank');
  };

  const handleOpenPermissions = (profile: any) => {
    setSelectedProfile(profile);
    setTempPermissions(profile.allowed_tabs || []);
    setIsPermissionsModalOpen(true);
  };

  const handleSavePermissions = async () => {
    if (!selectedProfile) return;
    setUpdating(selectedProfile.id);
    const result = await updateProfilePermissions(selectedProfile.id, tempPermissions);
    if (result.success) {
      setProfiles(profiles.map(p => p.id === selectedProfile.id ? { ...p, allowed_tabs: tempPermissions } : p));
      setIsPermissionsModalOpen(false);
    } else {
      alert('Erro ao salvar permissões: ' + result.error);
    }
    setUpdating(null);
  };

  const togglePermission = (tabId: string) => {
    setTempPermissions(prev => 
      prev.includes(tabId) ? prev.filter(id => id !== tabId) : [...prev, tabId]
    );
  };

  const filteredProfiles = profiles.filter(p => 
    p.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getRoleBadge = (role: UserRole) => {
    switch(role) {
      case 'ADMIN': return 'bg-brand-dark text-white border-brand-dark';
      case 'ENGENHEIRO': return 'bg-brand-green/10 text-brand-green border-brand-green/20';
      case 'FISCAL': return 'bg-blue-50 text-blue-600 border-blue-100';
      case 'PRESTADOR': return 'bg-slate-50 text-slate-500 border-slate-200';
      default: return 'bg-slate-50 text-slate-500';
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-700 max-w-7xl mx-auto pb-10">
      {/* Header Section */}
      <div className="page-header">
        <div className="space-y-1">
          <h1 className="text-[17px] font-bold text-gray-900 tracking-tight flex items-center gap-2.5">
            <Users className="w-5 h-5 text-[#10B981]" />
            Gestão de Equipe
          </h1>
          <p className="text-[12px] font-medium text-[#8E8E93]">Controle de acesso e permissões por colaborador</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="btn-primary text-[13px]"
        >
          <UserPlus className="w-4 h-4" />
          Convidar Colaborador
        </button>
      </div>

      {/* Stats Quick View */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
         <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="p-2.5 bg-brand-green/10 rounded-sm text-brand-green"><BadgeCheck className="w-5 h-5" /></div>
            <div>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Usuários</p>
              <h4 className="text-xl font-black text-slate-800 leading-none">{profiles.length}</h4>
            </div>
         </div>
         <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="p-2.5 bg-blue-50 rounded-sm text-blue-500"><Shield className="w-5 h-5" /></div>
            <div>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Técnicos</p>
              <h4 className="text-xl font-black text-slate-800 leading-none">{profiles.filter(p => p.role === 'ADMIN' || p.role === 'ENGENHEIRO').length}</h4>
            </div>
         </div>
      </div>

      {/* Main Table Content */}
      <div className="bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-6 bg-slate-50">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Buscar por matrícula, nome ou email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-sm py-2 pl-9 pr-4 text-xs font-bold placeholder:text-slate-400 focus:border-brand-gold/50 outline-none transition-all"
            />
          </div>
          <div className="flex items-center gap-2 text-[10px] font-black text-slate-600 uppercase tracking-widest bg-white px-3 py-1.5 border border-slate-200 rounded-sm shadow-sm">
            <Settings2 className="w-4 h-4 text-brand-green" />
            Tabela de Acessos
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100/50">
                <th className="px-6 py-4 text-[9px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-200">Colaborador</th>
                <th className="px-6 py-4 text-[9px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-200">Cargo / Função</th>
                <th className="px-6 py-4 text-[9px] font-black text-slate-500 uppercase tracking-widest text-center whitespace-nowrap border-b border-slate-200">Status</th>
                <th className="px-6 py-4 text-[9px] font-black text-slate-500 uppercase tracking-widest text-right border-b border-slate-200">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center">
                    <Loader2 className="w-6 h-6 animate-spin text-[#10B981] mx-auto mb-3" />
                    <p className="text-[13px] font-medium text-[#8E8E93]">Carregando equipe...</p>
                  </td>
                </tr>
              ) : filteredProfiles.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-slate-400 font-bold uppercase tracking-widest text-[10px]">Nenhum colaborador localizado no banco.</td>
                </tr>
              ) : filteredProfiles.map((p) => (
                <tr key={p.id} className={`hover:bg-slate-50 transition-all ${!p.is_active ? 'bg-amber-50/10' : ''}`}>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-sm flex items-center justify-center font-black text-sm transition-all border ${
                        !p.is_active 
                          ? 'bg-amber-50 text-amber-600 border-amber-200' 
                          : 'bg-slate-100 text-brand-navy border-slate-200'
                        }`}>
                        {p.full_name?.charAt(0)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-slate-800 text-xs leading-none uppercase tracking-tight">{p.full_name}</h4>
                          {!p.is_active && <span className="bg-amber-100 text-amber-700 text-[8px] font-black px-1 py-0.5 rounded-sm uppercase tracking-widest">BLOQUEADO</span>}
                        </div>
                        <div className="flex items-center gap-1.5 mt-1 text-slate-400">
                          <Mail className="w-3 h-3" />
                          <span className="text-[10px] font-bold tracking-tight">{p.email}</span>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="relative max-w-[150px]">
                       <select 
                         value={p.role}
                         onChange={(e) => handleRoleChange(p.id, e.target.value as UserRole)}
                         disabled={updating === p.id}
                         className={`w-full appearance-none px-3 py-1.5 rounded-sm border text-[9px] font-black uppercase tracking-widest focus:ring-0 outline-none cursor-pointer transition-all ${getRoleBadge(p.role)}`}
                       >
                         <option value="ADMIN">Administrador</option>
                         <option value="ENGENHEIRO">Engenheiro</option>
                         <option value="FISCAL">Fiscal</option>
                         <option value="PRESTADOR">Prestador</option>
                       </select>
                       <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 opacity-50 pointer-events-none" />
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center">
                     <button 
                       onClick={() => handleStatusToggle(p.id, p.is_active)}
                       disabled={updating === p.id}
                       className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-sm text-[9px] font-black uppercase tracking-widest transition-all ${
                         p.is_active 
                           ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100' 
                           : 'bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100'
                       }`}
                     >
                       {p.is_active ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                       {p.is_active ? 'ATIVO' : 'SUSPENSO'}
                     </button>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-1 outline-none">
                       {updating === p.id ? (
                         <Loader2 className="w-4 h-4 animate-spin text-brand-gold mr-2" />
                       ) : (
                         <>
                           <button 
                             onClick={() => copyInviteLink(p)}
                             title="Copiar Link"
                             className="p-1.5 text-slate-400 hover:text-brand-navy hover:bg-slate-100 rounded-sm border border-transparent hover:border-slate-200 transition-all"
                           >
                             <Copy className="w-3.5 h-3.5" />
                           </button>
                           <button 
                             onClick={() => shareViaWhatsApp(p)}
                             title="WhatsApp"
                             className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-sm border border-transparent hover:border-emerald-200 transition-all"
                           >
                             <MessageCircle className="w-3.5 h-3.5" />
                           </button>
                           <button 
                             onClick={() => handleOpenPermissions(p)}
                             title="Permissões"
                             className="p-1.5 text-brand-green hover:text-brand-green hover:bg-brand-green/10 rounded-sm border border-transparent hover:border-brand-green/30 transition-all"
                           >
                             <Settings2 className="w-3.5 h-3.5" />
                           </button>
                           <button className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-sm border border-transparent hover:border-rose-200 transition-all"><Trash2 className="w-3.5 h-3.5" /></button>
                         </>
                       )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Security Notice */}
      <div className="bg-white border border-[#10B981]/30 p-4 rounded-2xl flex items-center gap-4 shadow-sm">
         <div className="p-2.5 bg-emerald-50 rounded-xl text-[#10B981] border border-emerald-200 shrink-0">
           <Shield className="w-5 h-5" />
         </div>
         <div>
           <h4 className="text-[14px] font-bold text-gray-900">Protocolo de Segurança</h4>
           <p className="text-[12px] font-medium text-[#8E8E93] mt-0.5">Perfis de acesso definem as áreas visíveis da aplicação por colaborador.</p>
         </div>
      </div>

      {/* Invitation Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-md rounded-sm shadow-xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-200">
             <div className="p-6 space-y-6">
                <div className="border-b border-slate-100 pb-4">
                   <h2 className="text-sm font-black text-slate-900 uppercase tracking-widest flex items-center gap-2">
                     <UserPlus className="w-4 h-4 text-brand-gold" />
                     Adicionar Colaborador
                   </h2>
                </div>

                <form onSubmit={handleCreateUser} className="space-y-4">
                  <div className="space-y-1.5">
                     <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Nome Completo</label>
                     <input 
                       required
                       type="text" 
                       value={newUserData.full_name}
                       onChange={(e) => setNewUserData({...newUserData, full_name: e.target.value})}
                       className="w-full bg-slate-50 border border-slate-200 rounded-sm py-2 px-3 text-xs font-bold text-slate-700 outline-none focus:border-brand-gold shadow-none"
                     />
                  </div>
                  <div className="space-y-1.5">
                     <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Credencial de Acesso (Email)</label>
                     <input 
                       required
                       type="email" 
                       value={newUserData.email}
                       onChange={(e) => setNewUserData({...newUserData, email: e.target.value})}
                       className="w-full bg-slate-50 border border-slate-200 rounded-sm py-2 px-3 text-xs font-bold text-slate-700 outline-none focus:border-brand-gold shadow-none"
                     />
                  </div>
                  <div className="space-y-1.5">
                     <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Atribuição (Role)</label>
                     <div className="grid grid-cols-2 gap-2">
                        {(['ADMIN', 'ENGENHEIRO', 'FISCAL', 'PRESTADOR'] as UserRole[]).map((role) => (
                          <button
                            key={role}
                            type="button"
                            onClick={() => setNewUserData({...newUserData, role})}
                            className={`py-2 rounded-sm text-[9px] font-black uppercase tracking-widest border transition-all ${
                              newUserData.role === role 
                                ? 'bg-brand-navy text-white border-brand-navy' 
                                : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            {role}
                          </button>
                        ))}
                     </div>
                  </div>

                  <div className="flex items-center gap-2 pt-4 border-t border-slate-100">
                    <button 
                      type="button"
                      onClick={() => setIsModalOpen(false)}
                      className="flex-[1] py-2 bg-white border border-slate-200 text-slate-500 rounded-sm font-black text-[10px] uppercase tracking-widest hover:bg-slate-50 transition-all"
                    >
                      Cancelar
                    </button>
                    <button 
                      type="submit"
                      disabled={isSubmitting}
                      className="flex-[2] py-2 bg-brand-green border border-emerald-600 text-white rounded-sm font-black text-[10px] uppercase tracking-widest hover:bg-emerald-600 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                      Salvar Cadastro
                    </button>
                  </div>
                </form>
             </div>
          </div>
        </div>
      )}
      {/* Granular Permissions Modal */}
      {isPermissionsModalOpen && selectedProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-2xl rounded-sm shadow-xl overflow-hidden border border-slate-200 animate-in zoom-in-95 duration-200">
             <div className="p-6 flex flex-col h-full max-h-[90vh]">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                   <div>
                      <h2 className="text-sm font-black text-slate-900 uppercase tracking-widest flex items-center gap-2">
                         <Shield className="w-4 h-4 text-brand-green" />
                         Matriz de Acessos: {selectedProfile.full_name}
                      </h2>
                   </div>
                   <div className={`px-2 py-1 border rounded-sm text-[9px] font-black uppercase tracking-widest ${getRoleBadge(selectedProfile.role)}`}>
                      {selectedProfile.role}
                   </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 overflow-y-auto pr-2 pb-4">
                   {AVAILABLE_TABS.map((tab) => {
                     const isSelected = tempPermissions.includes(tab.id);
                     return (
                       <button
                         key={tab.id}
                         onClick={() => togglePermission(tab.id)}
                         className={`flex flex-col items-center justify-center p-3 rounded-sm border transition-all gap-2 ${
                           isSelected 
                             ? 'bg-emerald-50/50 border-emerald-500 text-emerald-700' 
                             : 'bg-white border-slate-200 text-slate-400 hover:border-slate-300'
                         }`}
                       >
                         <tab.icon className={`w-5 h-5 ${isSelected ? 'opacity-100' : 'opacity-50'}`} />
                         <span className="text-[8px] font-black uppercase tracking-tighter text-center leading-tight">{tab.label}</span>
                       </button>
                     );
                   })}
                </div>

                <div className="flex items-center gap-2 pt-4 border-t border-slate-100 mt-auto">
                  <button 
                    onClick={() => setIsPermissionsModalOpen(false)}
                    className="flex-[1] py-2 bg-white border border-slate-200 text-slate-500 rounded-sm font-black text-[10px] uppercase tracking-widest hover:bg-slate-50 transition-all font-sans"
                  >
                    Abortar
                  </button>
                  <button 
                    onClick={handleSavePermissions}
                    disabled={updating === selectedProfile.id}
                    className="flex-[2] py-2 bg-brand-navy border border-brand-dark text-white rounded-sm font-black text-[10px] uppercase tracking-widest hover:bg-black transition-all flex items-center justify-center gap-2"
                  >
                    {updating === selectedProfile.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                    Aplicar Permissões
                  </button>
                </div>
             </div>
          </div>
        </div>
      )}
    </div>
  );
}
