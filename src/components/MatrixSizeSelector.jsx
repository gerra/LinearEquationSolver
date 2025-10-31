import React from 'react';
import { TextField, Box, Typography } from '@mui/material';

export default function MatrixSizeSelector({ rows, cols, onRowsChange, onColsChange }) {
    const handleRowsChange = (event) => {
        const value = parseInt(event.target.value, 10);
        if (!isNaN(value) && value > 0 && value <= 20) {
            onRowsChange(value);
        }
    };

    const handleColsChange = (event) => {
        const value = parseInt(event.target.value, 10);
        if (!isNaN(value) && value > 0 && value <= 20) {
            onColsChange(value);
        }
    };

    return (
        <Box sx={{ mb: 3 }}>
            <Typography variant="h6" gutterBottom>
                Matrix Dimensions
            </Typography>
            <Box sx={{ display: 'flex', gap: 2 }}>
                <TextField
                    label="Rows"
                    type="number"
                    value={rows}
                    onChange={handleRowsChange}
                    inputProps={{ min: 1, max: 20 }}
                    sx={{ width: 120 }}
                    helperText="Number of equations"
                />
                <TextField
                    label="Columns"
                    type="number"
                    value={cols}
                    onChange={handleColsChange}
                    inputProps={{ min: 1, max: 20 }}
                    sx={{ width: 120 }}
                    helperText="Number of variables"
                />
            </Box>
        </Box>
    );
}

