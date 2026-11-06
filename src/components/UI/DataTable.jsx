import React, { useState, useMemo } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ArrowUpDown,
  Search,
  Inbox,
  AlertCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

export function DataTable({
  columns = [],
  data = [],
  keyField = 'id',
  loading = false,
  error = null,
  onRetry,
  emptyTitle = 'No records found',
  emptySubtext = 'There are no items to display matching the criteria.',
  emptyAction = null,
  renderCard = null,
  searchPlaceholder = 'Search records...',
  searchKeys = [],
  pageSize = 15,
  onRowClick = null,
  selectable = false,
  selectedKeys = [],
  onSelectionChange = null,
  className = '',
  enablePagination = true,
}) {
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState(null);
  const [sortDirection, setSortDirection] = useState('asc'); // 'asc' | 'desc'
  const [currentPage, setCurrentPage] = useState(1);

  // Filter items by search query
  const filteredData = useMemo(() => {
    if (!query.trim()) return data;
    const cleanQ = query.toLowerCase().trim();
    return data.filter(item => {
      if (searchKeys.length > 0) {
        return searchKeys.some(key => {
          const val = item[key];
          return val !== undefined && val !== null && String(val).toLowerCase().includes(cleanQ);
        });
      }
      // Default: Search across all values in the object
      return Object.values(item).some(val =>
        val !== undefined && val !== null && String(val).toLowerCase().includes(cleanQ)
      );
    });
  }, [data, query, searchKeys]);

  // Sort items
  const sortedData = useMemo(() => {
    if (!sortKey) return filteredData;
    return [...filteredData].sort((a, b) => {
      const valA = a[sortKey];
      const valB = b[sortKey];
      if (valA === valB) return 0;
      if (valA === null || valA === undefined) return 1;
      if (valB === null || valB === undefined) return -1;
      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortDirection === 'asc' ? valA - valB : valB - valA;
      }
      const strA = String(valA).toLowerCase();
      const strB = String(valB).toLowerCase();
      return sortDirection === 'asc'
        ? strA.localeCompare(strB, 'en-IN')
        : strB.localeCompare(strA, 'en-IN');
    });
  }, [filteredData, sortKey, sortDirection]);

  // Paginate items
  const totalItems = sortedData.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const paginatedData = useMemo(() => {
    if (!enablePagination) return sortedData;
    const start = (currentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, currentPage, pageSize, enablePagination]);

  const handleSort = (key, sortable = true) => {
    if (!sortable) return;
    if (sortKey === key) {
      if (sortDirection === 'asc') setSortDirection('desc');
      else {
        setSortKey(null);
        setSortDirection('asc');
      }
    } else {
      setSortKey(key);
      setSortDirection('asc');
    }
  };

  const handleSelectAll = (e) => {
    if (!onSelectionChange) return;
    if (e.target.checked) {
      onSelectionChange(paginatedData.map(item => item[keyField]));
    } else {
      onSelectionChange([]);
    }
  };

  const handleSelectRow = (key, e) => {
    e.stopPropagation();
    if (!onSelectionChange) return;
    if (selectedKeys.includes(key)) {
      onSelectionChange(selectedKeys.filter(k => k !== key));
    } else {
      onSelectionChange([...selectedKeys, key]);
    }
  };

  // 1. Error State
  if (error) {
    return (
      <div className="bg-white rounded-[20px] p-8 border border-slate-200/80 shadow-[0_4px_20px_rgba(15,23,42,0.04)] text-center my-4">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto mb-3">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-slate-900 mb-1">Failed to load data</h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto mb-4">{error}</p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-all cursor-pointer shadow-xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        )}
      </div>
    );
  }

  // 2. Loading Skeleton State
  if (loading) {
    return (
      <div className="bg-white rounded-[20px] border border-slate-200/80 shadow-[0_4px_20px_rgba(15,23,42,0.04)] p-6 space-y-4 my-4 animate-pulse">
        <div className="h-10 bg-slate-200/60 rounded-xl w-full max-w-sm" />
        <div className="space-y-2.5">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-12 bg-slate-200/40 rounded-xl w-full" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-3.5 ${className}`}>
      {/* Top Search & Filter Bar */}
      {searchPlaceholder && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              aria-label="Search displayed records"
              placeholder={searchPlaceholder}
              value={query}
              onChange={(e) => { setQuery(e.target.value); setCurrentPage(1); }}
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-slate-200/80 text-xs font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] shadow-2xs"
            />
          </div>
          <div className="text-[11px] font-bold text-slate-500 tabular-nums self-end sm:self-center">
            Showing {filteredData.length} record{filteredData.length === 1 ? '' : 's'}
          </div>
        </div>
      )}

      {/* Main Table Container */}
      <div className="bg-white border border-slate-200/80 rounded-[20px] shadow-[0_4px_20px_rgba(15,23,42,0.04)] overflow-hidden">
        {filteredData.length === 0 ? (
          /* Empty State */
          <div className="py-16 text-center px-4">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <Inbox className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-800">{emptyTitle}</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">{emptySubtext}</p>
            {emptyAction && <div className="mt-4">{emptyAction}</div>}
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    {selectable && (
                      <th className="py-3.5 px-4 w-10">
                        <input
                          type="checkbox"
                          checked={paginatedData.length > 0 && paginatedData.every(i => selectedKeys.includes(i[keyField]))}
                          onChange={handleSelectAll}
                          className="rounded border-slate-300 text-[var(--color-primary)] focus:ring-[var(--color-primary)]"
                        />
                      </th>
                    )}
                    {columns.map((col) => {
                      const isSorted = sortKey === col.key;
                      return (
                        <th
                          key={col.key}
                          scope="col"
                          className={`py-3.5 px-4 text-xs select-none ${col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'}`}
                          style={col.width ? { width: col.width } : {}}
                        >
                          <button
                            type="button"
                            disabled={col.sortable === false}
                            onClick={() => handleSort(col.key, col.sortable !== false)}
                            className={`inline-flex items-center gap-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] ${col.align === 'right' ? 'justify-end' : col.align === 'center' ? 'justify-center' : ''} ${col.sortable !== false ? 'cursor-pointer hover:text-slate-900' : 'cursor-default'}`}
                            aria-label={col.sortable === false ? String(col.header) : `Sort by ${col.header}`}
                            aria-sort={isSorted ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'}
                          >
                            <span>{col.header}</span>
                            {col.sortable !== false && (
                              <span className="text-slate-400">
                                {isSorted ? (
                                  sortDirection === 'asc' ? <ChevronUp className="w-3.5 h-3.5 text-[var(--color-primary)]" /> : <ChevronDown className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                                ) : (
                                  <ArrowUpDown className="w-3 h-3 opacity-40 hover:opacity-100" />
                                )}
                              </span>
                            )}
                          </button>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {paginatedData.map((row, idx) => {
                    const rowKey = row[keyField] || idx;
                    const isSelected = selectedKeys.includes(rowKey);
                    return (
                      <tr
                        key={rowKey}
                        onClick={() => onRowClick && onRowClick(row)}
                        onKeyDown={(event) => {
                          if (onRowClick && (event.key === 'Enter' || event.key === ' ')) {
                            event.preventDefault();
                            onRowClick(row);
                          }
                        }}
                        tabIndex={onRowClick ? 0 : undefined}
                        className={`transition-colors ${onRowClick ? 'cursor-pointer hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[var(--color-primary)]' : 'hover:bg-slate-50/60'} ${isSelected ? 'bg-sky-50/50' : ''}`}
                      >
                        {selectable && (
                          <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={(e) => handleSelectRow(rowKey, e)}
                              className="rounded border-slate-300 text-[var(--color-primary)] focus:ring-[var(--color-primary)]"
                            />
                          </td>
                        )}
                        {columns.map((col) => (
                          <td
                            key={col.key}
                            className={`py-3 px-4 ${col.align === 'right' ? 'text-right font-mono' : col.align === 'center' ? 'text-center' : ''}`}
                          >
                            {col.render ? col.render(row[col.key], row) : (
                              <span className="truncate block" title={typeof row[col.key] === 'string' ? row[col.key] : undefined}>
                                {row[col.key] !== undefined && row[col.key] !== null ? String(row[col.key]) : '—'}
                              </span>
                            )}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card View Mode (Adaptive) */}
            <div className="block md:hidden divide-y divide-slate-100">
              {paginatedData.map((row, idx) => {
                const rowKey = row[keyField] || idx;
                if (renderCard) {
                  return (
                    <div
                      key={rowKey}
                      onClick={() => onRowClick && onRowClick(row)}
                      className={`p-4 transition-colors ${onRowClick ? 'cursor-pointer active:bg-slate-50' : ''}`}
                    >
                      {renderCard(row)}
                    </div>
                  );
                }

                // Default Mobile Card Fallback
                return (
                  <div
                    key={rowKey}
                    onClick={() => onRowClick && onRowClick(row)}
                    className={`p-4 space-y-2 transition-colors ${onRowClick ? 'cursor-pointer active:bg-slate-50' : ''}`}
                  >
                    <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
                      <span className="text-xs font-bold text-slate-900 truncate">
                        {columns[0]?.render ? columns[0].render(row[columns[0].key], row) : String(row[columns[0]?.key] || 'Item')}
                      </span>
                      {columns[1] && (
                        <span className="text-[11px] font-semibold text-slate-500">
                          {columns[1].render ? columns[1].render(row[columns[1].key], row) : String(row[columns[1].key] || '')}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      {columns.slice(2).map((col) => (
                        <div key={col.key} className="space-y-0.5">
                          <span className="text-[10px] uppercase font-bold text-slate-400">{col.header}:</span>
                          <div className="font-semibold text-slate-700">
                            {col.render ? col.render(row[col.key], row) : String(row[col.key] || '—')}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* Pagination Bar */}
        {enablePagination && totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-slate-200/80 bg-slate-50/70 text-xs">
            <span className="text-slate-500 font-medium">
              Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong> ({totalItems} total)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                title="Previous page"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                title="Next page"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default DataTable;
