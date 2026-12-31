export type StylePresetId =
  | 'liquid-glass'
  | 'ios-18'
  | 'modern'
  | 'retro'
  | 'cyberpunk'
  | 'material-you'
  | 'nordic'
  | 'warm-paper'
  | 'oled-noir';

export type AccentColorId = 'preset' | 'blue' | 'purple' | 'pink' | 'green' | 'orange' | 'mono';

export interface LocalizedText {
  en: string;
  ru: string;
}

export interface StylePresetMeta {
  id: StylePresetId;
  name: string;
  tagline: LocalizedText;
  /** Preview swatch palette shown inside the Settings preset grid. */
  preview: {
    bg: string;
    surface: string;
    accent: string;
    border: string;
    radius: string;
  };
}

export const STYLE_PRESETS: readonly StylePresetMeta[] = [
  {
    id: 'liquid-glass',
    name: 'Liquid Glass',
    tagline: {
      en: 'macOS Tahoe 26 — glass & specular glow',
      ru: 'macOS Tahoe 26 — стекло и блики',
    },
    preview: {
      bg: 'linear-gradient(135deg, #dbeafe, #e9d5ff)',
      surface: 'rgba(255,255,255,0.72)',
      accent: '#007aff',
      border: 'rgba(255,255,255,0.85)',
      radius: '12px',
    },
  },
  {
    id: 'ios-18',
    name: 'iOS 18',
    tagline: {
      en: 'Control Center — soft pills',
      ru: 'Control Center — мягкие капсулы',
    },
    preview: {
      bg: 'linear-gradient(135deg, #bfdbfe, #c7d2fe)',
      surface: 'rgba(248,250,252,0.86)',
      accent: '#007aff',
      border: 'rgba(255,255,255,0.9)',
      radius: '16px',
    },
  },
  {
    id: 'modern',
    name: 'Modern',
    tagline: {
      en: 'Linear / Raycast — crisp minimalism',
      ru: 'Linear / Raycast — чистый минимализм',
    },
    preview: {
      bg: 'linear-gradient(135deg, #f1f5f9, #e2e8f0)',
      surface: '#ffffff',
      accent: '#4f46e5',
      border: '#cbd5e1',
      radius: '7px',
    },
  },
  {
    id: 'retro',
    name: 'Retro OS',
    tagline: {
      en: '90s classic — 3D bevels & sharp edges',
      ru: 'Классика 90-х — 3D-фаски и чёткость',
    },
    preview: {
      bg: '#008080',
      surface: '#d4d0c8',
      accent: '#000080',
      border: '#ffffff',
      radius: '2px',
    },
  },
  {
    id: 'cyberpunk',
    name: 'Neon Cyber',
    tagline: {
      en: 'Obsidian & neon accents',
      ru: 'Обсидиан и неоновые контуры',
    },
    preview: {
      bg: 'linear-gradient(135deg, #090818, #1a0b2e)',
      surface: 'rgba(18,16,38,0.92)',
      accent: '#00f0ff',
      border: 'rgba(0,240,255,0.55)',
      radius: '5px',
    },
  },
  {
    id: 'material-you',
    name: 'Material You',
    tagline: {
      en: 'Soft tonal pastel surfaces',
      ru: 'Мягкие тональные пастельные формы',
    },
    preview: {
      bg: 'linear-gradient(135deg, #f3e8ff, #ede9fe)',
      surface: '#f5f0ff',
      accent: '#6750a4',
      border: 'rgba(103,80,164,0.18)',
      radius: '16px',
    },
  },
  {
    id: 'nordic',
    name: 'Nordic Frost',
    tagline: {
      en: 'Cool Scandinavian minimalism',
      ru: 'Холодный скандинавский минимализм',
    },
    preview: {
      bg: 'linear-gradient(135deg, #d8dee9, #e5e9f0)',
      surface: 'rgba(236,239,244,0.92)',
      accent: '#5e81ac',
      border: 'rgba(76,86,106,0.2)',
      radius: '10px',
    },
  },
  {
    id: 'warm-paper',
    name: 'Warm Paper',
    tagline: {
      en: 'Warm paper & terracotta tones',
      ru: 'Тёплая бумага и терракота',
    },
    preview: {
      bg: 'linear-gradient(135deg, #f5efe4, #ebe2d3)',
      surface: '#fbf8f2',
      accent: '#c2592b',
      border: 'rgba(120,90,60,0.2)',
      radius: '10px',
    },
  },
  {
    id: 'oled-noir',
    name: 'OLED Noir',
    tagline: {
      en: 'Pure monochrome & high contrast',
      ru: 'Чистый монохром и высокий контраст',
    },
    preview: {
      bg: '#000000',
      surface: '#0e0e10',
      accent: '#ffffff',
      border: 'rgba(255,255,255,0.28)',
      radius: '8px',
    },
  },
];

export const ACCENT_COLORS: readonly { id: AccentColorId; label: LocalizedText; swatch: string }[] =
  [
    {
      id: 'preset',
      label: { en: 'From preset', ru: 'Из пресета' },
      swatch: 'conic-gradient(#007aff, #af52de, #ff375f, #ff9500, #34c759, #007aff)',
    },
    { id: 'blue', label: { en: 'Blue', ru: 'Синий' }, swatch: '#007aff' },
    { id: 'purple', label: { en: 'Purple', ru: 'Фиолетовый' }, swatch: '#af52de' },
    { id: 'pink', label: { en: 'Pink', ru: 'Розовый' }, swatch: '#ff2d55' },
    { id: 'green', label: { en: 'Green', ru: 'Зелёный' }, swatch: '#30d158' },
    { id: 'orange', label: { en: 'Orange', ru: 'Оранжевый' }, swatch: '#ff9500' },
    { id: 'mono', label: { en: 'Monochrome', ru: 'Монохром' }, swatch: '#52525b' },
  ];
