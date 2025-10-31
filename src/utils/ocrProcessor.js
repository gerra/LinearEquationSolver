/**
 * OCR processor using Tesseract.js for client-side image recognition
 */

import Tesseract from 'tesseract.js';

/**
 * Processes an image file using OCR to extract matrix data
 * @param {File} imageFile - Image file to process
 * @param {Function} onProgress - Progress callback (progress: 0-1)
 * @returns {Promise<Object>} - {text, confidence, error}
 */
export async function processImageWithOCR(imageFile, onProgress) {
    try {
        // Use Tesseract.js with options optimized for mathematical text
        const options = {
            logger: (info) => {
                if (info.status === 'recognizing text' && onProgress) {
                    const progress = info.progress;
                    onProgress(progress);
                }
            }
        };

        // Try to add character whitelist for better recognition (may not work in all Tesseract.js versions)
        try {
            options.tessedit_char_whitelist = '0123456789+-xX=|()[]{}₁₂₃₄₅₆₇₈₉₀ .\n';
        } catch (e) {
            // Option not supported, continue without it
        }

        const result = await Tesseract.recognize(imageFile, 'eng', options);

        return {
            text: result.data.text,
            confidence: result.data.confidence,
            error: null
        };
    } catch (error) {
        return {
            text: '',
            confidence: 0,
            error: error.message || 'OCR processing failed'
        };
    }
}

/**
 * Preprocesses image to improve OCR accuracy
 * Enhances contrast, brightness, and sharpness for better text recognition
 * @param {File} imageFile - Original image file
 * @returns {Promise<File>} - Preprocessed image file
 */
export async function preprocessImage(imageFile) {
    return new Promise((resolve, reject) => {
        try {
            const img = new Image();
            const url = URL.createObjectURL(imageFile);
            
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                
                // Set canvas size
                canvas.width = img.width;
                canvas.height = img.height;
                
                // Draw image
                ctx.drawImage(img, 0, 0);
                
                // Get image data
                const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const data = imageData.data;
                
                // Apply preprocessing filters
                // 1. Enhance contrast
                const contrast = 1.5;
                const intercept = 128 * (1 - contrast);
                
                for (let i = 0; i < data.length; i += 4) {
                    // RGB channels
                    for (let c = 0; c < 3; c++) {
                        data[i + c] = Math.min(255, Math.max(0, data[i + c] * contrast + intercept));
                    }
                }
                
                // 2. Convert to grayscale and increase contrast
                for (let i = 0; i < data.length; i += 4) {
                    const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
                    const enhanced = gray < 128 ? gray * 0.7 : Math.min(255, gray * 1.2);
                    data[i] = enhanced;
                    data[i + 1] = enhanced;
                    data[i + 2] = enhanced;
                }
                
                // Put processed data back
                ctx.putImageData(imageData, 0, 0);
                
                // Convert canvas to blob
                canvas.toBlob((blob) => {
                    URL.revokeObjectURL(url);
                    if (blob) {
                        const processedFile = new File([blob], imageFile.name, { type: imageFile.type });
                        resolve(processedFile);
                    } else {
                        resolve(imageFile); // Fallback to original
                    }
                }, imageFile.type);
            };
            
            img.onerror = () => {
                URL.revokeObjectURL(url);
                resolve(imageFile); // Fallback to original on error
            };
            
            img.src = url;
        } catch (error) {
            resolve(imageFile); // Fallback to original on error
        }
    });
}

/**
 * Processes image with preprocessing before OCR
 * @param {File} imageFile - Image file to process
 * @param {Function} onProgress - Progress callback
 * @param {boolean} usePreprocessing - Whether to preprocess image first
 * @returns {Promise<Object>} - {text, confidence, error}
 */
export async function processImageWithOCRAndPreprocessing(imageFile, onProgress, usePreprocessing = true) {
    let fileToProcess = imageFile;
    
    if (usePreprocessing) {
        fileToProcess = await preprocessImage(imageFile);
    }
    
    return processImageWithOCR(fileToProcess, onProgress);
}

