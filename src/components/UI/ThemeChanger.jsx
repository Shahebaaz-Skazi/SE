import React, { useState, useEffect } from 'react';
import { Palette, Check } from 'lucide-react';
import { generateThemeVariables, applyThemeToDocument, BRAND_THEME_VERSION, DEFAULT_CREAM, DEFAULT_COLOUR1 } from '../../lib/theme';
import { Card } from './Card';

export const THEME_PRESETS = [
  { id: 'sonali', name: 'Sonali Forest Green', color: DEFAULT_COLOUR1 },
];

export function ThemeChanger({ compact = false }) {
  const [currentColor, setCurrentColor] = useState(DEFAULT_COLOUR1);

  useEffect(() => {
    localStorage.setItem('theme-version', BRAND_THEME_VERSION);
    localStorage.setItem('theme-color', DEFAULT_COLOUR1);
    setCurrentColor(DEFAULT_COLOUR1);
    applyThemeToDocument(generateThemeVariables(DEFAULT_COLOUR1, DEFAULT_CREAM));
  }, []);

  const handleColorChange = () => {
    setCurrentColor(DEFAULT_COLOUR1);
    const vars = generateThemeVariables(DEFAULT_COLOUR1, DEFAULT_CREAM);
    applyThemeToDocument(vars);
    localStorage.setItem('theme-vars', JSON.stringify(vars));
    localStorage.setItem('theme-color', DEFAULT_COLOUR1);
    window.dispatchEvent(new CustomEvent('theme-changed', { detail: { color: DEFAULT_COLOUR1, vars } }));
  };

  if (compact) {
    return (
      <div className="flex items-center gap-1.5 p-1 bg-white/50 backdrop-blur-md rounded-full border border-white/80 shadow-xs">
        {THEME_PRESETS.map((p) => {
          const isSelected = p.color.toLowerCase() === currentColor.toLowerCase();
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => handleColorChange(p.color)}
              className={`w-6 h-6 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                isSelected ? 'ring-2 ring-offset-1 scale-110 shadow-xs' : 'opacity-70 hover:opacity-100 hover:scale-105'
              }`}
              style={{
                backgroundColor: p.color,
                ...(isSelected ? { ringColor: p.color } : {}),
              }}
              title={p.name}
            >
              {isSelected && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <Card className="flex flex-col gap-6" padding="md">
      <div>
        <h2 className="text-[18px] font-bold text-[var(--color-text-main)] flex items-center gap-2">
          <Palette className="w-5 h-5 text-[var(--color-primary)]" /> Visual Theme & Accent
        </h2>
        <p className="text-[13px] text-[var(--color-text-muted)] font-medium mt-1">
          Sonali Forest Green is applied consistently across dashboards, charts, and navigation controls.
        </p>
      </div>

      <div className="space-y-5">
        <div>
          <label className="block text-[13px] font-bold text-slate-700 mb-2">Brand Accent</label>
          <div className="flex flex-wrap gap-3">
            {THEME_PRESETS.map((p) => {
              const isSelected = p.color.toLowerCase() === currentColor.toLowerCase();
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleColorChange(p.color)}
                  className={`relative w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                    isSelected ? 'ring-2 ring-offset-2 scale-110 shadow-md' : 'hover:scale-105 opacity-80 hover:opacity-100'
                  }`}
                  style={{
                    backgroundColor: p.color,
                    ...(isSelected ? { ringColor: p.color } : {}),
                  }}
                  title={p.name}
                >
                  {isSelected && <div className="w-4 h-4 bg-white rounded-full shadow-xs flex items-center justify-center" />}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-[13px] font-bold text-slate-700 mb-2">Brand Palette</label>
          <div className="flex items-center gap-3 backdrop-blur-md bg-white/70 border border-white/80 p-2 rounded-[16px] w-fit shadow-xs">
            <input
              type="color"
              value={currentColor}
              disabled
              className="w-10 h-10 p-0 border-none rounded-[10px] bg-transparent appearance-none block cursor-not-allowed"
            />
            <span className="font-mono text-[14px] font-bold pr-2 uppercase text-slate-800">{currentColor}</span>
          </div>
        </div>
      </div>
    </Card>
  );
}

export default ThemeChanger;
