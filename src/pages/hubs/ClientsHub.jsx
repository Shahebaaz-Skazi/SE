import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';
import { isSubtabAllowed } from '../../lib/subtabAccess';
import WorkspaceNavigation from '../../components/UI/WorkspaceNavigation.jsx';
import Requirements from '../Requirements.jsx';
import LeadsPipeline from '../LeadsPipeline.jsx';
import { Building2, ClipboardList, MapPin, Search, Target } from 'lucide-react';

const CLIENT_TABS = [
  { label: 'Client directory', value: 'directory', icon: Building2 },
  { label: 'Client requirements', value: 'requirements', source: 'workforce', sourceTab: 'requirements', icon: ClipboardList, roles: ['OWNER', 'HR'] },
  { label: 'Client leads', value: 'leads', source: 'operations', sourceTab: 'leads', icon: Target, roles: ['OWNER'] },
];

export default function ClientsHub({ onNavigate, language, initialTab = 'directory' }) {
  const { user } = useAuth();
  const role = user?.role || 'VIEWER';
  const [clients, setClients] = useState([]);
  const [projects, setProjects] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const tabOptions = CLIENT_TABS.filter((tab) => !tab.roles || (tab.roles.includes(role) && isSubtabAllowed(user, tab.source, tab.sourceTab)));
  const fallbackTab = tabOptions[0]?.value || 'directory';
  const [tab, setTab] = useState(initialTab);

  useEffect(() => {
    setTab(tabOptions.some((option) => option.value === initialTab) ? initialTab : fallbackTab);
  }, [initialTab, role, fallbackTab]);

  useEffect(() => {
    let active = true;
    Promise.all([api.get('/clients'), api.get('/projects').catch(() => ({ data: { projects: [] } }))])
      .then(([clientsResponse, projectsResponse]) => {
        if (!active) return;
        setClients(Array.isArray(clientsResponse.data) ? clientsResponse.data : []);
        setProjects(projectsResponse.data?.projects || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.error || 'Unable to load client records.');
      })
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const filteredClients = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return clients;
    return clients.filter((client) => `${client.name} ${client.gstin} ${client.state} ${(client.sites || []).map((site) => site.name).join(' ')}`.toLowerCase().includes(term));
  }, [clients, query]);

  const openProject = (projectId) => {
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('project', projectId);
      window.history.pushState({ project: projectId }, '', url);
    }
    onNavigate('projects-sites', 'register');
  };

  const activeTab = tabOptions.some((option) => option.value === tab) ? tab : fallbackTab;
  const clientProjects = (client) => projects.filter((project) => project.client?.id === client.id || project.clientId === client.id);

  return (
    <div className="space-y-5">
      <WorkspaceNavigation
        title="Clients"
        description="Review client records, requirements, and linked project context. Quotations, purchase orders, invoices, and collections remain authoritative in Sales & Billing."
        tabs={tabOptions}
        value={activeTab}
        onChange={setTab}
      />
      <div id={`workspace-panel-${activeTab}`} role="tabpanel" aria-live="polite">
        {activeTab === 'directory' && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
              <div>
                <h2 className="text-base font-black text-slate-900">Client directory</h2>
                <p className="mt-0.5 text-xs font-medium text-slate-500">Client records from the existing client service. Contact fields are shown only when the service provides them.</p>
              </div>
              <label className="flex w-full max-w-sm items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 sm:w-80">
                <Search className="h-4 w-4 text-slate-400" />
                <input value={query} onChange={(event) => setQuery(event.target.value)} className="w-full bg-transparent text-sm font-medium outline-none" placeholder="Search client, site, GSTIN, state" aria-label="Search clients" />
              </label>
            </div>
            {loading && <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm font-medium text-slate-500">Loading client records…</div>}
            {error && <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">{error}</div>}
            {!loading && !error && filteredClients.length === 0 && <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm font-medium text-slate-500">No client records match this search.</div>}
            <div className="grid gap-4 lg:grid-cols-2">
              {filteredClients.map((client) => {
                const linkedProjects = clientProjects(client);
                return (
                  <article key={client.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div><h3 className="text-base font-black text-slate-900">{client.name}</h3><p className="mt-1 text-xs font-semibold text-slate-500">{client.gstin ? `GSTIN: ${client.gstin}` : 'GSTIN not recorded'}</p></div>
                      <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-extrabold text-slate-600">{client.state || 'State not recorded'}</span>
                    </div>
                    <div className="mt-4 grid gap-3 text-xs text-slate-600 sm:grid-cols-2">
                      <div className="rounded-xl bg-slate-50 p-3"><div className="font-extrabold uppercase tracking-wide text-slate-400">Sites</div><div className="mt-1 font-semibold text-slate-800">{(client.sites || []).map((site) => site.name).join(', ') || 'No sites recorded'}</div></div>
                      <div className="rounded-xl bg-slate-50 p-3"><div className="font-extrabold uppercase tracking-wide text-slate-400">Billing address</div><div className="mt-1 font-semibold text-slate-800">{client.billingAddress || 'Not recorded'}</div></div>
                    </div>
                    <div className="mt-4 border-t border-slate-100 pt-3">
                      <div className="flex items-center gap-2 text-xs font-extrabold text-slate-700"><MapPin className="h-3.5 w-3.5 text-emerald-700" /> {linkedProjects.length} linked project{linkedProjects.length === 1 ? '' : 's'}</div>
                      {linkedProjects.length > 0 ? <div className="mt-2 flex flex-wrap gap-2">{linkedProjects.slice(0, 3).map((project) => <button key={project.id} onClick={() => openProject(project.id)} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:border-emerald-300 hover:text-emerald-800">Open {project.site?.name || project.name || 'project'}</button>)}</div> : <p className="mt-1 text-xs font-medium text-slate-500">No linked project is currently returned by the project register.</p>}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
        {activeTab === 'requirements' && <Requirements onNavigate={onNavigate} language={language} />}
        {activeTab === 'leads' && <LeadsPipeline onNavigate={onNavigate} language={language} />}
      </div>
    </div>
  );
}
