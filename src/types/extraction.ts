export interface ExtractionMetrics {
  totalTime: number;
  ttft: number; // Time to first token
  tokensPerSecond: number;
  tokenCount: number;
}

export interface ExtractionUsage {
  prompt_tokens?: number;
  completion_tokens?: number;
  total_tokens?: number;
}

export interface ExtractionResult {
  content: string;
  metrics?: ExtractionMetrics;
  usage?: ExtractionUsage;
  error?: string;
}

export type ExtractionStatus = 'idle' | 'fetching' | 'extracting' | 'complete' | 'error';

