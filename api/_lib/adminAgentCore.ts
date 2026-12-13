import { GoogleGenAI, Type, type Content, type FunctionDeclaration, type Part } from '@google/genai';
import { formatFriendlyGeminiError, generateContentWithFailover } from './geminiResilient.js';

export interface AgentAttachmentInput {
  name: string;
  mimeType: string;
  publicUrl?: string;
  dataUrl?: string;
  textContent?: string;
}

export interface AgentChatMessageInput {
  role: 'user' | 'assistant';
  text: string;
  attachments?: Array<{ name: string; mimeType: string; publicUrl?: string }>;
}

export interface AgentActionLog {
  tool: string;
  status: 'ok' | 'error';
  summary: string;
}

export interface AgentRunRequest {
  messages: AgentChatMessageInput[];
  attachments?: AgentAttachmentInput[];
  lang?: 'ar' | 'en';
}

export interface AgentRunResult {
  ok: boolean;
  reply?: string;
  actions?: AgentActionLog[];
  mutatedCms?: boolean;
  model?: string;
  error?: string;
  statusCode?: number;
}

export interface AgentCapabilitiesStatus {
  model: string;
  geminiConfigured: boolean;
  supabaseConfigured: boolean;
  githubConfigured: boolean;
  githubRepo: string;
  githubBranch: string;
  vercelConfigured: boolean;
}

const MODEL_NAME = 'gemini-4-hydrogen';

const SERVER_SUPABASE_URL =
  process.env.VITE_SUPABASE_URL?.trim().replace(/\/+$/, '') ||
  'https://ouaiybgwlpnjgrkbqote.supabase.co';
const SERVER_SUPABASE_ANON_KEY =
  process.env.VITE_SUPABASE_ANON_KEY?.trim() ||
  'sb_publishable_Kir34B8PGLFscnLLM5pLNQ_Ojo-0wtm';

const DEFAULT_GITHUB_REPO = 'ka9q1/tiqnia';
const DEFAULT_GITHUB_BRANCH = 'main';

const HEX_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function safeHex(val: unknown, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  const t = val.trim();
  if (!HEX_RE.test(t)) return fallback;
  if (t.length === 4) {
    return `#${t[1]}${t[1]}${t[2]}${t[2]}${t[3]}${t[3]}`.toUpperCase();
  }
  return t.toUpperCase();
}

function safeUrl(val: unknown): string {
  if (typeof val !== 'string') return '';
  const t = val.trim();
  if (!t) return '';
  if (t.startsWith('/')) return t;
  try {
    const parsed = new URL(t);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return t;
  } catch {
    return '';
  }
  return '';
}

export function getAgentCapabilitiesStatus(): AgentCapabilitiesStatus {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const ghToken = process.env.GITHUB_TOKEN?.trim();
  const vercelToken = process.env.VERCEL_TOKEN?.trim();
  const vercelHook = process.env.VERCEL_DEPLOY_HOOK_URL?.trim();
  return {
    model: MODEL_NAME,
    geminiConfigured: Boolean(geminiKey && geminiKey !== 'MY_GEMINI_API_KEY'),
    supabaseConfigured: Boolean(SERVER_SUPABASE_URL && SERVER_SUPABASE_ANON_KEY),
    githubConfigured: Boolean(ghToken),
    githubRepo: process.env.GITHUB_REPO?.trim() || DEFAULT_GITHUB_REPO,
    githubBranch: process.env.GITHUB_BRANCH?.trim() || DEFAULT_GITHUB_BRANCH,
    vercelConfigured: Boolean(vercelToken || vercelHook),
  };
}

export async function verifySupabaseBearerToken(
  authHeader: string | undefined
): Promise<{ ok: boolean; token?: string; email?: string; userId?: string }> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { ok: false };
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (token.length < 20) return { ok: false };
  try {
    const res = await fetch(`${SERVER_SUPABASE_URL}/auth/v1/user`, {
      method: 'GET',
      headers: {
        apikey: SERVER_SUPABASE_ANON_KEY,
        Authorization: `Bearer ${token}`,
      },
    });
    if (!res.ok) return { ok: false };
    const user = (await res.json()) as { id?: string; email?: string };
    if (!user?.id) return { ok: false };
    return { ok: true, token, email: user.email || '', userId: user.id };
  } catch {
    return { ok: false };
  }
}

async function sbRequest(
  path: string,
  jwt: string,
  options: { method?: string; body?: unknown; prefer?: string } = {}
): Promise<{ ok: boolean; status: number; data: unknown; error?: string }> {
  const headers: Record<string, string> = {
    apikey: SERVER_SUPABASE_ANON_KEY,
    Authorization: `Bearer ${jwt}`,
    'Content-Type': 'application/json',
  };
  if (options.prefer) {
    headers.Prefer = options.prefer;
  }
  try {
    const res = await fetch(`${SERVER_SUPABASE_URL}/rest/v1/${path}`, {
      method: options.method || 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
    const text = await res.text();
    let parsed: unknown = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = text;
    }
    if (!res.ok) {
      const msg =
        parsed && typeof parsed === 'object' && 'message' in parsed
          ? String((parsed as { message: unknown }).message)
          : `HTTP ${res.status}`;
      return { ok: false, status: res.status, data: parsed, error: msg };
    }
    return { ok: true, status: res.status, data: parsed };
  } catch (err) {
    return {
      ok: false,
      status: 500,
      data: null,
      error: err instanceof Error ? err.message : 'Supabase network error',
    };
  }
}

function isSafeRepoPath(rawPath: string, forWrite: boolean): boolean {
  const clean = rawPath.trim().replace(/^\/+/, '');
  if (!clean || clean.includes('..') || clean.includes('\\') || clean.includes('\0')) return false;
  if (/^\.env/i.test(clean) || /\/\.env/i.test(clean) || clean.startsWith('.git')) return false;
  if (!forWrite) {
    return /^[a-zA-Z0-9._/\-]+$/.test(clean);
  }
  // Allow safe frontend, styles, content, static public files, and vercel.json edits while protecting auth/server core
  const blockedWritePrefixes = [
    'server.ts',
    'api/',
    'supabase/',
    'src/pages/admin/AdminLoginPage.tsx',
    'src/lib/supabaseClient.ts',
    'package-lock.json',
    'bun.lock',
  ];
  if (blockedWritePrefixes.some((p) => clean === p || clean.startsWith(p))) {
    return false;
  }
  const allowedWritePrefixes = [
    'src/pages/',
    'src/components/',
    'src/context/',
    'src/lib/',
    'src/hooks/',
    'src/types/',
    'src/data/',
    'src/App.tsx',
    'src/index.css',
    'index.html',
    'public/',
  ];
  return (
    /^[a-zA-Z0-9._/\-]+$/.test(clean) &&
    allowedWritePrefixes.some((p) => clean === p || clean.startsWith(p))
  );
}

const DEFAULT_COLORS = {
  primary: '#1D72E8',
  secondary: '#081B33',
  accent: '#56B4FF',
  background: '#F4F7FB',
  surface: '#FFFFFF',
  textPrimary: '#0A1628',
  textSecondary: '#3B4D63',
  border: '#DFE7F1',
  buttonBg: '#1D72E8',
  buttonText: '#FFFFFF',
  headerBg: '#FFFFFF',
  headerText: '#0A1628',
  footerBg: '#040E1A',
  footerText: '#F8FAFC',
};

const DEFAULT_GRADIENTS = {
  background: {
    enabled: false,
    type: 'linear',
    angle: 135,
    stops: [
      { id: 'bg-1', color: '#F4F7FB', position: 0 },
      { id: 'bg-2', color: '#E8F1FC', position: 100 },
    ],
  },
  hero: {
    enabled: false,
    type: 'linear',
    angle: 135,
    stops: [
      { id: 'hero-1', color: '#040E1A', position: 0 },
      { id: 'hero-2', color: '#0D2544', position: 55 },
      { id: 'hero-3', color: '#1D72E8', position: 100 },
    ],
  },
  button: {
    enabled: false,
    type: 'linear',
    angle: 135,
    stops: [
      { id: 'btn-1', color: '#1D72E8', position: 0 },
      { id: 'btn-2', color: '#0EA5E9', position: 100 },
    ],
  },
  text: {
    enabled: false,
    type: 'linear',
    angle: 90,
    stops: [
      { id: 'txt-1', color: '#1D72E8', position: 0 },
      { id: 'txt-2', color: '#38BDF8', position: 100 },
    ],
  },
};

function sanitizeGradientConfig(raw: unknown, fallback: typeof DEFAULT_GRADIENTS.hero) {
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;
  const rawStops = Array.isArray(obj.stops) ? obj.stops : [];
  const stops = rawStops.slice(0, 6).map((s, idx) => {
    const st = s && typeof s === 'object' ? (s as Record<string, unknown>) : {};
    return {
      id: typeof st.id === 'string' && st.id.trim() ? st.id.trim().slice(0, 20) : `st-${idx + 1}`,
      color: safeHex(st.color, fallback.stops[idx % fallback.stops.length]?.color || '#1D72E8'),
      position: Math.max(0, Math.min(100, Math.round(Number(st.position) || idx * 50))),
    };
  });
  return {
    enabled: Boolean(obj.enabled),
    type: obj.type === 'radial' ? 'radial' : 'linear',
    angle: Math.max(0, Math.min(360, Math.round(Number(obj.angle) || fallback.angle))),
    stops: stops.length >= 2 ? stops : fallback.stops,
  };
}

const AGENT_TOOLS: FunctionDeclaration[] = [
  {
    name: 'get_site_state',
    description:
      'Reads the current live website configuration from Supabase: site_settings, page_contents, theme_settings, page_themes, services, projects, faqs, seo_meta, and recent inquiries.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        section: {
          type: Type.STRING,
          enum: ['all', 'settings', 'content', 'theme', 'services', 'projects', 'faqs', 'seo', 'inquiries'],
          description: 'Which slice of live Supabase state to inspect.',
        },
      },
      required: ['section'],
    },
  },
  {
    name: 'update_theme_design',
    description:
      'Immediately changes the live website visual theme (colors & gradients) globally or for a specific page route in Supabase, or restores original default colors.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        scope: {
          type: Type.STRING,
          enum: ['global', 'page'],
          description: 'Apply to entire website ("global") or a single route ("page").',
        },
        routePath: {
          type: Type.STRING,
          description: 'Required when scope is "page": "/", "/services", "/projects", or "/contact".',
        },
        resetToDefault: {
          type: Type.BOOLEAN,
          description: 'Set true to restore the original default website theme.',
        },
        colors: {
          type: Type.OBJECT,
          description: 'HEX colors to apply (partial or full). Ensure WCAG >= 4.5:1 text contrast.',
          properties: {
            primary: { type: Type.STRING },
            secondary: { type: Type.STRING },
            accent: { type: Type.STRING },
            background: { type: Type.STRING },
            surface: { type: Type.STRING },
            textPrimary: { type: Type.STRING },
            textSecondary: { type: Type.STRING },
            border: { type: Type.STRING },
            buttonBg: { type: Type.STRING },
            buttonText: { type: Type.STRING },
            headerBg: { type: Type.STRING },
            headerText: { type: Type.STRING },
            footerBg: { type: Type.STRING },
            footerText: { type: Type.STRING },
          },
        },
        gradients: {
          type: Type.OBJECT,
          description: 'Optional Linear/Radial gradient configs for background, hero, button, or text.',
          properties: {
            background: {
              type: Type.OBJECT,
              properties: {
                enabled: { type: Type.BOOLEAN },
                type: { type: Type.STRING, enum: ['linear', 'radial'] },
                angle: { type: Type.NUMBER },
                stops: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      color: { type: Type.STRING },
                      position: { type: Type.NUMBER },
                    },
                    required: ['color', 'position'],
                  },
                },
              },
            },
            hero: {
              type: Type.OBJECT,
              properties: {
                enabled: { type: Type.BOOLEAN },
                type: { type: Type.STRING, enum: ['linear', 'radial'] },
                angle: { type: Type.NUMBER },
                stops: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      color: { type: Type.STRING },
                      position: { type: Type.NUMBER },
                    },
                    required: ['color', 'position'],
                  },
                },
              },
            },
            button: {
              type: Type.OBJECT,
              properties: {
                enabled: { type: Type.BOOLEAN },
                type: { type: Type.STRING, enum: ['linear', 'radial'] },
                angle: { type: Type.NUMBER },
                stops: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      color: { type: Type.STRING },
                      position: { type: Type.NUMBER },
                    },
                    required: ['color', 'position'],
                  },
                },
              },
            },
            text: {
              type: Type.OBJECT,
              properties: {
                enabled: { type: Type.BOOLEAN },
                type: { type: Type.STRING, enum: ['linear', 'radial'] },
                angle: { type: Type.NUMBER },
                stops: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      color: { type: Type.STRING },
                      position: { type: Type.NUMBER },
                    },
                    required: ['color', 'position'],
                  },
                },
              },
            },
          },
        },
        saveAsPresetNameAr: {
          type: Type.STRING,
          description: 'Optional Arabic preset name to also archive this palette in theme_presets.',
        },
      },
      required: ['scope'],
    },
  },
  {
    name: 'update_site_settings',
    description:
      'Updates general identity, contact details, logo/favicon URLs, social links, themeMode, or homepage section visibility in Supabase site_settings.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        companyNameAr: { type: Type.STRING },
        companyNameEn: { type: Type.STRING },
        taglineAr: { type: Type.STRING },
        taglineEn: { type: Type.STRING },
        email: { type: Type.STRING },
        phone: { type: Type.STRING },
        locationAr: { type: Type.STRING },
        locationEn: { type: Type.STRING },
        logoUrl: { type: Type.STRING },
        faviconUrl: { type: Type.STRING },
        facebookUrl: { type: Type.STRING },
        themeMode: { type: Type.STRING, enum: ['always-light', 'always-dark', 'system'] },
        showThemeToggle: { type: Type.BOOLEAN },
        sectionVisibility: {
          type: Type.OBJECT,
          properties: {
            hero: { type: Type.BOOLEAN },
            about: { type: Type.BOOLEAN },
            services: { type: Type.BOOLEAN },
            whyUs: { type: Type.BOOLEAN },
            approach: { type: Type.BOOLEAN },
            projects: { type: Type.BOOLEAN },
            systems: { type: Type.BOOLEAN },
            faq: { type: Type.BOOLEAN },
            startProject: { type: Type.BOOLEAN },
          },
        },
      },
    },
  },
  {
    name: 'update_page_content',
    description:
      'Updates homepage & section texts, CTAs, and section images (heroBackdropUrl, introImageUrl, approachBackdropUrl, techShowcaseImageUrl, ctaBackdropUrl) in Supabase page_contents.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        heroEyebrowAr: { type: Type.STRING },
        heroEyebrowEn: { type: Type.STRING },
        heroTitleAr: { type: Type.STRING },
        heroTitleEn: { type: Type.STRING },
        heroSubtitleAr: { type: Type.STRING },
        heroSubtitleEn: { type: Type.STRING },
        heroPrimaryCtaAr: { type: Type.STRING },
        heroPrimaryCtaEn: { type: Type.STRING },
        heroSecondaryCtaAr: { type: Type.STRING },
        heroSecondaryCtaEn: { type: Type.STRING },
        heroBackdropUrl: { type: Type.STRING },
        introTitleAr: { type: Type.STRING },
        introTitleEn: { type: Type.STRING },
        introBodyAr: { type: Type.STRING },
        introBodyEn: { type: Type.STRING },
        introImageUrl: { type: Type.STRING },
        aboutVisionAr: { type: Type.STRING },
        aboutVisionEn: { type: Type.STRING },
        aboutMissionAr: { type: Type.STRING },
        aboutMissionEn: { type: Type.STRING },
        approachBackdropUrl: { type: Type.STRING },
        techShowcaseImageUrl: { type: Type.STRING },
        ctaTitleAr: { type: Type.STRING },
        ctaTitleEn: { type: Type.STRING },
        ctaSubtitleAr: { type: Type.STRING },
        ctaSubtitleEn: { type: Type.STRING },
        ctaButtonAr: { type: Type.STRING },
        ctaButtonEn: { type: Type.STRING },
        ctaBackdropUrl: { type: Type.STRING },
      },
    },
  },
  {
    name: 'manage_service',
    description: 'Creates, updates, or deletes a service item in Supabase services table.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: { type: Type.STRING, enum: ['upsert', 'delete'] },
        slug: { type: Type.STRING, description: 'Unique service slug (e.g. web-design-development).' },
        category: { type: Type.STRING, enum: ['software', 'infrastructure', 'intelligence'] },
        titleAr: { type: Type.STRING },
        titleEn: { type: Type.STRING },
        shortDescAr: { type: Type.STRING },
        shortDescEn: { type: Type.STRING },
        problemAr: { type: Type.STRING },
        problemEn: { type: Type.STRING },
        solutionAr: { type: Type.STRING },
        solutionEn: { type: Type.STRING },
        imageUrl: { type: Type.STRING },
        sortOrder: { type: Type.NUMBER },
        isPublished: { type: Type.BOOLEAN },
      },
      required: ['action', 'slug'],
    },
  },
  {
    name: 'manage_project',
    description: 'Creates, updates, or deletes a portfolio project in Supabase projects table.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: { type: Type.STRING, enum: ['upsert', 'delete'] },
        slug: { type: Type.STRING, description: 'Unique project slug.' },
        titleAr: { type: Type.STRING },
        titleEn: { type: Type.STRING },
        summaryAr: { type: Type.STRING },
        summaryEn: { type: Type.STRING },
        challengeAr: { type: Type.STRING },
        challengeEn: { type: Type.STRING },
        solutionAr: { type: Type.STRING },
        solutionEn: { type: Type.STRING },
        categoryAr: { type: Type.STRING },
        categoryEn: { type: Type.STRING },
        categorySlug: { type: Type.STRING },
        clientName: { type: Type.STRING },
        completionYear: { type: Type.STRING },
        imageUrl: { type: Type.STRING },
        isFeatured: { type: Type.BOOLEAN },
        isPublished: { type: Type.BOOLEAN },
      },
      required: ['action', 'slug'],
    },
  },
  {
    name: 'manage_faq',
    description: 'Creates, updates, or deletes an FAQ item in Supabase faqs table.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: { type: Type.STRING, enum: ['upsert', 'delete'] },
        id: { type: Type.STRING, description: 'UUID of existing FAQ when updating or deleting.' },
        questionAr: { type: Type.STRING },
        questionEn: { type: Type.STRING },
        answerAr: { type: Type.STRING },
        answerEn: { type: Type.STRING },
        sortOrder: { type: Type.NUMBER },
        isPublished: { type: Type.BOOLEAN },
      },
      required: ['action'],
    },
  },
  {
    name: 'update_seo',
    description: 'Updates SEO title, meta description, and OpenGraph image for a route in Supabase seo_meta.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        routePath: { type: Type.STRING, description: 'Route such as "/", "/services", "/projects", or "/contact".' },
        titleAr: { type: Type.STRING },
        titleEn: { type: Type.STRING },
        descriptionAr: { type: Type.STRING },
        descriptionEn: { type: Type.STRING },
        ogImageUrl: { type: Type.STRING },
      },
      required: ['routePath'],
    },
  },
  {
    name: 'github_repo_tree',
    description:
      'Returns the complete recursive list of files in the linked GitHub repository in ONE single call so you never waste turns listing directories.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        prefix: {
          type: Type.STRING,
          description: 'Optional folder prefix filter such as "src/" or "api/". Leave empty for full source tree.',
        },
      },
    },
  },
  {
    name: 'github_list_files',
    description: 'Lists files and directories inside a specific directory in the linked GitHub repository.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        path: {
          type: Type.STRING,
          description: 'Directory path relative to repository root (e.g. "src/pages", "src/components", or "" for root).',
        },
      },
    },
  },
  {
    name: 'github_read_file',
    description:
      'Reads line-numbered text content of a source file in the linked GitHub repository. Supports optional startLine & endLine for large files.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        path: {
          type: Type.STRING,
          description: 'File path relative to repository root (e.g. "src/pages/admin/AdminDashboardPage.tsx").',
        },
        startLine: {
          type: Type.NUMBER,
          description: 'Optional 1-indexed start line.',
        },
        endLine: {
          type: Type.NUMBER,
          description: 'Optional 1-indexed end line.',
        },
      },
      required: ['path'],
    },
  },
  {
    name: 'github_patch_file',
    description:
      'PREFERRED for editing existing files cleanly without rewriting the whole file! Applies one or more exact search-and-replace patches to a file on GitHub and triggers automatic Vercel deployment.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        path: { type: Type.STRING, description: 'Relative file path to modify (e.g. "src/pages/admin/AdminDashboardPage.tsx").' },
        edits: {
          type: Type.ARRAY,
          description: 'List of exact target/replacement chunks.',
          items: {
            type: Type.OBJECT,
            properties: {
              target: { type: Type.STRING, description: 'Exact existing substring from the file (must appear once cleanly).' },
              replacement: { type: Type.STRING, description: 'Exact replacement code.' },
            },
            required: ['target', 'replacement'],
          },
        },
        commitMessage: { type: Type.STRING, description: 'Clear Git commit message describing the change.' },
      },
      required: ['path', 'edits', 'commitMessage'],
    },
  },
  {
    name: 'github_commit_file',
    description:
      'Creates a new file or replaces an entire file in the linked GitHub repository (which also triggers automatic Vercel deployment). For editing existing large files, prefer github_patch_file.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        path: { type: Type.STRING, description: 'Relative file path to create or overwrite.' },
        content: { type: Type.STRING, description: 'Complete updated UTF-8 file content.' },
        commitMessage: { type: Type.STRING, description: 'Clear Git commit message describing the change.' },
      },
      required: ['path', 'content', 'commitMessage'],
    },
  },
  {
    name: 'vercel_deployments',
    description:
      'Checks live Vercel deployment status/URLs or triggers a fresh production redeploy on Vercel.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: {
          type: Type.STRING,
          enum: ['status', 'redeploy'],
          description: '"status" lists latest deployments; "redeploy" triggers a new Vercel build.',
        },
      },
      required: ['action'],
    },
  },
];

async function executeAgentTool(
  name: string,
  args: Record<string, unknown>,
  ctx: { jwt: string; adminEmail: string }
): Promise<{ result: Record<string, unknown>; log: AgentActionLog; mutatedCms: boolean }> {
  const nowIso = new Date().toISOString();

  if (name === 'get_site_state') {
    const section = String(args.section || 'all');
    const out: Record<string, unknown> = {};
    if (section === 'all' || section === 'settings') {
      const r = await sbRequest('site_settings?id=eq.default&select=*', ctx.jwt);
      out.site_settings = Array.isArray(r.data) ? r.data[0] || null : r.data;
    }
    if (section === 'all' || section === 'content') {
      const r = await sbRequest('page_contents?id=eq.main&select=*', ctx.jwt);
      out.page_contents = Array.isArray(r.data) ? r.data[0] || null : r.data;
    }
    if (section === 'all' || section === 'theme') {
      const [t, pt] = await Promise.all([
        sbRequest('theme_settings?id=eq.default&select=*', ctx.jwt),
        sbRequest('page_themes?select=route_path,label_ar,is_enabled,colors,gradients', ctx.jwt),
      ]);
      out.theme_settings = Array.isArray(t.data) ? t.data[0] || null : t.data;
      out.page_themes = pt.data;
    }
    if (section === 'all' || section === 'services') {
      const r = await sbRequest('services?select=id,slug,category,title_ar,title_en,short_desc_ar,image_url,sort_order,is_published&order=sort_order.asc', ctx.jwt);
      out.services = r.data;
    }
    if (section === 'all' || section === 'projects') {
      const r = await sbRequest('projects?select=id,slug,title_ar,title_en,category_ar,image_url,is_featured,is_published&order=updated_at.desc', ctx.jwt);
      out.projects = r.data;
    }
    if (section === 'all' || section === 'faqs') {
      const r = await sbRequest('faqs?select=id,question_ar,question_en,sort_order,is_published&order=sort_order.asc', ctx.jwt);
      out.faqs = r.data;
    }
    if (section === 'all' || section === 'seo') {
      const r = await sbRequest('seo_meta?select=route_path,title_ar,title_en,description_ar,og_image_url', ctx.jwt);
      out.seo_meta = r.data;
    }
    if (section === 'inquiries') {
      const r = await sbRequest('inquiries?select=id,name,email,phone,service_slug,status,created_at&order=created_at.desc&limit=10', ctx.jwt);
      out.inquiries = r.data;
    }
    return {
      result: { ok: true, data: out },
      log: { tool: name, status: 'ok', summary: `قراءة حالة قاعدة البيانات (${section})` },
      mutatedCms: false,
    };
  }

  if (name === 'update_theme_design') {
    const scope = args.scope === 'page' ? 'page' : 'global';
    const resetToDefault = Boolean(args.resetToDefault);

    if (scope === 'global' && resetToDefault) {
      const r = await sbRequest('theme_settings', ctx.jwt, {
        method: 'POST',
        prefer: 'resolution=merge-duplicates',
        body: {
          id: 'default',
          is_customized: false,
          colors: DEFAULT_COLORS,
          gradients: DEFAULT_GRADIENTS,
          active_preset_id: null,
          updated_at: nowIso,
        },
      });
      if (!r.ok) {
        return {
          result: { ok: false, error: r.error },
          log: { tool: name, status: 'error', summary: `تعذر استعادة الألوان الأصلية: ${r.error}` },
          mutatedCms: false,
        };
      }
      return {
        result: { ok: true, restored: true },
        log: { tool: name, status: 'ok', summary: 'تمت استعادة الألوان والتدرجات الأصلية للموقع بالكامل' },
        mutatedCms: true,
      };
    }

    const currentRes = await sbRequest('theme_settings?id=eq.default&select=colors,gradients', ctx.jwt);
    const currentRow = Array.isArray(currentRes.data) && currentRes.data[0] ? (currentRes.data[0] as Record<string, unknown>) : {};
    const existingColors =
      currentRow.colors && typeof currentRow.colors === 'object'
        ? (currentRow.colors as Record<string, unknown>)
        : {};
    const incomingColors =
      args.colors && typeof args.colors === 'object' ? (args.colors as Record<string, unknown>) : {};

    const mergedColors = {
      primary: safeHex(incomingColors.primary, safeHex(existingColors.primary, DEFAULT_COLORS.primary)),
      secondary: safeHex(incomingColors.secondary, safeHex(existingColors.secondary, DEFAULT_COLORS.secondary)),
      accent: safeHex(incomingColors.accent, safeHex(existingColors.accent, DEFAULT_COLORS.accent)),
      background: safeHex(incomingColors.background, safeHex(existingColors.background, DEFAULT_COLORS.background)),
      surface: safeHex(incomingColors.surface, safeHex(existingColors.surface, DEFAULT_COLORS.surface)),
      textPrimary: safeHex(incomingColors.textPrimary, safeHex(existingColors.textPrimary, DEFAULT_COLORS.textPrimary)),
      textSecondary: safeHex(incomingColors.textSecondary, safeHex(existingColors.textSecondary, DEFAULT_COLORS.textSecondary)),
      border: safeHex(incomingColors.border, safeHex(existingColors.border, DEFAULT_COLORS.border)),
      buttonBg: safeHex(incomingColors.buttonBg, safeHex(incomingColors.primary, safeHex(existingColors.buttonBg, DEFAULT_COLORS.buttonBg))),
      buttonText: safeHex(incomingColors.buttonText, safeHex(existingColors.buttonText, DEFAULT_COLORS.buttonText)),
      headerBg: safeHex(incomingColors.headerBg, safeHex(existingColors.headerBg, DEFAULT_COLORS.headerBg)),
      headerText: safeHex(incomingColors.headerText, safeHex(existingColors.headerText, DEFAULT_COLORS.headerText)),
      footerBg: safeHex(incomingColors.footerBg, safeHex(existingColors.footerBg, DEFAULT_COLORS.footerBg)),
      footerText: safeHex(incomingColors.footerText, safeHex(existingColors.footerText, DEFAULT_COLORS.footerText)),
    };

    const existingGrads =
      currentRow.gradients && typeof currentRow.gradients === 'object'
        ? (currentRow.gradients as Record<string, unknown>)
        : {};
    const incomingGrads =
      args.gradients && typeof args.gradients === 'object' ? (args.gradients as Record<string, unknown>) : {};

    const mergedGradients = {
      background: sanitizeGradientConfig(
        incomingGrads.background ?? existingGrads.background,
        DEFAULT_GRADIENTS.background
      ),
      hero: sanitizeGradientConfig(incomingGrads.hero ?? existingGrads.hero, DEFAULT_GRADIENTS.hero),
      button: sanitizeGradientConfig(incomingGrads.button ?? existingGrads.button, DEFAULT_GRADIENTS.button),
      text: sanitizeGradientConfig(incomingGrads.text ?? existingGrads.text, DEFAULT_GRADIENTS.text),
    };

    if (scope === 'page') {
      const routePath = typeof args.routePath === 'string' && args.routePath.startsWith('/') ? args.routePath : '/';
      const r = await sbRequest('page_themes?on_conflict=route_path', ctx.jwt, {
        method: 'POST',
        prefer: 'resolution=merge-duplicates',
        body: {
          route_path: routePath,
          is_enabled: !resetToDefault,
          colors: mergedColors,
          gradients: mergedGradients,
          updated_at: nowIso,
        },
      });
      if (!r.ok) {
        return {
          result: { ok: false, error: r.error },
          log: { tool: name, status: 'error', summary: `فشل تحديث مظهر الصفحة ${routePath}: ${r.error}` },
          mutatedCms: false,
        };
      }
      return {
        result: { ok: true, scope: 'page', routePath, colors: mergedColors },
        log: { tool: name, status: 'ok', summary: `تم تطبيق التصميم المخصص على صفحة ${routePath}` },
        mutatedCms: true,
      };
    }

    const r = await sbRequest('theme_settings', ctx.jwt, {
      method: 'POST',
      prefer: 'resolution=merge-duplicates',
      body: {
        id: 'default',
        is_customized: true,
        colors: mergedColors,
        gradients: mergedGradients,
        updated_at: nowIso,
      },
    });
    if (!r.ok) {
      return {
        result: { ok: false, error: r.error },
        log: { tool: name, status: 'error', summary: `فشل تحديث مظهر الموقع: ${r.error}` },
        mutatedCms: false,
      };
    }

    if (typeof args.saveAsPresetNameAr === 'string' && args.saveAsPresetNameAr.trim()) {
      await sbRequest('theme_presets', ctx.jwt, {
        method: 'POST',
        body: {
          name_ar: args.saveAsPresetNameAr.trim().slice(0, 80),
          name_en: args.saveAsPresetNameAr.trim().slice(0, 80),
          description_ar: 'تم إنشاؤه وحفظه بواسطة الوكيل الذكي',
          description_en: 'Created & saved by Admin AI Agent',
          colors: mergedColors,
          gradients: mergedGradients,
          is_system: false,
        },
      });
    }

    return {
      result: { ok: true, scope: 'global', colors: mergedColors, gradients: mergedGradients },
      log: { tool: name, status: 'ok', summary: 'تم تحديث ألوان وتدرجات الموقع العام ونشرها لحظياً' },
      mutatedCms: true,
    };
  }

  if (name === 'update_site_settings') {
    const existingRes = await sbRequest('site_settings?id=eq.default&select=*', ctx.jwt);
    const existing =
      Array.isArray(existingRes.data) && existingRes.data[0]
        ? (existingRes.data[0] as Record<string, unknown>)
        : {};

    const patch: Record<string, unknown> = { id: 'default', updated_at: nowIso };
    if (typeof args.companyNameAr === 'string') patch.company_name_ar = args.companyNameAr.trim();
    if (typeof args.companyNameEn === 'string') patch.company_name_en = args.companyNameEn.trim();
    if (typeof args.taglineAr === 'string') patch.tagline_ar = args.taglineAr.trim();
    if (typeof args.taglineEn === 'string') patch.tagline_en = args.taglineEn.trim();
    if (typeof args.email === 'string') patch.email = args.email.trim();
    if (typeof args.phone === 'string') patch.phone = args.phone.trim();
    if (typeof args.locationAr === 'string') patch.location_ar = args.locationAr.trim();
    if (typeof args.locationEn === 'string') patch.location_en = args.locationEn.trim();
    if (typeof args.logoUrl === 'string' && safeUrl(args.logoUrl)) patch.logo_url = safeUrl(args.logoUrl);
    if (typeof args.faviconUrl === 'string' && safeUrl(args.faviconUrl)) patch.favicon_url = safeUrl(args.faviconUrl);
    if (typeof args.facebookUrl === 'string') patch.facebook_url = safeUrl(args.facebookUrl);
    if (args.themeMode === 'always-light' || args.themeMode === 'always-dark' || args.themeMode === 'system') {
      patch.theme_mode = args.themeMode;
    }
    if (typeof args.showThemeToggle === 'boolean') patch.show_theme_toggle = args.showThemeToggle;
    if (args.sectionVisibility && typeof args.sectionVisibility === 'object') {
      const prevVis =
        existing.section_visibility && typeof existing.section_visibility === 'object'
          ? (existing.section_visibility as Record<string, unknown>)
          : {};
      patch.section_visibility = { ...prevVis, ...(args.sectionVisibility as Record<string, unknown>) };
    }

    const r = await sbRequest('site_settings?id=eq.default', ctx.jwt, {
      method: 'PATCH',
      body: patch,
    });
    if (!r.ok) {
      return {
        result: { ok: false, error: r.error },
        log: { tool: name, status: 'error', summary: `فشل تحديث إعدادات الموقع: ${r.error}` },
        mutatedCms: false,
      };
    }
    return {
      result: { ok: true, updatedFields: Object.keys(patch) },
      log: { tool: name, status: 'ok', summary: 'تم تحديث الإعدادات العامة والهوية بنجاح' },
      mutatedCms: true,
    };
  }

  if (name === 'update_page_content') {
    const existingRes = await sbRequest('page_contents?id=eq.main&select=payload', ctx.jwt);
    const existingPayload =
      Array.isArray(existingRes.data) && existingRes.data[0] && typeof (existingRes.data[0] as { payload?: unknown }).payload === 'object'
        ? ((existingRes.data[0] as { payload: Record<string, unknown> }).payload || {})
        : {};

    const cleanPatch: Record<string, unknown> = {};
    const imageKeys = new Set([
      'heroBackdropUrl',
      'introImageUrl',
      'approachBackdropUrl',
      'techShowcaseImageUrl',
      'ctaBackdropUrl',
    ]);
    for (const [k, v] of Object.entries(args)) {
      if (typeof v === 'string') {
        if (imageKeys.has(k)) {
          const u = safeUrl(v);
          if (u) cleanPatch[k] = u;
        } else {
          cleanPatch[k] = v.trim();
        }
      }
    }

    const r = await sbRequest('page_contents', ctx.jwt, {
      method: 'POST',
      prefer: 'resolution=merge-duplicates',
      body: {
        id: 'main',
        payload: { ...existingPayload, ...cleanPatch },
        updated_at: nowIso,
      },
    });
    if (!r.ok) {
      return {
        result: { ok: false, error: r.error },
        log: { tool: name, status: 'error', summary: `فشل تحديث محتوى الصفحة: ${r.error}` },
        mutatedCms: false,
      };
    }
    return {
      result: { ok: true, updatedKeys: Object.keys(cleanPatch) },
      log: { tool: name, status: 'ok', summary: `تم تحديث محتوى وصور الصفحات (${Object.keys(cleanPatch).join(', ')})` },
      mutatedCms: true,
    };
  }

  if (name === 'manage_service') {
    const slug = String(args.slug || '').trim().toLowerCase().replace(/[^a-z0-9-_]/g, '');
    if (!slug) {
      return {
        result: { ok: false, error: 'Valid slug is required.' },
        log: { tool: name, status: 'error', summary: 'معرف الخدمة (slug) غير صالح' },
        mutatedCms: false,
      };
    }
    if (args.action === 'delete') {
      const r = await sbRequest(`services?slug=eq.${encodeURIComponent(slug)}`, ctx.jwt, { method: 'DELETE' });
      return {
        result: { ok: r.ok, error: r.error },
        log: { tool: name, status: r.ok ? 'ok' : 'error', summary: r.ok ? `تم حذف الخدمة ${slug}` : `فشل حذف الخدمة: ${r.error}` },
        mutatedCms: r.ok,
      };
    }
    const payload = {
      slug,
      category:
        args.category === 'infrastructure' || args.category === 'intelligence' ? args.category : 'software',
      title_ar: String(args.titleAr || slug).trim(),
      title_en: String(args.titleEn || args.titleAr || slug).trim(),
      short_desc_ar: String(args.shortDescAr || '').trim(),
      short_desc_en: String(args.shortDescEn || args.shortDescAr || '').trim(),
      problem_ar: String(args.problemAr || '').trim(),
      problem_en: String(args.problemEn || '').trim(),
      solution_ar: String(args.solutionAr || '').trim(),
      solution_en: String(args.solutionEn || '').trim(),
      image_url: safeUrl(args.imageUrl) || '/src/assets/images/service_web_systems_1796781053832.jpg',
      sort_order: Number(args.sortOrder) || 10,
      is_published: args.isPublished !== false,
      updated_at: nowIso,
    };
    const r = await sbRequest('services?on_conflict=slug', ctx.jwt, {
      method: 'POST',
      prefer: 'resolution=merge-duplicates',
      body: payload,
    });
    return {
      result: { ok: r.ok, error: r.error, slug },
      log: { tool: name, status: r.ok ? 'ok' : 'error', summary: r.ok ? `تم حفظ الخدمة: ${payload.title_ar}` : `فشل حفظ الخدمة: ${r.error}` },
      mutatedCms: r.ok,
    };
  }

  if (name === 'manage_project') {
    const slug = String(args.slug || '').trim().toLowerCase().replace(/[^a-z0-9-_]/g, '');
    if (!slug) {
      return {
        result: { ok: false, error: 'Valid slug is required.' },
        log: { tool: name, status: 'error', summary: 'معرف المشروع (slug) غير صالح' },
        mutatedCms: false,
      };
    }
    if (args.action === 'delete') {
      const r = await sbRequest(`projects?slug=eq.${encodeURIComponent(slug)}`, ctx.jwt, { method: 'DELETE' });
      return {
        result: { ok: r.ok, error: r.error },
        log: { tool: name, status: r.ok ? 'ok' : 'error', summary: r.ok ? `تم حذف المشروع ${slug}` : `فشل حذف المشروع: ${r.error}` },
        mutatedCms: r.ok,
      };
    }
    const payload = {
      slug,
      title_ar: String(args.titleAr || slug).trim(),
      title_en: String(args.titleEn || args.titleAr || slug).trim(),
      summary_ar: String(args.summaryAr || '').trim(),
      summary_en: String(args.summaryEn || args.summaryAr || '').trim(),
      challenge_ar: String(args.challengeAr || '').trim(),
      challenge_en: String(args.challengeEn || '').trim(),
      solution_ar: String(args.solutionAr || '').trim(),
      solution_en: String(args.solutionEn || '').trim(),
      category_ar: String(args.categoryAr || 'المواقع والأنظمة').trim(),
      category_en: String(args.categoryEn || 'Web & Systems').trim(),
      category_slug: String(args.categorySlug || 'software').trim(),
      client_name: String(args.clientName || '').trim(),
      completion_year: String(args.completionYear || new Date().getFullYear()).trim(),
      image_url: safeUrl(args.imageUrl) || '/src/assets/images/service_network_datacenter_1796781054805.jpg',
      is_featured: Boolean(args.isFeatured),
      is_published: args.isPublished !== false,
      updated_at: nowIso,
    };
    const r = await sbRequest('projects?on_conflict=slug', ctx.jwt, {
      method: 'POST',
      prefer: 'resolution=merge-duplicates',
      body: payload,
    });
    return {
      result: { ok: r.ok, error: r.error, slug },
      log: { tool: name, status: r.ok ? 'ok' : 'error', summary: r.ok ? `تم حفظ المشروع: ${payload.title_ar}` : `فشل حفظ المشروع: ${r.error}` },
      mutatedCms: r.ok,
    };
  }

  if (name === 'manage_faq') {
    const id = typeof args.id === 'string' && UUID_RE.test(args.id.trim()) ? args.id.trim() : undefined;
    if (args.action === 'delete') {
      if (!id) {
        return {
          result: { ok: false, error: 'Valid UUID is required to delete FAQ.' },
          log: { tool: name, status: 'error', summary: 'يلزم معرف UUID صالح لحذف السؤال' },
          mutatedCms: false,
        };
      }
      const r = await sbRequest(`faqs?id=eq.${encodeURIComponent(id)}`, ctx.jwt, { method: 'DELETE' });
      return {
        result: { ok: r.ok, error: r.error },
        log: { tool: name, status: r.ok ? 'ok' : 'error', summary: r.ok ? 'تم حذف السؤال الشائع' : `فشل حذف السؤال: ${r.error}` },
        mutatedCms: r.ok,
      };
    }
    const payload: Record<string, unknown> = {
      question_ar: String(args.questionAr || '').trim(),
      question_en: String(args.questionEn || args.questionAr || '').trim(),
      answer_ar: String(args.answerAr || '').trim(),
      answer_en: String(args.answerEn || args.answerAr || '').trim(),
      sort_order: Number(args.sortOrder) || 10,
      is_published: args.isPublished !== false,
    };
    if (id) payload.id = id;
    const r = await sbRequest('faqs', ctx.jwt, {
      method: 'POST',
      prefer: 'resolution=merge-duplicates',
      body: payload,
    });
    return {
      result: { ok: r.ok, error: r.error },
      log: { tool: name, status: r.ok ? 'ok' : 'error', summary: r.ok ? 'تم حفظ السؤال الشائع في Supabase' : `فشل حفظ السؤال: ${r.error}` },
      mutatedCms: r.ok,
    };
  }

  if (name === 'update_seo') {
    const routePath = typeof args.routePath === 'string' && args.routePath.startsWith('/') ? args.routePath.trim() : '/';
    const existingRes = await sbRequest(`seo_meta?route_path=eq.${encodeURIComponent(routePath)}&select=*`, ctx.jwt);
    const existing =
      Array.isArray(existingRes.data) && existingRes.data[0]
        ? (existingRes.data[0] as Record<string, unknown>)
        : {};
    const payload = {
      route_path: routePath,
      title_ar: String(args.titleAr || existing.title_ar || 'تقنية متقدمة').trim(),
      title_en: String(args.titleEn || existing.title_en || 'Advanced Technology').trim(),
      description_ar: String(args.descriptionAr || existing.description_ar || '').trim(),
      description_en: String(args.descriptionEn || existing.description_en || '').trim(),
      og_image_url: safeUrl(args.ogImageUrl) || String(existing.og_image_url || ''),
      updated_at: nowIso,
    };
    const r = await sbRequest('seo_meta?on_conflict=route_path', ctx.jwt, {
      method: 'POST',
      prefer: 'resolution=merge-duplicates',
      body: payload,
    });
    return {
      result: { ok: r.ok, error: r.error, routePath },
      log: { tool: name, status: r.ok ? 'ok' : 'error', summary: r.ok ? `تم تحديث إعدادات SEO لصفحة ${routePath}` : `فشل تحديث SEO: ${r.error}` },
      mutatedCms: r.ok,
    };
  }

  // --- GITHUB REAL INTEGRATION TOOLS ---
  if (
    name === 'github_repo_tree' ||
    name === 'github_list_files' ||
    name === 'github_read_file' ||
    name === 'github_patch_file' ||
    name === 'github_commit_file'
  ) {
    const ghToken = process.env.GITHUB_TOKEN?.trim();
    const ghRepo = process.env.GITHUB_REPO?.trim() || DEFAULT_GITHUB_REPO;
    const ghBranch = process.env.GITHUB_BRANCH?.trim() || DEFAULT_GITHUB_BRANCH;
    if (!ghToken) {
      return {
        result: {
          ok: false,
          error: 'GITHUB_TOKEN is not configured in server environment variables. Add GITHUB_TOKEN in Vercel Environment Variables to enable direct GitHub code commits.',
        },
        log: { tool: name, status: 'error', summary: 'متغير GITHUB_TOKEN غير مضبوط في إعدادات البيئة (Vercel)' },
        mutatedCms: false,
      };
    }

    const ghHeaders = {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${ghToken}`,
      'User-Agent': 'tiqnia-admin-agent',
      'X-GitHub-Api-Version': '2022-11-28',
    };

    if (name === 'github_repo_tree') {
      const prefix = String(args.prefix || '').trim().replace(/^\/+/, '');
      const url = `https://api.github.com/repos/${ghRepo}/git/trees/${encodeURIComponent(ghBranch)}?recursive=1`;
      const res = await fetch(url, { headers: ghHeaders });
      const data = (await res.json()) as {
        tree?: Array<{ path: string; type: string; size?: number }>;
        message?: string;
      };
      if (!res.ok || !Array.isArray(data.tree)) {
        return {
          result: { ok: false, error: data.message || `GitHub HTTP ${res.status}` },
          log: { tool: name, status: 'error', summary: `تعذر قراءة شجرة الملفات (${res.status})` },
          mutatedCms: false,
        };
      }
      const files = data.tree
        .filter(
          (entry) =>
            entry.type === 'blob' &&
            !entry.path.startsWith('node_modules/') &&
            !entry.path.startsWith('dist/') &&
            !entry.path.startsWith('public/assets/') &&
            (!prefix || entry.path.startsWith(prefix))
        )
        .slice(0, 180)
        .map((entry) => entry.path);
      return {
        result: { ok: true, repo: ghRepo, branch: ghBranch, totalFiles: files.length, files },
        log: { tool: name, status: 'ok', summary: `قراءة شجرة ملفات المشروع (${files.length} ملف)` },
        mutatedCms: false,
      };
    }

    if (name === 'github_list_files') {
      const dirPath = String(args.path || '').trim().replace(/^\/+|\/+$/g, '');
      if (dirPath && !isSafeRepoPath(dirPath, false)) {
        return {
          result: { ok: false, error: 'Disallowed repository path.' },
          log: { tool: name, status: 'error', summary: 'مسار غير مسموح به' },
          mutatedCms: false,
        };
      }
      const url = `https://api.github.com/repos/${ghRepo}/contents/${dirPath}?ref=${encodeURIComponent(ghBranch)}`;
      const res = await fetch(url, { headers: ghHeaders });
      const data = await res.json();
      if (!res.ok) {
        return {
          result: { ok: false, error: (data as { message?: string })?.message || `GitHub HTTP ${res.status}` },
          log: { tool: name, status: 'error', summary: `تعذر قراءة ملفات GitHub (${res.status})` },
          mutatedCms: false,
        };
      }
      const entries = Array.isArray(data)
        ? data.slice(0, 60).map((item: { name: string; path: string; type: string; size?: number }) => ({
            name: item.name,
            path: item.path,
            type: item.type,
            size: item.size,
          }))
        : [];
      return {
        result: { ok: true, repo: ghRepo, branch: ghBranch, entries },
        log: { tool: name, status: 'ok', summary: `استعراض ملفات GitHub (${dirPath || '/'})` },
        mutatedCms: false,
      };
    }

    if (name === 'github_read_file') {
      const filePath = String(args.path || '').trim().replace(/^\/+/, '');
      if (!isSafeRepoPath(filePath, false)) {
        return {
          result: { ok: false, error: 'Disallowed file path.' },
          log: { tool: name, status: 'error', summary: 'مسار ملف غير مسموح به' },
          mutatedCms: false,
        };
      }
      const url = `https://api.github.com/repos/${ghRepo}/contents/${filePath}?ref=${encodeURIComponent(ghBranch)}`;
      const res = await fetch(url, { headers: ghHeaders });
      const data = (await res.json()) as { content?: string; sha?: string; message?: string; size?: number };
      if (!res.ok || !data.content) {
        return {
          result: { ok: false, error: data.message || `GitHub HTTP ${res.status}` },
          log: { tool: name, status: 'error', summary: `تعذر قراءة الملف ${filePath}` },
          mutatedCms: false,
        };
      }
      const decoded = Buffer.from(data.content.replace(/\n/g, ''), 'base64').toString('utf8');
      const allLines = decoded.split('\n');
      const totalLines = allLines.length;
      const reqStart = typeof args.startLine === 'number' && args.startLine >= 1 ? Math.floor(args.startLine) : 1;
      const reqEnd =
        typeof args.endLine === 'number' && args.endLine >= reqStart
          ? Math.min(totalLines, Math.floor(args.endLine))
          : Math.min(totalLines, reqStart + 549);
      const sliced = allLines.slice(reqStart - 1, reqEnd);
      const numbered = sliced.map((line, i) => `${reqStart + i}: ${line}`).join('\n');
      const truncated = reqEnd < totalLines || numbered.length > 32000;
      return {
        result: {
          ok: true,
          path: filePath,
          sha: data.sha,
          totalLines,
          startLine: reqStart,
          endLine: reqEnd,
          truncated,
          content: numbered.slice(0, 32000),
        },
        log: { tool: name, status: 'ok', summary: `قراءة ${filePath} (الأسطر ${reqStart}-${reqEnd} من ${totalLines})` },
        mutatedCms: false,
      };
    }

    if (name === 'github_patch_file') {
      const filePath = String(args.path || '').trim().replace(/^\/+/, '');
      const rawEdits = Array.isArray(args.edits) ? args.edits : [];
      const commitMessage =
        String(args.commitMessage || `AI Agent patch: ${filePath}`).trim().slice(0, 140);

      if (!isSafeRepoPath(filePath, true)) {
        return {
          result: {
            ok: false,
            error:
              'Writing to this path is restricted for security. Allowed frontend paths: src/pages/*, src/components/*, src/context/*, src/lib/*, src/data/*, src/App.tsx, src/index.css, index.html, public/*.',
          },
          log: { tool: name, status: 'error', summary: `التعديل على ${filePath} غير مسموح` },
          mutatedCms: false,
        };
      }
      if (rawEdits.length === 0) {
        return {
          result: { ok: false, error: 'At least one edit with target & replacement is required.' },
          log: { tool: name, status: 'error', summary: 'لا توجد تعديلات صالحة في الطلب' },
          mutatedCms: false,
        };
      }

      const getUrl = `https://api.github.com/repos/${ghRepo}/contents/${filePath}?ref=${encodeURIComponent(ghBranch)}`;
      const existingRes = await fetch(getUrl, { headers: ghHeaders });
      const existingJson = (await existingRes.json()) as { content?: string; sha?: string; message?: string };
      if (!existingRes.ok || !existingJson.content || !existingJson.sha) {
        return {
          result: { ok: false, error: existingJson.message || `Failed to load ${filePath} (${existingRes.status})` },
          log: { tool: name, status: 'error', summary: `تعذر جلب ${filePath} للتعديل` },
          mutatedCms: false,
        };
      }

      let updated = Buffer.from(existingJson.content.replace(/\n/g, ''), 'base64').toString('utf8');
      let appliedCount = 0;
      for (let i = 0; i < rawEdits.length; i += 1) {
        const ed = rawEdits[i] as { target?: unknown; replacement?: unknown };
        const target = typeof ed?.target === 'string' ? ed.target : '';
        const replacement = typeof ed?.replacement === 'string' ? ed.replacement : '';
        if (!target) {
          return {
            result: { ok: false, error: `Edit #${i + 1} has empty target.` },
            log: { tool: name, status: 'error', summary: `فشل التعديل #${i + 1}: النص المستهدف فارغ` },
            mutatedCms: false,
          };
        }
        const firstIdx = updated.indexOf(target);
        if (firstIdx === -1) {
          return {
            result: {
              ok: false,
              error: `Edit #${i + 1} target string was not found in ${filePath}. Read the exact lines around the target with github_read_file (without line number prefixes) and retry.`,
            },
            log: { tool: name, status: 'error', summary: `لم يتم العثور على الكود المستهدف في ${filePath}` },
            mutatedCms: false,
          };
        }
        if (updated.indexOf(target, firstIdx + target.length) !== -1) {
          return {
            result: {
              ok: false,
              error: `Edit #${i + 1} target matched multiple places in ${filePath}. Include slightly more surrounding lines so target is unique.`,
            },
            log: { tool: name, status: 'error', summary: `تطابق متعدد في ${filePath}` },
            mutatedCms: false,
          };
        }
        updated = updated.slice(0, firstIdx) + replacement + updated.slice(firstIdx + target.length);
        appliedCount += 1;
      }

      const putUrl = `https://api.github.com/repos/${ghRepo}/contents/${filePath}`;
      const putRes = await fetch(putUrl, {
        method: 'PUT',
        headers: { ...ghHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `${commitMessage} (by ${ctx.adminEmail || 'Admin AI Agent'})`,
          content: Buffer.from(updated, 'utf8').toString('base64'),
          branch: ghBranch,
          sha: existingJson.sha,
        }),
      });
      const putData = (await putRes.json()) as {
        commit?: { sha?: string; html_url?: string };
        message?: string;
      };
      if (!putRes.ok) {
        return {
          result: { ok: false, error: putData.message || `GitHub HTTP ${putRes.status}` },
          log: { tool: name, status: 'error', summary: `فشل رفع التعديل إلى GitHub: ${putData.message || putRes.status}` },
          mutatedCms: false,
        };
      }

      return {
        result: {
          ok: true,
          path: filePath,
          appliedEdits: appliedCount,
          commitSha: putData.commit?.sha,
          commitUrl: putData.commit?.html_url,
        },
        log: {
          tool: name,
          status: 'ok',
          summary: `تم تعديل ${filePath} (${appliedCount} تعديل) ورفعه إلى GitHub (${(putData.commit?.sha || '').slice(0, 7)}) — يبدأ النشر على Vercel تلقائياً`,
        },
        mutatedCms: false,
      };
    }

    if (name === 'github_commit_file') {
      const filePath = String(args.path || '').trim().replace(/^\/+/, '');
      const content = typeof args.content === 'string' ? args.content : '';
      const commitMessage =
        String(args.commitMessage || `AI Agent update: ${filePath}`).trim().slice(0, 140);

      if (!isSafeRepoPath(filePath, true)) {
        return {
          result: {
            ok: false,
            error:
              'Writing to this path is restricted for security. Allowed frontend paths: src/pages/*, src/components/*, src/context/*, src/lib/*, src/data/*, src/App.tsx, src/index.css, index.html, public/*.',
          },
          log: { tool: name, status: 'error', summary: `الكتابة في ${filePath} مقيدة أمنياً` },
          mutatedCms: false,
        };
      }
      if (!content || content.length > 200_000) {
        return {
          result: { ok: false, error: 'File content is empty or exceeds 200KB limit.' },
          log: { tool: name, status: 'error', summary: 'حجم المحتوى غير صالح' },
          mutatedCms: false,
        };
      }

      const getUrl = `https://api.github.com/repos/${ghRepo}/contents/${filePath}?ref=${encodeURIComponent(ghBranch)}`;
      const existingRes = await fetch(getUrl, { headers: ghHeaders });
      let existingSha: string | undefined;
      if (existingRes.ok) {
        const existingJson = (await existingRes.json()) as { sha?: string };
        existingSha = existingJson.sha;
      }

      const putUrl = `https://api.github.com/repos/${ghRepo}/contents/${filePath}`;
      const putRes = await fetch(putUrl, {
        method: 'PUT',
        headers: { ...ghHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `${commitMessage} (by ${ctx.adminEmail || 'Admin AI Agent'})`,
          content: Buffer.from(content, 'utf8').toString('base64'),
          branch: ghBranch,
          ...(existingSha ? { sha: existingSha } : {}),
        }),
      });
      const putData = (await putRes.json()) as {
        commit?: { sha?: string; html_url?: string };
        message?: string;
      };
      if (!putRes.ok) {
        return {
          result: { ok: false, error: putData.message || `GitHub HTTP ${putRes.status}` },
          log: { tool: name, status: 'error', summary: `فشل رفع التعديل إلى GitHub: ${putData.message || putRes.status}` },
          mutatedCms: false,
        };
      }
      return {
        result: {
          ok: true,
          path: filePath,
          commitSha: putData.commit?.sha,
          commitUrl: putData.commit?.html_url,
        },
        log: {
          tool: name,
          status: 'ok',
          summary: `تم تعديل ورفع ${filePath} إلى GitHub (${(putData.commit?.sha || '').slice(0, 7)}) — سيبدأ نشر Vercel تلقائياً`,
        },
        mutatedCms: false,
      };
    }
  }

  // --- VERCEL REAL INTEGRATION TOOL ---
  if (name === 'vercel_deployments') {
    const action = args.action === 'redeploy' ? 'redeploy' : 'status';
    const vercelToken = process.env.VERCEL_TOKEN?.trim();
    const vercelProjectId = process.env.VERCEL_PROJECT_ID?.trim();
    const deployHookUrl = process.env.VERCEL_DEPLOY_HOOK_URL?.trim();

    if (action === 'redeploy') {
      if (deployHookUrl && /^https:\/\/api\.vercel\.com\/v1\/integrations\/deploy\//i.test(deployHookUrl)) {
        const hookRes = await fetch(deployHookUrl, { method: 'POST' });
        const hookJson = await hookRes.json().catch(() => ({}));
        if (!hookRes.ok) {
          return {
            result: { ok: false, error: `Vercel Deploy Hook HTTP ${hookRes.status}` },
            log: { tool: name, status: 'error', summary: `فشل تشغيل إعادة النشر عبر Vercel (${hookRes.status})` },
            mutatedCms: false,
          };
        }
        return {
          result: { ok: true, triggered: true, job: hookJson },
          log: { tool: name, status: 'ok', summary: 'تم تشغيل بناء ونشر جديد على Vercel بنجاح' },
          mutatedCms: false,
        };
      }
      if (vercelToken && vercelProjectId) {
        const ghRepo = process.env.GITHUB_REPO?.trim() || DEFAULT_GITHUB_REPO;
        const ghBranch = process.env.GITHUB_BRANCH?.trim() || DEFAULT_GITHUB_BRANCH;
        const projRes = await fetch(`https://api.vercel.com/v9/projects/${encodeURIComponent(vercelProjectId)}`, {
          headers: { Authorization: `Bearer ${vercelToken}` },
        });
        const projJson = (await projRes.json().catch(() => ({}))) as { name?: string; link?: { repoId?: number } };
        const repoId = projJson.link?.repoId;
        if (repoId) {
          const triggerRes = await fetch('https://api.vercel.com/v13/deployments', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${vercelToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              name: projJson.name || 'tiqnia',
              project: vercelProjectId,
              target: 'production',
              gitSource: { type: 'github', ref: ghBranch, repoId },
            }),
          });
          const triggerData = (await triggerRes.json().catch(() => ({}))) as { id?: string; url?: string; error?: { message?: string } };
          if (triggerRes.ok) {
            return {
              result: { ok: true, triggered: true, deploymentId: triggerData.id, url: triggerData.url ? `https://${triggerData.url}` : '' },
              log: { tool: name, status: 'ok', summary: `تم تشغيل بناء ونشر جديد على Vercel لفرع ${ghRepo}/${ghBranch}` },
              mutatedCms: false,
            };
          }
        }
      }
      return {
        result: {
          ok: false,
          error: 'Could not trigger explicit redeploy (note: any GitHub commit already triggers automatic Vercel deployment).',
        },
        log: { tool: name, status: 'error', summary: 'تعذر إطلاق إعادة النشر يدوياً (لكن أي تعديل على GitHub يُنشر تلقائياً)' },
        mutatedCms: false,
      };
    }

    if (!vercelToken) {
      return {
        result: {
          ok: false,
          error: 'VERCEL_TOKEN is not configured in Vercel Environment Variables.',
        },
        log: { tool: name, status: 'error', summary: 'متغير VERCEL_TOKEN غير مضبوط في إعدادات البيئة' },
        mutatedCms: false,
      };
    }

    const qs = new URLSearchParams({ limit: '5' });
    if (vercelProjectId) qs.set('projectId', vercelProjectId);
    const vRes = await fetch(`https://api.vercel.com/v6/deployments?${qs.toString()}`, {
      headers: { Authorization: `Bearer ${vercelToken}` },
    });
    const vData = (await vRes.json()) as {
      deployments?: Array<{ uid: string; name: string; url: string; state: string; created: number; target?: string }>;
      error?: { message?: string };
    };
    if (!vRes.ok) {
      return {
        result: { ok: false, error: vData.error?.message || `Vercel HTTP ${vRes.status}` },
        log: { tool: name, status: 'error', summary: `تعذر جلب حالة نشر Vercel (${vRes.status})` },
        mutatedCms: false,
      };
    }
    const list = (vData.deployments || []).map((d) => ({
      name: d.name,
      url: d.url ? `https://${d.url}` : '',
      state: d.state,
      target: d.target || 'preview',
      createdAt: new Date(d.created).toISOString(),
    }));
    return {
      result: { ok: true, deployments: list },
      log: { tool: name, status: 'ok', summary: `تم فحص آخر ${list.length} عمليات نشر على Vercel` },
      mutatedCms: false,
    };
  }

  return {
    result: { ok: false, error: `Unknown tool: ${name}` },
    log: { tool: name, status: 'error', summary: `أداة غير معروفة: ${name}` },
    mutatedCms: false,
  };
}

export async function runAdminControlAgent(
  reqBody: AgentRunRequest,
  auth: { jwt: string; adminEmail: string }
): Promise<AgentRunResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return {
      ok: false,
      statusCode: 503,
      error: 'متغير GEMINI_API_KEY غير مضبوط على الخادم.',
    };
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const lang = reqBody.lang === 'en' ? 'en' : 'ar';
  const rawMessages = Array.isArray(reqBody.messages) ? reqBody.messages.slice(-14) : [];
  if (rawMessages.length === 0) {
    return { ok: false, statusCode: 400, error: lang === 'ar' ? 'يرجى كتابة أمر أو رسالة للوكيل.' : 'Please enter a command.' };
  }

  const caps = getAgentCapabilitiesStatus();
  const systemInstruction = `You are the Autonomous Senior Full-Stack Engineer & Website Control Agent (الوكيل الذكي المتحكم) inside the Admin Dashboard of "تقنية متقدمة | Advanced Technology".
You have REAL, LIVE execution tools connected to:
1. Supabase Live Database & Theme Engine (ALWAYS ACTIVE): Immediately inspect state, redesign colors & gradients globally or per-page, change texts/headings/buttons/images, manage services, projects, FAQs, SEO, and toggle sections. Changes propagate instantly to visitors via Supabase Realtime.
2. GitHub Repository (${caps.githubRepo} / ${caps.githubBranch}) — ${caps.githubConfigured ? 'CONNECTED & ACTIVE' : 'NOT CONFIGURED (requires GITHUB_TOKEN env var)'}: Inspect the codebase, make REAL code/layout/UI/Tailwind/React edits directly on GitHub, which triggers automatic Vercel production builds.
3. Vercel Deployments — ${caps.vercelConfigured ? 'CONNECTED & ACTIVE' : 'NOT CONFIGURED (requires VERCEL_TOKEN / VERCEL_DEPLOY_HOOK_URL env var)'}: Check live deployment status or trigger production rebuilds.

KEY PROJECT FILE MAP (skip blind directory listing—go straight to these paths!):
- src/pages/admin/AdminDashboardPage.tsx (Admin sidebar, sticky header, module tabs)
- src/pages/admin/AdminModules.tsx (Admin content/hero/footer/services/projects editors)
- src/components/admin/AdminAiAgent.tsx & StudioAiCoachBar.tsx & AdminThemeStudio.tsx
- src/components/layout/Navbar.tsx & Footer.tsx
- src/components/hero/HeroSection.tsx & HeroEmblem3D.tsx
- src/components/sections/HomeSections.tsx
- src/pages/HomePage.tsx, ServicesPage.tsx, ProjectsPage.tsx, ContactPage.tsx
- src/context/AppContext.tsx, src/index.css, index.html

STRICT ENGINEERING EXECUTION RULES:
- ACT DECISIVELY AND FINISH THE TASK: Never waste multiple rounds browsing folder by folder. If you need unknown paths, call github_repo_tree ONCE. Otherwise read the exact target file(s) with github_read_file (in parallel if needed), and IMMEDIATELY apply your code edit using github_patch_file!
- PREFER github_patch_file OVER github_commit_file when editing existing files: Pass exact "target" (matching the exact code lines WITHOUT the "lineNum: " prefix) and "replacement" snippets. It preserves the entire file cleanly in a single fast call without truncation!
- HONEST REPORTING ONLY: NEVER claim a change was executed unless a write/patch/commit tool actually returned ok: true in this run! If a commit succeeded, mention the commit SHA and explain that Vercel builds it automatically (or check vercel_deployments).
- VISUAL DESIGN & UPLOADED IMAGES: When the admin attaches an image (already uploaded to Supabase Storage with a publicUrl provided in the prompt), inspect it visually AND use its exact publicUrl in heroBackdropUrl, introImageUrl, logoUrl, service/project image — or extract a WCAG-accessible (>= 4.5:1 contrast) palette & gradients and apply it via update_theme_design.
- Always reply concisely and clearly in the admin's language (${lang === 'ar' ? 'Arabic' : 'English'}).`;

  const contents: Content[] = [];
  for (let i = 0; i < rawMessages.length; i += 1) {
    const m = rawMessages[i];
    if (!m || typeof m.text !== 'string') continue;
    const role: 'user' | 'model' = m.role === 'user' ? 'user' : 'model';
    if (contents.length === 0 && role !== 'user') continue;

    const parts: Part[] = [];
    let text = m.text.trim().slice(0, 6000);
    if (Array.isArray(m.attachments) && m.attachments.length > 0 && i < rawMessages.length - 1) {
      const summary = m.attachments
        .map((a) => `[Attached: ${a.name}${a.publicUrl ? ` | URL: ${a.publicUrl}` : ''}]`)
        .join('\n');
      text = `${text}\n${summary}`.trim();
    }
    if (text) parts.push({ text });

    // Attach multimodal files/images to the latest user message
    if (i === rawMessages.length - 1 && role === 'user' && Array.isArray(reqBody.attachments)) {
      const metaLines: string[] = [];
      for (const att of reqBody.attachments.slice(0, 4)) {
        if (!att || typeof att.name !== 'string') continue;
        if (att.publicUrl) {
          metaLines.push(`- File "${att.name}" (${att.mimeType}) is already uploaded to Supabase Storage at public URL: ${att.publicUrl}`);
        } else {
          metaLines.push(`- Attached file "${att.name}" (${att.mimeType})`);
        }
        if (typeof att.dataUrl === 'string' && att.dataUrl.startsWith('data:')) {
          const match = /^data:((?:image\/(?:png|jpeg|jpg|webp|gif))|application\/pdf);base64,([A-Za-z0-9+/=\s]+)$/i.exec(
            att.dataUrl
          );
          if (match) {
            const mime = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
            const b64 = match[2].replace(/\s+/g, '');
            if (Buffer.byteLength(b64, 'base64') <= 5 * 1024 * 1024) {
              parts.push({ inlineData: { mimeType: mime, data: b64 } });
            }
          }
        }
        if (typeof att.textContent === 'string' && att.textContent.trim()) {
          parts.push({
            text: `\n--- Content of attached file "${att.name}" ---\n${att.textContent.slice(0, 12000)}\n--- End of "${att.name}" ---`,
          });
        }
      }
      if (metaLines.length > 0) {
        parts.push({ text: `\n[Uploaded Attachments Metadata]\n${metaLines.join('\n')}` });
      }
    }

    if (parts.length === 0) continue;
    const prev = contents[contents.length - 1];
    if (prev && prev.role === role) {
      prev.parts = [...(prev.parts || []), ...parts];
    } else {
      contents.push({ role, parts });
    }
  }

  if (contents.length === 0 || contents[contents.length - 1].role !== 'user') {
    return { ok: false, statusCode: 400, error: 'Last message must be from user.' };
  }

  const actions: AgentActionLog[] = [];
  let mutatedCms = false;
  let finalReply = '';
  let lastModelUsed = MODEL_NAME;

  try {
    const MAX_ROUNDS = 14;
    for (let round = 0; round < MAX_ROUNDS; round += 1) {
      const { response, modelUsed } = await generateContentWithFailover(ai, {
        model: MODEL_NAME,
        fallbackModel: 'gemini-3.5-flash-lite',
        contents,
        config: {
          systemInstruction,
          tools: [{ functionDeclarations: AGENT_TOOLS }],
        },
      });
      lastModelUsed = modelUsed;

      const modelContent = response.candidates?.[0]?.content;
      const calls = response.functionCalls;

      if (!calls || calls.length === 0) {
        finalReply = (response.text || '').trim();
        break;
      }

      if (modelContent) {
        contents.push(modelContent);
      }

      const fnResponseParts: Part[] = [];
      for (const call of calls) {
        const toolName = call.name || '';
        const toolArgs =
          call.args && typeof call.args === 'object' ? (call.args as Record<string, unknown>) : {};
        const exec = await executeAgentTool(toolName, toolArgs, auth);
        actions.push(exec.log);
        if (exec.mutatedCms) mutatedCms = true;
        fnResponseParts.push({
          functionResponse: {
            ...(call.id ? { id: call.id } : {}),
            name: toolName,
            response: exec.result,
          },
        });
      }

      contents.push({ role: 'user', parts: fnResponseParts });
    }

    if (!finalReply) {
      // Force one honest synthesis turn without tools so the model reports truthfully instead of canned text
      try {
        const { response: summaryRes } = await generateContentWithFailover(ai, {
          model: MODEL_NAME,
          fallbackModel: 'gemini-3.5-flash-lite',
          contents: [
            ...contents,
            {
              role: 'user',
              parts: [
                {
                  text:
                    lang === 'ar'
                      ? 'لخّص الآن بصدق ووضوح ما تم تنفيذه فعلياً في الخطوات السابقة وهل بقي تعديل لم يكتمل.'
                      : 'Honestly and clearly summarize what was actually executed above and whether any step remains unfinished.',
                },
              ],
            },
          ],
          config: { systemInstruction },
        });
        finalReply = (summaryRes.text || '').trim();
      } catch {
        // Ignore secondary synthesis failure
      }
    }

    if (!finalReply) {
      const hadWriteSuccess = actions.some(
        (a) =>
          a.status === 'ok' &&
          /patch|commit|update_|manage_/.test(a.tool)
      );
      finalReply = hadWriteSuccess
        ? lang === 'ar'
          ? 'تم تنفيذ التعديلات المطلوبة. راجع سجل العمليات أدناه.'
          : 'Requested changes were executed. See the action log below.'
        : lang === 'ar'
        ? 'تم فحص الملفات المطلوبة دون تطبيق تعديل نهائي بعد — أعد إرسال الأمر مباشرة لتنفيذ التعديل فوراً.'
        : 'Files were inspected without a final write commit yet—resend the instruction to execute the patch directly.';
    }

    if (mutatedCms) {
      await sbRequest('activity_logs', auth.jwt, {
        method: 'POST',
        body: {
          actor_email: auth.adminEmail || 'admin',
          actor_role: 'Owner',
          action: 'AI_AGENT_EXECUTE',
          entity_type: 'ai_agent',
          entity_id: MODEL_NAME,
          details: actions.map((a) => `${a.tool}:${a.status}`).join(', ').slice(0, 240),
        },
      });
    }

    return {
      ok: true,
      reply: finalReply,
      actions,
      mutatedCms,
      model: lastModelUsed,
    };
  } catch (err) {
    const friendly = formatFriendlyGeminiError(
      err,
      lang,
      lang === 'ar' ? 'حدث خطأ أثناء تنفيذ أمر الوكيل' : 'Agent execution error'
    );
    return {
      ok: false,
      statusCode: friendly.statusCode,
      error: friendly.message,
      actions,
      mutatedCms,
    };
  }
}
