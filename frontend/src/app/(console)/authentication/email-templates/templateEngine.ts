export interface VisualBuilderData {
    brandColor: string
    logoUrl: string
    logoAlignment?: 'left' | 'center' | 'right'
    headline: string
    body: string
    buttonText: string
    buttonUrl: string
    buttonPadding?: string
    buttonUnderline?: boolean
    footer: string
}

export function generateEmailHtml(data: VisualBuilderData): string {
    const brandColor = data.brandColor || '#000000';
    const logoHtml = data.logoUrl
        ? `
        <div style="text-align: ${data.logoAlignment || 'center'}; margin-bottom: 32px;">
            <img src="${data.logoUrl}" alt="Logo" style="height: 32px; display: inline-block;">
        </div>`
        : '';

    return `<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            margin: 0 !important;
            padding: 0 !important;
            background-color: #f4f7f9;
            width: 100% !important;
            height: 100% !important;
        }
        .wrapper {
            display: flex;
            flex-direction: column;
            width: 100%;
            min-height: 100%;
            background-color: #f4f7f9;
            padding: 32px 0;
            box-sizing: border-box;
        }
        .container {
            max-width: 560px;
            margin: 0 auto;
            background-color: #ffffff;
            border-radius: 12px;
            overflow: hidden;
            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
            border: 1px solid rgba(0,0,0,0.05);
        }
        .content { 
            padding: 32px; 
        }
        .headline { 
            font-size: 22px; 
            font-weight: 800; 
            letter-spacing: -0.02em;
            margin-bottom: 16px; 
            color: #000; 
            line-height: 1.25;
        }
        .body { 
            font-size: 14px; 
            color: #555; 
            margin-bottom: 24px; 
            white-space: pre-wrap; 
        }
        .button-container { 
            margin-bottom: 24px; 
            text-align: center;
        }
        .button { 
            display: inline-block; 
            padding: ${data.buttonUnderline ? '4px 0' : (data.buttonPadding || '7px 32px')}; 
            background-color: ${data.buttonUnderline ? 'transparent' : brandColor}; 
            color: ${data.buttonUnderline ? brandColor : '#ffffff'} !important; 
            text-decoration: ${data.buttonUnderline ? 'underline' : 'none'}; 
            border-radius: ${data.buttonUnderline ? '0' : '12px'}; 
            font-weight: 700; 
            font-size: 14px; 
            box-shadow: ${data.buttonUnderline ? 'none' : `0 4px 15px ${brandColor}44`};
            transition: all 0.2s ease;
        }
        .footer { 
            margin-top: auto;
            padding: 48px 24px 24px 24px; 
            font-size: 11px; 
            color: #94a3b8;
            text-align: center;
            line-height: 1.5;
        }
        @media screen and (max-width: 600px) {
            .wrapper { padding: 0; }
            .container { border-radius: 0; border: none; }
            .content { padding: 40px 24px; }
        }
    </style>
</head>
<body>
    <div class="wrapper">
        <div class="container">
            <div class="content">
                ${logoHtml}
                <div class="headline">${data.headline || ''}</div>
                <div class="body">${data.body || ''}</div>
                ${data.buttonText ? `
                <div class="button-container">
                    <a href="${data.buttonUrl || '#'}" class="button">${data.buttonText}</a>
                </div>
                ` : ''}
            </div>
        </div>
        <div class="footer">
            ${data.footer || 'Sent by CloudSpak &copy; {{current_year}}'}
        </div>
    </div>
</body>
</html>`;
}

export function renderTemplate(html: string, variables: Record<string, string>): string {
    let rendered = html;

    // Handle {{#if var}}...{{/if}}
    // This is a simple regex-based evaluator for the preview
    rendered = rendered.replace(/\{\{\s*#if\s+(\w+)\s*\}\}([\s\S]*?)\{\{\s*\/if\s*\}\}/g, (match, key, content) => {
        return variables[key] ? content : '';
    });

    // Handle {{var}} replacement
    Object.entries(variables).forEach(([key, value]) => {
        const regex = new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, 'g');
        rendered = rendered.replace(regex, value);
    });

    return rendered;
}

export function parseHtmlToData(html: string): VisualBuilderData | null {
    try {
        const headlineMatch = html.match(/<div class="headline">([\s\S]*?)<\/div>/);
        const bodyMatch = html.match(/<div class="body">([\s\S]*?)<\/div>/);
        const buttonTextMatch = html.match(/class="button">(.*?)<\/a>/);
        const buttonUrlMatch = html.match(/href="(.*?)" class="button"/);
        const footerMatch = html.match(/<div class="footer">([\s\S]*?)<\/div>/);
        const logoMatch = html.match(/<img.*?src=["'](.*?)["'].*?alt="Logo"/);

        // Safely extract styles specifically from the .button class to avoid matching container backgrounds
        const buttonStyleMatch = html.match(/\.button\s*\{([\s\S]*?)\}/);
        const buttonStyles = buttonStyleMatch ? buttonStyleMatch[1] : '';
        const colorMatch = buttonStyles.match(/background-color:\s*(#[0-9a-fA-F]{3,6}|rgba?\([\d,\s]+\));/);
        const paddingMatch = buttonStyles.match(/padding:\s*(.*?);/);
        const underlineMatch = buttonStyles.match(/text-decoration:\s*underline;/);
        // Function to strip server-side logic tags for the visual builder
        const cleanContent = (text: string) => {
            if (!text) return '';
            return text
                .replace(/\{\{#if[\s\S]*?\{\{\/if\}\}/g, '') // Strip {{#if}} blocks
                .replace(/\{\{.*?\}\}/g, '')             // Strip raw variables if they clutter
                .trim();
        };

        const alignMatch = html.match(/text-align: (left|center|right);/);

        return {
            brandColor: colorMatch ? colorMatch[1] : '#000000',
            logoUrl: logoMatch ? logoMatch[1] : '',
            logoAlignment: (alignMatch ? alignMatch[1] : 'center') as any,
            headline: headlineMatch ? cleanContent(headlineMatch[1]) : '',
            body: bodyMatch ? bodyMatch[1].trim() : '',
            buttonText: buttonTextMatch ? buttonTextMatch[1].trim() : 'Continue',
            buttonUrl: buttonUrlMatch ? buttonUrlMatch[1].trim() : '',
            buttonPadding: paddingMatch ? paddingMatch[1] : '7px 32px',
            buttonUnderline: !!underlineMatch,
            footer: footerMatch ? footerMatch[1].trim() : ''
        };
    } catch (e) {
        return null;
    }
}
