import React, { useState, useRef, useEffect } from 'react';
import {
    Box,
    Button,
    Paper,
    Typography,
    LinearProgress,
    Alert,
    TextField,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Chip
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import SettingsIcon from '@mui/icons-material/Settings';
import { processImageWithOCR, processImageWithOCRAndPreprocessing } from '../utils/ocrProcessor';
import { processImageWithOpenAI, validateAPIKey } from '../utils/openaiVision';
import { parseMatrixFromText, validateParsedMatrix } from '../utils/matrixParser';

export default function PhotoUpload({ onMatrixExtracted }) {
    const [image, setImage] = useState(null);
    const [preview, setPreview] = useState(null);
    const [processing, setProcessing] = useState(false);
    const [progress, setProgress] = useState(0);
    const [error, setError] = useState(null);
    const [extractedMatrix, setExtractedMatrix] = useState(null);
    const [editDialogOpen, setEditDialogOpen] = useState(false);
    const [editMatrix, setEditMatrix] = useState(null);
    const [editConstants, setEditConstants] = useState(null);
    const [ocrText, setOcrText] = useState(null);
    const [showOcrText, setShowOcrText] = useState(false);
    const [showManualInput, setShowManualInput] = useState(false);
    const [manualText, setManualText] = useState('');
    const [usePreprocessing, setUsePreprocessing] = useState(true);
    const [useOpenAI, setUseOpenAI] = useState(() => {
        // Auto-enable OpenAI if API key exists
        const key = localStorage.getItem('openai_api_key') || '';
        return key && validateAPIKey(key);
    });
    const [openAIKey, setOpenAIKey] = useState(() => {
        // Try to load from localStorage
        return localStorage.getItem('openai_api_key') || '';
    });
    const [showAPIKeyDialog, setShowAPIKeyDialog] = useState(false);
    const fileInputRef = useRef(null);
    const hasProcessedRef = useRef(false);

    const processOCR = React.useCallback(async (imageFile) => {
        if (!imageFile) return;

        setProcessing(true);
        setError(null);
        setProgress(0);

        try {
            let result;
            const shouldUseOpenAI = useOpenAI && openAIKey && validateAPIKey(openAIKey);

            console.log('Processing image with:', shouldUseOpenAI ? 'OpenAI Vision' : 'Tesseract OCR');
            console.log('useOpenAI:', useOpenAI);
            console.log('openAIKey exists:', !!openAIKey);
            console.log('API key valid:', openAIKey ? validateAPIKey(openAIKey) : false);

            if (shouldUseOpenAI) {
                // Use OpenAI Vision API
                console.log('Using OpenAI Vision API...');
                result = await processImageWithOpenAI(
                    imageFile,
                    openAIKey,
                    (progressValue) => {
                        setProgress(progressValue);
                    }
                );
                console.log('OpenAI result:', result);
            } else {
                // Use Tesseract.js OCR
                console.log('Using Tesseract OCR...');
                result = await processImageWithOCRAndPreprocessing(
                    imageFile,
                    (progressValue) => {
                        setProgress(progressValue);
                    },
                    usePreprocessing
                );
            }

            if (result.error) {
                const errorMsg = useOpenAI && openAIKey
                    ? `OpenAI Error: ${result.error}`
                    : `OCR Error: ${result.error}`;
                setError(errorMsg);
                setProcessing(false);
                return;
            }

            // Store OCR text for debugging
            setOcrText(result.text);

            // Parse the extracted text
            const parsed = parseMatrixFromText(result.text);

            if (!parsed || !validateParsedMatrix(parsed)) {
                setError('Could not extract matrix from image. Please ensure the image is clear and the matrix is well-formatted. You can try uploading again.');
                setShowOcrText(true); // Show OCR text to help debug
                setProcessing(false);
                return;
            }

            setShowOcrText(false);

            setExtractedMatrix(parsed);
            setEditMatrix(parsed.matrix);
            setEditConstants(parsed.constants);
            setEditDialogOpen(true);
            setProcessing(false);
        } catch (err) {
            setError(`Processing error: ${err.message}`);
            setProcessing(false);
        }
    }, [useOpenAI, openAIKey, usePreprocessing]);

    // Automatically process OCR when preview is ready
    useEffect(() => {
        if (image && preview && !hasProcessedRef.current) {
            hasProcessedRef.current = true;
            processOCR(image);
        }
    }, [image, preview, processOCR]);

    // Reset processed flag when image changes
    useEffect(() => {
        hasProcessedRef.current = false;
    }, [image]);

    const handleFileSelect = (event) => {
        const file = event.target.files?.[0];
        if (file) {
            if (!file.type.startsWith('image/')) {
                setError('Please select an image file');
                return;
            }
            setImage(file);
            setError(null);
            setProgress(0);
            setExtractedMatrix(null);
            setProcessing(false);

            // Create preview
            const reader = new FileReader();
            reader.onload = (e) => {
                setPreview(e.target.result);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleDrop = (event) => {
        event.preventDefault();
        const file = event.dataTransfer.files[0];
        if (file && file.type.startsWith('image/')) {
            setImage(file);
            setError(null);
            setProgress(0);
            setExtractedMatrix(null);
            setProcessing(false);

            const reader = new FileReader();
            reader.onload = (e) => {
                setPreview(e.target.result);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleDragOver = (event) => {
        event.preventDefault();
    };

    const handleRetryOCR = () => {
        if (image) {
            setExtractedMatrix(null);
            setError(null);
            hasProcessedRef.current = false;
            processOCR(image);
        }
    };

    const handleConfirmExtraction = () => {
        if (editMatrix && editConstants && onMatrixExtracted) {
            onMatrixExtracted(editMatrix, editConstants);
            setEditDialogOpen(false);
            setImage(null);
            setPreview(null);
            setExtractedMatrix(null);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const handleCancelExtraction = () => {
        setEditDialogOpen(false);
        setExtractedMatrix(null);
    };

    const handleEditMatrixChange = (row, col, value) => {
        const newMatrix = editMatrix.map(r => [...r]);
        const numValue = parseFloat(value) || 0;
        newMatrix[row][col] = isNaN(numValue) ? 0 : numValue;
        setEditMatrix(newMatrix);
    };

    const handleEditConstantsChange = (row, value) => {
        const newConstants = [...editConstants];
        const numValue = parseFloat(value) || 0;
        newConstants[row] = isNaN(numValue) ? 0 : numValue;
        setEditConstants(newConstants);
    };

    const handleManualParse = () => {
        if (!manualText.trim()) return;

        setError(null);
        setShowOcrText(false);

        // Parse the manually entered text
        const parsed = parseMatrixFromText(manualText);

        if (!parsed || !validateParsedMatrix(parsed)) {
            setError('Could not parse the equations. Please ensure each equation is on a separate line and includes an "=" sign. Example: 1x1 - 1x2 + 3x3 = -12');
            return;
        }

        setExtractedMatrix(parsed);
        setEditMatrix(parsed.matrix);
        setEditConstants(parsed.constants);
        setEditDialogOpen(true);
        setShowManualInput(false);
        setManualText('');
    };

    const handleClear = () => {
        setImage(null);
        setPreview(null);
        setError(null);
        setExtractedMatrix(null);
        setOcrText(null);
        setShowOcrText(false);
        setShowManualInput(false);
        setManualText('');
        setProgress(0);
        hasProcessedRef.current = false;
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    return (
        <Box sx={{ mb: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">
                    Upload Matrix Photo
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                    {openAIKey && validateAPIKey(openAIKey) && (
                        <Chip
                            label={useOpenAI ? "Using OpenAI Vision" : "Using Tesseract OCR"}
                            color={useOpenAI ? "primary" : "default"}
                            size="small"
                        />
                    )}
                    <Button
                        variant="outlined"
                        size="small"
                        startIcon={<SettingsIcon />}
                        onClick={() => setShowAPIKeyDialog(true)}
                    >
                        API Settings
                    </Button>
                    {openAIKey && validateAPIKey(openAIKey) && (
                        <Button
                            variant={useOpenAI ? "outlined" : "contained"}
                            size="small"
                            onClick={() => setUseOpenAI(!useOpenAI)}
                        >
                            {useOpenAI ? 'Switch to OCR' : 'Use OpenAI'}
                        </Button>
                    )}
                </Box>
            </Box>

            <Paper
                elevation={2}
                sx={{
                    p: 3,
                    border: '2px dashed',
                    borderColor: 'primary.main',
                    textAlign: 'center',
                    cursor: 'pointer',
                    '&:hover': {
                        borderColor: 'primary.dark',
                        bgcolor: 'action.hover'
                    }
                }}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onClick={() => fileInputRef.current?.click()}
            >
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileSelect}
                    style={{ display: 'none' }}
                />

                {!preview ? (
                    <Box>
                        <CloudUploadIcon sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
                        <Typography variant="body1" gutterBottom>
                            Click to upload or drag and drop
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            Supported formats: JPG, PNG, GIF
                        </Typography>
                    </Box>
                ) : (
                    <Box>
                        <img
                            src={preview}
                            alt="Preview"
                            style={{ maxWidth: '100%', maxHeight: '300px', marginBottom: '16px' }}
                        />
                        <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
                            {error && (
                                <Button variant="contained" onClick={handleRetryOCR} disabled={processing}>
                                    Retry OCR
                                </Button>
                            )}
                            <Button variant="outlined" onClick={handleClear}>
                                Clear
                            </Button>
                        </Box>
                    </Box>
                )}
            </Paper>

            {processing && (
                <Box sx={{ mt: 2 }}>
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                        {useOpenAI && openAIKey ? 'Processing with OpenAI Vision...' : 'Processing image...'} {Math.round(progress * 100)}%
                    </Typography>
                    <LinearProgress variant="determinate" value={progress * 100} />
                    {useOpenAI && openAIKey && (
                        <Typography variant="caption" color="primary" sx={{ mt: 1, display: 'block' }}>
                            Using ChatGPT Vision API for better accuracy
                        </Typography>
                    )}
                </Box>
            )}

            {error && (
                <Alert severity="error" sx={{ mt: 2 }}>
                    {error}
                    {showOcrText && ocrText && (
                        <Box sx={{ mt: 2 }}>
                            <Typography variant="caption" fontWeight="bold" display="block" gutterBottom>
                                Extracted OCR Text:
                            </Typography>
                            <Paper sx={{ p: 2, bgcolor: 'background.default', maxHeight: '200px', overflow: 'auto' }}>
                                <Typography variant="body2" sx={{ fontFamily: 'monospace', whiteSpace: 'pre-wrap' }}>
                                    {ocrText || '(No text extracted)'}
                                </Typography>
                            </Paper>
                            <Box sx={{ mt: 2, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
                                <Button
                                    variant="outlined"
                                    size="small"
                                    onClick={() => setShowManualInput(!showManualInput)}
                                >
                                    {showManualInput ? 'Hide' : 'Show'} Manual Input
                                </Button>
                                <Button
                                    variant="outlined"
                                    size="small"
                                    onClick={() => {
                                        setUsePreprocessing(!usePreprocessing);
                                        hasProcessedRef.current = false;
                                        processOCR(image);
                                    }}
                                >
                                    Retry with {usePreprocessing ? 'Raw' : 'Enhanced'} Image
                                </Button>
                            </Box>
                        </Box>
                    )}
                    {showManualInput && (
                        <Box sx={{ mt: 2 }}>
                            <Typography variant="caption" fontWeight="bold" display="block" gutterBottom>
                                Manual Equation Input:
                            </Typography>
                            <TextField
                                fullWidth
                                multiline
                                rows={6}
                                placeholder="Enter equations manually, one per line. Example:&#10;1x1 - 1x2 + 3x3 - 3x4 = -12&#10;3x1 - 2x2 + 7x3 - 10x4 = -36"
                                value={manualText}
                                onChange={(e) => setManualText(e.target.value)}
                                sx={{ mt: 1 }}
                                variant="outlined"
                            />
                            <Button
                                variant="contained"
                                size="small"
                                onClick={handleManualParse}
                                sx={{ mt: 1 }}
                                disabled={!manualText.trim()}
                            >
                                Parse Equations
                            </Button>
                        </Box>
                    )}
                </Alert>
            )}

            {/* API Key Dialog */}
            <Dialog open={showAPIKeyDialog} onClose={() => setShowAPIKeyDialog(false)}>
                <DialogTitle>OpenAI API Settings</DialogTitle>
                <DialogContent>
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                        To use ChatGPT Vision for better matrix detection, you need an OpenAI API key.
                    </Typography>
                    <TextField
                        fullWidth
                        label="OpenAI API Key"
                        type="password"
                        value={openAIKey}
                        onChange={(e) => {
                            const key = e.target.value;
                            setOpenAIKey(key);
                            // Save to localStorage
                            if (key) {
                                localStorage.setItem('openai_api_key', key);
                            } else {
                                localStorage.removeItem('openai_api_key');
                            }
                            // Auto-enable OpenAI if valid key is entered
                            if (validateAPIKey(key)) {
                                setUseOpenAI(true);
                            }
                        }}
                        helperText="Your API key is stored locally in your browser. Get one at https://platform.openai.com/api-keys"
                        sx={{ mt: 2 }}
                    />
                    {openAIKey && !validateAPIKey(openAIKey) && (
                        <Typography variant="caption" color="error" sx={{ mt: 1, display: 'block' }}>
                            API key format looks invalid. It should start with "sk-".
                        </Typography>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setShowAPIKeyDialog(false)}>Close</Button>
                </DialogActions>
            </Dialog>

            {/* Edit Dialog */}
            <Dialog open={editDialogOpen} onClose={handleCancelExtraction} maxWidth="md" fullWidth>
                <DialogTitle>Review Extracted Matrix</DialogTitle>
                <DialogContent>
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                        Please review and correct the extracted matrix values if needed:
                    </Typography>
                    {ocrText && (
                        <Box sx={{ mb: 2, mt: 2 }}>
                            <Typography variant="caption" fontWeight="bold" display="block" gutterBottom>
                                Extracted OCR Text (for reference):
                            </Typography>
                            <Paper sx={{ p: 1.5, bgcolor: 'background.default', maxHeight: '150px', overflow: 'auto' }}>
                                <Typography variant="caption" sx={{ fontFamily: 'monospace', whiteSpace: 'pre-wrap', fontSize: '0.75rem' }}>
                                    {ocrText}
                                </Typography>
                            </Paper>
                        </Box>
                    )}
                    {editMatrix && editConstants && (
                        <Box sx={{ mt: 2 }}>
                            {editMatrix.map((row, rowIdx) => (
                                <Box key={rowIdx} sx={{ display: 'flex', gap: 1, mb: 1, alignItems: 'center' }}>
                                    {row.map((cell, colIdx) => (
                                        <TextField
                                            key={colIdx}
                                            type="number"
                                            value={cell === 0 ? '0' : cell}
                                            onChange={(e) => handleEditMatrixChange(rowIdx, colIdx, e.target.value)}
                                            size="small"
                                            sx={{ width: 80 }}
                                            inputProps={{ step: '0.01' }}
                                        />
                                    ))}
                                    <Typography sx={{ mx: 1 }}>|</Typography>
                                    <TextField
                                        type="number"
                                        value={editConstants[rowIdx] === 0 ? '0' : editConstants[rowIdx]}
                                        onChange={(e) => handleEditConstantsChange(rowIdx, e.target.value)}
                                        size="small"
                                        sx={{ width: 80 }}
                                        inputProps={{ step: '0.01' }}
                                        label={`b${rowIdx + 1}`}
                                    />
                                </Box>
                            ))}
                        </Box>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleCancelExtraction}>Cancel</Button>
                    <Button onClick={handleConfirmExtraction} variant="contained">
                        Use This Matrix
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}

