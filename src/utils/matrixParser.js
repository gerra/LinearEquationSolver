/**
 * Utility to parse OCR text into a matrix format
 * Handles various formats of matrix representation
 */

/**
 * Parses OCR text to extract matrix coefficients and constants
 * @param {string} ocrText - Text extracted from OCR
 * @returns {Object|null} - {matrix, constants} or null if parsing fails
 */
export function parseMatrixFromText(ocrText) {
    if (!ocrText || ocrText.trim().length === 0) {
        return null;
    }

    // Normalize text: remove extra whitespace, normalize line breaks
    let normalized = ocrText
        .replace(/\r\n/g, '\n')
        .replace(/\r/g, '\n')
        .split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0)
        .join('\n');

    // Try parsing as equation format first (with variables like x1, x2, etc.)
    const equationResult = parseEquationFormat(normalized);
    if (equationResult) {
        return equationResult;
    }

    // Fall back to original parsing method
    const lines = normalized.split('\n').map(line => line.trim()).filter(line => line.length > 0);

    if (lines.length === 0) {
        return null;
    }

    const matrix = [];
    const constants = [];

    // Try to parse each line as an equation
    // Format: ax + by + cz = d or ax+by+cz=d or a b c | d
    for (const line of lines) {
        // Check for separator (|, =, or similar)
        let parts;

        if (line.includes('=')) {
            parts = line.split('=');
        } else if (line.includes('|')) {
            parts = line.split('|');
        } else {
            // Assume entire line is coefficients, try to split by spaces
            const values = parseNumbers(line);
            if (values && values.length > 0) {
                // Last value might be constant
                if (values.length > 1) {
                    constants.push(values[values.length - 1]);
                    matrix.push(values.slice(0, -1));
                } else {
                    // Single value, treat as coefficient
                    matrix.push([values[0]]);
                    constants.push(0);
                }
            }
            continue;
        }

        if (parts && parts.length === 2) {
            const coeffs = parseNumbers(parts[0]);
            const constant = parseNumbers(parts[1]);

            if (coeffs && coeffs.length > 0) {
                matrix.push(coeffs);
                constants.push(constant && constant.length > 0 ? constant[0] : 0);
            }
        } else if (parts && parts.length === 1) {
            // Try parsing as space-separated values
            const values = parseNumbers(parts[0]);
            if (values && values.length > 1) {
                constants.push(values[values.length - 1]);
                matrix.push(values.slice(0, -1));
            }
        }
    }

    // Validate that all rows have the same number of columns
    if (matrix.length === 0) {
        return null;
    }

    const numCols = matrix[0].length;
    const validMatrix = matrix.every(row => row.length === numCols);

    if (!validMatrix) {
        return null;
    }

    // Ensure constants array matches matrix rows
    while (constants.length < matrix.length) {
        constants.push(0);
    }

    return {
        matrix: matrix,
        constants: constants.slice(0, matrix.length)
    };
}

/**
 * Parses equations in standard format with variables
 * Format: 1x1 - 1x2 + 3x3 - 3x4 = -12
 * Or: x1 - x2 + 3x3 - 3x4 = -12
 * Handles: 1x1, -1x2, +3x3, x1 (implicit 1), subscripts (x₁, x₂), etc.
 * @param {string} text - Text to parse
 * @returns {Object|null} - {matrix, constants} or null if parsing fails
 */
function parseEquationFormat(text) {
    // More aggressive normalization first
    let normalized = text
        // Normalize subscripts
        .replace(/[₁₂₃₄₅₆₇₈₉₀]/g, (m) => {
            const subscripts = {
                '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5',
                '₆': '6', '₇': '7', '₈': '8', '₉': '9', '₀': '0'
            };
            return subscripts[m] || m;
        })
        // Normalize x variants
        .replace(/[x×X]/g, 'x')
        // Normalize common OCR errors
        .replace(/[Oo](?=\d)/g, '0') // O before digit -> 0
        .replace(/[Il1](?=x)/g, '1') // I/l before x -> 1
        .replace(/[Ss5](?=\d)/g, '5') // S before digit -> 5
        .replace(/[Zz2](?=\d)/g, '2'); // Z before digit -> 2

    // Split by lines first
    const lines = normalized.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    const equations = [];

    for (const line of lines) {
        // Skip lines without = sign (likely not an equation)
        if (!line.includes('=')) continue;

        const parts = line.split('=');
        if (parts.length !== 2) continue;

        let leftSide = parts[0].trim();
        const rightSide = parts[1].trim();

        // Parse the constant (right side) - get the last number (may have signs)
        const constMatch = rightSide.match(/-?\d+\.?\d*/);
        if (!constMatch) continue;

        const constant = parseFloat(constMatch[0]);
        if (isNaN(constant)) continue;

        // Parse coefficients from left side
        // Handle multiple formats:
        // 1. "1x1", "x1", "-1x2", "+3x3"
        // 2. "1 x 1", "- 3 x 3"
        // 3. OCR might merge: "1x1" or "1x 1" or "1 x1"
        // 4. OCR might not recognize "x": "11", "12" (where "1x1" became "11")
        // 5. OCR might replace "x" with similar characters: "1×1", "1*1", etc.

        // Better approach: Split equation by operators first, then parse each term
        // This ensures we capture signs correctly

        // Normalize x variants first
        leftSide = leftSide.replace(/\s*[x×*]\s*/gi, 'x');

        // Split by operators but keep them for sign detection
        // Handle first term which may not have explicit sign
        const terms = [];
        let currentTerm = '';
        let currentSign = 1;

        // Check if equation starts with negative sign
        const trimmedLeft = leftSide.trim();
        let startIndex = 0;
        if (trimmedLeft[0] === '-') {
            currentSign = -1;
            startIndex = 1;
        } else if (trimmedLeft[0] === '+') {
            currentSign = 1;
            startIndex = 1;
        }

        // Process left side character by character to detect operators
        for (let i = startIndex; i < leftSide.length; i++) {
            const char = leftSide[i];

            if (char === '+' || char === '-') {
                // Save previous term if it exists
                if (currentTerm.trim().length > 0) {
                    terms.push({ term: currentTerm.trim(), sign: currentSign });
                }
                // Start new term with this sign
                currentSign = char === '-' ? -1 : 1;
                currentTerm = '';
            } else if (!/\s/.test(char)) {
                // Add non-whitespace characters to current term
                currentTerm += char;
            }
            // Skip whitespace entirely
        }

        // Don't forget the last term
        if (currentTerm.trim().length > 0) {
            terms.push({ term: currentTerm.trim(), sign: currentSign });
        }

        // If no terms found, try direct pattern matching
        if (terms.length === 0) {
            // Fallback: try pattern matching approach
            const coeffPattern = /([+-]?)\s*(\d*)[x×*](\d+)/gi;
            let match;
            while ((match = coeffPattern.exec(leftSide)) !== null) {
                const sign = match[1] === '-' ? -1 : (match[1] === '+' ? 1 : 1);
                terms.push({
                    term: match[0],
                    sign: sign,
                    coeffStr: match[2] || '',
                    varIndexStr: match[3]
                });
            }
        }

        // Extract variable indices to determine matrix size
        const varIndices = new Set();
        const coeffs = {};

        // Parse each term
        for (const termObj of terms) {
            const term = termObj.term;
            const sign = termObj.sign;

            // Match pattern in term: optional digits followed by x followed by digits
            const termPattern = /(\d*)[x×*](\d+)/i;
            const termMatch = term.match(termPattern);

            if (termMatch) {
                const coeffStr = termMatch[1] || '';
                const varIndexStr = termMatch[2];

                // Determine coefficient
                let coeffValue = 1;
                if (coeffStr.length > 0) {
                    const parsedCoeff = parseFloat(coeffStr);
                    if (!isNaN(parsedCoeff)) {
                        coeffValue = Math.abs(parsedCoeff); // Use absolute, sign is separate
                    }
                }

                // Determine variable index
                const varIndex = parseInt(varIndexStr, 10) - 1;

                if (!isNaN(varIndex) && varIndex >= 0) {
                    varIndices.add(varIndex);
                    const coeff = coeffValue * sign; // Apply sign here
                    coeffs[varIndex] = (coeffs[varIndex] || 0) + coeff;
                }
            }
        }

        // Second try: If no x pattern found, try to detect patterns where x might be missing
        // Look for sequences of numbers that could represent coefficients
        // Pattern like "1-1+3-3" where each number is a coefficient
        if (varIndices.size === 0) {
            // Try splitting by operators to get individual terms
            // But preserve the original string to check for signs
            const operatorPattern = /([+-]?)\s*(\d+)/g;
            let termMatch;
            const possibleCoeffs = [];

            // Extract all numbers with their signs
            let lastPos = 0;
            while ((termMatch = operatorPattern.exec(leftSide)) !== null) {
                const sign = termMatch[1] === '-' ? -1 : 1;
                const numStr = termMatch[2];
                const num = parseFloat(numStr);

                if (!isNaN(num)) {
                    // Check if this could be a variable pattern
                    // If number is single or double digit (1-99), might be coefficient
                    // If larger, might be merged like "11" = "1x1"
                    if (num <= 99) {
                        possibleCoeffs.push({
                            value: num * sign,
                            position: termMatch.index
                        });
                    }
                }
                lastPos = termMatch.index + termMatch[0].length;
            }

            // If we found 2-10 possible coefficients, use them
            if (possibleCoeffs.length >= 2 && possibleCoeffs.length <= 10) {
                // Sort by position to maintain order
                possibleCoeffs.sort((a, b) => a.position - b.position);
                const coeffList = possibleCoeffs.map(p => p.value);

                // Check if last matches constant
                const constantNum = parseFloat(constMatch[0]);
                let finalCoeffs = coeffList;
                if (coeffList.length > 0 && Math.abs(coeffList[coeffList.length - 1] - constantNum) < 0.01) {
                    finalCoeffs = coeffList.slice(0, -1);
                }

                if (finalCoeffs.length >= 2) {
                    // Create equations with these coefficients (treat as sequential variables)
                    equations.push({
                        coefficients: finalCoeffs,
                        constant: constantNum
                    });
                    continue;
                }
            }
        }

        // If we still haven't found anything, try a more lenient approach
        // This handles cases where OCR didn't recognize "x" characters
        // Look for patterns like "1 1 3 -3 = -12" or "1-1+3-3=-12" (space-separated or merged numbers)
        if (varIndices.size === 0) {
            // Try extracting all numbers and operators from left side
            // First, try to split by operators + or - to find terms
            let terms = leftSide.split(/[+-]/).filter(t => t.trim().length > 0);

            // If that didn't work, try extracting all numbers
            if (terms.length === 0 || terms.length === 1) {
                const allNumbers = leftSide.match(/[-+]?\s*\d+/g);
                if (allNumbers && allNumbers.length > 0) {
                    terms = allNumbers;
                }
            }

            const constantNum = parseFloat(constMatch[0]);

            if (terms && terms.length > 0) {
                // Try to parse terms - they might be like "1x1", "1", "11", etc.
                const coefficients = [];

                for (let i = 0; i < terms.length; i++) {
                    const term = terms[i].trim();
                    // Remove any remaining "x" patterns that OCR might have partially recognized
                    const cleaned = term.replace(/[xX]/g, '').replace(/\s+/g, '');

                    // Try to parse as a number
                    let num = parseFloat(cleaned);

                    // If parsing fails, try to extract just digits
                    if (isNaN(num)) {
                        const digits = cleaned.match(/\d+/g);
                        if (digits && digits.length > 0) {
                            num = parseFloat(digits[0]);
                        }
                    }

                    if (!isNaN(num)) {
                        // Determine sign based on position in original string
                        // Check if there was a "-" before this term
                        let termStart = leftSide.indexOf(term);
                        let sign = 1;

                        // Look backwards for operators
                        if (termStart > 0) {
                            const beforeTerm = leftSide.substring(Math.max(0, termStart - 2), termStart);
                            if (beforeTerm.includes('-')) {
                                sign = -1;
                            }
                        }

                        // Also check if the number itself is negative
                        if (num < 0) {
                            sign = -1;
                            num = Math.abs(num);
                        }

                        coefficients.push(num * sign);
                    }
                }

                // Filter out zeros and duplicates that might be from OCR errors
                const validCoeffs = coefficients.filter(c => c !== 0);

                // If we have a reasonable number of coefficients (2-10 typically for systems of equations)
                if (validCoeffs.length >= 2 && validCoeffs.length <= 10) {
                    // Check if last coefficient matches constant (might have been parsed twice)
                    let coeffList = validCoeffs;
                    if (Math.abs(validCoeffs[validCoeffs.length - 1] - constantNum) < 0.01) {
                        coeffList = validCoeffs.slice(0, -1);
                    }

                    if (coeffList.length > 0) {
                        // Create equation with these coefficients
                        equations.push({
                            coefficients: coeffList,
                            constant: constantNum
                        });
                        continue; // Move to next equation
                    }
                }
            }
        }

        // If we found variable indices, create coefficient array
        if (varIndices.size > 0) {
            const maxVarIndex = Math.max(...Array.from(varIndices));
            const coeffArray = new Array(maxVarIndex + 1).fill(0);

            // Set coefficients
            for (const [index, value] of Object.entries(coeffs)) {
                coeffArray[parseInt(index, 10)] = value;
            }

            equations.push({
                coefficients: coeffArray,
                constant: constant
            });
        }
    }

    if (equations.length === 0) {
        return null;
    }

    // Determine the maximum number of variables across all equations
    const maxVars = Math.max(...equations.map(eq => eq.coefficients.length));

    // Normalize all equations to have the same number of variables
    const matrix = [];
    const constants = [];

    for (const eq of equations) {
        const coeffs = [...eq.coefficients];
        while (coeffs.length < maxVars) {
            coeffs.push(0);
        }
        matrix.push(coeffs);
        constants.push(eq.constant);
    }

    // Validate
    if (matrix.length === 0 || matrix[0].length === 0) {
        return null;
    }

    return {
        matrix: matrix,
        constants: constants
    };
}

/**
 * Extracts numbers from a string, handling various formats
 * @param {string} text - Text containing numbers
 * @returns {number[]|null} - Array of parsed numbers
 */
function parseNumbers(text) {
    if (!text) return null;

    // Remove common OCR errors and normalize
    const cleaned = text
        .replace(/[|]/g, ' ') // Replace pipes with spaces
        .replace(/[Oo]/g, '0') // Common OCR error: O -> 0
        .replace(/[Il]/g, '1') // Common OCR error: I/l -> 1
        .replace(/[Ss]/g, '5') // Common OCR error: S -> 5
        .replace(/[Zz]/g, '2'); // Common OCR error: Z -> 2

    // Match numbers (including decimals and negatives)
    const numberPattern = /-?\d+\.?\d*/g;
    const matches = cleaned.match(numberPattern);

    if (!matches || matches.length === 0) {
        return null;
    }

    return matches.map(m => {
        const num = parseFloat(m);
        return isNaN(num) ? null : num;
    }).filter(n => n !== null);
}

/**
 * Validates if parsed matrix data is reasonable
 * @param {Object} data - {matrix, constants}
 * @returns {boolean} - True if valid
 */
export function validateParsedMatrix(data) {
    if (!data || !data.matrix || !data.constants) {
        return false;
    }

    if (data.matrix.length === 0) {
        return false;
    }

    const numCols = data.matrix[0].length;
    if (numCols === 0) {
        return false;
    }

    // Check all rows have same number of columns
    if (!data.matrix.every(row => row.length === numCols)) {
        return false;
    }

    // Check constants match number of rows
    if (data.constants.length !== data.matrix.length) {
        return false;
    }

    return true;
}

