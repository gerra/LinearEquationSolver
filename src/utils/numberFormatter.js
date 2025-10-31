/**
 * Utility functions for formatting numbers
 */

/**
 * Formats a number intelligently - removes trailing zeros for whole numbers
 * @param {number} num - Number to format
 * @param {number} decimals - Maximum number of decimal places (default: 6)
 * @returns {string} - Formatted number string
 */
export function formatNumber(num, decimals = 6) {
    if (typeof num !== 'number' || isNaN(num)) {
        return String(num);
    }

    // Check if number is effectively whole (within rounding error)
    const rounded = Math.round(num);
    if (Math.abs(num - rounded) < 1e-10) {
        return String(rounded);
    }

    // Format with maximum decimals
    const formatted = num.toFixed(decimals);

    // Remove trailing zeros and decimal point if not needed
    return formatted.replace(/\.?0+$/, '');
}

/**
 * Formats a number for display in results - removes unnecessary decimals
 * @param {number} num - Number to format
 * @returns {string} - Formatted number string
 */
export function formatResult(num) {
    return formatNumber(num, 6);
}

/**
 * Formats a number for display in steps - with fewer decimals
 * @param {number} num - Number to format
 * @returns {string} - Formatted number string
 */
export function formatStepValue(num) {
    return formatNumber(num, 4);
}

