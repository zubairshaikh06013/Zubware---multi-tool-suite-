import { PoshanGrowthGuide } from '../src/components/seo/PoshanGrowthGuide';
import { KmzAuditGuide } from '../src/components/seo/KmzAuditGuide';
import { PhotoBackupGuide } from '../src/components/seo/PhotoBackupGuide';
import { IMessagePdfGuide } from '../src/components/seo/IMessagePdfGuide';
import { XfaPdfGuide } from '../src/components/seo/XfaPdfGuide';
import { VideoMetadataGuide } from '../src/components/seo/VideoMetadataGuide';
import { PriorityToolExamples } from '../src/components/seo/PriorityToolExamples';
import { GeminiWatermarkDemo } from '../src/components/tools/video/GeminiWatermarkDemo';
import { GdsResizeGuide } from '../src/components/seo/GdsResizeGuide';
import { ToolChoiceGuide } from '../src/components/seo/ToolChoiceGuide';
import { SearchQuestionGuide } from '../src/components/seo/SearchQuestionGuide';
import { ToolIcon } from '../src/components/common/ToolIcon';
import { TaskToolLinks } from '../src/components/TaskToolLinks';
import { PhotoNameDateGuide } from '../src/components/seo/PhotoNameDateGuide';
import { PhotoSignatureGuide } from '../src/components/seo/PhotoSignatureGuide';
import { CashClosingGuide } from '../src/components/seo/CashClosingGuide';
import { AttendanceGuide } from '../src/components/seo/AttendanceGuide';
import { SignatureResizeGuide } from '../src/components/seo/SignatureResizeGuide';
import { QrDecoderGuide } from '../src/components/seo/QrDecoderGuide';
import { buildPageModuleHints, pageModuleHint, type BuildManifest } from './pageModuleHints';
import { toolProcessingNotice } from '../src/lib/toolProcessingNotice';
import { SITE_SUMMARY, PROCESSING_PRIVACY_TITLE, PROCESSING_PRIVACY_SUMMARY, FREE_TOOLS_SUMMARY } from '../src/data/siteTrustContent';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AgeCalculationExamples } from '../src/components/seo/AgeCalculationExamples';
import { GstInvoiceIntro } from '../src/components/seo/GstInvoiceIntro';
import { ABOUT_QUALITY, REPORT_A_PROBLEM, PRIVACY_NOTES, SITE_REVIEW_DATE, BACKGROUND_REMOVAL_PRIVACY, HELP_FAQS } from '../src/data/siteTrustContent';
import fs from 'fs';
import { marked } from 'marked';
import path from 'path';
import { fileURLToPath } from 'url';
import { TOOLS_DATA as BASE_TOOLS_DATA, HOMEPAGE_FAQS } from '../src/data/toolsData';
import { getToolSeoData, type ToolSeoData } from '../src/data/toolSeoData';
import { ToolMeta } from '../src/types';

function getFullToolDetails(tool: ToolMeta): ToolMeta {
  const seo = getToolSeoData(tool.id);
  return {
    ...tool,
    faq: tool.faq || seo.faq,
    howTo: tool.howTo || seo.howTo
  };
}

function getLocalFullToolsData(): ToolMeta[] {
  return BASE_TOOLS_DATA.map(getFullToolDetails);
}

const TOOLS_DATA = getLocalFullToolsData();
import { BLOG_ARTICLES } from '../src/data/blogArticles';
import { CATEGORIES_DATA, getCategoryForTool } from '../src/data/categoriesData';
import { CATEGORY_AUTHORITY_MAP } from '../src/data/categoryAuthorityData';
import { getToolSeoTitle } from '../src/lib/seoTitles';
import { isToolIndexed } from '../src/lib/indexingConfig';
import { getRelatedTools, getMatchingGuidesForTool } from '../src/lib/workflowMap';
import { BlogArticle } from '../src/types';
import { CategoryItem } from '../src/data/categoriesData';
import { SITE_ORIGIN, HOMEPAGE_SEO } from '../src/lib/siteConfig';
import { getToolCanonicalPath, getToolCanonicalUrl, getToolHowToHeading, getToolIntroParagraph, NETWORK_DEPENDENT_TOOL_IDS } from '../src/lib/paths';
import { getStaticImageToolSectionHtml } from './staticImageToolsContent';
import { getStaticVideoBusinessSectionHtml } from './staticVideoBusinessContent';
import { getStaticPdfToolSectionHtml } from './staticPdfToolsContent';
import { getStaticDesignUtilitySecuritySectionHtml } from './staticDesignUtilitySecurityContent';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.resolve(rootDir, 'dist');
const publicDir = path.resolve(rootDir, 'public');

const DOMAIN = SITE_ORIGIN;
let pageHints = new Map<string, string>();

export function renderStaticBlogMarkdown(content: string): string {
  const renderer = new marked.Renderer();

  renderer.html = ({ text }) => escapeHtml(text);

  renderer.link = ({ href, title, tokens }) => {
    const url = String(href || '').trim();
    const safe = /^(https?:|mailto:|\/|#)/i.test(url);

    const label = tokens.map(token => {
      if ('text' in token) return escapeHtml(token.text);
      return '';
    }).join('');

    if (!safe) return label;

    const safeUrl = escapeHtml(url);
    const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
    // Editorial links to our own tools should remain ordinary crawlable links.
    const internal = new URL(url, SITE_ORIGIN).origin === SITE_ORIGIN;
    const rel = internal ? '' : ' rel="noopener noreferrer"';
    return `<a href="${safeUrl}"${titleAttr}${rel}>${label}</a>`;
  };

  const html = marked.parse(content || '', {
    renderer,
    async: false,
    gfm: true,
    breaks: false,
  }) as string;

  return html;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

interface StaticPageMeta {
  filename: string;
  title: string;
  description: string;
}

const STATIC_PAGES: StaticPageMeta[] = [
  {
    filename: 'about.html',
    title: 'About Zubware — Free Online Multi-Tool Suite',
    description: 'Learn about Zubware and our mission to provide fast, private, browser-based web tools for PDF, images, video, developers, and productivity.'
  },
  {
    filename: 'privacy.html',
    title: 'Privacy Policy — Zubware',
    description: 'Read how Zubware handles local processing, optional online background removal, published wedding invitations, browser drafts and website requests.'
  },
  {
    filename: 'terms.html',
    title: 'Terms of Service — Zubware',
    description: 'Read the Zubware Terms of Service governing the use of our free online utilities and web tools.'
  },
  {
    filename: 'disclaimer.html',
    title: 'Disclaimer — Zubware',
    description: 'Legal disclaimer and limitations of liability for the free online web applications and tools provided by Zubware.'
  },
  {
    filename: 'contact.html',
    title: 'Contact Us — Zubware',
    description: 'Get in touch with the Zubware team for feedback, questions, partnership inquiries, and tool requests.'
  },
  {
    filename: 'help.html',
    title: 'Help Center & Documentation — Zubware',
    description: 'Find answers, usage tutorials, troubleshooting steps, and documentation for the Zubware multi-tool ecosystem.'
  },
  {
    filename: 'changelog.html',
    title: 'Changelog & Releases — Zubware',
    description: 'Browse the latest release notes, feature updates, performance improvements, and new tools on Zubware.'
  },
  {
    filename: 'feedback.html',
    title: 'Feedback & Tool Suggestions — Zubware',
    description: 'Submit your feedback, bug reports, and new utility ideas to help shape the future of Zubware.'
  },
  {
    filename: 'dashboard.html',
    title: 'User Dashboard — Zubware',
    description: 'Access your favorite tools, view recent activity, and monitor productivity metrics in your personal Zubware dashboard.'
  }
];

function getToolHowToSteps(tool: ToolMeta): { name: string; text: string }[] {
  if (tool.howTo && tool.howTo.length > 0) {
    return tool.howTo.map(s => ({
      name: s.title,
      text: s.desc
    }));
  }

  const isFileTool =
    tool.category.includes('PDF') ||
    tool.category.includes('Image') ||
    tool.category.includes('Video') ||
    tool.category.includes('Audio') ||
    (tool.features && tool.features.some(f => /upload|file|image|pdf|video|audio/i.test(f)));

  const isCalcOrConverter =
    tool.category.includes('Calculator') ||
    tool.category.includes('Converter') ||
    tool.category.includes('Financial') ||
    /calculator|converter/i.test(tool.title);

  if (isFileTool) {
    return [
      { name: 'Select or Upload Files', text: `Open ${tool.title} in your browser and select or drop your files into the workspace.` },
      { name: 'Configure Options', text: `Adjust options, parameters, or compression settings for ${tool.navTitle || tool.title}.` },
      { name: 'Process & Download', text: `Generate and download your processed result directly in your browser.` }
    ];
  } else if (isCalcOrConverter) {
    return [
      { name: 'Enter Your Values', text: `Input your starting numbers, values, or parameters into ${tool.title}.` },
      { name: 'Select Calculation Settings', text: `Choose desired units, options, or calculation modes.` },
      { name: 'View or Copy Results', text: `Get instant, calculated results computed directly in your browser.` }
    ];
  } else {
    return [
      { name: 'Input or Configure Data', text: `Enter your text, code, or parameters into ${tool.title}.` },
      { name: 'Process or Generate', text: `Execute the tool with your selected configuration options.` },
      { name: 'Copy or Save Output', text: `Copy the formatted output or download the resulting file.` }
    ];
  }
}

function getToolFaqs(tool: ToolMeta): { question: string; answer: string }[] {
  if (tool.faq && tool.faq.length > 0) {
    return tool.faq;
  }
  const isNetwork = NETWORK_DEPENDENT_TOOL_IDS.has(tool.id);
  return [
    {
      question: `Is ${tool.navTitle || tool.title} free to use?`,
      answer: `This Zubware tool is available to use in your browser. Availability of features and limits can vary by tool.`
    },
    {
      question: `How does ${tool.navTitle || tool.title} process data?`,
      answer: isNetwork
        ? `${tool.title} communicates directly with external endpoints from your browser. Data is not stored on Zubware servers.`
        : `Processing happens locally in your browser for this tool; files and inputs are not uploaded to Zubware servers.`
    },
    {
      question: `Which devices and browsers are supported?`,
      answer: `${tool.title} runs in any modern browser including Chrome, Firefox, Safari, and Edge on desktop and mobile devices.`
    }
  ];
}

function buildToolJsonLd(tool: ToolMeta, canonicalUrl: string): object {
  const categoryMap: Record<string, string> = {
    '🖼️ Image Tools': 'MultimediaApplication',
    '📄 PDF Tools': 'PDFApplication',
    '⚡ Developer Tools': 'DeveloperApplication',
    '👨‍💻 Developer Tools': 'DeveloperApplication',
    '🧮 Calculators': 'BusinessApplication',
    '🎥 Video Tools': 'MultimediaApplication',
    '🎵 Audio Tools': 'MultimediaApplication',
    '📝 Text Tools': 'UtilitiesApplication'
  };

  const appCategory = categoryMap[tool.category] || 'UtilitiesApplication';
  const cleanCategory = tool.category.replace(/^[^\w]+/, '').trim();
  const toolCat = getCategoryForTool(tool.category);
  const catItemUrl = toolCat && toolCat.slug !== 'all' ? `${DOMAIN}/category/${toolCat.slug}` : `${DOMAIN}/categories`;
  const catItemName = toolCat && toolCat.slug !== 'all' ? toolCat.defaultName : cleanCategory;
  const faqs = getToolFaqs(tool);
  const steps = getToolHowToSteps(tool);

  const schemas: any[] = [
    {
      '@type': 'WebSite',
      'name': 'Zubware',
      'url': DOMAIN
    },
    {
      '@type': 'Organization',
      'name': 'Zubware',
      'url': DOMAIN,
      'logo': `${DOMAIN}/icon.png`,
      'description': 'Zubware is a multi-tool suite offering free online browser-based tools for PDF, images, developers, and productivity.'
    },
    {
      '@type': 'WebApplication',
      'name': tool.title,
      'url': canonicalUrl,
      'operatingSystem': 'All',
      'applicationCategory': appCategory,
      'browserRequirements': 'Requires modern web browser with JavaScript support',
      'offers': {
        '@type': 'Offer',
        'price': '0',
        'priceCurrency': 'USD'
      },
      'featureList': tool.features?.join(', ') || 'Browser-Based Processing, Free',
      'description': tool.description
    },
    {
      '@type': 'BreadcrumbList',
      'itemListElement': [
        {
          '@type': 'ListItem',
          'position': 1,
          'name': 'Home',
          'item': DOMAIN
        },
        {
          '@type': 'ListItem',
          'position': 2,
          'name': catItemName,
          'item': catItemUrl
        },
        {
          '@type': 'ListItem',
          'position': 3,
          'name': tool.navTitle || tool.title,
          'item': canonicalUrl
        }
      ]
    }
  ];

  if (faqs.length > 0) {
    schemas.push({
      '@type': 'FAQPage',
      'mainEntity': faqs.map(f => ({
        '@type': 'Question',
        'name': f.question,
        'acceptedAnswer': {
          '@type': 'Answer',
          'text': f.answer
        }
      }))
    });
  }

  if (steps.length > 0) {
    schemas.push({
      '@type': 'HowTo',
      'name': getToolHowToHeading(tool),
      'description': tool.description,
      'step': steps.map((s, idx) => ({
        '@type': 'HowToStep',
        'position': idx + 1,
        'name': s.name,
        'text': s.text
      }))
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': schemas
  };
}

function buildStaticPageJsonLd(page: StaticPageMeta, canonicalUrl: string): object {
  const shortTitle = page.title.split('—')[0].trim();
  let pageType = 'WebPage';
  if (page.filename === 'about.html') pageType = 'AboutPage';
  else if (page.filename === 'contact.html') pageType = 'ContactPage';

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        'name': 'Zubware',
        'url': DOMAIN
      },
      {
        '@type': 'Organization',
        'name': 'Zubware',
        'url': DOMAIN,
        'logo': `${DOMAIN}/icon.png`,
        'description': 'Zubware is a multi-tool suite offering 300+ free online browser-based tools for PDF, images, developers, and productivity.'
      },
      {
        '@type': pageType,
        'name': page.title,
        'description': page.description,
        'url': canonicalUrl
      },
      {
        '@type': 'BreadcrumbList',
        'itemListElement': [
          {
            '@type': 'ListItem',
            'position': 1,
            'name': 'Home',
            'item': DOMAIN
          },
          {
            '@type': 'ListItem',
            'position': 2,
            'name': shortTitle,
            'item': canonicalUrl
          }
        ]
      }
    ]
  };
}

function renderStaticSiteFooter(): string {
  return `
    <footer style="margin-top: 4rem; border-top: 1px solid #e2e8f0; background-color: #f8fafc; padding: 3rem 1.5rem 2rem 1.5rem; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; font-size: 0.85rem; color: #475569;">
      <div style="max-width: 64rem; margin: 0 auto;">
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 2rem; margin-bottom: 2.5rem;">
          <div>
            <div style="font-size: 1.25rem; font-weight: 900; color: #0f172a; margin-bottom: 0.5rem; letter-spacing: -0.02em;">
              Zubware
            </div>
            <p style="font-size: 0.8rem; color: #64748b; line-height: 1.5; margin: 0 0 1rem 0;">
              ${SITE_SUMMARY}
            </p>
            <p><a href="mailto:info@zubware.com" style="color: #4f46e5; text-decoration: underline; overflow-wrap: anywhere;">info@zubware.com</a></p>
            <div style="display: inline-block; font-size: 0.7rem; font-weight: 700; color: #166534; background: #dcfce7; padding: 0.2rem 0.5rem; border-radius: 0.375rem; border: 1px solid #bbf7d0;">
              ${PROCESSING_PRIVACY_TITLE}
            </div>
            <p style="font-size: 0.8rem; line-height: 1.5;">${PROCESSING_PRIVACY_SUMMARY}</p>
            <p style="font-size: 0.8rem; line-height: 1.5;">${FREE_TOOLS_SUMMARY}</p>
          </div>
          <div>
            <h2 style="font-size: 0.85rem; font-weight: 800; color: #0f172a; text-transform: uppercase; letter-spacing: 0.05em; margin: 0 0 0.75rem 0;">
              Tool Categories
            </h2>
            <ul style="list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 0.5rem;">
              <li><a href="${DOMAIN}/category/pdf-tools" style="color: inherit; text-decoration: none;">PDF Tools &amp; Utilities</a></li>
              <li><a href="${DOMAIN}/category/image-tools" style="color: inherit; text-decoration: none;">Image &amp; Photo Tools</a></li>
              <li><a href="${DOMAIN}/category/developer-tools" style="color: inherit; text-decoration: none;">Developer Utilities</a></li>
              <li><a href="${DOMAIN}/category/design-tools" style="color: inherit; text-decoration: none;">Design &amp; Utility Tools</a></li>
              <li><a href="${DOMAIN}/category/business-tools" style="color: inherit; text-decoration: none;">Business &amp; Invoicing Tools</a></li>
              <li><a href="${DOMAIN}/categories" style="color: #4f46e5; font-weight: 700; text-decoration: none;">Explore All Categories &rarr;</a></li>
            </ul>
          </div>
          <div>
            <h2 style="font-size: 0.85rem; font-weight: 800; color: #0f172a; text-transform: uppercase; letter-spacing: 0.05em; margin: 0 0 0.75rem 0;">
              Popular Utilities
            </h2>
            <ul style="list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 0.5rem;">
              <li><a href="${DOMAIN}/pdf-merge" style="color: inherit; text-decoration: none;">PDF Merge Tool</a></li>
              <li><a href="${DOMAIN}/pdf-split" style="color: inherit; text-decoration: none;">PDF Splitter &amp; Extractor</a></li>
              <li><a href="${DOMAIN}/image-compressor" style="color: inherit; text-decoration: none;">Image Compressor</a></li>
              <li><a href="${DOMAIN}/image-converter" style="color: inherit; text-decoration: none;">Online Image Converter</a></li>
              <li><a href="${DOMAIN}/qr-generator" style="color: inherit; text-decoration: none;">QR Code Generator</a></li>
              <li><a href="${DOMAIN}/resume-builder" style="color: inherit; text-decoration: none;">ATS Resume Builder</a></li>
              <li><a href="${DOMAIN}/dashboard" style="color: #4f46e5; font-weight: 700; text-decoration: none;">User Dashboard</a></li>
            </ul>
          </div>
          <div>
            <h2 style="font-size: 0.85rem; font-weight: 800; color: #0f172a; text-transform: uppercase; letter-spacing: 0.05em; margin: 0 0 0.75rem 0;">
              Platform &amp; Legal
            </h2>
            <ul style="list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 0.5rem;">
              <li><a href="${DOMAIN}/blog" style="color: inherit; text-decoration: none;">Guides &amp; Articles</a></li>
              <li><a href="${DOMAIN}/about" style="color: inherit; text-decoration: none;">About Zubware</a></li>
              <li><a href="${DOMAIN}/contact" style="color: inherit; text-decoration: none;">Contact Us</a></li>
              <li><a href="${DOMAIN}/privacy" style="color: inherit; text-decoration: none;">Privacy Policy</a></li>
              <li><a href="${DOMAIN}/terms" style="color: inherit; text-decoration: none;">Terms of Service</a></li>
              <li><a href="${DOMAIN}/disclaimer" style="color: inherit; text-decoration: none;">Disclaimer</a></li>
              <li><a href="${DOMAIN}/help" style="color: inherit; text-decoration: none;">Help &amp; FAQ</a></li>
              <li><a href="${DOMAIN}/changelog" style="color: inherit; text-decoration: none;">Changelog</a></li>
              <li><a href="${DOMAIN}/feedback" style="color: inherit; text-decoration: none;">Send Feedback</a></li>
            </ul>
          </div>
        </div>
        <div style="border-top: 1px solid #e2e8f0; padding-top: 1.5rem; text-align: center; font-size: 0.75rem; color: #94a3b8;">
          © 2026 Zubware.com. All Rights Reserved. Tools for everyday tasks.
        </div>
      </div>
    </footer>
  `;
}

function renderStaticToolContent(tool: ToolMeta, allTools: ToolMeta[]): string {
  const cleanCategory = tool.category.replace(/^[^\w]+/, '').trim();
  const toolCat = getCategoryForTool(tool.category);
  const catItemUrl = toolCat && toolCat.slug !== 'all' ? `${DOMAIN}/category/${toolCat.slug}` : `${DOMAIN}/categories`;
  const catItemName = toolCat && toolCat.slug !== 'all' ? toolCat.defaultName : cleanCategory;
  const isNetwork = NETWORK_DEPENDENT_TOOL_IDS.has(tool.id);
  const steps = getToolHowToSteps(tool);
  const faqs = getToolFaqs(tool);

  // Workflow aware related tools
  const relatedTools = getRelatedTools(tool, allTools, 6);

  // Matching guides
  const matchingGuides = getMatchingGuidesForTool(tool, BLOG_ARTICLES, tool.id === 'gemini-watermark-remover' ? 3 : 2);

  return `
    <main class="static-tool-seo" style="max-width: 56rem; margin-left: auto; margin-right: auto; padding: 2rem 1rem; color: #1e293b; font-family: 'Plus Jakarta Sans', system-ui, sans-serif;">
      <header style="margin-bottom: 2rem;">
        <nav aria-label="Breadcrumb" style="font-size: 0.75rem; color: #64748b; margin-bottom: 0.75rem;">
          <a href="${DOMAIN}/" style="color: inherit; text-decoration: underline;">Home</a> &gt;
          <a href="${catItemUrl}" style="color: inherit; text-decoration: underline;">${escapeHtml(catItemName)}</a> &gt;
          <span aria-current="page" style="font-weight: 600;">${escapeHtml(tool.navTitle || tool.title)}</span>
        </nav>
        <h1 style="font-size: 2rem; font-weight: 800; color: #0f172a; margin-top: 0.25rem; margin-bottom: 0.5rem; line-height: 1.2;">
          ${escapeHtml(tool.title)}
        </h1>
        <p style="font-size: 0.95rem; color: #475569; line-height: 1.6; margin-top: 0.5rem;">
          ${escapeHtml(tool.description)}
        </p>
        ${tool.id === 'gst-invoice-generator' ? renderToStaticMarkup(createElement(GstInvoiceIntro)) : ''}
      </header>

      ${tool.id === 'gemini-watermark-remover' ? renderToStaticMarkup(createElement(GeminiWatermarkDemo)) : ''}

      <section style="margin-bottom: 2rem; padding: 1.5rem; background-color: #f8fafc; border-radius: 1rem; border: 1px solid #e2e8f0;">
        <h2 style="font-size: 1.25rem; font-weight: 700; color: #0f172a; margin-bottom: 0.75rem;">
          About this tool
        </h2>
        <p style="font-size: 0.875rem; color: #334155; line-height: 1.6; margin-bottom: 1rem;">
          ${escapeHtml(getToolIntroParagraph(tool))}
        </p>
        ${tool.features && tool.features.length > 0 ? `
        <h3 style="font-size: 0.8rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #475569; margin-bottom: 0.5rem;">
          Key Features
        </h3>
        <ul style="margin: 0 0 1rem 1.25rem; padding: 0; font-size: 0.875rem; color: #334155; line-height: 1.6;">
          ${tool.features.map(f => `<li style="margin-bottom: 0.25rem;">${escapeHtml(f)}</li>`).join('\n          ')}
        </ul>` : ''}
        <h3 style="font-size: 0.8rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #475569; margin-bottom: 0.25rem;">
          How your data is processed
        </h3>
        <p style="font-size: 0.875rem; color: #334155; line-height: 1.6; margin: 0;">
          ${escapeHtml(toolProcessingNotice(tool.id))}
        </p>
      </section>

      <section style="margin-bottom: 2rem;">
        <h2 style="font-size: 1.25rem; font-weight: 700; color: #0f172a; margin-bottom: 1rem;">
          ${escapeHtml(getToolHowToHeading(tool))}
        </h2>
        <ol style="margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 0.75rem;">
          ${steps.map((s, idx) => `
          <li style="padding: 1rem 1.25rem; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 0.75rem;">
            <h3 style="font-size: 0.95rem; font-weight: 700; color: #0f172a; margin: 0 0 0.25rem 0;">
              ${idx + 1}. ${escapeHtml(s.name)}
            </h3>
            <p style="font-size: 0.85rem; color: #475569; margin: 0; line-height: 1.5;">
              ${escapeHtml(s.text)}
            </p>
          </li>`).join('\n          ')}
        </ol>
      </section>

      ${tool.id === 'poshan-calculator' ? renderToStaticMarkup(createElement(PoshanGrowthGuide)) : ''}
      ${tool.id === 'kmz-asset-checker' ? renderToStaticMarkup(createElement(KmzAuditGuide)) : ''}
      ${tool.id === 'photo-backup-verifier' ? renderToStaticMarkup(createElement(PhotoBackupGuide)) : ''}
      ${tool.id === 'imessage-to-pdf' ? renderToStaticMarkup(createElement(IMessagePdfGuide)) : ''}
      ${tool.id === 'xfa-pdf-viewer' ? renderToStaticMarkup(createElement(XfaPdfGuide)) : ''}
      ${tool.id === 'video-metadata-remover' ? renderToStaticMarkup(createElement(VideoMetadataGuide)) : ''}
      ${renderToStaticMarkup(createElement(SearchQuestionGuide, { toolId: tool.id }))}
      ${tool.id === 'image-resizer' || tool.id === 'signature-resizer'
        ? renderToStaticMarkup(createElement(GdsResizeGuide, { kind: tool.id === 'image-resizer' ? 'photo' : 'signature' })) : ''}
      ${getStaticImageToolSectionHtml(tool.id, DOMAIN)}
      ${getStaticVideoBusinessSectionHtml(tool.id, DOMAIN)}
      ${getStaticPdfToolSectionHtml(tool.id, DOMAIN)}
      ${getStaticDesignUtilitySecuritySectionHtml(tool.id, DOMAIN)}
      ${tool.id === 'age-calculator' ? renderToStaticMarkup(createElement(AgeCalculationExamples)) : ''}
      ${tool.id === 'qr-code-decoder' ? renderToStaticMarkup(createElement(QrDecoderGuide)) : ''}
      ${renderToStaticMarkup(createElement(PriorityToolExamples, {toolId: tool.id}))}
      ${tool.id === 'signature-resizer' ? renderToStaticMarkup(createElement(SignatureResizeGuide)) : ''}
      ${tool.id === 'attendance-calculator' ? renderToStaticMarkup(createElement(AttendanceGuide)) : ''}
      ${tool.id === 'cash-denomination-calculator' ? renderToStaticMarkup(createElement(CashClosingGuide)) : ''}
      ${tool.id === 'photo-signature-joiner' ? renderToStaticMarkup(createElement(PhotoSignatureGuide)) : ''}
      ${tool.id === 'photo-name-date-joiner' ? renderToStaticMarkup(createElement(PhotoNameDateGuide)) : ''}

      ${tool.id === 'image-compressor' ? `
      <section style="margin-bottom: 2rem; padding: 1.5rem; background-color: #f8fafc; border-radius: 1rem; border: 1px solid #e2e8f0;">
        <h2 style="font-size: 1.25rem; font-weight: 700; color: #0f172a; margin-bottom: 0.75rem;">
          Photo Ka Size Kaise Kam Kare? (Reduce Photo Size to 20KB, 50KB or 100KB)
        </h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1rem; margin-top: 1rem;">
          <div style="background: #ffffff; padding: 1.25rem; border-radius: 0.75rem; border: 1px solid #e2e8f0;">
            <h3 style="font-size: 1rem; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 0.5rem;">
              Compress Images for Government &amp; Exam Portals
            </h3>
            <p style="font-size: 0.85rem; color: #475569; line-height: 1.6; margin: 0;">
              Upload requirements vary by portal and recruitment year. Read the current official instructions for file format, dimensions, and size range. Choose the matching target, then check readability and the downloaded file size; a preset does not guarantee acceptance.
            </p>
          </div>
          <div style="background: #ffffff; padding: 1.25rem; border-radius: 0.75rem; border: 1px solid #e2e8f0;">
            <h3 style="font-size: 1rem; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 0.5rem;">
              Mobile Mein Photo Ka Size Kaise Kam Kare?
            </h3>
            <p style="font-size: 0.85rem; color: #475569; line-height: 1.6; margin: 0;">
              Aap apne Android ya iPhone browser (Chrome, Safari) mein bina kisi app ke photo compress kar sakte hain. Gallery se photo select karein, 20KB ya 50KB target size chunein, aur Compress par click karein. Files aapke phone ke browser memory mein process hoti hain aur turant download ho jati hain.
            </p>
          </div>
          <div style="background: #ffffff; padding: 1.25rem; border-radius: 0.75rem; border: 1px solid #e2e8f0;">
            <h3 style="font-size: 1rem; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 0.5rem;">
              Reduce JPG, PNG &amp; WebP File Size
            </h3>
            <p style="font-size: 0.85rem; color: #475569; line-height: 1.6; margin: 0;">
              Choose JPG, PNG or WebP. JPG and WebP offer adjustable lossy quality; PNG preserves transparency but reaching a small limit may require reducing dimensions. Savings depend on the original image and selected format. Inspect the actual output size and readability.
            </p>
          </div>
          <div style="background: #ffffff; padding: 1.25rem; border-radius: 0.75rem; border: 1px solid #e2e8f0;">
            <h3 style="font-size: 1rem; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 0.5rem;">
              100% Client-Side Privacy (Zero Server Uploads)
            </h3>
            <p style="font-size: 0.85rem; color: #475569; line-height: 1.6; margin: 0;">
              Your personal photographs, ID documents, and signatures are processed entirely in your device's browser memory via HTML5 Canvas and WebAssembly. No files are ever sent to remote cloud servers, ensuring complete document confidentiality.
            </p>
          </div>
        </div>
      </section>` : ''}

      ${tool.id === 'pdf-compressor' ? `
      <section style="margin-bottom: 2rem; padding: 1.5rem; background-color: #f8fafc; border-radius: 1rem; border: 1px solid #e2e8f0;">
        <h2 style="font-size: 1.25rem; font-weight: 700; color: #0f172a; margin-bottom: 0.75rem;">
          PDF Ka Size Kaise Kam Kare? (How to Reduce PDF File Size Online)
        </h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1rem; margin-top: 1rem;">
          <div style="background: #ffffff; padding: 1.25rem; border-radius: 0.75rem; border: 1px solid #e2e8f0;">
            <h3 style="font-size: 1rem; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 0.5rem;">
              Compress PDFs for Exam Portals, Job Forms &amp; Admissions
            </h3>
            <p style="font-size: 0.85rem; color: #475569; line-height: 1.6; margin: 0;">
              Many online application systems—such as government recruitment portals (UPSC, SSC, State PSC, IBPS, Railways), university admissions, and visa processing services—enforce strict document upload ceilings (typically 1 MB, 2 MB, or 5 MB). Try sample PDF loads a fictional three-page document with selectable text, so you can test the workflow without a personal file. Choose a preset or set a custom KB target. Compare the actual output size with the receiving portal's requirements. Targets are not guaranteed; if pages are rebuilt as images, selectable text, links and form fields may be lost.
            </p>
          </div>
          <div style="background: #ffffff; padding: 1.25rem; border-radius: 0.75rem; border: 1px solid #e2e8f0;">
            <h3 style="font-size: 1rem; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 0.5rem;">
              Mobile Mein PDF Ka Size Kaise Kam Kare?
            </h3>
            <p style="font-size: 0.85rem; color: #475569; line-height: 1.6; margin: 0;">
              Aap apne smartphone browser (Chrome ya Safari) mein Zubware open karein. Phone storage ya Files app se PDF document select karein, Recommended, Extreme ya custom KB target chunein, phir Compress PDF Now tap karein. Processing browser mein hoti hai. Result size aur readability check karein.
            </p>
          </div>
          <div style="background: #ffffff; padding: 1.25rem; border-radius: 0.75rem; border: 1px solid #e2e8f0;">
            <h3 style="font-size: 1rem; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 0.5rem;">
              Understanding Compression Levels: Recommended, Extreme &amp; Light
            </h3>
            <p style="font-size: 0.85rem; color: #475569; line-height: 1.6; margin: 0;">
              Recommended aims for 50% reduction, Extreme for 70%, and Light for 30%. Actual savings vary. Review the result notice: if the PDF is already optimized, the original may be retained; image rebuilding may remove selectable text.
            </p>
          </div>
          <div style="background: #ffffff; padding: 1.25rem; border-radius: 0.75rem; border: 1px solid #e2e8f0;">
            <h3 style="font-size: 1rem; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 0.5rem;">
              100% Client-Side Privacy (Zero Server Uploads)
            </h3>
            <p style="font-size: 0.85rem; color: #475569; line-height: 1.6; margin: 0;">
              Your confidential legal agreements, bank statements, tax documents, and academic records are processed 100% locally inside your browser memory using client-side JavaScript and WebAssembly. No files are ever uploaded to remote servers or stored in the cloud.
            </p>
          </div>
        </div>
      </section>` : ''}

      ${tool.id === 'qr-generator' ? `
      <section style="margin-bottom: 2rem; padding: 1.5rem; background-color: #f8fafc; border-radius: 1rem; border: 1px solid #e2e8f0;">
        <h2 style="font-size: 1.25rem; font-weight: 700; color: #0f172a; margin-bottom: 0.75rem;">
          QR Code Kaise Banaye? (How to Create a QR Code Online)
        </h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1rem; margin-top: 1rem;">
          <div style="background: #ffffff; padding: 1.25rem; border-radius: 0.75rem; border: 1px solid #e2e8f0;">
            <h3 style="font-size: 1rem; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 0.5rem;">
              Create a QR Code From a URL or Website Link
            </h3>
            <p style="font-size: 0.85rem; color: #475569; line-height: 1.6; margin: 0;">
              Whether you need a QR code for your business website, portfolio, Google Drive document, YouTube video, or restaurant menu, generating one takes seconds. Simply paste your complete web link into the input box. The matrix updates with static encoding that has no built-in expiry. Your linked website must remain available and accessible.
            </p>
          </div>
          <div style="background: #ffffff; padding: 1.25rem; border-radius: 0.75rem; border: 1px solid #e2e8f0;">
            <h3 style="font-size: 1rem; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 0.5rem;">
              QR Code Kaise Banaye? (Website Link &amp; Text Guide)
            </h3>
            <p style="font-size: 0.85rem; color: #475569; line-height: 1.6; margin: 0;">
              Website link ya text ka QR code banana behad aasan hai: Content tab mein apni link ya text enter karein, Design tab mein custom colors ya center logo choose karein, live preview ko phone camera se scan karke test karein, aur PNG, Vector SVG, ya PDF format mein save karein. Poora process aapke browser mein bina signup ke hota hai.
            </p>
          </div>
          <div style="background: #ffffff; padding: 1.25rem; border-radius: 0.75rem; border: 1px solid #e2e8f0;">
            <h3 style="font-size: 1rem; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 0.5rem;">
              High-Resolution PNG, Scalable SVG &amp; Print-Ready PDF
            </h3>
            <p style="font-size: 0.85rem; color: #475569; line-height: 1.6; margin: 0;">
              Export crisp raster PNG images for digital screens, presentations, and social media. Download scalable vector SVG files for professional commercial printing, merchandise, and signage without pixelation. Print instant A4 PDF sheets for counter displays and event tables.
            </p>
          </div>
          <div style="background: #ffffff; padding: 1.25rem; border-radius: 0.75rem; border: 1px solid #e2e8f0;">
            <h3 style="font-size: 1rem; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 0.5rem;">
              100% Client-Side Privacy (Zero Server Storage &amp; No Watermark)
            </h3>
            <p style="font-size: 0.85rem; color: #475569; line-height: 1.6; margin: 0;">
              Zubware generates and tests the selected QR payload in your browser without uploading it. History is optional and off by default; anyone with your QR image can read its encoded content. Scan the downloaded code before printing. A static code does not keep a deleted or restricted destination working.
            </p>
          </div>
        </div>
        <div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid #e2e8f0;">
          <h3 style="font-size: 0.85rem; font-weight: 700; color: #0f172a; margin-bottom: 0.5rem;">
            Explore Related Tools &amp; Security Guides:
          </h3>
          <div style="display: flex; flex-wrap: wrap; gap: 0.75rem; font-size: 0.8rem;">
            <a href="${DOMAIN}/category/generators" style="color: #4f46e5; text-decoration: underline;">Online Generator Tools</a>
            <span>•</span>
            <a href="${DOMAIN}/barcode-generator" style="color: #4f46e5; text-decoration: underline;">Free Barcode Generator</a>
            <span>•</span>
            <a href="${DOMAIN}/qr-code-safety-checker" style="color: #4f46e5; text-decoration: underline;">QR Code Safety Checker</a>
            <span>•</span>
            <a href="${DOMAIN}/blog/qr-code-security-phishing-prevention" style="color: #4f46e5; text-decoration: underline;">QR Security &amp; Quishing Guide</a>
          </div>
        </div>
      </section>` : ''}

      ${tool.id === 'resume-builder' ? `
      <section style="margin-bottom: 2rem; padding: 1.5rem; background-color: #f8fafc; border-radius: 1rem; border: 1px solid #e2e8f0;">
        <h2 style="font-size: 1.25rem; font-weight: 700; color: #0f172a; margin-bottom: 0.75rem;">
          Resume Kaise Banaye? (How to Build a Professional Resume Online)
        </h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1rem; margin-top: 1rem;">
          <div style="background: #ffffff; padding: 1.25rem; border-radius: 0.75rem; border: 1px solid #e2e8f0;">
            <h3 style="font-size: 1rem; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 0.5rem;">
              ATS-Friendly Resume Formatting
            </h3>
            <p style="font-size: 0.85rem; color: #475569; line-height: 1.6; margin: 0;">
              Most corporate job applications are parsed by Applicant Tracking Systems (ATS) like Workday, Taleo, and Lever before human review. Zubware Resume Builder formats your document with clean linear structures, standard heading hierarchies (Summary, Experience, Education, Skills), and clean fonts so automated screening systems parse your qualifications seamlessly.
            </p>
          </div>
          <div style="background: #ffffff; padding: 1.25rem; border-radius: 0.75rem; border: 1px solid #e2e8f0;">
            <h3 style="font-size: 1rem; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 0.5rem;">
              Mobile Aur PC Par Resume Kaise Banaye?
            </h3>
            <p style="font-size: 0.85rem; color: #475569; line-height: 1.6; margin: 0;">
              Apne mobile ya PC browser mein Zubware open karein: (1) Contact details, job title aur summary fill karein, (2) Work experience aur education mein key bullet points enter karein, (3) Templates tab se Modern ya Classic design chunein, aur (4) Download PDF par tap karke print-ready CV save karein. Kisi account registration ya subscription ki zaroorat nahi hai.
            </p>
          </div>
          <div style="background: #ffffff; padding: 1.25rem; border-radius: 0.75rem; border: 1px solid #e2e8f0;">
            <h3 style="font-size: 1rem; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 0.5rem;">
              Resume Format For Freshers &amp; Career Starters
            </h3>
            <p style="font-size: 0.85rem; color: #475569; line-height: 1.6; margin: 0;">
              Freshers and college graduates can highlight education, academic projects, technical skill pills, and internships ahead of professional work history. Use the section order tool to prioritize your strengths and click 'Load Sample' to review pre-formatted bullet points demonstrating strong action verbs and quantifiable results.
            </p>
          </div>
          <div style="background: #ffffff; padding: 1.25rem; border-radius: 0.75rem; border: 1px solid #e2e8f0;">
            <h3 style="font-size: 1rem; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 0.5rem;">
              100% Client-Side Privacy (Zero Server Storage)
            </h3>
            <p style="font-size: 0.85rem; color: #475569; line-height: 1.6; margin: 0;">
              Unlike commercial resume platforms that lock your download behind an unexpected trial paywall or sell your contact data, Zubware operates 100% locally in your browser memory. Your resumes are auto-saved in your device's localStorage, completely free, with no watermarks and zero server uploads.
            </p>
          </div>
        </div>
        <div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid #e2e8f0;">
          <h3 style="font-size: 0.85rem; font-weight: 700; color: #0f172a; margin-bottom: 0.5rem;">
            Explore Related Career &amp; Resume Optimization Tools:
          </h3>
          <div style="display: flex; flex-wrap: wrap; gap: 0.75rem; font-size: 0.8rem;">
            <a href="${DOMAIN}/ats-resume-checker" style="color: #4f46e5; text-decoration: underline;">ATS Resume Checker</a>
            <span>•</span>
            <a href="${DOMAIN}/cover-letter-builder" style="color: #4f46e5; text-decoration: underline;">Cover Letter Builder</a>
            <span>•</span>
            <a href="${DOMAIN}/cv-builder" style="color: #4f46e5; text-decoration: underline;">Free CV Maker</a>
            <span>•</span>
            <a href="${DOMAIN}/resume-keyword-optimizer" style="color: #4f46e5; text-decoration: underline;">Resume Keyword Optimizer</a>
          </div>
        </div>
      </section>` : ''}

      ${tool.id === 'ats-resume-checker' ? `
      <section style="margin-bottom: 2rem; padding: 1.5rem; background-color: #f8fafc; border-radius: 1rem; border: 1px solid #e2e8f0;">
        <h2 style="font-size: 1.25rem; font-weight: 700; color: #0f172a; margin-bottom: 0.75rem;">
          Resume ATS Score Kaise Check Kare? (How to Check Your ATS Compatibility Online)
        </h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1rem; margin-top: 1rem;">
          <div style="background: #ffffff; padding: 1.25rem; border-radius: 0.75rem; border: 1px solid #e2e8f0;">
            <h3 style="font-size: 1rem; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 0.5rem;">
              What Is an ATS Resume Checker?
            </h3>
            <p style="font-size: 0.85rem; color: #475569; line-height: 1.6; margin: 0;">
              An Applicant Tracking System (ATS) is recruitment software (such as Workday, Taleo, Greenhouse, and Lever) used by employers to parse, filter, and score candidate resumes against job criteria. Zubware ATS Resume Checker scans your resume text against real job postings to measure parsing scannability and keyword alignment before human recruiters review your file.
            </p>
          </div>
          <div style="background: #ffffff; padding: 1.25rem; border-radius: 0.75rem; border: 1px solid #e2e8f0;">
            <h3 style="font-size: 1rem; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 0.5rem;">
              What Does an ATS Resume Score Mean?
            </h3>
            <p style="font-size: 0.85rem; color: #475569; line-height: 1.6; margin: 0;">
              Your overall ATS Match Score (0–100%) represents a multi-pillar calculation: Hard Technical Skills (45%), Title &amp; Experience Alignment (25%), Soft Skills &amp; Leadership (15%), and Contact &amp; Formatting Safety (15%). The weights are a tool-specific heuristic, not employer thresholds. Enter selected skills to calculate direct text coverage for any role. The retail example matches two of four selected terms (50%), not a hiring prediction.
            </p>
          </div>
          <div style="background: #ffffff; padding: 1.25rem; border-radius: 0.75rem; border: 1px solid #e2e8f0;">
            <h3 style="font-size: 1rem; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 0.5rem;">
              Resume ATS Score Kaise Check Kare?
            </h3>
            <p style="font-size: 0.85rem; color: #475569; line-height: 1.6; margin: 0;">
              Apne mobile ya PC browser mein Zubware kholein: (1) PDF upload karein ya resume text paste karein, (2) Targeted vacancy ka job title aur full description enter karein, (3) Scan ATS Match Compatibility par tap karein, aur (4) Overall score, matched skills, aur missing keywords review karein.
            </p>
          </div>
          <div style="background: #ffffff; padding: 1.25rem; border-radius: 0.75rem; border: 1px solid #e2e8f0;">
            <h3 style="font-size: 1rem; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 0.5rem;">
              100% Client-Side Privacy (Zero Server Storage)
            </h3>
            <p style="font-size: 0.85rem; color: #475569; line-height: 1.6; margin: 0;">
              Your resume contains confidential contact details, phone numbers, and career history. Zubware executes all PDF text extraction, parsing, and scoring 100% locally in your device browser with zero server uploads.
            </p>
          </div>
        </div>
        <div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid #e2e8f0;">
          <h3 style="font-size: 0.85rem; font-weight: 700; color: #0f172a; margin-bottom: 0.5rem;">
            Explore Related Career &amp; Application Tools:
          </h3>
          <div style="display: flex; flex-wrap: wrap; gap: 0.75rem; font-size: 0.8rem;">
            <a href="${DOMAIN}/resume-builder" style="color: #4f46e5; text-decoration: underline;">Free Resume Builder</a>
            <span>•</span>
            <a href="${DOMAIN}/resume-keyword-optimizer" style="color: #4f46e5; text-decoration: underline;">Resume Keyword Optimizer</a>
            <span>•</span>
            <a href="${DOMAIN}/cover-letter-builder" style="color: #4f46e5; text-decoration: underline;">Cover Letter Builder</a>
            <span>•</span>
            <a href="${DOMAIN}/cv-builder" style="color: #4f46e5; text-decoration: underline;">Free CV Maker</a>
          </div>
        </div>
      </section>` : ''}

      ${tool.id === 'learning-licence-mock-test' ? `
      <section style="margin-bottom: 2rem; padding: 1.5rem; background-color: #f8fafc; border-radius: 1rem; border: 1px solid #e2e8f0;">
        <h2 style="font-size: 1.25rem; font-weight: 700; color: #0f172a; margin-bottom: 0.75rem;">
          Learning Licence Mock Test Online — RTO Test Questions &amp; Road Rules Guide
        </h2>
        <div style="padding: 1rem; background-color: #fffbeb; border: 1px solid #fde68a; border-radius: 0.75rem; margin-bottom: 1.25rem; font-size: 0.85rem; color: #92400e; line-height: 1.6;">
          <strong>Important Government Disclaimer:</strong> Zubware is an independent educational practice platform and is not affiliated with the Ministry of Road Transport and Highways (MoRTH), Parivahan Sewa, Sarathi portal, or any State RTO. This mock test is for study and preparation purposes only. Passing this practice test does not guarantee passing the official government test or issue any official licence. Verify official procedures at <a href="https://parivahan.gov.in" target="_blank" rel="noopener noreferrer" style="color: #b45309; font-weight: 700; text-decoration: underline;">parivahan.gov.in</a>.
        </div>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1rem;">
          <div style="background: #ffffff; padding: 1.25rem; border-radius: 0.75rem; border: 1px solid #e2e8f0;">
            <h3 style="font-size: 1rem; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 0.5rem;">
              What Is a Learning Licence (LL) Mock Test?
            </h3>
            <p style="font-size: 0.85rem; color: #475569; line-height: 1.6; margin: 0;">
              Before obtaining a permanent driving licence in India, applicants must pass a computer-based Learner's Licence (LL / LLR) examination testing basic traffic laws, mandatory road signs, and safe driving protocols under the Motor Vehicles Act. Zubware's simulator provides 40+ verified exam questions in bilingual English and Hindi with an optional 15-minute timer and instant answer reviews.
            </p>
          </div>
          <div style="background: #ffffff; padding: 1.25rem; border-radius: 0.75rem; border: 1px solid #e2e8f0;">
            <h3 style="font-size: 1rem; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 0.5rem;">
              Three Classes of Indian Traffic Signs
            </h3>
            <p style="font-size: 0.85rem; color: #475569; line-height: 1.6; margin: 0;">
              1. <strong>Mandatory Signs:</strong> Circular with red borders (Stop, Speed Limit, No Entry) that are legally enforceable. 2. <strong>Cautionary Signs:</strong> Triangular with red borders (Narrow Bridge, School Ahead, Sharp Curve) warning of upcoming hazards. 3. <strong>Informatory Signs:</strong> Rectangular blue/green signs (Hospital, Petrol Pump) providing facility locations.
            </p>
          </div>
          <div style="background: #ffffff; padding: 1.25rem; border-radius: 0.75rem; border: 1px solid #e2e8f0;">
            <h3 style="font-size: 1rem; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 0.5rem;">
              Common Traps in the RTO Exam
            </h3>
            <p style="font-size: 0.85rem; color: #475569; line-height: 1.6; margin: 0;">
              A flashing red signal mandates a complete stop before proceeding, while flashing yellow permits proceeding with caution. Overtaking on the left is only legal when the vehicle ahead signals a right turn. Inside roundabouts, circulating traffic always holds right of way over entering vehicles.
            </p>
          </div>
          <div style="background: #ffffff; padding: 1.25rem; border-radius: 0.75rem; border: 1px solid #e2e8f0;">
            <h3 style="font-size: 1rem; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 0.5rem;">
              State-Wise Context &amp; Verification
            </h3>
            <p style="font-size: 0.85rem; color: #475569; line-height: 1.6; margin: 0;">
              Candidates preparing for tests across Uttar Pradesh (UP), Bihar, Maharashtra, Rajasthan, Delhi, Madhya Pradesh, Gujarat, Haryana, and other states face uniform national traffic laws, but passing thresholds (usually 60%) and computerized interface languages may differ by regional transport office. Always check your state transport portal for local procedures.
            </p>
          </div>
        </div>
        <div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid #e2e8f0;">
          <h3 style="font-size: 0.85rem; font-weight: 700; color: #0f172a; margin-bottom: 0.5rem;">
            Explore Related Application Tools:
          </h3>
          <div style="display: flex; flex-wrap: wrap; gap: 0.75rem; font-size: 0.8rem;">
            <a href="${DOMAIN}/photo-signature-joiner" style="color: #4f46e5; text-decoration: underline;">Photo &amp; Signature Joiner</a>
            <span>•</span>
            <a href="${DOMAIN}/signature-resizer" style="color: #4f46e5; text-decoration: underline;">Signature Resizer</a>
            <span>•</span>
            <a href="${DOMAIN}/passport-photo-maker" style="color: #4f46e5; text-decoration: underline;">Passport Photo Maker</a>
            <span>•</span>
            <a href="${DOMAIN}/age-calculator" style="color: #4f46e5; text-decoration: underline;">Age Calculator</a>
          </div>
        </div>
      </section>` : ''}

      ${tool.id === 'scientific-calculator' ? `
      <section style="margin-bottom: 2rem; padding: 1.5rem; background-color: #f8fafc; border-radius: 1rem; border: 1px solid #e2e8f0;">
        <h2 style="font-size: 1.25rem; font-weight: 700; color: #0f172a; margin-bottom: 0.75rem;">
          Online Scientific Calculator — Formulas, Functions &amp; Trigonometry Guide
        </h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1rem; margin-top: 1rem;">
          <div style="background: #ffffff; padding: 1.25rem; border-radius: 0.75rem; border: 1px solid #e2e8f0;">
            <h3 style="font-size: 1rem; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 0.5rem;">
              What Is a Scientific Calculator?
            </h3>
            <p style="font-size: 0.85rem; color: #475569; line-height: 1.6; margin: 0;">
              A scientific calculator evaluates complex multi-step expressions in algebra, trigonometry, logarithms, roots, and physics. Built with a safe Shunting-Yard parser, Zubware Scientific Calculator strictly adheres to algebraic operator precedence (PEMDAS / BODMAS) rather than evaluating keystrokes from left to right.
            </p>
          </div>
          <div style="background: #ffffff; padding: 1.25rem; border-radius: 0.75rem; border: 1px solid #e2e8f0;">
            <h3 style="font-size: 1rem; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 0.5rem;">
              Degrees (DEG) vs Radians (RAD)
            </h3>
            <p style="font-size: 0.85rem; color: #475569; line-height: 1.6; margin: 0;">
              In Degree mode, angles are measured on a 360° circle (sin(30°) = 0.5, tan(45°) = 1). In Radian mode, angles correspond to unit circle arc length where 2π radians = 360° (sin(π/6) = 0.5, cos(π) = -1). Click the DEG/RAD badge on display to toggle angle modes before trigonometric evaluations.
            </p>
          </div>
          <div style="background: #ffffff; padding: 1.25rem; border-radius: 0.75rem; border: 1px solid #e2e8f0;">
            <h3 style="font-size: 1rem; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 0.5rem;">
              Logarithms &amp; Exponential Math
            </h3>
            <p style="font-size: 0.85rem; color: #475569; line-height: 1.6; margin: 0;">
              Common log (log₁₀) computes base-10 powers (e.g. log(100) = 2, because 10² = 100), widely used in acoustics (dB) and chemistry (pH). Natural log (ln) computes base-e powers using Euler's constant e ≈ 2.71828 (e.g. ln(e) = 1), essential for calculus, growth, and decay formulas.
            </p>
          </div>
          <div style="background: #ffffff; padding: 1.25rem; border-radius: 0.75rem; border: 1px solid #e2e8f0;">
            <h3 style="font-size: 1rem; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 0.5rem;">
              Powers, Roots &amp; Memory Registers
            </h3>
            <p style="font-size: 0.85rem; color: #475569; line-height: 1.6; margin: 0;">
              Easily compute powers (xʸ), square roots (√x), and factorials (n! e.g. 5! = 120). Manage running totals with memory registers: MC (clear), MR (recall), M+ (add), and M- (subtract). All calculations are stored locally in your browser history with one-click reload.
            </p>
          </div>
        </div>
        <div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid #e2e8f0;">
          <h3 style="font-size: 0.85rem; font-weight: 700; color: #0f172a; margin-bottom: 0.5rem;">
            Explore Related Calculation &amp; Academic Tools:
          </h3>
          <div style="display: flex; flex-wrap: wrap; gap: 0.75rem; font-size: 0.8rem;">
            <a href="${DOMAIN}/percentage-calculator" style="color: #4f46e5; text-decoration: underline;">Percentage Calculator</a>
            <span>•</span>
            <a href="${DOMAIN}/college-gpa-calculator" style="color: #4f46e5; text-decoration: underline;">College GPA Calculator</a>
            <span>•</span>
            <a href="${DOMAIN}/age-calculator" style="color: #4f46e5; text-decoration: underline;">Age Calculator</a>
            <span>•</span>
            <a href="${DOMAIN}/cement-calculator" style="color: #4f46e5; text-decoration: underline;">Cement Concrete Calculator</a>
          </div>
        </div>
      </section>` : ''}

      ${faqs.length > 0 ? `
      <section style="margin-bottom: 2rem;">
        <h2 style="font-size: 1.25rem; font-weight: 700; color: #0f172a; margin-bottom: 1rem;">
          Frequently Asked Questions
        </h2>
        <div style="display: flex; flex-direction: column; gap: 0.75rem;">
          ${faqs.map(f => `
          <div style="padding: 1rem 1.25rem; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 0.75rem;">
            <h3 style="font-size: 0.95rem; font-weight: 700; color: #0f172a; margin: 0 0 0.25rem 0;">
              ${escapeHtml(f.question)}
            </h3>
            <p style="font-size: 0.85rem; color: #475569; margin: 0; line-height: 1.5;">
              ${escapeHtml(f.answer)}
            </p>
          </div>`).join('\n          ')}
        </div>
      </section>` : ''}

      ${relatedTools.length > 0 ? `
      <section style="margin-bottom: 2rem;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h2 style="font-size: 1.25rem; font-weight: 700; color: #0f172a; margin: 0;">
            Related Free Tools
          </h2>
          <a href="${DOMAIN}/categories" style="font-size: 0.85rem; color: #4f46e5; font-weight: 600; text-decoration: underline;">
            Explore All Categories &rarr;
          </a>
        </div>
        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 0.75rem;">
          ${relatedTools.map(rel => `
          <a href="${DOMAIN}${getToolCanonicalPath(rel)}" style="display: block; padding: 0.875rem 1rem; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 0.75rem; text-decoration: none; color: inherit;">
            <div style="font-size: 0.9rem; font-weight: 700; color: #4f46e5; margin-bottom: 0.25rem;">
              ${escapeHtml(rel.title)}
            </div>
            <div style="font-size: 0.75rem; color: #64748b; line-height: 1.4; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;">
              ${escapeHtml(rel.description)}
            </div>
          </a>`).join('\n          ')}
        </div>
      </section>` : ''}

      ${matchingGuides.length > 0 ? `
      <section style="margin-top: 2rem; padding: 1.5rem; background-color: #eef2ff; border-radius: 1rem; border: 1px solid #c7d2fe;">
        <h2 style="font-size: 1.15rem; font-weight: 800; color: #312e81; margin-top: 0; margin-bottom: 0.5rem;">
          Helpful Guides &amp; Tutorials
        </h2>
        <p style="font-size: 0.85rem; color: #4338ca; margin-bottom: 1rem;">
          Deepen your understanding with our in-depth technical guides:
        </p>
        <div style="display: flex; flex-direction: column; gap: 0.75rem;">
          ${matchingGuides.map(guide => `
          <a href="${DOMAIN}${guide.canonicalPath}" style="display: block; padding: 1rem; background: #ffffff; border-radius: 0.75rem; text-decoration: none; border: 1px solid #e0e7ff;">
            <div style="font-size: 0.75rem; font-weight: 700; color: #4f46e5; text-transform: uppercase;">${escapeHtml(guide.category)}</div>
            <div style="font-size: 0.95rem; font-weight: 700; color: #0f172a; margin: 0.25rem 0;">${escapeHtml(guide.title)}</div>
            <div style="font-size: 0.8rem; color: #64748b;">${escapeHtml(guide.excerpt)}</div>
          </a>`).join('\n          ')}
        </div>
      </section>` : ''}
    </main>
    ${renderStaticSiteFooter()}`;
}

function renderStaticPageContent(page: StaticPageMeta): string {
  const shortTitle = page.title.split('—')[0].trim();
  let specificBody = '';

  switch (page.filename) {
    case 'about.html':
      specificBody = `
        <section style="margin-bottom: 2rem;">
          <h2 style="font-size: 1.4rem; font-weight: 800; color: #0f172a; margin-bottom: 0.75rem;">Our Mission: Speed, Privacy &amp; Zero Barriers</h2>
          <p style="font-size: 0.95rem; color: #334155; line-height: 1.7; margin-bottom: 1rem;">
            Zubware offers ${TOOLS_DATA.length} free web utilities for everyday image, document, calculation and productivity tasks. Many tools run locally in your browser; features that use an online service explain the processing choice. Website measurement and browser storage are described in our Privacy Policy.
          </p>
          <h2 style="font-size: 1.4rem; font-weight: 800; color: #0f172a; margin-bottom: 0.75rem;">Browser-Based Processing &amp; Local Privacy</h2>
          <p style="font-size: 0.95rem; color: #334155; line-height: 1.7; margin-bottom: 1rem;">
            Files and inputs processed by local tools are not uploaded to Zubware servers. Background Remover also offers optional online Smart AI Removal after consent, and publishing a wedding invitation stores a separate online copy. Check each tool's processing notice and our Privacy Policy before using an online feature.
          </p>
          <h2>Maintainer and Corrections</h2><p>${escapeHtml(ABOUT_QUALITY)}</p><p>${escapeHtml(REPORT_A_PROBLEM)}</p>
          <h2 style="font-size: 1.4rem; font-weight: 800; color: #0f172a; margin-bottom: 0.75rem;">Comprehensive Multi-Tool Ecosystem</h2>
          <p style="font-size: 0.95rem; color: #334155; line-height: 1.7; margin-bottom: 1.5rem;">
            Our tool suite spans 13 specialized domains, including PDF manipulation, media encoding, developer decoding, career resume formatting, and financial calculators.
          </p>
          <div style="display: flex; gap: 1rem; flex-wrap: wrap;">
            <a href="${DOMAIN}/categories" style="padding: 0.75rem 1.5rem; background: #4f46e5; color: #ffffff; font-weight: 700; text-decoration: none; border-radius: 0.75rem;">Browse All Categories &rarr;</a>
            <a href="${DOMAIN}/blog" style="padding: 0.75rem 1.5rem; background: #ffffff; color: #4f46e5; font-weight: 700; text-decoration: none; border-radius: 0.75rem; border: 1px solid #c7d2fe;">Technical Guides &rarr;</a>
          </div>
        </section>`;
      break;

    case 'privacy.html':
      specificBody = `
        <p>Last reviewed: ${SITE_REVIEW_DATE}</p>
        <section><h2>Local Tool Processing</h2><p>Local utilities process files in your browser without uploading them to Zubware servers. Network tools connect to the endpoints you specify. Optional Subtitle Generator dictation may send microphone audio to your browser’s speech service after you choose that feature and grant permission.</p></section>
        <section><h2>Background Remover: Online AI and Private Options</h2>${BACKGROUND_REMOVAL_PRIVACY.map(paragraph => `<p>${escapeHtml(paragraph)}</p>`).join('')}</section>
        <section><h2>Published Wedding Invitations</h2><p>${escapeHtml(PRIVACY_NOTES.invitations)}</p></section>
        <section><h2>Browser Storage</h2><p>Preferences and some drafts or histories are saved in localStorage or IndexedDB on your device. Clearing site data may remove them. Local drafts are not synchronized to a Zubware account.</p></section>
        <section><h2>Website Requests, Measurement and Advertising</h2><p>${escapeHtml(PRIVACY_NOTES.analytics)}</p><p>${escapeHtml(PRIVACY_NOTES.hosting)}</p><p>${escapeHtml(PRIVACY_NOTES.advertising)}</p><p>${escapeHtml(PRIVACY_NOTES.advertisingCookies)}</p><p>${escapeHtml(PRIVACY_NOTES.advertisingChoices)}</p><p><a href="https://myadcenter.google.com/">Google ad personalization choices</a> · <a href="https://optout.aboutads.info/">Participating third-party advertising choices</a></p><p><a href="https://policies.google.com/privacy">Google privacy information</a> · <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare privacy information</a></p></section>
        <section><h2>Contact Messages and Privacy Controls</h2><p>${escapeHtml(PRIVACY_NOTES.contact)}</p><p>${escapeHtml(PRIVACY_NOTES.controls)}</p><p>Contact Zubair Shaikh: <a href="mailto:info@zubware.com">info@zubware.com</a></p></section>`;
      break;

    case 'terms.html':
      specificBody = `
        <section style="margin-bottom: 2rem;">
          <h2 style="font-size: 1.4rem; font-weight: 800; color: #0f172a; margin-bottom: 0.75rem;">1. Acceptance of Terms</h2>
          <p style="font-size: 0.95rem; color: #334155; line-height: 1.7; margin-bottom: 1rem;">
            By accessing or using Zubware (https://www.zubware.com), you agree to comply with and be bound by these Terms of Service. If you do not agree, please do not use our services.
          </p>
          <h2 style="font-size: 1.4rem; font-weight: 800; color: #0f172a; margin-bottom: 0.75rem;">2. Permitted Use &amp; Intellectual Property</h2>
          <p style="font-size: 0.95rem; color: #334155; line-height: 1.7; margin-bottom: 1rem;">
            Zubware grants you a personal, non-exclusive, worldwide, royalty-free license to use our web utilities for personal, educational, and commercial workflows. You retain full ownership and copyright of any files or content processed through our utilities.
          </p>
          <h2 style="font-size: 1.4rem; font-weight: 800; color: #0f172a; margin-bottom: 0.75rem;">3. Service Availability &amp; Disclaimer</h2>
          <p style="font-size: 0.95rem; color: #334155; line-height: 1.7; margin-bottom: 1.5rem;">
            Zubware provides all utilities on an "as is" and "as available" basis without warranties of any kind. We do not guarantee uninterrupted availability or error-free calculations.
          </p>
          <p><a href="${DOMAIN}/privacy" style="color: #4f46e5; font-weight: 700; text-decoration: underline;">Review Privacy Policy &rarr;</a></p>
        </section>`;
      break;

    case 'disclaimer.html':
      specificBody = `
        <section style="margin-bottom: 2rem;">
          <h2 style="font-size: 1.4rem; font-weight: 800; color: #0f172a; margin-bottom: 0.75rem;">General Information Only</h2>
          <p style="font-size: 0.95rem; color: #334155; line-height: 1.7; margin-bottom: 1rem;">
            The calculations, format conversions, document transformations, and media outputs provided across Zubware (https://www.zubware.com) are intended solely for general utility, productivity, developer assistance, and educational purposes. Local tools process data directly inside the user's web browser memory.
          </p>
          <h2 style="font-size: 1.4rem; font-weight: 800; color: #0f172a; margin-bottom: 0.75rem;">No Professional Advice</h2>
          <p style="font-size: 0.95rem; color: #334155; line-height: 1.7; margin-bottom: 1rem;">
            Calculators, financial estimators, and conversion tools provide estimates based on mathematical formulas and user inputs. They do not constitute certified professional financial, investment, legal, tax, or medical advice. Always consult certified professionals for critical decisions.
          </p>
          <h2 style="font-size: 1.4rem; font-weight: 800; color: #0f172a; margin-bottom: 0.75rem;">External Links &amp; Third-Party Resources</h2>
          <p style="font-size: 0.95rem; color: #334155; line-height: 1.7; margin-bottom: 1rem;">
            Zubware may contain links leading to external websites, documentation, or third-party resources for user convenience. Zubware does not control, operate, or endorse third-party content and assumes no responsibility for their policies, availability, or accuracy.
          </p>
          <h2 style="font-size: 1.4rem; font-weight: 800; color: #0f172a; margin-bottom: 0.75rem;">Limitation of Liability</h2>
          <p style="font-size: 0.95rem; color: #334155; line-height: 1.7; margin-bottom: 1.5rem;">
            All utilities on Zubware are provided on an "as is" and "as available" basis without warranties of any kind. Under no circumstances shall Zubware be liable for any direct, indirect, incidental, or consequential damages resulting from the use or inability to use our tools, calculations, or resources.
          </p>
          <p><a href="${DOMAIN}/" style="color: #4f46e5; font-weight: 700; text-decoration: underline;">&larr; Return to Zubware Home</a></p>
        </section>`;
      break;

    case 'contact.html':
      specificBody = `
        <section style="margin-bottom: 2rem;">
          <h2 style="font-size: 1.4rem; font-weight: 800; color: #0f172a; margin-bottom: 0.75rem;">Get in Touch with Zubware</h2>
          <p style="font-size: 0.95rem; color: #334155; line-height: 1.7; margin-bottom: 1rem;">
            Have questions, feedback, partnership proposals, or requests for new utilities? Contact the site maintainer, Zubair Shaikh.
          </p>
          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 1rem; padding: 1.5rem; margin-bottom: 1.5rem;">
            <p style="font-size: 0.95rem; color: #1e293b; margin: 0 0 0.5rem 0;"><strong>Direct Inquiries:</strong> <a href="mailto:info@zubware.com" style="color: #4f46e5; text-decoration: underline;">info@zubware.com</a></p>
            <p style="font-size: 0.85rem; color: #64748b; margin: 0;">Opening an email or WhatsApp draft does not send it automatically. Review your message and press Send in that service.</p>
          </div>
          <p><a href="${DOMAIN}/feedback" style="color: #4f46e5; font-weight: 700; text-decoration: underline;">Submit Feature Request &rarr;</a></p>
        </section>`;
      break;

    case 'help.html':
      specificBody = `
        <section>
          <h2>Frequently Asked Questions &amp; Support</h2>
          ${HELP_FAQS.map(faq => `<section><h3>${escapeHtml(faq.question)}</h3><p>${escapeHtml(faq.answer)}</p></section>`).join('')}
          <p><a href="${DOMAIN}/contact">Contact Zubware</a> · <a href="${DOMAIN}/privacy">Privacy Policy</a> · <a href="${DOMAIN}/blog">Detailed Guides &amp; Tutorials</a></p>
        </section>`;
      break;

    case 'changelog.html':
      specificBody = `
        <section style="margin-bottom: 2rem;">
          <h2 style="font-size: 1.4rem; font-weight: 800; color: #0f172a; margin-bottom: 0.75rem;">Release Notes &amp; Platform Evolution</h2>
          <div style="display: flex; flex-direction: column; gap: 1rem; margin-bottom: 1.5rem;">
            <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 0.75rem; padding: 1.25rem;">
              <div style="font-size: 0.75rem; font-weight: 800; color: #4f46e5; margin-bottom: 0.25rem;">VERSION 2.0 • LATEST RELEASE</div>
              <h3 style="font-size: 1.1rem; font-weight: 700; color: #0f172a; margin: 0 0 0.5rem 0;">308 Active Web Tools &amp; Authority Architecture</h3>
              <p style="font-size: 0.85rem; color: #475569; margin: 0; line-height: 1.5;">Added 13 dedicated category authority hubs, 30 technical guides, machine-readable llms.txt index, enhanced schema structured data, and offline WASM image pipelines.</p>
            </div>
            <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 0.75rem; padding: 1.25rem;">
              <div style="font-size: 0.75rem; font-weight: 800; color: #64748b; margin-bottom: 0.25rem;">VERSION 1.5</div>
              <h3 style="font-size: 1.1rem; font-weight: 700; color: #0f172a; margin: 0 0 0.5rem 0;">Developer &amp; Career Tool Expansion</h3>
              <p style="font-size: 0.85rem; color: #475569; margin: 0; line-height: 1.5;">Introduced JWT decoders, SQL formatters, JSON diff utilities, ATS resume scanner, and cover letter generator.</p>
            </div>
          </div>
          <p><a href="${DOMAIN}/categories" style="color: #4f46e5; font-weight: 700; text-decoration: underline;">Explore Full Tool Directory &rarr;</a></p>
        </section>`;
      break;

    case 'feedback.html':
      specificBody = `
        <section style="margin-bottom: 2rem;">
          <h2 style="font-size: 1.4rem; font-weight: 800; color: #0f172a; margin-bottom: 0.75rem;">Community Feedback &amp; Suggestions</h2>
          <p style="font-size: 0.95rem; color: #334155; line-height: 1.7; margin-bottom: 1rem;">
            Zubware is continuously updated based on feedback from engineers, designers, creators, and students worldwide.
          </p>
          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 1rem; padding: 1.5rem; margin-bottom: 1.5rem;">
            <h3 style="font-size: 1rem; font-weight: 700; color: #0f172a; margin: 0 0 0.5rem 0;">How to Request a New Tool:</h3>
            <ul style="margin: 0 0 1rem 1.25rem; font-size: 0.85rem; color: #475569; line-height: 1.6;">
              <li>Describe the specific problem or repetitive workflow you need solved.</li>
              <li>Specify expected input formats (e.g. PDF, CSV, PNG, WebP) and desired outputs.</li>
              <li>Confirm whether the utility requires browser-side offline computation or API access.</li>
            </ul>
            <p style="font-size: 0.9rem; color: #0f172a; margin: 0;">Email your suggestions to: <a href="mailto:info@zubware.com" style="color: #4f46e5; font-weight: 700; text-decoration: underline;">info@zubware.com</a></p>
          </div>
        </section>`;
      break;

    case 'dashboard.html':
      specificBody = `
        <section style="margin-bottom: 2rem;">
          <h2 style="font-size: 1.4rem; font-weight: 800; color: #0f172a; margin-bottom: 0.75rem;">Your Personal Productivity Hub</h2>
          <p style="font-size: 0.95rem; color: #334155; line-height: 1.7; margin-bottom: 1.5rem;">
            Bookmark your most frequent tools for instant access. Favorite tools are securely remembered in your browser's private local storage.
          </p>
          <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 1rem; margin-bottom: 1.5rem;">
            <a href="${DOMAIN}/image-compressor" style="padding: 1rem; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 0.75rem; text-decoration: none; color: inherit;">
              <div style="font-size: 1.25rem;">🗜️</div>
              <h3 style="font-size: 0.95rem; font-weight: 700; color: #0f172a; margin: 0.25rem 0;">Image Compressor</h3>
              <p style="font-size: 0.8rem; color: #64748b; margin: 0;">Compress PNG, JPG, and WebP images client-side.</p>
            </a>
            <a href="${DOMAIN}/pdf-merge" style="padding: 1rem; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 0.75rem; text-decoration: none; color: inherit;">
              <div style="font-size: 1.25rem;">📑</div>
              <h3 style="font-size: 0.95rem; font-weight: 700; color: #0f172a; margin: 0.25rem 0;">PDF Merger</h3>
              <p style="font-size: 0.8rem; color: #64748b; margin: 0;">Combine multiple PDF files into one document.</p>
            </a>
            <a href="${DOMAIN}/json-formatter" style="padding: 1rem; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 0.75rem; text-decoration: none; color: inherit;">
              <div style="font-size: 1.25rem;">✨</div>
              <h3 style="font-size: 0.95rem; font-weight: 700; color: #0f172a; margin: 0.25rem 0;">JSON Formatter</h3>
              <p style="font-size: 0.8rem; color: #64748b; margin: 0;">Validate, format, and inspect JSON payloads.</p>
            </a>
            <a href="${DOMAIN}/qr-generator" style="padding: 1rem; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 0.75rem; text-decoration: none; color: inherit;">
              <div style="font-size: 1.25rem;">📱</div>
              <h3 style="font-size: 0.95rem; font-weight: 700; color: #0f172a; margin: 0.25rem 0;">QR Code Generator</h3>
              <p style="font-size: 0.8rem; color: #64748b; margin: 0;">Create custom styled QR codes for links and text.</p>
            </a>
          </div>
          <p><a href="${DOMAIN}/categories" style="color: #4f46e5; font-weight: 700; text-decoration: underline;">Browse Complete Directory of ${TOOLS_DATA.length} Tools &rarr;</a></p>
        </section>`;
      break;

    default:
      specificBody = `
        <div style="padding: 1.5rem; background-color: #f8fafc; border-radius: 1rem; border: 1px solid #e2e8f0; font-size: 0.875rem; color: #334155; line-height: 1.6;">
          <p>Welcome to Zubware. All interactive tools and calculators run natively on client-side WebAssembly, HTML5 Canvas, and modern Web APIs.</p>
          <p style="margin-top: 1rem;"><a href="${DOMAIN}/" style="color: #4f46e5; font-weight: 700; text-decoration: underline;">&larr; Return to Zubware Home</a></p>
        </div>`;
      break;
  }

  return `
    <main style="max-width: 56rem; margin-left: auto; margin-right: auto; padding: 2.5rem 1rem; color: #1e293b; font-family: 'Plus Jakarta Sans', system-ui, sans-serif;">
      <nav aria-label="Breadcrumb" style="font-size: 0.75rem; color: #64748b; margin-bottom: 0.75rem;">
        <a href="${DOMAIN}/" style="color: inherit; text-decoration: underline;">Home</a> &gt;
        <span aria-current="page" style="font-weight: 600;">${escapeHtml(shortTitle)}</span>
      </nav>
      <h1 style="font-size: 2.25rem; font-weight: 800; color: #0f172a; margin-bottom: 0.5rem; line-height: 1.2;">
        ${escapeHtml(page.title)}
      </h1>
      <p style="font-size: 1rem; color: #475569; line-height: 1.6; margin-bottom: 1.5rem;">
        ${escapeHtml(page.description)}
      </p>
      ${specificBody}
    </main>
    ${renderStaticSiteFooter()}`;
}

function buildBlogIndexJsonLd(canonicalUrl: string): object {
  const schemas: any[] = [
    {
      '@type': 'WebSite',
      'name': 'Zubware',
      'url': DOMAIN
    },
    {
      '@type': 'Organization',
      'name': 'Zubware',
      'url': DOMAIN,
      'logo': `${DOMAIN}/icon.png`
    },
    {
      '@type': 'CollectionPage',
      'name': 'Guides, Tutorials & Best Practices — Zubware',
      'url': canonicalUrl,
      'description': 'Explore comprehensive guides on PDF compression, file optimization, image editing, and browser productivity workflows.'
    },
    {
      '@type': 'BreadcrumbList',
      'itemListElement': [
        {
          '@type': 'ListItem',
          'position': 1,
          'name': 'Home',
          'item': DOMAIN
        },
        {
          '@type': 'ListItem',
          'position': 2,
          'name': 'Guides & Articles',
          'item': canonicalUrl
        }
      ]
    }
  ];

  return {
    '@context': 'https://schema.org',
    '@graph': schemas
  };
}

function renderBlogIndexContent(): string {
  return `
    <main style="max-width: 56rem; margin-left: auto; margin-right: auto; padding: 2.5rem 1rem; color: #1e293b; font-family: 'Plus Jakarta Sans', system-ui, sans-serif;">
      <nav aria-label="Breadcrumb" style="font-size: 0.75rem; color: #64748b; margin-bottom: 0.75rem;">
        <a href="${DOMAIN}/" style="color: inherit; text-decoration: underline;">Home</a> &gt;
        <span aria-current="page" style="font-weight: 600;">Guides &amp; Articles</span>
      </nav>
      <h1 style="font-size: 2.25rem; font-weight: 800; color: #0f172a; margin-bottom: 0.5rem; line-height: 1.2;">
        Guides, Tutorials &amp; Best Practices
      </h1>
      <p style="font-size: 1rem; color: #475569; line-height: 1.6; margin-bottom: 2rem;">
        In-depth technical guides designed to help you optimize documents, convert media, and master browser-based productivity workflows without sacrificing quality or privacy.
      </p>
      <div style="display: flex; flex-direction: column; gap: 1.5rem;">
        ${BLOG_ARTICLES.map(article => `
        <article style="padding: 1.5rem; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 1rem;">
          <div style="font-size: 0.75rem; font-weight: 700; color: #4f46e5; text-transform: uppercase; margin-bottom: 0.5rem;">
            ${escapeHtml(article.category)} • ${escapeHtml(article.readingTime)}
          </div>
          <h2 style="font-size: 1.35rem; font-weight: 800; margin: 0 0 0.5rem 0;">
            <a href="${DOMAIN}${article.canonicalPath}" style="color: #0f172a; text-decoration: none;">${escapeHtml(article.title)}</a>
          </h2>
          <p style="font-size: 0.9rem; color: #475569; line-height: 1.6; margin-bottom: 1rem;">
            ${escapeHtml(article.excerpt)}
          </p>
          <a href="${DOMAIN}${article.canonicalPath}" style="font-size: 0.85rem; font-weight: 700; color: #4f46e5; text-decoration: none;">Read Complete Guide &rarr;</a>
        </article>
        `).join('\n')}
      </div>
    </main>
    ${renderStaticSiteFooter()}`;
}

function buildBlogArticleJsonLd(article: BlogArticle, canonicalUrl: string): object {
  const schemas: any[] = [
    {
      '@type': 'WebSite',
      'name': 'Zubware',
      'url': DOMAIN
    },
    {
      '@type': 'Organization',
      'name': 'Zubware',
      'url': DOMAIN,
      'logo': `${DOMAIN}/icon.png`
    },
    {
      '@type': 'Article',
      'inLanguage': article.language || 'en',
      'headline': article.title,
      'description': article.description,
      'url': canonicalUrl,
      'mainEntityOfPage': {
        '@type': 'WebPage',
        '@id': canonicalUrl
      },
      'datePublished': article.publishedTime,
      'dateModified': article.modifiedTime,
      'author': {
        '@type': 'Organization',
        'name': article.author.name,
        'url': article.author.url || `${DOMAIN}/about`
      },
      'publisher': {
        '@type': 'Organization',
        'name': article.publisher.name,
        'url': article.publisher.url,
        'logo': {
          '@type': 'ImageObject',
          'url': `${DOMAIN}/icon.png`
        }
      },
      'articleSection': article.category,
      'keywords': article.tags && article.tags.length > 0 ? article.tags.join(', ') : undefined
    },
    {
      '@type': 'BreadcrumbList',
      'itemListElement': [
        {
          '@type': 'ListItem',
          'position': 1,
          'name': 'Home',
          'item': DOMAIN
        },
        {
          '@type': 'ListItem',
          'position': 2,
          'name': 'Guides & Articles',
          'item': `${DOMAIN}/blog`
        },
        {
          '@type': 'ListItem',
          'position': 3,
          'name': article.title,
          'item': canonicalUrl
        }
      ]
    }
  ];

  if (article.howTo) {
    schemas.push({
      '@type': 'HowTo',
      'name': article.howTo.name,
      'description': article.howTo.description,
      'step': article.howTo.steps.map((s, idx) => ({
        '@type': 'HowToStep',
        'position': idx + 1,
        'name': s.name,
        'text': s.text
      }))
    });
  }

  if (article.faqs && article.faqs.length > 0) {
    schemas.push({
      '@type': 'FAQPage',
      'mainEntity': article.faqs.map(f => ({
        '@type': 'Question',
        'name': f.question,
        'acceptedAnswer': {
          '@type': 'Answer',
          'text': f.answer
        }
      }))
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': schemas
  };
}

function renderBlogArticleContent(article: BlogArticle): string {
  const steps = article.howTo?.steps || [];
  const faqs = article.faqs || [];
  const takeaways = article.takeaways || [];
  const sections = article.sections || [];

  // Related tools
  const relatedTools = (article.relatedToolIds || [])
    .map(id => TOOLS_DATA.find(t => t.id === id))
    .filter((t): t is ToolMeta => Boolean(t));

  return `
    <main lang="${article.language || 'en'}" style="max-width: 56rem; margin-left: auto; margin-right: auto; padding: 2rem 1rem; color: #1e293b; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; line-height: 1.7;">
      <nav aria-label="Breadcrumb" style="font-size: 0.75rem; color: #64748b; margin-bottom: 1rem;">
        <a href="${DOMAIN}/" style="color: inherit; text-decoration: underline;">Home</a> &gt;
        <a href="${DOMAIN}/blog" style="color: inherit; text-decoration: underline;">Guides &amp; Articles</a> &gt;
        <span aria-current="page" style="font-weight: 600;">${escapeHtml(article.title)}</span>
      </nav>

      <header style="margin-bottom: 2rem; border-bottom: 1px solid #e2e8f0; padding-bottom: 1.5rem;">
        <div style="display: inline-block; padding: 0.25rem 0.75rem; background-color: #eef2ff; color: #4f46e5; font-size: 0.75rem; font-weight: 800; border-radius: 9999px; margin-bottom: 0.75rem;">
          ${escapeHtml(article.category)} • ${escapeHtml(article.readingTime)}
        </div>
        <h1 style="font-size: 2.25rem; font-weight: 900; color: #0f172a; margin: 0.25rem 0 0.75rem 0; line-height: 1.25;">
          ${escapeHtml(article.title)}
        </h1>
        <p style="font-size: 1.05rem; color: #475569; margin: 0 0 1rem 0;">
          ${escapeHtml(article.excerpt)}
        </p>
        <div style="font-size: 0.8rem; color: #64748b; display: flex; gap: 1rem; flex-wrap: wrap;">
          <span><strong>Author:</strong> ${escapeHtml(article.author.name)}</span>
          <span>•</span>
          <span><strong>Updated:</strong> ${escapeHtml(new Date(article.modifiedTime || article.publishedTime).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }))}</span>
          <span>•</span>
          <span><strong>Platform:</strong> Zubware Browser Suite</span>
        </div>
      </header>

      ${takeaways.length > 0 ? `
      <section style="margin-bottom: 2rem; padding: 1.5rem; background-color: #f8fafc; border-radius: 1rem; border: 1px solid #e2e8f0;">
        <h2 style="font-size: 1.15rem; font-weight: 800; color: #0f172a; margin-top: 0; margin-bottom: 0.75rem;">
          Key Takeaways &amp; Principles
        </h2>
        <ul style="margin: 0 0 0 1.25rem; padding: 0; font-size: 0.9rem; color: #334155; line-height: 1.6;">
          ${takeaways.map(t => `<li style="margin-bottom: 0.5rem;">${escapeHtml(t)}</li>`).join('\n          ')}
        </ul>
      </section>` : ''}

      ${sections.map(sec => `
      <section style="margin-bottom: 2rem;">
        <h2 style="font-size: 1.35rem; font-weight: 800; color: #0f172a; margin-bottom: 0.75rem;">
          ${escapeHtml(sec.title)}
        </h2>
        <div style="font-size: 0.95rem; color: #334155; line-height: 1.6; white-space: pre-line;">
          ${renderStaticBlogMarkdown(sec.content)}
        </div>
      </section>`).join('\n')}

      ${steps.length > 0 ? `
      <section style="margin-bottom: 2rem;">
        <h2 style="font-size: 1.35rem; font-weight: 800; color: #0f172a; margin-bottom: 0.75rem;">
          Step-by-Step Instructions
        </h2>
        <ol style="margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 0.75rem;">
          ${steps.map((s, idx) => `
          <li style="padding: 1rem 1.25rem; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 0.75rem;">
            <h3 style="font-size: 0.95rem; font-weight: 700; color: #0f172a; margin: 0 0 0.25rem 0;">
              Step ${idx + 1}: ${escapeHtml(s.name)}
            </h3>
            <p style="font-size: 0.85rem; color: #475569; margin: 0; line-height: 1.5;">
              ${escapeHtml(s.text)}
            </p>
          </li>`).join('\n          ')}
        </ol>
      </section>` : ''}

      ${faqs.length > 0 ? `
      <section style="margin-bottom: 2rem;">
        <h2 style="font-size: 1.35rem; font-weight: 800; color: #0f172a; margin-bottom: 1rem;">
          Frequently Asked Questions
        </h2>
        <div style="display: flex; flex-direction: column; gap: 0.75rem;">
          ${faqs.map(f => `
          <div style="padding: 1rem 1.25rem; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 0.75rem;">
            <h3 style="font-size: 0.95rem; font-weight: 700; color: #0f172a; margin: 0 0 0.25rem 0;">
              ${escapeHtml(f.question)}
            </h3>
            <p style="font-size: 0.85rem; color: #475569; margin: 0; line-height: 1.5;">
              ${escapeHtml(f.answer)}
            </p>
          </div>`).join('\n          ')}
        </div>
      </section>` : ''}

      ${relatedTools.length > 0 ? `
      <section style="margin-top: 2.5rem; padding-top: 1.5rem; border-top: 1px solid #e2e8f0;">
        <h2 style="font-size: 1.2rem; font-weight: 800; color: #0f172a; margin-bottom: 0.75rem;">
          Related Zubware Utilities
        </h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 0.75rem;">
          ${relatedTools.map(rel => `
          <a href="${DOMAIN}${getToolCanonicalPath(rel)}" style="display: block; padding: 0.875rem 1rem; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 0.75rem; text-decoration: none; color: inherit;">
            <div style="font-size: 0.9rem; font-weight: 700; color: #4f46e5; margin-bottom: 0.25rem;">
              ${escapeHtml(rel.title)}
            </div>
            <div style="font-size: 0.75rem; color: #64748b; line-height: 1.4; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;">
              ${escapeHtml(rel.description)}
            </div>
          </a>`).join('\n          ')}
        </div>
      </section>` : ''}
    </main>
    ${renderStaticSiteFooter()}`;
}

// Generate categories.html content
function renderCategoriesPageContent(): string {
  const realCategories = CATEGORIES_DATA.filter(c => c.slug !== 'all');

  return `
    <main style="max-width: 72rem; margin-left: auto; margin-right: auto; padding: 2.5rem 1rem; color: #1e293b; font-family: 'Plus Jakarta Sans', system-ui, sans-serif;">
      <nav aria-label="Breadcrumb" style="font-size: 0.75rem; color: #64748b; margin-bottom: 1rem;">
        <a href="${DOMAIN}/" style="color: inherit; text-decoration: underline;">Home</a> &gt;
        <span aria-current="page" style="font-weight: 600;">Tool Categories &amp; Directory</span>
      </nav>
      <header style="margin-bottom: 2.5rem;">
        <h1 style="font-size: 2.5rem; font-weight: 900; color: #0f172a; margin: 0 0 0.5rem 0;">
          Tool Categories &amp; Complete Directory
        </h1>
        <p style="font-size: 1rem; color: #475569; max-width: 48rem; line-height: 1.6;">
          Browse our complete suite of ${TOOLS_DATA.length}+ free online browser utilities organized across 13 specialized domains. No software downloads, zero accounts, and local browser processing.
        </p>
      </header>

      <section style="display: flex; flex-direction: column; gap: 3rem;">
        ${realCategories.map(cat => {
          const catTools = TOOLS_DATA.filter(t => cat.match(t.category));
          return `
          <div id="category-${cat.slug}" style="scroll-margin-top: 4rem;">
            <div style="display: flex; align-items: baseline; justify-content: space-between; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.75rem; margin-bottom: 1.25rem;">
              <div style="display: flex; align-items: baseline; gap: 0.75rem;">
                <h2 style="font-size: 1.5rem; font-weight: 800; color: #0f172a; margin: 0;">
                  <span aria-hidden="true">${renderToStaticMarkup(createElement(ToolIcon, { category: cat.slug, size: "sm", showBackground: false }))}</span> ${escapeHtml(cat.defaultName)}
                </h2>
                <span style="font-size: 0.85rem; font-weight: 700; color: #4f46e5;">(${catTools.length} tools)</span>
              </div>
              <a href="${DOMAIN}/category/${cat.slug}" style="font-size: 0.85rem; font-weight: 700; color: #4f46e5; text-decoration: underline;">
                Explore ${escapeHtml(cat.defaultName)} Hub &rarr;
              </a>
            </div>
            <p style="font-size: 0.875rem; color: #64748b; margin-bottom: 1rem;">
              ${escapeHtml(cat.description)}
            </p>
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 1rem;">
              ${catTools.map(tool => `
              <a href="${DOMAIN}${getToolCanonicalPath(tool)}" style="display: block; padding: 1rem; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 0.75rem; text-decoration: none; color: inherit;">
                <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.5rem;">
                  <span style="font-size: 1.5rem;">${renderToStaticMarkup(createElement(ToolIcon, { toolId: tool.id, category: tool.category, size: "md" }))}</span>
                  ${tool.badge ? `<span style="font-size: 0.7rem; font-weight: 700; background: #eef2ff; color: #4f46e5; padding: 0.2rem 0.5rem; border-radius: 9999px;">${escapeHtml(tool.badge)}</span>` : ''}
                </div>
                <h3 style="font-size: 0.95rem; font-weight: 700; color: #0f172a; margin: 0 0 0.35rem 0;">
                  ${escapeHtml(tool.title)}
                </h3>
                <p style="font-size: 0.75rem; color: #64748b; line-height: 1.4; margin: 0; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;">
                  ${escapeHtml(tool.description)}
                </p>
              </a>`).join('\n              ')}
            </div>
          </div>`;
        }).join('\n        ')}
      </section>
    </main>
    ${renderStaticSiteFooter()}`;
}

// Generate rich category authority hub HTML
function renderCategoryHubPageContent(cat: CategoryItem, catTools: ToolMeta[]): string {
  const auth = CATEGORY_AUTHORITY_MAP[cat.slug] || {
    slug: cat.slug,
    h1: `${cat.defaultName} — Free Online Utilities`,
    seoTitle: `${cat.defaultName} — Free Online Utilities | Zubware`,
    metaDescription: cat.description,
    leadParagraph: cat.description,
    workflows: [],
    faqs: []
  };

  const c = cat.slug.toLowerCase();
  const matchingGuides = BLOG_ARTICLES.filter((a) => {
    const aCat = a.category.toLowerCase();
    const aTags = (a.tags || []).map(t => t.toLowerCase());
    if (c === 'pdf-tools') return aCat.includes('pdf') || aTags.some(t => t.includes('pdf'));
    if (c === 'image-tools') return aCat.includes('image') || aTags.some(t => t.includes('image') || t.includes('photo') || t.includes('heic'));
    if (c === 'creator-tools') return aCat.includes('creator') || aCat.includes('social') || aTags.some(t => t.includes('youtube') || t.includes('instagram') || t.includes('tiktok'));
    if (c === 'video-tools') return aCat.includes('video') || aTags.some(t => t.includes('video') || t.includes('animation'));
    if (c === 'audio-tools') return aCat.includes('audio') || aTags.some(t => t.includes('audio') || t.includes('lofi') || t.includes('music'));
    if (c === 'business-tools') return aCat.includes('business') || aCat.includes('financial') || aTags.some(t => t.includes('invoice') || t.includes('gst') || t.includes('tax'));
    if (c === 'text-tools') return aCat.includes('text') || aTags.some(t => t.includes('text') || t.includes('word') || t.includes('formatting'));
    if (c === 'career-tools') return aCat.includes('career') || aCat.includes('resume') || aTags.some(t => t.includes('resume') || t.includes('ats') || t.includes('interview'));
    if (c === 'developer-tools') return aCat.includes('developer') || aTags.some(t => t.includes('json') || t.includes('jwt') || t.includes('developer') || t.includes('api'));
    if (c === 'design-tools') return aCat.includes('design') || aCat.includes('calculator') || aCat.includes('financial') || aTags.some(t => t.includes('css') || t.includes('color') || t.includes('emi') || t.includes('sip'));
    if (c === 'prompt-tools') return aCat.includes('prompt') || aCat.includes('ai') || aTags.some(t => t.includes('prompt') || t.includes('chatgpt') || t.includes('claude'));
    if (c === 'health-fitness') return aCat.includes('health') || aCat.includes('fitness') || aTags.some(t => t.includes('bmi') || t.includes('calorie') || t.includes('fasting'));
    if (c === 'generators') return aCat.includes('security') || aCat.includes('productivity') || aTags.some(t => t.includes('password') || t.includes('qr') || t.includes('habit') || t.includes('generator'));
    return false;
  }).slice(0, 3);

  const otherCategories = CATEGORIES_DATA.filter(c => c.slug !== 'all' && c.slug !== cat.slug);

  return `
    <main style="max-width: 72rem; margin-left: auto; margin-right: auto; padding: 2.5rem 1rem; color: #1e293b; font-family: 'Plus Jakarta Sans', system-ui, sans-serif;">
      <!-- Breadcrumbs -->
      <nav aria-label="Breadcrumb" style="font-size: 0.75rem; color: #64748b; margin-bottom: 1.25rem;">
        <a href="${DOMAIN}/" style="color: inherit; text-decoration: underline;">Home</a> &gt;
        <a href="${DOMAIN}/categories" style="color: inherit; text-decoration: underline;">Categories Directory</a> &gt;
        <span aria-current="page" style="font-weight: 600;">${escapeHtml(cat.defaultName)}</span>
      </nav>

      <!-- Category Hero Header -->
      <header style="margin-bottom: 3rem; background: linear-gradient(135deg, #f8fafc 0%, #eef2ff 100%); padding: 2.5rem; border-radius: 1.5rem; border: 1px solid #e0e7ff;">
        <div style="display: inline-flex; align-items: center; gap: 0.5rem; font-size: 0.8rem; font-weight: 800; color: #4f46e5; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.75rem;">
          <span style="font-size: 1.25rem;">${renderToStaticMarkup(createElement(ToolIcon, { category: cat.slug, size: "sm", showBackground: false }))}</span> Zubware Category Hub
        </div>
        <h1 style="font-size: 2.25rem; font-weight: 900; color: #0f172a; margin: 0 0 1rem 0; line-height: 1.2;">
          ${escapeHtml(auth.h1)}
        </h1>
        <p style="font-size: 1.05rem; color: #334155; max-width: 52rem; line-height: 1.7; margin: 0 0 1.25rem 0;">
          ${escapeHtml(auth.leadParagraph)}
        </p>
        <div style="display: flex; gap: 1rem; align-items: center; flex-wrap: wrap; font-size: 0.85rem; color: #475569; font-weight: 600;">
          <span style="background: #ffffff; padding: 0.4rem 0.85rem; border-radius: 9999px; border: 1px solid #c7d2fe; color: #4338ca;">
            ⚡ ${catTools.length} Active Tools
          </span>
          <span style="background: #ffffff; padding: 0.4rem 0.85rem; border-radius: 9999px; border: 1px solid #c7d2fe; color: #4338ca;">
            Processing details on each tool
          </span>
          <span style="background: #ffffff; padding: 0.4rem 0.85rem; border-radius: 9999px; border: 1px solid #c7d2fe; color: #4338ca;">
            🆓 Free to Use • Zero Install
          </span>
        </div>
      </header>

      ${renderToStaticMarkup(createElement(ToolChoiceGuide, { category: cat.slug, tools: TOOLS_DATA }))}

      <!-- Key Workflows -->
      ${auth.workflows && auth.workflows.length > 0 ? `
      <section style="margin-bottom: 3.5rem;">
        <h2 style="font-size: 1.5rem; font-weight: 800; color: #0f172a; margin: 0 0 0.5rem 0;">
          Common Workflows &amp; Capabilities
        </h2>
        <p style="font-size: 0.9rem; color: #64748b; margin: 0 0 1.5rem 0;">
          Step-by-step solutions for everyday ${escapeHtml(cat.defaultName.toLowerCase())} challenges.
        </p>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.25rem;">
          ${auth.workflows.map((wf, idx) => `
          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 1rem; padding: 1.5rem;">
            <div style="display: inline-block; font-size: 0.75rem; font-weight: 800; color: #4f46e5; background: #eef2ff; padding: 0.2rem 0.6rem; border-radius: 9999px; margin-bottom: 0.75rem;">
              Workflow 0${idx + 1}
            </div>
            <h3 style="font-size: 1.1rem; font-weight: 700; color: #0f172a; margin: 0 0 0.5rem 0;">
              ${escapeHtml(wf.title)}
            </h3>
            <p style="font-size: 0.85rem; color: #475569; line-height: 1.5; margin: 0 0 1rem 0;">
              ${escapeHtml(wf.description)}
            </p>
            ${wf.toolIds && wf.toolIds.length > 0 ? `
            <div style="display: flex; flex-wrap: wrap; gap: 0.5rem;">
              ${wf.toolIds.map(tid => {
                const t = TOOLS_DATA.find(tool => tool.id === tid);
                if (!t) return '';
                return `<a href="${DOMAIN}${getToolCanonicalPath(t)}" style="font-size: 0.75rem; font-weight: 600; color: #4f46e5; background: #f8fafc; border: 1px solid #e2e8f0; padding: 0.3rem 0.6rem; border-radius: 0.5rem; text-decoration: none;">${escapeHtml(t.navTitle || t.title)} &rarr;</a>`;
              }).join('')}
            </div>` : ''}
          </div>`).join('\n          ')}
        </div>
      </section>` : ''}

      <!-- All Tools in Category Grid -->
      <section style="margin-bottom: 3.5rem;">
        <div style="border-bottom: 2px solid #e2e8f0; padding-bottom: 0.75rem; margin-bottom: 1.5rem; display: flex; align-items: baseline; justify-content: space-between;">
          <h2 style="font-size: 1.6rem; font-weight: 800; color: #0f172a; margin: 0;">
            All ${escapeHtml(cat.defaultName)} (${catTools.length} Utilities)
          </h2>
          <span style="font-size: 0.85rem; color: #64748b;">In-Browser Execution</span>
        </div>
        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1.25rem;">
          ${catTools.map(tool => `
          <a href="${DOMAIN}${getToolCanonicalPath(tool)}" style="display: flex; flex-direction: column; justify-content: space-between; padding: 1.25rem; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 1rem; text-decoration: none; color: inherit; box-shadow: 0 1px 3px rgba(0,0,0,0.04); transition: transform 0.15s ease, border-color 0.15s ease;">
            <div>
              <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.75rem;">
                <span style="font-size: 1.75rem;">${renderToStaticMarkup(createElement(ToolIcon, { toolId: tool.id, category: tool.category, size: "md" }))}</span>
                ${tool.badge ? `<span style="font-size: 0.7rem; font-weight: 700; background: #eef2ff; color: #4f46e5; padding: 0.2rem 0.55rem; border-radius: 9999px;">${escapeHtml(tool.badge)}</span>` : ''}
              </div>
              <h3 style="font-size: 1.05rem; font-weight: 700; color: #0f172a; margin: 0 0 0.4rem 0;">
                ${escapeHtml(tool.title)}
              </h3>
              <p style="font-size: 0.8rem; color: #64748b; line-height: 1.5; margin: 0 0 1rem 0;">
                ${escapeHtml(tool.description)}
              </p>
            </div>
            <div style="border-top: 1px solid #f1f5f9; padding-top: 0.75rem; display: flex; align-items: center; justify-content: space-between;">
              <span style="font-size: 0.75rem; font-weight: 700; color: #4f46e5;">Open Tool &rarr;</span>
              <span style="font-size: 0.7rem; color: #94a3b8;">Browser Tool</span>
            </div>
          </a>`).join('\n          ')}
        </div>
      </section>

      <!-- Knowledge Base Guides -->
      ${matchingGuides.length > 0 ? `
      <section style="margin-bottom: 3.5rem; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 1.5rem; padding: 2rem;">
        <h2 style="font-size: 1.4rem; font-weight: 800; color: #0f172a; margin: 0 0 0.5rem 0;">
          Related Guides &amp; Tutorials
        </h2>
        <p style="font-size: 0.85rem; color: #64748b; margin: 0 0 1.25rem 0;">
          In-depth technical guides explaining best practices, performance tradeoffs, and privacy mechanics.
        </p>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1rem;">
          ${matchingGuides.map(guide => `
          <a href="${DOMAIN}${guide.canonicalPath}" style="display: block; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 0.75rem; padding: 1.25rem; text-decoration: none; color: inherit;">
            <span style="font-size: 0.7rem; font-weight: 700; color: #4f46e5; text-transform: uppercase;">${escapeHtml(guide.category)}</span>
            <h3 style="font-size: 1rem; font-weight: 700; color: #0f172a; margin: 0.35rem 0 0.5rem 0;">
              ${escapeHtml(guide.title)}
            </h3>
            <p style="font-size: 0.8rem; color: #64748b; line-height: 1.4; margin: 0;">
              ${escapeHtml(guide.description)}
            </p>
          </a>`).join('\n          ')}
        </div>
      </section>` : ''}

      <!-- Category FAQs -->
      ${auth.faqs && auth.faqs.length > 0 ? `
      <section style="margin-bottom: 3.5rem;">
        <h2 style="font-size: 1.4rem; font-weight: 800; color: #0f172a; margin: 0 0 1.25rem 0;">
          Frequently Asked Questions
        </h2>
        <div style="display: flex; flex-direction: column; gap: 0.75rem;">
          ${auth.faqs.map(faq => `
          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 0.75rem; padding: 1.25rem;">
            <h3 style="font-size: 0.95rem; font-weight: 700; color: #0f172a; margin: 0 0 0.4rem 0;">
              ${escapeHtml(faq.question)}
            </h3>
            <p style="font-size: 0.85rem; color: #475569; line-height: 1.6; margin: 0;">
              ${escapeHtml(faq.answer)}
            </p>
          </div>`).join('\n          ')}
        </div>
      </section>` : ''}

      <!-- Explore Other Category Hubs -->
      <section style="border-top: 2px solid #e2e8f0; padding-top: 2.5rem;">
        <h2 style="font-size: 1.25rem; font-weight: 800; color: #0f172a; margin: 0 0 1rem 0;">
          Explore Other Tool Categories
        </h2>
        <div style="display: flex; flex-wrap: wrap; gap: 0.75rem;">
          <a href="${DOMAIN}/categories" style="font-size: 0.8rem; font-weight: 700; color: #4f46e5; background: #eef2ff; border: 1px solid #c7d2fe; padding: 0.5rem 1rem; border-radius: 0.75rem; text-decoration: none;">⚡ All Categories Directory</a>
          ${otherCategories.map(c => `
          <a href="${DOMAIN}/category/${c.slug}" style="font-size: 0.8rem; font-weight: 600; color: #334155; background: #ffffff; border: 1px solid #e2e8f0; padding: 0.5rem 1rem; border-radius: 0.75rem; text-decoration: none;">
            ${renderToStaticMarkup(createElement(ToolIcon, { category: c.slug, size: "sm", showBackground: false }))} ${escapeHtml(c.defaultName)}
          </a>`).join('\n          ')}
        </div>
      </section>
    </main>
    ${renderStaticSiteFooter()}
  `;
}

// Category Hub JSON-LD Structured Data
function buildCategoryHubJsonLd(cat: CategoryItem, catTools: ToolMeta[], canonicalUrl: string): object {
  const auth = CATEGORY_AUTHORITY_MAP[cat.slug] || {
    slug: cat.slug,
    h1: `${cat.defaultName} — Free Online Utilities`,
    seoTitle: `${cat.defaultName} — Free Online Utilities | Zubware`,
    metaDescription: cat.description,
    leadParagraph: cat.description,
    workflows: [],
    faqs: []
  };

  const schemas: any[] = [
    {
      '@type': 'WebSite',
      'name': 'Zubware',
      'url': DOMAIN
    },
    {
      '@type': 'Organization',
      'name': 'Zubware',
      'url': DOMAIN,
      'logo': `${DOMAIN}/icon.png`
    },
    {
      '@type': 'CollectionPage',
      'name': auth.seoTitle,
      'url': canonicalUrl,
      'description': auth.metaDescription,
      'mainEntity': {
        '@type': 'ItemList',
        'name': `${cat.defaultName} List`,
        'numberOfItems': catTools.length,
        'itemListElement': catTools.map((t, idx) => ({
          '@type': 'ListItem',
          'position': idx + 1,
          'name': t.title,
          'url': `${DOMAIN}${getToolCanonicalPath(t)}`
        }))
      }
    },
    {
      '@type': 'BreadcrumbList',
      'itemListElement': [
        {
          '@type': 'ListItem',
          'position': 1,
          'name': 'Home',
          'item': DOMAIN
        },
        {
          '@type': 'ListItem',
          'position': 2,
          'name': 'Categories Directory',
          'item': `${DOMAIN}/categories`
        },
        {
          '@type': 'ListItem',
          'position': 3,
          'name': cat.defaultName,
          'item': canonicalUrl
        }
      ]
    }
  ];

  if (auth.faqs && auth.faqs.length > 0) {
    schemas.push({
      '@type': 'FAQPage',
      'mainEntity': auth.faqs.map(f => ({
        '@type': 'Question',
        'name': f.question,
        'acceptedAnswer': {
          '@type': 'Answer',
          'text': f.answer
        }
      }))
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': schemas
  };
}

// Generate rich homepage pre-rendered semantic HTML
function renderHomepageContent(): string {
  const realCategories = CATEGORIES_DATA.filter(c => c.slug !== 'all');

  return `
    <main style="max-width: 76rem; margin-left: auto; margin-right: auto; padding: 2.5rem 1rem; color: #1e293b; font-family: 'Plus Jakarta Sans', system-ui, sans-serif;">
      <!-- Hero Value Proposition -->
      <section style="text-align: center; margin-bottom: 3.5rem;">
        <div style="display: inline-block; padding: 0.35rem 1rem; background-color: #eef2ff; color: #4f46e5; font-size: 0.8rem; font-weight: 800; border-radius: 9999px; margin-bottom: 1rem; border: 1px solid #c7d2fe;">
          300+ Free Online Tools
        </div>
        <h1 style="font-size: 2.75rem; font-weight: 900; color: #0f172a; margin: 0 0 1rem 0; line-height: 1.2;">
          Free Browser Tools for Everyday Tasks
        </h1>
        <p style="font-size: 1.15rem; color: #475569; max-width: 48rem; margin: 0 auto 2rem auto; line-height: 1.6;">
          Work with images, PDFs, text and calculations without installing software. Processing options and limits vary by tool; check its notice before using private files.
        </p>
        <div style="display: flex; gap: 1rem; justify-content: center; flex-wrap: wrap;">
          <a href="${DOMAIN}/age-calculator" style="padding: 0.75rem 1.5rem; background: #4f46e5; color: #ffffff; font-weight: 700; text-decoration: none; border-radius: 0.75rem;">Age Calculator &rarr;</a>
          <a href="${DOMAIN}/category/pdf-tools" style="padding: 0.75rem 1.5rem; background: #4f46e5; color: #ffffff; font-weight: 700; text-decoration: none; border-radius: 0.75rem;">Explore PDF Tools &rarr;</a>
          <a href="${DOMAIN}/category/image-tools" style="padding: 0.75rem 1.5rem; background: #ffffff; color: #4f46e5; font-weight: 700; text-decoration: none; border-radius: 0.75rem; border: 1px solid #c7d2fe;">Image Tools &rarr;</a>
          <a href="${DOMAIN}/categories" style="padding: 0.75rem 1.5rem; background: #f8fafc; color: #334155; font-weight: 700; text-decoration: none; border-radius: 0.75rem; border: 1px solid #e2e8f0;">Full Directory &rarr;</a>
          <a href="${DOMAIN}/blog" style="padding: 0.75rem 1.5rem; background: #f8fafc; color: #334155; font-weight: 700; text-decoration: none; border-radius: 0.75rem; border: 1px solid #e2e8f0;">Knowledge Base &rarr;</a>
        </div>
      </section>

      ${renderToStaticMarkup(createElement(TaskToolLinks))}

      <!-- Complete Directory of Tools by Category -->
      <section style="display: flex; flex-direction: column; gap: 3rem; margin-bottom: 4rem;">
        <div style="text-align: center; margin-bottom: 1rem;">
          <h2 style="font-size: 2rem; font-weight: 900; color: #0f172a; margin: 0 0 0.5rem 0;">
            Explore Tools by Category
          </h2>
          <p style="font-size: 0.95rem; color: #64748b;">
            Start with a tool below or open a category to browse its full collection.
          </p>
        </div>

        ${realCategories.map(cat => {
          const catTools = TOOLS_DATA.filter(t => cat.match(t.category));
          return `
          <div id="category-${cat.slug}" style="scroll-margin-top: 4rem;">
            <div style="display: flex; align-items: baseline; justify-content: space-between; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.75rem; margin-bottom: 1.25rem;">
              <h3 style="font-size: 1.4rem; font-weight: 800; color: #0f172a; margin: 0;">
                <span aria-hidden="true">${renderToStaticMarkup(createElement(ToolIcon, { category: cat.slug, size: "sm", showBackground: false }))}</span> ${escapeHtml(cat.defaultName)}
                <span style="font-size: 0.85rem; font-weight: 700; color: #4f46e5; margin-left: 0.5rem;">(${catTools.length} tools)</span>
              </h3>
              <a href="${DOMAIN}/category/${cat.slug}" style="font-size: 0.8rem; color: #4f46e5; font-weight: 600; text-decoration: underline;">Explore ${escapeHtml(cat.defaultName)} Hub &rarr;</a>
            </div>
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 1rem;">
              ${catTools.slice(0, 3).map(tool => `
              <a href="${DOMAIN}${getToolCanonicalPath(tool)}" style="display: block; padding: 1rem; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 0.75rem; text-decoration: none; color: inherit;">
                <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.5rem;">
                  <span style="font-size: 1.4rem;">${renderToStaticMarkup(createElement(ToolIcon, { toolId: tool.id, category: tool.category, size: "md" }))}</span>
                  ${tool.badge ? `<span style="font-size: 0.65rem; font-weight: 700; background: #eef2ff; color: #4f46e5; padding: 0.15rem 0.45rem; border-radius: 9999px;">${escapeHtml(tool.badge)}</span>` : ''}
                </div>
                <h4 style="font-size: 0.95rem; font-weight: 700; color: #0f172a; margin: 0 0 0.35rem 0;">
                  ${escapeHtml(tool.title)}
                </h4>
                <p style="font-size: 0.75rem; color: #64748b; line-height: 1.4; margin: 0; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;">
                  ${escapeHtml(tool.description)}
                </p>
              </a>`).join('\n              ')}
            </div>
          </div>`;
        }).join('\n        ')}
      </section>

      <!-- Knowledge Base & Guides -->
      <section style="margin-bottom: 4rem; padding: 2.5rem 1.5rem; background: #f8fafc; border-radius: 1.5rem; border: 1px solid #e2e8f0;">
        <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 1.5rem; flex-wrap: wrap; gap: 0.5rem;">
          <div>
            <h2 style="font-size: 1.75rem; font-weight: 800; color: #0f172a; margin: 0 0 0.25rem 0;">
              Knowledge Base &amp; Practical Guides
            </h2>
            <p style="font-size: 0.9rem; color: #64748b; margin: 0;">
              Practical steps, examples and tips for using the tools.
            </p>
          </div>
          <a href="${DOMAIN}/blog" style="font-size: 0.85rem; font-weight: 700; color: #4f46e5; text-decoration: underline;">View All Guides &rarr;</a>
        </div>
        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1rem;">
          ${BLOG_ARTICLES.slice(0, 6).map(article => `
          <a href="${DOMAIN}${article.canonicalPath}" style="display: block; padding: 1.25rem; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 0.75rem; text-decoration: none; color: inherit;">
            <div style="font-size: 0.75rem; font-weight: 700; color: #4f46e5; text-transform: uppercase; margin-bottom: 0.35rem;">
              ${escapeHtml(article.category)} • ${escapeHtml(article.readingTime)}
            </div>
            <h3 style="font-size: 1rem; font-weight: 800; color: #0f172a; margin: 0 0 0.5rem 0; line-height: 1.3;">
              ${escapeHtml(article.title)}
            </h3>
            <p style="font-size: 0.8rem; color: #64748b; line-height: 1.4; margin: 0; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical;">
              ${escapeHtml(article.excerpt)}
            </p>
          </a>`).join('\n          ')}
        </div>
      </section>

      <!-- Technical Architecture & Privacy -->
      <section style="margin-bottom: 4rem; padding: 2rem; background: #ffffff; border-radius: 1.5rem; border: 1px solid #e2e8f0;">
        <h2 style="font-size: 1.5rem; font-weight: 800; color: #0f172a; margin-top: 0; margin-bottom: 0.75rem;">
          How Your Data Is Processed
        </h2>
        <p style="font-size: 0.95rem; color: #334155; line-height: 1.6;">
          Local tools process files on your device. Some features contact external services, including optional Smart AI background removal. Read the notice on each tool to understand its processing and limits.
        </p>
      </section>

      <!-- Homepage FAQs -->
      <section style="margin-bottom: 3rem;">
        <h2 style="font-size: 1.75rem; font-weight: 800; color: #0f172a; margin-bottom: 1.25rem; text-align: center;">
          Frequently Asked Questions
        </h2>
        <div style="display: flex; flex-direction: column; gap: 0.75rem; max-width: 52rem; margin: 0 auto;">
          ${HOMEPAGE_FAQS.map(faq => `
          <div style="padding: 1.25rem; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 0.75rem;">
            <h3 style="font-size: 1rem; font-weight: 700; color: #0f172a; margin: 0 0 0.35rem 0;">
              ${escapeHtml(faq.question)}
            </h3>
            <p style="font-size: 0.875rem; color: #475569; margin: 0; line-height: 1.5;">
              ${escapeHtml(faq.answer)}
            </p>
          </div>`).join('\n          ')}
        </div>
      </section>
    </main>
    ${renderStaticSiteFooter()}`;
}

function injectMetadataIntoHtml(
  templateHtml: string,
  options: {
    title: string;
    description: string;
    canonicalUrl: string;
    keywords?: string;
    jsonLdSchema: object;
    bodyContent?: string;
    ogType?: string;
    robots?: string;
    toolSeo?: ToolSeoData & { id: string };
  }
): string {
  const { title, description, canonicalUrl, keywords, jsonLdSchema, bodyContent, ogType, robots } = options;
  const escapedTitle = escapeHtml(title);
  const escapedDesc = escapeHtml(description);
  const escapedUrl = escapeHtml(canonicalUrl);

  let html = templateHtml;
  if (options.toolSeo?.id === 'gemini-watermark-remover') {
    html = html.replace(/<link\s+rel="icon"[^>]*>/i, '<link rel="icon" type="image/svg+xml" href="/icons/gemini-watermark-remover.svg" />');
  }
  const moduleFile = pageModuleHint(new URL(canonicalUrl).pathname, pageHints);
  if (moduleFile) {
    html = html.replace('</head>', `<link rel="modulepreload" crossorigin href="${escapeHtml(moduleFile)}" data-route-preload />\n</head>`);
  }

  // 1. Replace <title>
  html = html.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${escapedTitle}</title>`);

  // 2. Replace meta description
  html = html.replace(
    /<meta\s+name="description"\s+content="[\s\S]*?"\s*\/?>/i,
    () => `<meta name="description" content="${escapedDesc}" />`
  );

  // 3. Replace canonical
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[\s\S]*?"\s*\/?>/i,
    () => `<link rel="canonical" href="${escapedUrl}" />`
  );

  // 4. Replace OpenGraph
  if (ogType) {
    html = html.replace(
      /<meta\s+property="og:type"\s+content="[\s\S]*?"\s*\/?>/i,
      () => `<meta property="og:type" content="${escapeHtml(ogType)}" />`
    );
  }
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[\s\S]*?"\s*\/?>/i,
    () => `<meta property="og:url" content="${escapedUrl}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[\s\S]*?"\s*\/?>/i,
    () => `<meta property="og:title" content="${escapedTitle}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[\s\S]*?"\s*\/?>/i,
    () => `<meta property="og:description" content="${escapedDesc}" />`
  );
  html = html.replace(
    /<meta\s+property="og:image"\s+content="[\s\S]*?"\s*\/?>/i,
    () => `<meta property="og:image" content="${DOMAIN}/social-card.png" />`
  );

  // 5. Replace Twitter
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[\s\S]*?"\s*\/?>/i,
    () => `<meta name="twitter:title" content="${escapedTitle}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[\s\S]*?"\s*\/?>/i,
    () => `<meta name="twitter:description" content="${escapedDesc}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:image"\s+content="[\s\S]*?"\s*\/?>/i,
    () => `<meta name="twitter:image" content="${DOMAIN}/social-card.png" />`
  );

  // 6. Inject robots, keywords (if present), and JSON-LD schema right after canonical tag
  html = html.replace(/<meta\s+name="keywords"\s+content="[\s\S]*?"\s*\/?>\n?/gi, '');
  html = html.replace(/<meta\s+name="robots"\s+content="[\s\S]*?"\s*\/?>\n?/gi, '');
  html = html.replace(/<script\s+id="json-ld-schema"[\s\S]*?<\/script>\n?/gi, '');

  // Keep search aliases internal; do not publish repetitive meta keywords.
  const keywordsTag = '';
  const robotsDirective = robots || 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
  const robotsTag = `\n    <meta name="robots" content="${escapeHtml(robotsDirective)}" />`;
  const schemaTag = `\n    <script id="json-ld-schema" type="application/ld+json">${JSON.stringify(jsonLdSchema)}</script>`;

  const toolDataTag = options.toolSeo
    ? `\n    <script id="tool-seo-data" type="application/json">${JSON.stringify(options.toolSeo).replace(/</g, '\\u003c')}</script>`
    : '';
  const injection = `${keywordsTag}${robotsTag}${schemaTag}${toolDataTag}`;
  html = html.replace(
    /(<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>)/i,
    (match) => `${match}${injection}`
  );

  // 7. Inject lightweight semantic static content into body
  if (bodyContent) {
    html = html.replace(
      /<div id="root">[\s\S]*?(?=\s*<script\b|\s*<noscript\b|\s*<\/body>)/i,
      () => `<div id="root">\n<div id="seo-prerender">\n${bodyContent}\n</div>\n    </div>\n    `
    );
  }

  return html;
}

export function generateLlmsTxt(tools: ToolMeta[]): string {
  const categoryOrder = [
    '🖼️ Image Tools',
    '📄 PDF Tools',
    '⚡ Developer Tools',
    '🧮 Calculators',
    '🎥 Video Tools',
    '🎵 Audio Tools',
    '📝 Text Tools'
  ];

  const uniqueCategories = Array.from(new Set(tools.map(t => t.category)));
  const sortedCategories = [
    ...categoryOrder.filter(c => uniqueCategories.includes(c)),
    ...uniqueCategories.filter(c => !categoryOrder.includes(c))
  ];

  let output = `# Zubware — Online Multi-Tool Suite
> Zubware (https://www.zubware.com) is an online multi-tool suite offering ${tools.length}+ free utilities for PDF documents, image processing, developer workflows, video and audio media, calculators, and daily productivity.

- Canonical Homepage: https://www.zubware.com
- Total Active Tools: ${tools.length}
- Access Model: Free to use, no mandatory account sign-up, no hidden subscriptions.
- Technical Architecture: Fast, browser-based execution for offline tools; direct browser requests for network testing tools.

## Execution & Privacy Guidelines
- Offline & Local Processing: Document manipulation, image editing, PDF splitting/merging, and data calculations are processed in the user's browser. Files are not uploaded to Zubware remote servers.
- Network Utilities: For API testing, HTTP inspection, and web scrapers, browser requests are dispatched directly to the user-specified destination without storing request payloads on Zubware servers.

## Comprehensive Directory of Tools by Category
`;

  for (const cat of sortedCategories) {
    const cleanCategory = cat.replace(/^[^\w]+/, '').trim();
    const catTools = tools.filter(t => t.category === cat);
    output += `\n### ${cleanCategory} (${catTools.length} tools)\n\n`;

    for (const tool of catTools) {
      const toolUrl = `${DOMAIN}${getToolCanonicalPath(tool)}`;
      const featureList = tool.features && tool.features.length > 0 ? ` | Key features: ${tool.features.join(', ')}` : '';
      const executionNote = NETWORK_DEPENDENT_TOOL_IDS.has(tool.id) ? ' [Direct API]' : ' [Browser-Side]';
      output += `- [${tool.title}](${toolUrl})${executionNote}: ${tool.description}${featureList}\n`;
    }
  }

  return output;
}

export function generateSeoHtmlAndSitemap(): { toolsCount: number; categoryHubsCount?: number; articlesCount?: number; sitemapUrlsCount: number } {
  console.log('[Zubware SEO] Starting static HTML SEO injection, llms.txt generation, and dynamic sitemap generation...');

  if (!fs.existsSync(distDir)) {
    throw new Error(`Dist directory not found at ${distDir}. Run vite build first.`);
  }

  const indexPath = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexPath)) {
    throw new Error(`dist/index.html template not found at ${indexPath}`);
  }

  const manifestPath = path.join(distDir, '.vite/manifest.json');
  if (!fs.existsSync(manifestPath)) throw new Error('Vite build manifest is required for route module hints');
  pageHints = buildPageModuleHints(
    fs.readFileSync(path.join(rootDir, 'src/App.tsx'), 'utf8'),
    TOOLS_DATA,
    JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as BuildManifest,
  );
  const rawIndexTemplate = fs.readFileSync(indexPath, 'utf-8').replace(/<link\b[^>]*data-route-preload[^>]*>/g, '');
  // Strip any pre-existing pre-rendered content from inside <div id="root">
  let pristineBaseHtml = rawIndexTemplate.replace(
    /<div id="root">[\s\S]*?(?=\s*<script\b|\s*<noscript\b|\s*<\/body>)/i,
    '<div id="root"></div>'
  );
  pristineBaseHtml = pristineBaseHtml.replace(/\s*<script id="json-ld-schema"[\s\S]*?<\/script>/g, '');
  pristineBaseHtml = pristineBaseHtml.replace(/\s*<meta name="keywords" content="[^"]*"\s*\/?>/g, '');
  pristineBaseHtml = pristineBaseHtml.replace(/\s*<meta name="robots" content="[^"]*"\s*\/?>/g, '');

  // Track all unique URLs for sitemap with meaningful lastmod dates
  const sitemapUrls: Array<{ loc: string; priority: string; changefreq: string; lastmod?: string }> = [];

  // Add homepage (pre-rendered rich semantic HTML)
  const homeJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${DOMAIN}/#website`,
        'name': 'Zubware',
        'alternateName': ['Zubware.com', 'Zubware Multi Tool Suite'],
        'publisher': { '@id': `${DOMAIN}/#organization` },
        'url': `${DOMAIN}/`,
        'potentialAction': {
          '@type': 'SearchAction',
          'target': `${DOMAIN}/?q={search_term_string}`,
          'query-input': 'required name=search_term_string'
        }
      },
      {
        '@type': 'Organization',
        '@id': `${DOMAIN}/#organization`,
        'name': 'Zubware',
        'url': `${DOMAIN}/`,
        'logo': `${DOMAIN}/icon.png`,
        'description': 'Zubware is a multi-tool suite offering 300+ free online browser-based tools for PDF, images, developers, and productivity.'
      },
      {
        '@type': 'FAQPage',
        'mainEntity': HOMEPAGE_FAQS.map(faq => ({
          '@type': 'Question',
          'name': faq.question,
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': faq.answer
          }
        }))
      }
    ]
  };

  const homepageHtml = injectMetadataIntoHtml(pristineBaseHtml, {
    title: HOMEPAGE_SEO.title,
    description: HOMEPAGE_SEO.description,
    canonicalUrl: `${DOMAIN}/`,
    keywords: 'free online tools, pdf tools, image compressor, json formatter, calculators, web developer tools, client side processing, zubware',
    jsonLdSchema: homeJsonLd,
    bodyContent: renderHomepageContent()
  });

  fs.writeFileSync(path.join(distDir, 'index.html'), homepageHtml, 'utf-8');

  sitemapUrls.push({
    loc: `${DOMAIN}/`,
    priority: '1.0',
    changefreq: 'daily',
  });

  // 1. Generate Categories Directory Page (/categories)
  const categoriesCanonical = `${DOMAIN}/categories`;
  const categoriesJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        'name': 'Zubware',
        'url': DOMAIN
      },
      {
        '@type': 'CollectionPage',
        'name': 'Tool Categories & Directory — Zubware',
        'url': categoriesCanonical,
        'description': 'Explore hundreds of browser-based utilities organized by domain with zero installation and fast client-side processing.'
      },
      {
        '@type': 'BreadcrumbList',
        'itemListElement': [
          {
            '@type': 'ListItem',
            'position': 1,
            'name': 'Home',
            'item': DOMAIN
          },
          {
            '@type': 'ListItem',
            'position': 2,
            'name': 'Categories Directory',
            'item': categoriesCanonical
          }
        ]
      }
    ]
  };

  const categoriesHtml = injectMetadataIntoHtml(pristineBaseHtml, {
    title: 'Tool Categories & Complete Directory — Zubware',
    description: 'Browse our complete directory of 300+ free online browser utilities organized across 13 specialized domains with zero installation.',
    canonicalUrl: categoriesCanonical,
    keywords: 'tool directory, web tool categories, pdf tools list, image utilities, developer tools catalog, free browser utilities',
    jsonLdSchema: categoriesJsonLd,
    bodyContent: renderCategoriesPageContent()
  });

  fs.writeFileSync(path.join(distDir, 'categories.html'), categoriesHtml, 'utf-8');

  sitemapUrls.push({
    loc: categoriesCanonical,
    priority: '0.9',
    changefreq: 'weekly',
  });

  // 1b. Generate 13 Dedicated Category Authority Hub Pages (/category/[slug].html and /category/[slug]/index.html)
  const categoryDistDir = path.join(distDir, 'category');
  if (!fs.existsSync(categoryDistDir)) {
    fs.mkdirSync(categoryDistDir, { recursive: true });
  }

  const realCategories = CATEGORIES_DATA.filter(c => c.slug !== 'all');
  let categoryHubCount = 0;
  for (const cat of realCategories) {
    const catTools = TOOLS_DATA.filter(t => cat.match(t.category));
    const authMeta = CATEGORY_AUTHORITY_MAP[cat.slug];
    const catCanonical = `${DOMAIN}/category/${cat.slug}`;
    const catTitle = authMeta?.seoTitle || `${cat.defaultName} — Free Online Utilities | Zubware`;
    const baseDesc = authMeta?.metaDescription || `${cat.description} Explore free browser utilities with zero installation.`;
    const catDesc = baseDesc.replace(/^([A-Za-z]+)\s+/i, `$1 ${catTools.length} `);
    const catJsonLd = buildCategoryHubJsonLd(cat, catTools, catCanonical);
    const catBody = renderCategoryHubPageContent(cat, catTools);

    const catHtml = injectMetadataIntoHtml(pristineBaseHtml, {
      title: catTitle,
      description: catDesc,
      canonicalUrl: catCanonical,
      keywords: `${cat.defaultName.toLowerCase()}, free online tools, browser utilities, zubware`,
      jsonLdSchema: catJsonLd,
      bodyContent: catBody
    });

    fs.writeFileSync(path.join(categoryDistDir, `${cat.slug}.html`), catHtml, 'utf-8');
    categoryHubCount++;

    sitemapUrls.push({
      loc: catCanonical,
      priority: '0.9',
      changefreq: 'weekly',
    });
  }

  // 2. Generate Static Pages (About, Privacy, Terms, Disclaimer, Contact, Dashboard)
  for (const page of STATIC_PAGES) {
    const cleanSlug = page.filename.replace(/\.html$/, '');
    const canonicalUrl = `${DOMAIN}/${cleanSlug}`;
    const jsonLd = buildStaticPageJsonLd(page, canonicalUrl);
    const bodyContent = renderStaticPageContent(page);
    const isDashboard = page.filename === 'dashboard.html';
    const html = injectMetadataIntoHtml(pristineBaseHtml, {
      title: page.title,
      description: page.description,
      canonicalUrl,
      jsonLdSchema: jsonLd,
      bodyContent,
      robots: isDashboard ? 'noindex, follow' : undefined
    });

    fs.writeFileSync(path.join(distDir, page.filename), html, 'utf-8');

    // Do NOT include noindex private pages in sitemap.xml
    if (!isDashboard) {
      sitemapUrls.push({
        loc: canonicalUrl,
        priority: '0.5',
        changefreq: 'monthly',
      });
    }
  }

  // 3. Generate Tool Pages for all active tools in TOOLS_DATA
  const toolDataDir = path.join(distDir, 'tool-seo');
  fs.mkdirSync(toolDataDir, { recursive: true });
  const seenFilenames = new Set<string>();
  let toolCount = 0;

  for (const tool of TOOLS_DATA) {
    if (!tool.filename || tool.filename === 'index.html') continue;
    if (seenFilenames.has(tool.filename)) continue;
    seenFilenames.add(tool.filename);

    const cleanSlug = tool.filename.replace(/\.html$/, '');
    const indexable = isToolIndexed(cleanSlug) || isToolIndexed(tool.id);
    const canonicalPath = getToolCanonicalPath(tool);
    const title = getToolSeoTitle(tool);
    const canonicalUrl = `${DOMAIN}${canonicalPath}`;
    const keywords = tool.tags && tool.tags.length > 0 ? tool.tags.join(', ') : undefined;
    const jsonLd = buildToolJsonLd(tool, canonicalUrl);
    const bodyContent = renderStaticToolContent(tool, TOOLS_DATA);
    const toolSeo = { id: tool.id, faq: tool.faq || [], howTo: tool.howTo || [] };
    fs.writeFileSync(path.join(toolDataDir, `${tool.id}.json`), JSON.stringify(toolSeo), 'utf8');

    const html = injectMetadataIntoHtml(pristineBaseHtml, {
      title,
      description: tool.description,
      canonicalUrl,
      keywords,
      jsonLdSchema: jsonLd,
      bodyContent,
      toolSeo,
      robots: indexable ? undefined : 'noindex, follow'
    });

    fs.writeFileSync(path.join(distDir, tool.filename), html, 'utf-8');
    toolCount++;

    if (indexable) {
      sitemapUrls.push({
        loc: canonicalUrl,
        priority: '0.8',
        changefreq: 'weekly',
        // Actual substantial content update, not the build time.
        lastmod: tool.id === 'poshan-calculator' ? '2027-01-02' : ['age-calculator', 'gemini-watermark-remover'].includes(tool.id) ? '2026-12-31' : tool.id === 'pdf-compressor' ? '2026-12-30' : ['video-trimmer', 'gemini-prompt-builder'].includes(tool.id) ? '2026-12-26' : new Set(['age-calculator','currency-calculator','random-letter-generator','qr-code-decoder','text-reverser','csv-to-json','crop-image','youtube-title-generator','ats-resume-checker','xml-validator','random-name-picker','name-picker-wheel','handwriting-to-text']).has(tool.id) ? '2026-12-25' : undefined,
      });
    }
  }

  // 4. Generate Blog Index & Blog Article Pages
  const blogDistDir = path.join(distDir, 'blog');
  if (!fs.existsSync(blogDistDir)) {
    fs.mkdirSync(blogDistDir, { recursive: true });
  }

  // 4a. Blog Index (/blog)
  const blogIndexCanonical = `${DOMAIN}/blog`;
  const blogIndexTitle = 'Guides, Tutorials & Best Practices — Zubware';
  const blogIndexDesc = 'Explore comprehensive guides on PDF compression, file optimization, image editing, and browser productivity workflows.';
  const blogIndexJsonLd = buildBlogIndexJsonLd(blogIndexCanonical);
  const blogIndexBody = renderBlogIndexContent();

  const blogIndexHtml = injectMetadataIntoHtml(pristineBaseHtml, {
    title: blogIndexTitle,
    description: blogIndexDesc,
    canonicalUrl: blogIndexCanonical,
    keywords: 'zubware guides, pdf compression guide, online tool tutorials, file optimization, browser productivity',
    jsonLdSchema: blogIndexJsonLd,
    bodyContent: blogIndexBody
  });

  fs.writeFileSync(path.join(distDir, 'blog.html'), blogIndexHtml, 'utf-8');

  sitemapUrls.push({
    loc: blogIndexCanonical,
    priority: '0.8',
    changefreq: 'weekly',
  });

  // 4b. Blog Articles (/blog/[slug])
  let articleCount = 0;
  for (const article of BLOG_ARTICLES) {
    const articleCanonical = `${DOMAIN}${article.canonicalPath}`;
    const articleKeywords = article.tags && article.tags.length > 0 ? article.tags.join(', ') : undefined;
    const articleJsonLd = buildBlogArticleJsonLd(article, articleCanonical);
    const articleBody = renderBlogArticleContent(article);

    const articleHtml = injectMetadataIntoHtml(pristineBaseHtml, {
      title: article.metaTitle,
      description: article.description,
      canonicalUrl: articleCanonical,
      keywords: articleKeywords,
      jsonLdSchema: articleJsonLd,
      bodyContent: articleBody,
      ogType: 'article'
    });

    fs.writeFileSync(path.join(blogDistDir, `${article.slug}.html`), articleHtml, 'utf-8');
    articleCount++;

    sitemapUrls.push({
      loc: articleCanonical,
      priority: '0.8',
      changefreq: 'monthly',
      lastmod: (article.modifiedTime || article.publishedTime)?.split('T')[0]
    });
  }

  // 5. Generate dynamic sitemap.xml with meaningful lastmod dates
  const sitemapEntries = sitemapUrls
    .map(
      (u) => `  <url>
    <loc>${u.loc}</loc>
    ${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
    )
    .join('\n');

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries}
</urlset>
`;

  // Write sitemap.xml to dist/ and sync public/sitemap.xml
  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf-8');
  if (fs.existsSync(publicDir)) {
    fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemapXml, 'utf-8');
  }


  // 6. Generate comprehensive llms.txt for machine readability
  const llmsTxtContent = generateLlmsTxt(TOOLS_DATA);
  fs.writeFileSync(path.join(distDir, 'llms.txt'), llmsTxtContent, 'utf-8');


  // 7. Sync _redirects and _headers to dist/
  if (fs.existsSync(path.join(publicDir, '_redirects'))) {
    fs.copyFileSync(path.join(publicDir, '_redirects'), path.join(distDir, '_redirects'));
  }
  if (fs.existsSync(path.join(publicDir, '_headers'))) {
    fs.copyFileSync(path.join(publicDir, '_headers'), path.join(distDir, '_headers'));
  }

  console.log(`[Zubware SEO] Successfully generated ${toolCount} tool HTML pages with semantic body content.`);
  console.log(`[Zubware SEO] Successfully generated ${STATIC_PAGES.length} static legal/info HTML pages.`);
  console.log(`[Zubware SEO] Successfully generated Categories Directory page at /categories.`);
  console.log(`[Zubware SEO] Successfully generated ${categoryHubCount} Category Authority Hub HTML pages.`);
  console.log(`[Zubware SEO] Successfully generated Blog Index and ${articleCount} Blog Article HTML pages.`);
  console.log(`[Zubware SEO] Generated sitemap.xml with ${sitemapUrls.length} total canonical URLs.`);
  console.log(`[Zubware SEO] Generated comprehensive llms.txt with all ${TOOLS_DATA.length} tools and guides.`);

  return {
    toolsCount: toolCount,
    categoryHubsCount: categoryHubCount,
    articlesCount: articleCount,
    sitemapUrlsCount: sitemapUrls.length
  };
}

// Execute directly when run as CLI script
if (process.argv[1] && process.argv[1].endsWith('generateSeoAndSitemap.ts')) {
  try {
    generateSeoHtmlAndSitemap();
  } catch (err) {
    console.error('[Zubware SEO] Error:', err);
    process.exit(1);
  }
}
