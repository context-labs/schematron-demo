import { NextRequest } from 'next/server';
import OpenAI from "openai";
import { WEBSITE_EXAMPLES } from '@/lib/website_html';
import { calculateCost } from '@/lib/pricing';
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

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

// Configure rate limiter: 100 requests per 4 minute window
const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

const ratelimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(100, "240 s"), // 100 requests per 240 seconds (4 minutes)
  analytics: true,
  prefix: "schematron-demo",
});

export async function POST(request: NextRequest) {
  try {
    // Get user identifier (IP address)
    const ip = request.headers.get('x-forwarded-for') 
      || request.headers.get('x-real-ip') 
      || 'anonymous';
    
    // Check rate limit
    const { success, limit, remaining, reset } = await ratelimit.limit(ip);
    
    if (!success) {
      const resetDate = new Date(reset);
      const minutesUntilReset = Math.ceil((reset - Date.now()) / 60000);
      
      return new Response(
        JSON.stringify({ 
          error: 'Rate limit exceeded',
          message: `You've reached the limit of ${limit} requests per 4 minutes. Please try again in ${minutesUntilReset} minute${minutesUntilReset !== 1 ? 's' : ''}.`,
          limit,
          remaining: 0,
          reset: resetDate.toISOString(),
        }),
        { 
          status: 429, 
          headers: { 
            'Content-Type': 'application/json',
            'X-RateLimit-Limit': limit.toString(),
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': reset.toString(),
          } 
        }
      );
    }

    const { htmlId, model } = await request.json();

    if (!htmlId) {
      return new Response(
        JSON.stringify({ error: 'htmlId is required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Default to 8b if no model specified
    const modelId = model || 'schematron-8b';

    // Find the HTML from the examples
    const example = WEBSITE_EXAMPLES.find(ex => ex.name === htmlId || ex.url === htmlId);
    
    if (!example) {
      return new Response(
        JSON.stringify({ error: `HTML example not found for id: ${htmlId}` }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Configure API based on model
    const isGemini = modelId.startsWith('gemini');
    const apiKey = isGemini ? process.env.GOOGLE_API_KEY : process.env.INFERENCE_API_KEY;
    const baseURL = isGemini ? "https://generativelanguage.googleapis.com/v1beta/openai/" : "https://api.inference.net/v1";
    
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: `${isGemini ? 'GOOGLE_API_KEY' : 'INFERENCE_API_KEY'} not configured` }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const openai = new OpenAI({
      baseURL,
      apiKey,
    });
    
    // Track latency
    const startTime = Date.now();
    
    const response = await openai.chat.completions.create({
      model: isGemini ? modelId : `inference-net/${modelId}`,
      messages: [
        {
          role: "user",
          content: example.html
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

    const endTime = Date.now();
    const latency = endTime - startTime;

    // Parse the JSON response
    const content = JSON.parse(response.choices[0].message.content || '{}');

    // Extract usage information from OpenAI response
    const usage = response.usage;
    
    // Calculate cost based on model ID
    // Map the model ID to pricing key
    let pricingKey: 'schematron-3b' | 'schematron-8b' | 'gemini' = 'schematron-8b';
    if (modelId === 'schematron-3b') {
      pricingKey = 'schematron-3b';
    } else if (modelId === 'schematron-8b') {
      pricingKey = 'schematron-8b';
    } else if (modelId.startsWith('gemini')) {
      pricingKey = 'gemini';
    }
    
    const cost = usage ? calculateCost(
      pricingKey,
      usage.prompt_tokens || 0,
      usage.completion_tokens || 0
    ) : 0;

    return new Response(
      JSON.stringify({ 
        result: content,
        usage: usage ? {
          prompt_tokens: usage.prompt_tokens || 0,
          completion_tokens: usage.completion_tokens || 0,
          total_tokens: usage.total_tokens || 0,
        } : undefined,
        latency,
        cost,
      }),
      { 
        status: 200, 
        headers: { 
          'Content-Type': 'application/json',
          'X-RateLimit-Limit': limit.toString(),
          'X-RateLimit-Remaining': remaining.toString(),
          'X-RateLimit-Reset': reset.toString(),
        } 
      }
    );
  } catch (error) {
    console.error('Extraction API error:', error);
    return new Response(
      JSON.stringify({ error: 'Extraction failed' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}