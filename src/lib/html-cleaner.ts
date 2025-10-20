export function cleanHtml(html: string): string {
  if (!html || typeof html !== 'string') {
    return '';
  }

  let cleaned = html;

  // Remove script tags and their contents
  cleaned = cleaned.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  
  // Remove style tags and their contents
  cleaned = cleaned.replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '');
  
  // Remove meta tags
  cleaned = cleaned.replace(/<meta[^>]*>/gi, '');
  
  // Remove link tags (typically for stylesheets)
  cleaned = cleaned.replace(/<link[^>]*>/gi, '');

  //remove image srcs
  cleaned = cleaned.replace(/<img[^>]*src="[^"]*"/gi, '');
  
  // Remove noscript tags and their contents
  cleaned = cleaned.replace(/<noscript\b[^<]*(?:(?!<\/noscript>)<[^<]*)*<\/noscript>/gi, '');
  
  // Remove iframe tags
  cleaned = cleaned.replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '');
  
  // Remove object and embed tags
  cleaned = cleaned.replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, '');
  cleaned = cleaned.replace(/<embed[^>]*>/gi, '');
  
  // Remove svg tags and their contents
  cleaned = cleaned.replace(/<svg\b[^<]*(?:(?!<\/svg>)<[^<]*)*<\/svg>/gi, '');
  
  // Remove all inline style attributes
  cleaned = cleaned.replace(/\sstyle\s*=\s*["'][^"']*["']/gi, '');
  
  // Remove all class attributes
  cleaned = cleaned.replace(/\sclass\s*=\s*["'][^"']*["']/gi, '');
  
  // Remove all id attributes
  cleaned = cleaned.replace(/\sid\s*=\s*["'][^"']*["']/gi, '');
  
  // Remove data-* attributes
  cleaned = cleaned.replace(/\sdata-[a-z0-9-]+\s*=\s*["'][^"']*["']/gi, '');
  
  // Remove onclick, onload, etc. event handlers
  cleaned = cleaned.replace(/\son[a-z]+\s*=\s*["'][^"']*["']/gi, '');
  
  // Remove comments
  cleaned = cleaned.replace(/<!--[\s\S]*?-->/g, '');
  
  // Remove excessive whitespace between tags
  cleaned = cleaned.replace(/>\s+</g, '><');
  
  // Remove multiple consecutive spaces
  cleaned = cleaned.replace(/\s{2,}/g, ' ');
  
  // Remove leading/trailing whitespace from lines
  cleaned = cleaned.split('\n').map(line => line.trim()).join('\n');
  
  // Remove multiple consecutive newlines
  cleaned = cleaned.replace(/\n{3,}/g, '\n\n');
  
  // Trim the entire string
  cleaned = cleaned.trim();
  
  return cleaned;
}

export function extractTextContent(html: string): string {
  // First clean the HTML
  const cleaned = cleanHtml(html);
  
  // Remove all HTML tags to get plain text
  let text = cleaned.replace(/<[^>]*>/g, ' ');
  
  // Decode common HTML entities
  text = text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&apos;/gi, "'");
  
  // Clean up whitespace
  text = text.replace(/\s{2,}/g, ' ').trim();
  
  return text;
}

export function sanitizeForStorage(html: string): string {
  // Clean the HTML first
  const cleaned = cleanHtml(html);
  
  // Additional sanitization for storage
  // Remove any remaining potentially dangerous attributes
  const sanitized = cleaned
    .replace(/\saction\s*=\s*["'][^"']*["']/gi, '')
    .replace(/\sformaction\s*=\s*["'][^"']*["']/gi, '')
    .replace(/\shref\s*=\s*["']javascript:[^"']*["']/gi, '')
    .replace(/\ssrc\s*=\s*["']javascript:[^"']*["']/gi, '');
  
  return sanitized;
}
