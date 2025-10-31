import React from 'react';
import { FormControl, InputLabel, Select, MenuItem, Box, Typography } from '@mui/material';

export default function MethodSelector({ method, onMethodChange, rows, cols }) {
    const isSquare = rows === cols;
    const isCramerApplicable = isSquare && rows > 0;

    return (
        <Box sx={{ mb: 3 }}>
            <Typography variant="h6" gutterBottom>
                Solving Method
            </Typography>
            <FormControl fullWidth>
                <InputLabel>Method</InputLabel>
                <Select
                    value={method}
                    label="Method"
                    onChange={(e) => onMethodChange(e.target.value)}
                >
                    <MenuItem value="gaussian">Gaussian Elimination</MenuItem>
                    <MenuItem value="cramer" disabled={!isCramerApplicable}>
                        Cramer's Rule {!isCramerApplicable && isSquare === false && '(Requires square matrix)'}
                    </MenuItem>
                </Select>
            </FormControl>
            {!isCramerApplicable && method === 'cramer' && (
                <Typography variant="caption" color="error" sx={{ mt: 1, display: 'block' }}>
                    Cramer's rule only works for square matrices (n × n). Current dimensions: {rows} × {cols}
                </Typography>
            )}
            {method === 'cramer' && isCramerApplicable && (
                <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                    Cramer's rule works for square systems where det(A) ≠ 0
                </Typography>
            )}
        </Box>
    );
}

