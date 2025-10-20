'use client';

import { useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { WEBSITE_EXAMPLES } from '@/lib/website_html';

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
          throw new Error('Extraction failed');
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
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Configuration</CardTitle>
          <CardDescription>
            Select a website example to extract product information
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

          <Button
            onClick={runExtractions}
            disabled={isExtracting}
            size="lg"
            className="w-full"
          >
            {isExtracting ? 'Extracting...' : 'Run Comparison'}
          </Button>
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
                <CardDescription>{model.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {query.isError ? (
                  <div className="text-destructive text-sm">
                    Error: {query.error instanceof Error ? query.error.message : 'Extraction failed'}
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
    </div>
  );
}
