import React from 'react';
import { TextField, Box, Typography, Paper, Grid } from '@mui/material';

export default function MatrixInput({ matrix, constants, onMatrixChange, onConstantsChange }) {
    const rows = matrix.length;
    const cols = rows > 0 ? matrix[0].length : 0;

    const handleMatrixChange = (row, col, value) => {
        const newMatrix = matrix.map(r => [...r]);
        // Allow empty string during editing, convert to 0 on blur if empty
        if (value === '' || value === '-') {
            newMatrix[row][col] = 0;
        } else {
            const numValue = parseFloat(value);
            newMatrix[row][col] = isNaN(numValue) ? 0 : numValue;
        }
        onMatrixChange(newMatrix);
    };

    const handleConstantsChange = (row, value) => {
        const newConstants = [...constants];
        // Allow empty string during editing, convert to 0 on blur if empty
        if (value === '' || value === '-') {
            newConstants[row] = 0;
        } else {
            const numValue = parseFloat(value);
            newConstants[row] = isNaN(numValue) ? 0 : numValue;
        }
        onConstantsChange(newConstants);
    };

    if (rows === 0 || cols === 0) {
        return (
            <Typography variant="body2" color="text.secondary">
                Please set matrix dimensions first
            </Typography>
        );
    }

    return (
        <Box>
            <Typography variant="h6" gutterBottom>
                Coefficient Matrix (A) and Constants (b)
            </Typography>
            <Paper elevation={2} sx={{ p: 2 }}>
                <Grid container spacing={1} alignItems="center">
                    {/* Matrix cells */}
                    {matrix.map((row, rowIdx) => (
                        <React.Fragment key={rowIdx}>
                            <Grid item xs={12} container spacing={1} alignItems="center">
                                {row.map((cell, colIdx) => (
                                    <Grid item key={colIdx}>
                                        <TextField
                                            type="number"
                                            value={cell === 0 ? '0' : cell}
                                            onChange={(e) => handleMatrixChange(rowIdx, colIdx, e.target.value)}
                                            size="small"
                                            sx={{ width: 80 }}
                                            inputProps={{ step: '0.01' }}
                                        />
                                    </Grid>
                                ))}
                                {/* Separator */}
                                <Grid item>
                                    <Typography variant="h6" sx={{ mx: 1 }}>
                                        |
                                    </Typography>
                                </Grid>
                                {/* Constant */}
                                <Grid item>
                                    <TextField
                                        type="number"
                                        value={constants[rowIdx] === 0 ? '0' : constants[rowIdx]}
                                        onChange={(e) => handleConstantsChange(rowIdx, e.target.value)}
                                        size="small"
                                        sx={{ width: 80 }}
                                        inputProps={{ step: '0.01' }}
                                        label={`b${rowIdx + 1}`}
                                    />
                                </Grid>
                            </Grid>
                        </React.Fragment>
                    ))}
                </Grid>
                <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: 'block' }}>
                    Format: Ax = b (enter coefficients and constants)
                </Typography>
            </Paper>
        </Box>
    );
}

