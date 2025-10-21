'use client';

import { useState, useEffect, useCallback } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { z } from 'zod';

// Default schema as a string
const DEFAULT_SCHEMA = `z.object({
  name: z.string().describe("Product name"),
  price: z.number().describe("Primary price of the product"),
  specs: z.record(z.string()).describe("Specs of the product"),
  tags: z.array(z.string()).describe("Tags assigned to the product"),
})`;

interface SchemaEditorProps {
  value: string;
  onChange: (value: string, isValid: boolean, schema?: z.ZodTypeAny) => void;
  className?: string;
}

export function SchemaEditor({ value, onChange, className }: SchemaEditorProps) {
  const [error, setError] = useState<string | null>(null);
  const [schema, setSchema] = useState<z.ZodTypeAny | null>(null);

  const validateSchema = useCallback((schemaString: string) => {
    try {
      // Create a safe evaluation context with only Zod available
      const evalContext = { z };
      
      // Wrap the schema string in a function that returns the schema
      const schemaCode = `return ${schemaString}`;
      
      // Create a function from the schema code
      const schemaFunction = new Function('z', schemaCode);
      
      // Execute the function with zod as parameter
      const parsedSchema = schemaFunction(z);
      
      // Verify it's a valid Zod schema by checking if it has parse method
      if (!parsedSchema || typeof parsedSchema.parse !== 'function') {
        throw new Error('Not a valid Zod schema');
      }
      
      setSchema(parsedSchema);
      setError(null);
      onChange(schemaString, true, parsedSchema);
      return true;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Invalid schema';
      setError(errorMessage);
      setSchema(null);
      onChange(schemaString, false);
      return false;
    }
  }, [onChange]);

  useEffect(() => {
    if (value) {
      validateSchema(value);
    }
  }, [value, validateSchema]);

  const handleChange = (newValue: string) => {
    onChange(newValue, false);
    validateSchema(newValue);
  };

  return (
    <div className={className}>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium">Extraction Schema (Zod)</label>
          {error ? (
            <Badge variant="destructive" className="text-xs">
              Invalid
            </Badge>
          ) : schema ? (
            <Badge variant="default" className="text-xs bg-green-600">
              Valid
            </Badge>
          ) : (
            <Badge variant="secondary" className="text-xs">
              Not Validated
            </Badge>
          )}
        </div>
        <Textarea
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          placeholder={DEFAULT_SCHEMA}
          className="font-mono text-sm min-h-[200px] bg-slate-950 text-slate-50"
          spellCheck={false}
        />
        {error && (
          <div className="text-xs text-destructive bg-destructive/10 p-2 rounded border border-destructive/20">
            {error}
          </div>
        )}
        <div className="text-xs text-muted-foreground">
          Write a Zod schema using <code className="bg-muted px-1 py-0.5 rounded">z.object()</code>,{' '}
          <code className="bg-muted px-1 py-0.5 rounded">z.string()</code>,{' '}
          <code className="bg-muted px-1 py-0.5 rounded">z.number()</code>, etc.
          Use <code className="bg-muted px-1 py-0.5 rounded">.describe()</code> to add field descriptions.
        </div>
      </div>
    </div>
  );
}

export { DEFAULT_SCHEMA };

