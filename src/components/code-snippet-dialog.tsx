'use client';

import { useState } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Code, Copy, Check } from 'lucide-react';

interface CodeSnippetDialogProps {
  model?: string;
}

export function CodeSnippetDialog({ model = 'schematron-8b' }: CodeSnippetDialogProps) {
  const [copied, setCopied] = useState(false);

  const generateCodeSnippet = () => {
    const isGemini = model.startsWith('gemini');
    const apiKeyVar = isGemini ? 'GOOGLE_API_KEY' : 'INFERENCE_API_KEY';
    const baseURL = isGemini 
      ? '"https://generativelanguage.googleapis.com/v1beta/openai/"' 
      : '"https://api.inference.net/v1"';
    const modelName = isGemini ? model : `inference-net/${model}`;

    return `import OpenAI from "openai";

const openai = new OpenAI({
  baseURL: ${baseURL},
  apiKey: process.env.${apiKeyVar},
});

// Define the JSON schema for structured output
const productSchema = {
  type: "object",
  properties: {
    name: { type: "string" },
    price: { 
      type: "number",
      description: "Primary price of the product."
    },
    specs: { 
      type: "object",
      additionalProperties: { type: "string" },
      description: "Specs of the product."
    },
    tags: { 
      type: "array",
      items: { type: "string" },
      description: "Tags assigned to the product."
    }
  },
  required: ["name", "price", "specs", "tags"],
  additionalProperties: false
} as const;

async function extractProductData(htmlContent: string) {
  const response = await openai.chat.completions.create({
    model: "${modelName}",
    messages: [
      {
        role: "user",
        content: htmlContent // Your HTML content here
      }
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "product",
        schema: productSchema,
        strict: true
      }
    }
  });

  // Parse the JSON response
  const content = JSON.parse(response.choices[0].message.content || '{}');
  
  return {
    result: content,
    usage: response.usage,
  };
}

// Example usage:
// const result = await extractProductData("<html>...</html>");
// console.log(result);`;
  };

  const codeSnippet = generateCodeSnippet();

  const copyToClipboard = async () => {
    await navigator.clipboard.writeText(codeSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Code className="h-4 w-4 mr-2" />
          Get Code
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Code Snippet</DialogTitle>
          <DialogDescription>
            Copy this code to replicate the extraction behavior in your own application
          </DialogDescription>
        </DialogHeader>
        <div className="flex-1 overflow-auto">
          <div className="relative">
            <Button
              variant="outline"
              size="sm"
              className="absolute right-2 top-2 z-10"
              onClick={copyToClipboard}
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 mr-2" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 mr-2" />
                  Copy
                </>
              )}
            </Button>
            <SyntaxHighlighter
              language="typescript"
              style={vscDarkPlus}
              showLineNumbers
              customStyle={{
                margin: 0,
                borderRadius: '0.5rem',
                fontSize: '0.75rem',
                paddingRight: '5rem',
              }}
            >
              {codeSnippet}
            </SyntaxHighlighter>
          </div>
        </div>
        <div className="mt-4 pt-4 border-t text-sm text-muted-foreground">
          <p className="font-semibold mb-2">Setup:</p>
          <ol className="list-decimal list-inside space-y-1">
            <li>Install: <code className="bg-muted px-1 py-0.5 rounded">npm install openai</code></li>
            <li>Set your API key as an environment variable</li>
            <li>Pass your HTML content to the <code className="bg-muted px-1 py-0.5 rounded">extractProductData</code> function</li>
          </ol>
        </div>
      </DialogContent>
    </Dialog>
  );
}

