# Feature Preservation — Checkpoint 2

| Changed context | Previous location | New location | Service and authorization preserved | Verification status |
|---|---|---|---|---|
| Worker KYC and employment detail | Selected-worker KYC/Employment local tabs | One selected-worker record | Existing KYC components and `canManageWorkforce` remain | Build passed; browser manual test pending |
| Worker edit and transfer | Employment tab | Same worker record | Existing forms, API calls, validation, audit reason, and role checks remain | Build passed; browser manual test pending |
| Worker status context | Split between record sections | Record summary above detail | Existing worker data only; no new persistence path | Build passed; browser manual test pending |
| Project summary | Project modal Overview tab | Project record header and summary | Existing `/projects/:id` response and role checks remain | Build passed; browser manual test pending |
| Project workforce | Project modal Workforce tab | Project record Workforce section | Existing project detail data and access rules remain | Build passed; browser manual test pending |
| Project commercials | Project modal Commercials tab | Project record Commercial position section | Existing project detail data and access rules remain | Build passed; browser manual test pending |
| Project payroll/costs | Project modal Payroll tab | Project record Payroll and cost section | Existing project detail data and access rules remain | Build passed; browser manual test pending |
| Project documents | Project modal Documents tab | Project record Project documents section | Existing document records and access rules remain | Build passed; browser manual test pending |
| Project safety/PPE | Project modal Safety tab | Project record Safety and PPE section | Existing safety records and access rules remain | Build passed; browser manual test pending |
| Project activity/updates | Project modal Activity tab | Project record Activity section | Existing update API, audit trail, and post-update role gate remain | Build passed; browser manual test pending |
| Project location/navigation | Modal-only local state | In-page workspace with `?project=<id>` | Existing list/detail API remains; no new persistence | Build passed; browser manual test pending |
| Hub permissions | Hub components | Unchanged | `isSubtabAllowed`, role lists, and `App.navigate` unchanged | Build passed; role-path manual test pending |
| Legacy direct navigation | `SUBPAGE_ROUTING_MAP` | Unchanged | Existing routing behavior unchanged | Source-confirmed; manual test pending |
