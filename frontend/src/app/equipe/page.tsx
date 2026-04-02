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
    <div className="space-y-8 animate-in fade-in duration-700 max-w-7xl mx-auto pb-10">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3 italic">
            <Users className="w-10 h-10 text-brand-gold" />
            Gestão de Equipe
          </h1>
          <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px]">Controle de Acessos e Permissões Administrativas</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-3 px-6 py-3.5 bg-slate-900 text-white rounded-2xl font-black text-sm hover:bg-black transition-all shadow-xl hover:-translate-y-1"
        >
          <UserPlus className="w-5 h-5" />
          Convidar Colaborador
        </button>
      </div>

      {/* Stats Quick View */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
         <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4">
            <div className="p-3 bg-brand-green/10 rounded-2xl text-brand-green"><BadgeCheck className="w-6 h-6" /></div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Total de Usuários</p>
              <h4 className="text-2xl font-black text-slate-800 leading-none">{profiles.length}</h4>
            </div>
         </div>
         <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4">
            <div className="p-3 bg-blue-50 rounded-2xl text-blue-500"><Shield className="w-6 h-6" /></div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Admins/Engenheiros</p>
              <h4 className="text-2xl font-black text-slate-800 leading-none">{profiles.filter(p => p.role === 'ADMIN' || p.role === 'ENGENHEIRO').length}</h4>
            </div>
         </div>
      </div>

      {/* Main Table Content */}
      <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-2xl overflow-hidden">
        <div className="p-8 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Buscar por nome ou email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 border-none rounded-2xl py-3.5 pl-12 pr-6 text-sm font-bold placeholder:text-slate-400 focus:ring-4 focus:ring-brand-gold/10 outline-none transition-all"
            />
          </div>
          <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">
            <Settings2 className="w-4 h-4" />
            Configuração de Acessos
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50">
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Colaborador</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Cargo / Função</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center whitespace-nowrap">Liberação de Acesso</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-8 py-20 text-center">
                    <Loader2 className="w-10 h-10 animate-spin text-brand-gold mx-auto mb-4" />
                    <p className="font-bold text-slate-400 italic">Carregando base de equipe...</p>
                  </td>
                </tr>
              ) : filteredProfiles.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-8 py-20 text-center text-slate-400 italic font-bold">Nenhum colaborador encontrado.</td>
                </tr>
              ) : filteredProfiles.map((p) => (
                <tr key={p.id} className={`hover:bg-slate-50/30 transition-all group ${!p.is_active ? 'bg-amber-50/20' : ''}`}>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-lg shadow-sm transition-all ${
                        !p.is_active 
                          ? 'bg-amber-100 text-amber-600 border border-amber-200 animate-pulse' 
                          : 'bg-slate-100 text-brand-dark'
                        } group-hover:bg-brand-gold group-hover:text-white`}>
                        {p.full_name?.charAt(0)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-black text-slate-800 leading-tight group-hover:text-brand-green transition-colors">{p.full_name}</h4>
                          {!p.is_active && <span className="bg-amber-100 text-amber-700 text-[8px] font-black px-1.5 py-0.5 rounded uppercase tracking-tighter">Pendente</span>}
                        </div>
                        <div className="flex items-center gap-2 text-slate-400">
                          <Mail className="w-3 h-3" />
                          <span className="text-[11px] font-bold">{p.email}</span>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="relative group/select max-w-[160px]">
                       <select 
                         value={p.role}
                         onChange={(e) => handleRoleChange(p.id, e.target.value as UserRole)}
                         disabled={updating === p.id}
                         className={`w-full appearance-none px-4 py-2.5 rounded-xl border text-[11px] font-black uppercase tracking-wider focus:ring-0 outline-none cursor-pointer transition-all ${getRoleBadge(p.role)}`}
                       >
                         <option value="ADMIN">Administrador</option>
                         <option value="ENGENHEIRO">Engenheiro</option>
                         <option value="FISCAL">Fiscal</option>
                         <option value="PRESTADOR">Prestador</option>
                       </select>
                       <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3 h-3 opacity-50 pointer-events-none" />
                    </div>
                  </td>
                  <td className="px-8 py-6 text-center">
                     <button 
                       onClick={() => handleStatusToggle(p.id, p.is_active)}
                       disabled={updating === p.id}
                       title={p.is_active ? "Clique para revogar acesso" : "Clique para liberar acesso"}
                       className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-tighter transition-all shadow-sm ${
                         p.is_active 
                           ? 'bg-emerald-500 text-white border border-emerald-600' 
                           : 'bg-amber-500 text-white border border-amber-600 animate-bounce hover:animate-none'
                       }`}
                     >
                       {p.is_active ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                       {p.is_active ? 'Liberado' : 'Liberar Acesso'}
                     </button>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <div className="flex items-center justify-end gap-2 outline-none">
                       {updating === p.id ? (
                         <Loader2 className="w-5 h-5 animate-spin text-slate-400 mr-3" />
                       ) : (
                         <>
                           <button 
                             onClick={() => copyInviteLink(p)}
                             title="Copiar Link de Acesso"
                             className="p-3 text-slate-300 hover:text-brand-gold hover:bg-brand-gold/5 rounded-2xl transition-all"
                           >
                             <Copy className="w-5 h-5" />
                           </button>
                           <button 
                             onClick={() => shareViaWhatsApp(p)}
                             title="Enviar no WhatsApp"
                             className="p-3 text-slate-300 hover:text-emerald-500 hover:bg-emerald-50 rounded-2xl transition-all"
                           >
                             <MessageCircle className="w-5 h-5" />
                           </button>
                             <button 
                               onClick={() => handleOpenPermissions(p)}
                               title="Configurar Abas Permitidas"
                               className="p-3 text-brand-green hover:text-white hover:bg-brand-green rounded-2xl transition-all shadow-sm border border-brand-green/10"
                             >
                               <Settings2 className="w-5 h-5" />
                             </button>
                             <button className="p-3 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-2xl transition-all"><Trash2 className="w-5 h-5" /></button>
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
      <div className="bg-brand-dark p-8 rounded-[2.5rem] flex items-center gap-8 shadow-2xl relative overflow-hidden">
         <div className="relative z-10 p-5 bg-white/10 rounded-3xl text-brand-gold border border-white/10">
            <Lock className="w-10 h-10" />
         </div>
         <div className="relative z-10 space-y-1">
            <h4 className="text-white text-xl font-black italic">Segurança de Dados Automática</h4>
            <p className="text-slate-400 text-sm font-medium">Ao alterar o cargo de um colaborador, o sistema atualiza instantaneamente as abas visíveis no menu lateral dele. Nenhuma ação manual adicional é necessária.</p>
         </div>
         <div className="absolute top-0 right-0 w-64 h-64 bg-brand-green/10 blur-[100px] rounded-full -mr-32 -mt-20 opacity-40" />
      </div>

      {/* Invitation Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
             <div className="p-10 space-y-8">
                <div className="space-y-2 text-center">
                   <div className="w-16 h-16 bg-brand-gold/10 rounded-3xl flex items-center justify-center text-brand-gold mx-auto mb-4">
                      <UserPlus className="w-8 h-8" />
                   </div>
                   <h2 className="text-3xl font-black text-slate-900 italic">Novo Colaborador</h2>
                   <p className="text-slate-400 text-sm font-bold uppercase tracking-widest">Defina o acesso inicial do membro</p>
                </div>

                <form onSubmit={handleCreateUser} className="space-y-6">
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Nome Completo</label>
                      <input 
                        required
                        type="text" 
                        value={newUserData.full_name}
                        onChange={(e) => setNewUserData({...newUserData, full_name: e.target.value})}
                        placeholder="Ex: João Silva"
                        className="w-full bg-slate-50 border-none rounded-2xl py-4 px-6 font-bold text-slate-700 outline-none focus:ring-4 focus:ring-brand-gold/10"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Email de Acesso</label>
                      <input 
                        required
                        type="email" 
                        value={newUserData.email}
                        onChange={(e) => setNewUserData({...newUserData, email: e.target.value})}
                        placeholder="email@serrasul.com"
                        className="w-full bg-slate-50 border-none rounded-2xl py-4 px-6 font-bold text-slate-700 outline-none focus:ring-4 focus:ring-brand-gold/10"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Cargo Inicial</label>
                      <div className="grid grid-cols-2 gap-3">
                         {(['ADMIN', 'ENGENHEIRO', 'FISCAL', 'PRESTADOR'] as UserRole[]).map((role) => (
                           <button
                             key={role}
                             type="button"
                             onClick={() => setNewUserData({...newUserData, role})}
                             className={`py-3 rounded-xl text-[10px] font-black uppercase tracking-widest border-2 transition-all ${
                               newUserData.role === role 
                                 ? 'bg-slate-900 text-white border-slate-900 shadow-lg' 
                                 : 'bg-white text-slate-400 border-slate-100 hover:border-slate-300'
                             }`}
                           >
                             {role}
                           </button>
                         ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 pt-4">
                    <button 
                      type="button"
                      onClick={() => setIsModalOpen(false)}
                      className="flex-1 py-4 bg-slate-100 text-slate-400 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-200 transition-all"
                    >
                      Cancelar
                    </button>
                    <button 
                      type="submit"
                      disabled={isSubmitting}
                      className="flex-[2] py-4 bg-brand-dark text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-black transition-all shadow-xl disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                      Salvar Acesso
                    </button>
                  </div>
                </form>
             </div>
          </div>
        </div>
      )}
      {/* Granular Permissions Modal */}
      {isPermissionsModalOpen && selectedProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
             <div className="p-10 space-y-8">
                <div className="flex items-center justify-between">
                   <div className="space-y-1">
                      <h2 className="text-3xl font-black text-slate-900 italic flex items-center gap-3">
                         <Shield className="w-8 h-8 text-brand-green" />
                         Controle de Abas
                      </h2>
                      <p className="text-slate-400 text-sm font-bold uppercase tracking-widest">
                         Definindo acesso para <span className="text-brand-dark">{selectedProfile.full_name}</span>
                      </p>
                   </div>
                   <div className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest ${getRoleBadge(selectedProfile.role)}`}>
                      {selectedProfile.role}
                   </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                   {AVAILABLE_TABS.map((tab) => {
                     const isSelected = tempPermissions.includes(tab.id);
                     return (
                       <button
                         key={tab.id}
                         onClick={() => togglePermission(tab.id)}
                         className={`flex flex-col items-center justify-center p-6 rounded-2xl border-2 transition-all gap-3 ${
                           isSelected 
                             ? 'bg-brand-green/5 border-brand-green text-brand-green shadow-sm' 
                             : 'bg-white border-slate-100 text-slate-400 hover:border-slate-200'
                         }`}
                       >
                         <tab.icon className={`w-6 h-6 ${isSelected ? 'animate-pulse' : ''}`} />
                         <span className="text-[10px] font-black uppercase tracking-tight text-center">{tab.label}</span>
                         <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                           isSelected ? 'bg-brand-green border-brand-green' : 'border-slate-200'
                         }`}>
                           {isSelected && <CheckCircle2 className="w-3 h-3 text-white" />}
                         </div>
                       </button>
                     );
                   })}
                </div>

                <div className="flex items-center gap-3 pt-4">
                  <button 
                    onClick={() => setIsPermissionsModalOpen(false)}
                    className="flex-1 py-4 bg-slate-100 text-slate-400 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-200 transition-all font-sans"
                  >
                    Cancelar
                  </button>
                  <button 
                    onClick={handleSavePermissions}
                    disabled={updating === selectedProfile.id}
                    className="flex-[2] py-4 bg-brand-dark text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-black transition-all shadow-xl disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {updating === selectedProfile.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                    Salvar Configurações
                  </button>
                </div>
             </div>
          </div>
        </div>
      )}
    </div>
  );
}
