'use client';

import { useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { WEBSITE_EXAMPLES } from '@/lib/website_html';
import { CodeSnippetDialog } from '@/components/code-snippet-dialog';
import { SchemaViewerDialog } from '@/components/schema-viewer-dialog';

interface ProductData {
  name: string;
  price: number;
  specs: Record<string, string>;
  tags: string[];
}

interface ModelResult {
  result: ProductData;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
  latency: number; // in milliseconds
  cost: number; // in dollars
}

interface ModelConfig {
  id: string;
  name: string;
  description: string;
}

const MODELS: ModelConfig[] = [
  {
    id: 'schematron-3b',
    name: 'Schematron-3B',
    description: 'Fast and efficient extraction',
  },
  {
    id: 'schematron-8b',
    name: 'Schematron-8B',
    description: 'Balanced performance and accuracy',
  },
  {
    id: 'gemini-2.5-flash',
    name: 'Gemini 2.5 Flash',
    description: 'Google\'s smaller frontier model.',
  },
];

export function ComparisonView() {
  const [selectedWebsite, setSelectedWebsite] = useState(WEBSITE_EXAMPLES[0].name);
  const [runKey, setRunKey] = useState(0);

  const selectedWebsiteData = WEBSITE_EXAMPLES.find(w => w.name === selectedWebsite) || WEBSITE_EXAMPLES[0];

  // Reset runKey when website changes to prevent auto-requesting
  const handleWebsiteChange = (website: string) => {
    setSelectedWebsite(website);
    setRunKey(0);
  };

  // Run all model queries simultaneously
  const queries = useQueries({
    queries: MODELS.map((model) => ({
      queryKey: ['extract', model.id, selectedWebsite, runKey],
      queryFn: async (): Promise<ModelResult> => {
        const startTime = performance.now();
        const response = await fetch('/api/extract', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            htmlId: selectedWebsite,
            model: model.id,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          
          // Handle rate limit errors with a friendly message
          if (response.status === 429) {
            throw new Error(errorData.message || 'Rate limit exceeded. Please try again later.');
          }
          
          throw new Error(errorData.error || 'Extraction failed');
        }

        const data = await response.json();
        const endTime = performance.now();
        const clientLatency = endTime - startTime;

        // Use server latency if available, otherwise use client latency
        return {
          ...data,
          latency: data.latency || clientLatency,
        };
      },
      enabled: runKey > 0,
      staleTime: Infinity,
      refetchOnWindowFocus: false,
    })),
  });

  const runExtractions = () => {
    setRunKey(prev => prev + 1);
  };

  const formatJson = (content: ProductData | string) => {
    try {
      // If it's already an object, stringify it directly
      if (typeof content === 'object') {
        return JSON.stringify(content, null, 2);
      }
      // If it's a string, try to parse it first
      const parsed = JSON.parse(content);
      return JSON.stringify(parsed, null, 2);
    } catch {
      return typeof content === 'string' ? content : JSON.stringify(content, null, 2);
    }
  };

  const getStatusColor = (isLoading: boolean, isError: boolean, isSuccess: boolean) => {
    if (isError) return 'destructive';
    if (isLoading) return 'default';
    if (isSuccess) return 'default';
    return 'secondary';
  };

  const getStatusText = (isLoading: boolean, isError: boolean, isSuccess: boolean) => {
    if (isError) return 'Error';
    if (isLoading) return 'Extracting...';
    if (isSuccess) return 'Complete';
    return 'Ready';
  };

  const isExtracting = queries.some(q => q.isLoading);

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="space-y-2">
        <h1 className="text-4xl font-bold tracking-tight">
          Model Comparison
        </h1>
        <p className="text-muted-foreground text-lg">
          Compare extraction quality across Schematron 3B, 8B, and Gemini 2.5 Flash
        </p>
        <a 
          href="#evaluation-guide" 
          className="text-sm text-blue-500 hover:text-blue-400 underline inline-block mt-2"
        >
          → Learn how to evaluate and use Schematron
        </a>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Configuration</CardTitle>
          <CardDescription className="flex items-center justify-between">
            <span>Select a website example to extract product information</span>
            <Badge variant="secondary" className="text-xs">
              Limit: 100 requests per 4 minutes
            </Badge>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Website Example</label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-3">
              {WEBSITE_EXAMPLES.map((website) => {
                const isSelected = selectedWebsite === website.name;
                
                return (
                  <button
                    key={website.name}
                    onClick={() => handleWebsiteChange(website.name)}
                    className={`
                      flex flex-col items-center justify-center gap-1 p-3 rounded border transition-colors
                      ${isSelected 
                        ? 'border-zinc-600 bg-zinc-800/50' 
                        : 'border-zinc-700/50 bg-transparent hover:border-zinc-600'
                      }
                    `}
                  >
                    <span className={`font-semibold text-sm ${isSelected ? 'text-zinc-100' : 'text-zinc-400'}`}>
                      {website.name}
                    </span>
                    <span className="text-xs text-zinc-500">
                      {website.html.length.toLocaleString()} chars
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground">
              {selectedWebsiteData.url}
            </p>
          </div>

          <div className="flex gap-2">
            <Button
              onClick={runExtractions}
              disabled={isExtracting}
              size="lg"
              className="flex-1"
            >
              {isExtracting ? 'Extracting...' : 'Run Comparison'}
            </Button>
            <SchemaViewerDialog />
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {MODELS.map((model, index) => {
          const query = queries[index];
          const result = query.data;

          return (
            <Card key={model.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>{model.name}</CardTitle>
                  <Badge variant={getStatusColor(query.isLoading, query.isError, query.isSuccess)}>
                    {getStatusText(query.isLoading, query.isError, query.isSuccess)}
                  </Badge>
                </div>
                <CardDescription className="flex items-center justify-between">
                  <span>{model.description}</span>
                  <CodeSnippetDialog model={model.id} />
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {query.isError ? (
                  <div className={`text-sm p-3 rounded-lg border ${
                    query.error instanceof Error && query.error.message.includes('Rate limit')
                      ? 'bg-yellow-950/30 border-yellow-900/50 text-yellow-200'
                      : 'bg-red-950/30 border-red-900/50 text-red-200'
                  }`}>
                    <strong>Error:</strong> {query.error instanceof Error ? query.error.message : 'Extraction failed'}
                  </div>
                ) : (
                  <>
                    {result && (
                      <>
                        {/* Metrics */}
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div className="space-y-1">
                            <div className="text-muted-foreground">Latency</div>
                            <div className="font-mono font-semibold">
                              {result.latency.toFixed(0)}ms
                            </div>
                          </div>
                          <div className="space-y-1">
                            <div className="text-muted-foreground">Cost</div>
                            <div className="font-mono font-semibold">
                              ${result.cost.toFixed(6)}
                            </div>
                          </div>
                          {result.usage && (
                            <>
                              <div className="space-y-1">
                                <div className="text-muted-foreground">Tokens In</div>
                                <div className="font-mono">
                                  {result.usage.prompt_tokens.toLocaleString()}
                                </div>
                              </div>
                              <div className="space-y-1">
                                <div className="text-muted-foreground">Tokens Out</div>
                                <div className="font-mono">
                                  {result.usage.completion_tokens.toLocaleString()}
                                </div>
                              </div>
                            </>
                          )}
                        </div>

                        {/* Cost per 1M pages */}
                        <div className="mt-3 pt-3 border-t space-y-1">
                          <div className="text-muted-foreground text-xs">Cost per 1M Pages</div>
                          <div className="font-mono font-bold text-lg">
                            ${(result.cost * 1_000_000).toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </div>
                        </div>

                        {/* Result */}
                        {result.result && (
                          <div className="bg-slate-950 p-4 rounded-lg overflow-auto max-h-[400px]">
                            <pre className="text-xs text-slate-50 font-mono leading-relaxed">
                              <code className="language-json">
                                {formatJson(result.result)}
                              </code>
                            </pre>
                          </div>
                        )}
                      </>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Evaluation Guide Section */}
      <Card id="evaluation-guide" className="mt-12">
        <CardHeader>
          <CardTitle className="text-3xl">How to Evaluate and Understand Schematron</CardTitle>
          <CardDescription className="text-base">
            A comprehensive guide to understanding the differences between models and how to use this demo
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 text-sm leading-relaxed">
          <div className="space-y-3">
            <h3 className="text-xl font-semibold">Understanding the Models</h3>
            <p className="text-muted-foreground">
              This demo compares three models: <strong>Schematron-3B</strong>, <strong>Schematron-8B</strong>, and <strong>Gemini 2.5 Flash</strong>. 
              It&apos;s important to understand that Schematron and Gemini 2.5 Flash are fundamentally different types of models.
            </p>
            <div className="bg-slate-900 p-4 rounded-lg space-y-2 border border-slate-800">
              <h4 className="font-semibold text-blue-400">Schematron Models</h4>
              <p className="text-muted-foreground">
                Schematron models are purpose-built for structured data extraction. They <strong>do not take prompts</strong>—instead, 
                they take HTML content and a JSON schema (which can be defined via Zod or Pydantic) and directly output 
                structured data. This design makes them extremely efficient for extraction tasks.
              </p>
            </div>
            <div className="bg-slate-900 p-4 rounded-lg space-y-2 border border-slate-800">
              <h4 className="font-semibold text-purple-400">Gemini 2.5 Flash</h4>
              <p className="text-muted-foreground">
                In this demo, we&apos;re using Gemini without traditional prompting—we&apos;re simply providing it with the JSON schema 
                and HTML, then extracting via strict JSON response format. However, Gemini&apos;s accuracy can be significantly 
                improved for specific tasks by adding carefully crafted prompts. There&apos;s much more flexibility with 
                general-purpose models like Gemini.
              </p>
            </div>
            <p className="text-muted-foreground">
              Despite the flexibility advantage of Gemini, you&apos;ll see that <strong>Schematron handles extraction tasks 
              extremely intelligently and is an order of magnitude faster and cheaper</strong>. This is what makes it 
              particularly powerful for large-scale extraction workloads.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-xl font-semibold">Understanding Latency Measurements</h3>
            <p className="text-muted-foreground">
              The latency shown in this demo represents <strong>total round-trip latency</strong> from our server 
              (a Vercel Next.js route) to the model provider and back. 
            </p>
            <ul className="list-disc list-inside space-y-1 text-muted-foreground ml-4">
              <li>This measurement is somewhat location-specific</li>
              <li>The majority of latency comes from <strong>LLM latency</strong>, though network overhead and other factors are present</li>
              <li>For extraction tasks, we need the <strong>entire response</strong> before we can use it, so we measure end-to-end latency</li>
              <li>This includes both the <strong>pre-fill stage</strong> (ingesting the HTML and prompt) and the <strong>auto-regressive generation stage</strong></li>
            </ul>
            <p className="text-muted-foreground">
              Unlike chat applications, we don&apos;t care as much about time-to-first-token—what matters is total latency 
              from request to complete response.
            </p>
            <div className="bg-yellow-950/30 p-4 rounded-lg border border-yellow-900/50 mt-3 space-y-2">
              <h4 className="font-semibold text-yellow-200">⚠️ Important Caveats About This Demo</h4>
              <ul className="list-disc list-inside space-y-1 text-yellow-300/80 ml-4 text-xs">
                <li><strong>Tokenizer differences:</strong> Gemini has a different tokenizer than Schematron, so input token counts can vary slightly between models</li>
                <li><strong>KV-cache optimizations:</strong> Since we&apos;re using Gemini 2.5 Flash through a serverless API, repeated identical requests may benefit from KV-cache hits and other optimizations. For real-world diverse scraping requests, the latency would likely be worse</li>
                <li><strong>Missing prompts:</strong> In real-world scraping with Gemini, you&apos;d typically add a prompt that would increase the total token count beyond what&apos;s shown here</li>
                <li><strong>Latency optimization:</strong> Schematron&apos;s latency is currently optimized for throughput, not minimum latency. If you need lower-latency Schematron inference, there are many optimizations that can be made</li>
              </ul>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-xl font-semibold">When to Use Schematron</h3>
            <p className="text-muted-foreground">
              We recommend <strong>Schematron specifically for large-scale extraction tasks</strong>. This is where 
              it truly shines, as its speed and cost advantages unlock use cases that simply aren&apos;t economically 
              viable with other models.
            </p>
            <div className="bg-green-950/30 p-4 rounded-lg border border-green-900/50">
              <p className="text-green-200 font-medium">
                💡 The combination of being significantly faster and cheaper means you can:
              </p>
              <ul className="list-disc list-inside space-y-1 text-green-300/80 ml-4 mt-2">
                <li>Process millions of pages cost-effectively</li>
                <li>Build real-time extraction pipelines</li>
                <li>Enable applications that were previously too expensive to operate</li>
              </ul>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-xl font-semibold">Two Ways to Use Schematron</h3>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="bg-slate-900 p-4 rounded-lg border border-slate-800 space-y-2">
                <h4 className="font-semibold text-blue-400">1. Serverless API (Recommended)</h4>
                <p className="text-muted-foreground text-sm">
                  Our serverless API handles all the prompt templating for you. You only need to worry about 
                  providing your HTML content and JSON schema—we take care of the rest.
                </p>
                <Badge variant="default" className="text-xs">Easiest to use</Badge>
              </div>
              <div className="bg-slate-900 p-4 rounded-lg border border-slate-800 space-y-2">
                <h4 className="font-semibold text-orange-400">2. Open Source</h4>
                <p className="text-muted-foreground text-sm">
                  Both Schematron models are open source and available to try. However, using them directly 
                  requires managing your own prompt templating, which can be tricky to get right.
                </p>
                <Badge variant="secondary" className="text-xs">More control</Badge>
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-6 border-t">
            <h3 className="text-xl font-semibold">Learn More & Resources</h3>
            <p className="text-muted-foreground">
              Ready to start using Schematron? Check out these resources to learn more and get started:
            </p>
            <div className="grid gap-3 text-sm">
              <div className="bg-slate-900 p-3 rounded-lg border border-slate-800">
                <h4 className="font-semibold text-blue-400 mb-2">📚 Documentation & Blog</h4>
                <ul className="space-y-1.5 text-muted-foreground">
                  <li>
                    • <a href="https://inference.net/blog/Schematron" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300 underline">
                      Official Blog Post: Introducing Schematron
                    </a> - Deep dive into how Schematron works and benchmarks
                  </li>
                  <li>
                    • <a href="https://github.com/context-labs/inference-samples/blob/main/examples/schematron-scrape-companies/schematron-scrape-companies.ipynb" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300 underline">
                      Code Example: Scraping Companies
                    </a> - Practical Jupyter notebook example
                  </li>
                </ul>
              </div>
              <div className="bg-slate-900 p-3 rounded-lg border border-slate-800">
                <h4 className="font-semibold text-purple-400 mb-2">🤖 Model Pages & Access</h4>
                <ul className="space-y-1.5 text-muted-foreground">
                  <li>
                    • <a href="https://inference.net/models/schematron-3b" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:text-purple-300 underline">
                      Schematron-3B Model Page
                    </a> - Fast and efficient extraction
                  </li>
                  <li>
                    • <a href="https://inference.net/models/schematron-8b" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:text-purple-300 underline">
                      Schematron-8B Model Page
                    </a> - Balanced performance and accuracy
                  </li>
                  <li>
                    • <a href="https://huggingface.co/inference-net/Schematron-3B" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:text-purple-300 underline">
                      Hugging Face Repository
                    </a> - Open source models and documentation
                  </li>
                </ul>
              </div>
              <div className="bg-gradient-to-r from-blue-950/50 to-purple-950/50 p-4 rounded-lg border border-blue-900/50">
                <p className="text-blue-200 font-medium text-center">
                  💡 According to the{' '}
                  <a href="https://inference.net/blog/Schematron" target="_blank" rel="noopener noreferrer" className="text-blue-300 hover:text-blue-200 underline">
                    official benchmarks
                  </a>
                  , Schematron is 40-80x cheaper than GPT-5 while maintaining frontier-level extraction quality.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
