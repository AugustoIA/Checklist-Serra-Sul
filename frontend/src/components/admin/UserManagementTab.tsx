'use client';

import React, { useState, useEffect, useTransition } from 'react';
import {
  Users, Plus, Key, Shield, ShieldOff, Trash2,
  Loader2, CheckCircle, AlertCircle, ChevronDown, X, Eye, EyeOff
} from 'lucide-react';
import {
  listAllUsers, createSystemUser, changeUserPassword,
  changeUserRole, toggleUserAccess, deleteUser
} from '@/app/actions/users.actions';

const ROLES = [
  { value: 'ADMIN', label: 'Admin', color: 'bg-rose-100 text-rose-700' },
  { value: 'ENGENHEIRO', label: 'Engenheiro', color: 'bg-blue-100 text-blue-700' },
  { value: 'STAFF', label: 'Staff', color: 'bg-green-100 text-green-700' },
  { value: 'FISCAL', label: 'Inspetor', color: 'bg-yellow-100 text-yellow-700' },
  { value: 'COMPRADOR', label: 'Comprador', color: 'bg-orange-100 text-orange-700' },
];

function RoleBadge({ role }: { role: string }) {
  const r = ROLES.find(x => x.value === role) || { label: role, color: 'bg-slate-100 text-slate-500' };
  return <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${r.color}`}>{r.label}</span>;
}

export function UserManagementTab() {
  const [users, setUsers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err', msg: string } | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingPw, setEditingPw] = useState<string | null>(null);
  const [newPw, setNewPw] = useState('');
  const [showPw, setShowPw] = useState(false);

  // Form de criação
  const [form, setForm] = useState({ first_name: '', last_name: '', password: '', role: 'FISCAL' });

  const loadUsers = async () => {
    setIsLoading(true);
    const res = await listAllUsers();
    if (res.success) setUsers(res.users || []);
    setIsLoading(false);
  };

  useEffect(() => { loadUsers(); }, []);

  const showMsg = (type: 'ok' | 'err', msg: string) => {
    setFeedback({ type, msg });
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleCreate = () => {
    if (!form.first_name || !form.last_name || !form.password) {
      return showMsg('err', 'Preencha nome, sobrenome e senha.');
    }
    startTransition(async () => {
      const res = await createSystemUser(form);
      if (res.success) {
        showMsg('ok', `Usuário criado! Login: ${res.email}`);
        setShowCreateForm(false);
        setForm({ first_name: '', last_name: '', password: '', role: 'FISCAL' });
        await loadUsers();
      } else {
        showMsg('err', res.error || 'Erro ao criar usuário.');
      }
    });
  };

  const handleChangePw = (userId: string) => {
    if (!newPw || newPw.length < 6) return showMsg('err', 'Senha deve ter pelo menos 6 caracteres.');
    startTransition(async () => {
      const res = await changeUserPassword(userId, newPw);
      if (res.success) { showMsg('ok', 'Senha alterada!'); setEditingPw(null); setNewPw(''); }
      else showMsg('err', res.error || 'Erro.');
    });
  };

  const handleToggleAccess = (userId: string, current: boolean) => {
    startTransition(async () => {
      await toggleUserAccess(userId, !current);
      showMsg('ok', !current ? 'Acesso liberado.' : 'Acesso revogado.');
      await loadUsers();
    });
  };

  const handleRoleChange = (userId: string, role: string) => {
    startTransition(async () => {
      await changeUserRole(userId, role);
      showMsg('ok', 'Perfil atualizado.');
      await loadUsers();
    });
  };

  const handleDelete = (userId: string, name: string) => {
    if (!confirm(`Deletar "${name}" permanentemente? Esta ação não pode ser desfeita.`)) return;
    startTransition(async () => {
      await deleteUser(userId);
      showMsg('ok', 'Usuário removido.');
      await loadUsers();
    });
  };

  return (
    <div className="space-y-8 animate-in slide-in-from-right-10 duration-500">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h3 className="text-2xl font-black text-slate-800 italic uppercase flex items-center gap-3">
            <Users className="w-7 h-7 text-brand-gold" /> Gestão de Usuários
          </h3>
          <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">
            Crie, gerencie senhas e controle o acesso da equipe
          </p>
        </div>
        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="flex items-center gap-2 px-5 py-3 bg-brand-dark text-white rounded-2xl font-black text-xs hover:bg-black transition-all active:scale-95"
        >
          <Plus className="w-4 h-4" /> Novo Usuário
        </button>
      </div>

      {/* Feedback */}
      {feedback && (
        <div className={`p-4 rounded-2xl flex items-center gap-3 animate-in slide-in-from-top duration-200 border ${
          feedback.type === 'ok'
            ? 'bg-emerald-50 border-emerald-100 text-emerald-700'
            : 'bg-rose-50 border-rose-100 text-rose-700'
        }`}>
          {feedback.type === 'ok' ? <CheckCircle className="w-4 h-4 flex-shrink-0" /> : <AlertCircle className="w-4 h-4 flex-shrink-0" />}
          <p className="text-xs font-black">{feedback.msg}</p>
        </div>
      )}

      {/* Formulário de Criação */}
      {showCreateForm && (
        <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 space-y-5 animate-in slide-in-from-top-2 duration-200">
          <div className="flex items-center justify-between">
            <h4 className="font-black text-slate-800 text-sm uppercase italic">Novo Usuário</h4>
            <button onClick={() => setShowCreateForm(false)}><X className="w-4 h-4 text-slate-400" /></button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Nome</label>
              <input
                type="text" value={form.first_name}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                className="w-full bg-white border border-slate-100 rounded-2xl py-3.5 px-5 font-bold text-sm text-slate-700 outline-none focus:ring-2 focus:ring-brand-green/20"
                placeholder="João"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Sobrenome</label>
              <input
                type="text" value={form.last_name}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                className="w-full bg-white border border-slate-100 rounded-2xl py-3.5 px-5 font-bold text-sm text-slate-700 outline-none focus:ring-2 focus:ring-brand-green/20"
                placeholder="Silva"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Senha de Acesso</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'} value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full bg-white border border-slate-100 rounded-2xl py-3.5 px-5 pr-10 font-bold text-sm text-slate-700 outline-none focus:ring-2 focus:ring-brand-green/20"
                  placeholder="Mín. 6 caracteres"
                />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300">
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Perfil de Acesso</label>
              <div className="relative">
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full appearance-none bg-white border border-slate-100 rounded-2xl py-3.5 px-5 font-bold text-sm text-slate-700 outline-none focus:ring-2 focus:ring-brand-green/20"
                >
                  {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                </select>
                <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300 pointer-events-none" />
              </div>
            </div>
          </div>
          <button
            onClick={handleCreate}
            disabled={isPending}
            className="w-full py-4 bg-brand-green text-white rounded-2xl font-black text-sm flex items-center justify-center gap-2 hover:bg-emerald-600 transition-all active:scale-[0.98] disabled:opacity-50"
          >
            {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Criar Usuário
          </button>
        </div>
      )}

      {/* Lista de Usuários */}
      {isLoading ? (
        <div className="flex items-center justify-center h-40 text-slate-300">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
      ) : (
        <div className="space-y-3">
          {users.length === 0 && (
            <div className="text-center py-16 text-slate-300">
              <Users className="w-12 h-12 mx-auto mb-3" />
              <p className="font-bold text-sm">Nenhum usuário encontrado</p>
            </div>
          )}
          {users.map((u) => (
            <div key={u.id} className={`bg-slate-50 border rounded-2xl p-5 transition-all ${u.is_active ? 'border-slate-100' : 'border-rose-100 bg-rose-50/30 opacity-60'}`}>
              <div className="flex items-center justify-between gap-4 flex-wrap">
                {/* Identidade */}
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-black text-slate-800 text-sm">{u.full_name}</p>
                    <RoleBadge role={u.role} />
                    {!u.is_active && <span className="px-2 py-0.5 bg-rose-100 text-rose-600 text-[9px] font-black rounded-full uppercase">Bloqueado</span>}
                  </div>
                  <p className="text-[11px] text-slate-400 font-mono truncate">{u.email}</p>
                </div>

                {/* Ações */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  {/* Mudar Role */}
                  <select
                    value={u.role}
                    onChange={(e) => handleRoleChange(u.id, e.target.value)}
                    disabled={isPending}
                    className="text-[10px] font-black bg-white border border-slate-100 rounded-xl px-3 py-2 outline-none cursor-pointer"
                  >
                    {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                  </select>

                  {/* Alterar Senha */}
                  <button
                    onClick={() => { setEditingPw(editingPw === u.id ? null : u.id); setNewPw(''); }}
                    title="Alterar Senha"
                    className="p-2 bg-white border border-slate-100 text-slate-500 hover:text-brand-green hover:border-brand-green/30 rounded-xl transition-all"
                  >
                    <Key className="w-4 h-4" />
                  </button>

                  {/* Bloquear/Liberar */}
                  <button
                    onClick={() => handleToggleAccess(u.id, u.is_active)}
                    disabled={isPending}
                    title={u.is_active ? 'Revogar Acesso' : 'Liberar Acesso'}
                    className={`p-2 border rounded-xl transition-all ${u.is_active ? 'bg-white border-slate-100 text-slate-400 hover:text-rose-500 hover:border-rose-200' : 'bg-emerald-50 border-emerald-100 text-emerald-600 hover:bg-emerald-100'}`}
                  >
                    {u.is_active ? <ShieldOff className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
                  </button>

                  {/* Deletar */}
                  <button
                    onClick={() => handleDelete(u.id, u.full_name)}
                    disabled={isPending}
                    title="Remover Usuário"
                    className="p-2 bg-white border border-slate-100 text-slate-300 hover:text-rose-500 hover:border-rose-200 rounded-xl transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Inline Password Change */}
              {editingPw === u.id && (
                <div className="mt-4 pt-4 border-t border-slate-200 flex items-center gap-3 animate-in slide-in-from-top-1 duration-150">
                  <div className="relative flex-1">
                    <input
                      type={showPw ? 'text' : 'password'}
                      value={newPw}
                      onChange={(e) => setNewPw(e.target.value)}
                      placeholder="Nova senha (mín. 6 caracteres)"
                      className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-4 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-brand-green/20"
                    />
                    <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300">
                      {showPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  <button
                    onClick={() => handleChangePw(u.id)}
                    disabled={isPending}
                    className="px-4 py-2.5 bg-brand-green text-white text-xs font-black rounded-xl hover:bg-emerald-600 transition-all flex items-center gap-1.5"
                  >
                    {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Key className="w-3.5 h-3.5" />}
                    Salvar
                  </button>
                  <button onClick={() => { setEditingPw(null); setNewPw(''); }} className="p-2 text-slate-300 hover:text-slate-500">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
