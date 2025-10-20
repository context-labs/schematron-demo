import { NextRequest, NextResponse } from 'next/server';
import { cleanHtml } from '@/lib/html-cleaner';

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json();

    if (!url) {
      return NextResponse.json(
        { error: 'URL is required' },
        { status: 400 }
      );
    }

    // Validate URL
    let validUrl: URL;
    try {
      validUrl = new URL(url);
    } catch {
      return NextResponse.json(
        { error: 'Invalid URL format' },
        { status: 400 }
      );
    }

    // Fetch the HTML
    const response = await fetch(validUrl.toString(), {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; SchematronBot/1.0)',
      },
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: `Failed to fetch URL: ${response.statusText}` },
        { status: response.status }
      );
    }

    const html = await response.text();
    const cleanedHtml = cleanHtml(html);

    return NextResponse.json({
      html: cleanedHtml,
      originalLength: html.length,
      cleanedLength: cleanedHtml.length,
    });
  } catch (error) {
    console.error('Error fetching HTML:', error);
    return NextResponse.json(
      { error: 'Failed to fetch HTML' },
      { status: 500 }
    );
  }
}

