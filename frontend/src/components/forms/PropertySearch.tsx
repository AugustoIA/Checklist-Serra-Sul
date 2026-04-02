'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Search, MapPin, X, Loader2 } from 'lucide-react';
import { searchProperties } from '@/app/actions/checklist.actions';

interface Property {
  id: string | number;
  complemento: string;
  endereco: string;
  bairro: string;
  modelo?: string;
}

interface PropertySearchProps {
  onSelect: (property: Property) => void;
  defaultValue?: string;
  placeholder?: string;
}

export const PropertySearch = ({ onSelect, defaultValue = '', placeholder = 'Buscar endereço...' }: PropertySearchProps) => {
  const [query, setQuery] = useState(defaultValue);
  const [results, setResults] = useState<Property[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (query.length < 3) {
      setResults([]);
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      setLoading(true);
      const data = await searchProperties(query);
      setResults(data as Property[]);
      setLoading(false);
      setOpen(true);
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [query]);

  const handleSelect = (property: Property) => {
    setQuery(property.complemento);
    setOpen(false);
    onSelect(property);
  };

  return (
    <div className="relative w-full" ref={containerRef}>
      <div className="relative group">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 group-focus-within:text-brand-green transition-colors">
          <Search className="w-4 h-4" />
        </div>
        <input
          type="text"
          className="w-full bg-white border border-slate-200 rounded-xl py-2.5 pl-10 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green transition-all shadow-sm"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => query.length >= 3 && setOpen(true)}
          placeholder={placeholder}
        />
        {query && (
          <button
            onClick={() => { setQuery(''); setResults([]); }}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {open && (results.length > 0 || loading) && (
        <div className="absolute z-50 w-full mt-2 bg-white border border-slate-200 rounded-2xl shadow-xl max-h-64 overflow-y-auto animate-in fade-in slide-in-from-top-2 duration-200">
          {loading ? (
            <div className="p-4 text-center">
              <Loader2 className="w-5 h-5 animate-spin mx-auto text-brand-green" />
              <p className="text-xs text-slate-500 mt-2">Buscando imóveis no Supabase...</p>
            </div>
          ) : (
            <ul className="py-2">
              {results.map((property) => (
                <li
                  key={property.id}
                  onClick={() => handleSelect(property)}
                  className="px-4 py-3 hover:bg-slate-50 cursor-pointer flex items-start gap-3 group transition-colors"
                >
                  <div className="p-2 bg-slate-100 rounded-lg text-slate-500 group-hover:bg-brand-green/10 group-hover:text-brand-green transition-colors mt-0.5">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-slate-800">{property.complemento}</p>
                    <p className="text-xs text-slate-500 line-clamp-1">
                      {property.endereco}{property.bairro ? `, ${property.bairro}` : ''}
                    </p>
                    {property.modelo && (
                      <span className="inline-block mt-1 px-2 py-0.5 bg-blue-50 text-blue-600 text-[10px] font-bold rounded-full uppercase tracking-wider">
                        {property.modelo}
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};
