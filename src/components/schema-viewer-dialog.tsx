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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FileJson, Copy, Check } from 'lucide-react';

export function SchemaViewerDialog() {
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState('json');

  const jsonSchema = `{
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
}`;

  const zodSchema = `import { z } from "zod";

const ProductSchema = z.object({
  name: z.string(),
  price: z.number().describe("Primary price of the product."),
  specs: z.record(z.string()).describe("Specs of the product."),
  tags: z.array(z.string()).describe("Tags assigned to the product."),
});

type Product = z.infer<typeof ProductSchema>;

// Example usage with validation:
const product = ProductSchema.parse({
  name: "Example Product",
  price: 99.99,
  specs: { color: "blue", size: "large" },
  tags: ["electronics", "featured"]
});`;

  const copyToClipboard = async () => {
    const textToCopy = activeTab === 'json' ? jsonSchema : zodSchema;
    await navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <FileJson className="h-4 w-4 mr-2" />
          View Schema
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Product Schema</DialogTitle>
          <DialogDescription>
            View the schema used for structured data extraction in both JSON Schema and Zod formats
          </DialogDescription>
        </DialogHeader>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 overflow-hidden flex flex-col">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="json">JSON Schema</TabsTrigger>
            <TabsTrigger value="zod">Zod Schema</TabsTrigger>
          </TabsList>
          <TabsContent value="json" className="flex-1 overflow-auto mt-4">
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
                {jsonSchema}
              </SyntaxHighlighter>
            </div>
          </TabsContent>
          <TabsContent value="zod" className="flex-1 overflow-auto mt-4">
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
                {zodSchema}
              </SyntaxHighlighter>
            </div>
          </TabsContent>
        </Tabs>
        <div className="mt-4 pt-4 border-t text-sm text-muted-foreground">
          <p className="font-semibold mb-2">Schema Description:</p>
          <p>This schema defines the structure for product extraction with four required fields:</p>
          <ul className="list-disc list-inside space-y-1 mt-2">
            <li><code className="bg-muted px-1 py-0.5 rounded">name</code>: The product name (string)</li>
            <li><code className="bg-muted px-1 py-0.5 rounded">price</code>: Primary price of the product (number)</li>
            <li><code className="bg-muted px-1 py-0.5 rounded">specs</code>: Key-value pairs of product specifications (object)</li>
            <li><code className="bg-muted px-1 py-0.5 rounded">tags</code>: Array of product tags (string array)</li>
          </ul>
        </div>
      </DialogContent>
    </Dialog>
  );
}

