/**
 * OpenAI Vision API integration for matrix detection
 * Uses GPT-4 Vision to analyze images and extract matrix coefficients
 */

/**
 * Processes image using OpenAI Vision API
 * @param {File} imageFile - Image file to process
 * @param {string} apiKey - OpenAI API key
 * @param {Function} onProgress - Progress callback (0-1)
 * @returns {Promise<Object>} - {text, error}
 */
export async function processImageWithOpenAI(imageFile, apiKey, onProgress) {
    if (!apiKey) {
        return {
            text: '',
            error: 'OpenAI API key is required. Please add it in settings.'
        };
    }

    try {
        if (onProgress) onProgress(0.2);

        // Convert image file to base64
        const base64Image = await fileToBase64(imageFile);

        if (onProgress) onProgress(0.5);

        // Prepare the request
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: 'gpt-4o', // Use gpt-4o which supports vision
                messages: [
                    {
                        role: 'user',
                        content: [
                            {
                                type: 'text',
                                text: `Analyze this image of a system of linear equations. Extract the coefficients and constants exactly as shown, and return them in the following format (one equation per line):

Each equation should be in the format: coefficient1x1 + coefficient2x2 + ... = constant

For example, if you see:
1x₁ - 1x₂ + 3x₃ - 3x₄ = -12
3x₁ - 2x₂ + 7x₃ - 10x₄ = -36

Return it as:
1x1 - 1x2 + 3x3 - 3x4 = -12
3x1 - 2x2 + 7x3 - 10x4 = -36

Important:
- Write subscripts as regular numbers (x₁ → x1, x₂ → x2, etc.)
- Include all signs (+ or -)
- Include all coefficients (even if 1 or -1)
- Be precise with the constants
- Return ONLY the equations, nothing else`
                            },
                            {
                                type: 'image_url',
                                image_url: {
                                    url: `data:${imageFile.type};base64,${base64Image}`
                                }
                            }
                        ]
                    }
                ],
                max_tokens: 1000
            })
        });

        if (onProgress) onProgress(0.8);

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error?.message || `API error: ${response.statusText}`);
        }

        const data = await response.json();

        if (onProgress) onProgress(1.0);

        const text = data.choices?.[0]?.message?.content || '';

        if (!text) {
            return {
                text: '',
                error: 'No response from OpenAI API'
            };
        }

        return {
            text: text.trim(),
            error: null
        };

    } catch (error) {
        return {
            text: '',
            error: error.message || 'OpenAI API request failed'
        };
    }
}

/**
 * Converts a file to base64 string
 * @param {File} file - File to convert
 * @returns {Promise<string>} - Base64 string
 */
function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            // Remove data:image/jpeg;base64, prefix
            const base64 = reader.result.split(',')[1];
            resolve(base64);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

/**
 * Validates OpenAI API key format
 * @param {string} apiKey - API key to validate
 * @returns {boolean} - True if format looks valid
 */
export function validateAPIKey(apiKey) {
    // OpenAI API keys typically start with "sk-" and are ~50 characters
    return apiKey && apiKey.startsWith('sk-') && apiKey.length > 40;
}

