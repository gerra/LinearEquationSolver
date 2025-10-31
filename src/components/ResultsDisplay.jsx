import React from 'react';
import {
    Box,
    Typography,
    Paper,
    Alert,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableRow,
    Chip,
    Accordion,
    AccordionSummary,
    AccordionDetails
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { formatResult, formatStepValue } from '../utils/numberFormatter';

export default function ResultsDisplay({ result }) {
    if (!result) {
        return null;
    }

    const getStatusColor = (status) => {
        switch (status) {
            case 'unique-solution':
                return 'success';
            case 'no-solution':
                return 'error';
            case 'infinite-solutions':
                return 'warning';
            default:
                return 'default';
        }
    };

    const getStatusLabel = (status) => {
        switch (status) {
            case 'unique-solution':
                return 'Unique Solution';
            case 'no-solution':
                return 'No Solution';
            case 'infinite-solutions':
                return 'Infinite Solutions';
            case 'invalid':
                return 'Invalid';
            default:
                return 'Unknown';
        }
    };

    return (
        <Box sx={{ mt: 3 }}>
            <Typography variant="h6" gutterBottom>
                Solution
            </Typography>

            <Alert
                severity={getStatusColor(result.status)}
                sx={{ mb: 2 }}
                action={<Chip label={getStatusLabel(result.status)} color={getStatusColor(result.status)} />}
            >
                {result.message}
            </Alert>

            {result.solution && (
                <TableContainer component={Paper} sx={{ mt: 2 }}>
                    <Table>
                        <TableBody>
                            {result.solution.map((value, index) => (
                                <TableRow key={index}>
                                    <TableCell>
                                        <Typography variant="body1" fontWeight="bold">
                                            x<sub>{index + 1}</sub>
                                        </Typography>
                                    </TableCell>
                                    <TableCell align="right">
                                        <Typography variant="body1">
                                            {typeof value === 'number' ? formatResult(value) : value}
                                        </Typography>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            )}

            {result.determinant !== null && result.determinant !== undefined && (
                <Paper sx={{ p: 2, mt: 2, bgcolor: 'background.default' }}>
                    <Typography variant="body2" color="text.secondary">
                        Determinant of A: <strong>{formatResult(result.determinant)}</strong>
                    </Typography>
                </Paper>
            )}

            {result.steps && result.steps.length > 0 && (
                <Box sx={{ mt: 3 }}>
                    <Typography variant="h6" gutterBottom>
                        Step-by-Step Solution
                    </Typography>
                    {result.steps.map((step, index) => (
                        <Accordion key={index} sx={{ mt: 1 }}>
                            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                                <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mr: 2 }}>
                                    Step {step.step}: {step.title}
                                </Typography>
                            </AccordionSummary>
                            <AccordionDetails>
                                <Typography variant="body2" color="text.secondary" gutterBottom>
                                    {step.description}
                                </Typography>

                                {step.matrix && (
                                    <Box sx={{ mt: 2 }}>
                                        <Typography variant="body2" fontWeight="bold" gutterBottom>
                                            Matrix:
                                        </Typography>
                                        <TableContainer component={Paper} variant="outlined" sx={{ mt: 1 }}>
                                            <Table size="small">
                                                <TableBody>
                                                    {step.matrix.map((row, rowIdx) => (
                                                        <TableRow key={rowIdx}>
                                                            {row.map((cell, colIdx) => (
                                                                <TableCell
                                                                    key={colIdx}
                                                                    align="center"
                                                                    sx={{
                                                                        border: '1px solid',
                                                                        borderColor: 'divider',
                                                                        minWidth: '60px'
                                                                    }}
                                                                >
                                                                    {typeof cell === 'number' ? formatStepValue(cell) : cell}
                                                                </TableCell>
                                                            ))}
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </TableContainer>
                                    </Box>
                                )}

                                {step.vector && (
                                    <Box sx={{ mt: 2 }}>
                                        <Typography variant="body2" fontWeight="bold" gutterBottom>
                                            Vector:
                                        </Typography>
                                        <Typography variant="body1" sx={{ fontFamily: 'monospace' }}>
                                            [{step.vector.join(', ')}]
                                        </Typography>
                                    </Box>
                                )}

                                {step.value !== undefined && step.value !== null && (
                                    <Box sx={{ mt: 2 }}>
                                        <Typography variant="body2" fontWeight="bold">
                                            Value: <strong>{typeof step.value === 'number' ? formatResult(step.value) : step.value}</strong>
                                        </Typography>
                                    </Box>
                                )}

                                {step.calculation && (
                                    <Box sx={{ mt: 2 }}>
                                        <Typography variant="body2" fontWeight="bold" gutterBottom>
                                            Calculation:
                                        </Typography>
                                        <Typography variant="body1" sx={{ fontFamily: 'monospace', bgcolor: 'background.default', p: 1, borderRadius: 1 }}>
                                            {step.calculation}
                                        </Typography>
                                    </Box>
                                )}

                                {step.detAi !== undefined && step.detAi !== null && (
                                    <Box sx={{ mt: 2 }}>
                                        <Typography variant="body2" fontWeight="bold">
                                            Determinant: <strong>{typeof step.detAi === 'number' ? formatResult(step.detAi) : step.detAi}</strong>
                                        </Typography>
                                    </Box>
                                )}
                            </AccordionDetails>
                        </Accordion>
                    ))}
                </Box>
            )}
        </Box>
    );
}

