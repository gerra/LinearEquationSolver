import React, { useState } from 'react';
import {
    Container,
    Paper,
    Typography,
    Box,
    Button,
    Tabs,
    Tab,
    Alert
} from '@mui/material';
import MatrixSizeSelector from './components/MatrixSizeSelector';
import MatrixInput from './components/MatrixInput';
import PhotoUpload from './components/PhotoUpload';
import MethodSelector from './components/MethodSelector';
import ResultsDisplay from './components/ResultsDisplay';
import { solveGaussianElimination, solveCramersRule } from './utils/matrixSolver';

function App() {
    const [tabValue, setTabValue] = useState(0);
    const [rows, setRows] = useState(3);
    const [cols, setCols] = useState(3);
    const [matrix, setMatrix] = useState(() => {
        // Initialize with 3x3 zero matrix
        return Array(3).fill(null).map(() => Array(3).fill(0));
    });
    const [constants, setConstants] = useState(Array(3).fill(0));
    const [method, setMethod] = useState('gaussian');
    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);

    const handleTabChange = (event, newValue) => {
        setTabValue(newValue);
        setResult(null);
        setError(null);
    };

    const handleRowsChange = (newRows) => {
        setRows(newRows);
        // Resize matrix
        const newMatrix = Array(newRows)
            .fill(null)
            .map((_, i) => {
                if (i < matrix.length) {
                    return [...matrix[i]];
                }
                return Array(cols).fill(0);
            })
            .map(row => {
                if (row.length < cols) {
                    return [...row, ...Array(cols - row.length).fill(0)];
                }
                if (row.length > cols) {
                    return row.slice(0, cols);
                }
                return row;
            });
        setMatrix(newMatrix);
        const newConstants = Array(newRows).fill(null).map((_, i) =>
            i < constants.length ? constants[i] : 0
        );
        setConstants(newConstants);
        setResult(null);
        setError(null);
    };

    const handleColsChange = (newCols) => {
        setCols(newCols);
        // Resize matrix
        const newMatrix = matrix.map(row => {
            if (row.length < newCols) {
                return [...row, ...Array(newCols - row.length).fill(0)];
            }
            if (row.length > newCols) {
                return row.slice(0, newCols);
            }
            return row;
        });
        setMatrix(newMatrix);
        setResult(null);
        setError(null);
    };

    const handleMatrixChange = (newMatrix) => {
        setMatrix(newMatrix);
        setResult(null);
        setError(null);
    };

    const handleConstantsChange = (newConstants) => {
        setConstants(newConstants);
        setResult(null);
        setError(null);
    };

    const handleMethodChange = (newMethod) => {
        setMethod(newMethod);
        setResult(null);
        setError(null);
    };

    const handleSolve = () => {
        setError(null);
        setResult(null);

        // Validate matrix
        if (matrix.length === 0 || matrix[0].length === 0) {
            setError('Matrix is empty. Please enter matrix dimensions and values.');
            return;
        }

        if (constants.length !== matrix.length) {
            setError('Number of constants must match number of rows.');
            return;
        }

        try {
            let solutionResult;

            if (method === 'gaussian') {
                solutionResult = solveGaussianElimination(matrix, constants);
            } else if (method === 'cramer') {
                if (rows !== cols) {
                    setError('Cramer\'s rule requires a square matrix (n × n).');
                    return;
                }
                solutionResult = solveCramersRule(matrix, constants);
            } else {
                setError('Please select a solving method.');
                return;
            }

            setResult(solutionResult);
        } catch (err) {
            setError(`Error solving system: ${err.message}`);
            console.error(err);
        }
    };

    const handleMatrixExtracted = (extractedMatrix, extractedConstants) => {
        // Update dimensions
        const newRows = extractedMatrix.length;
        const newCols = extractedMatrix[0]?.length || 0;

        setRows(newRows);
        setCols(newCols);
        setMatrix(extractedMatrix);
        setConstants(extractedConstants);
        setTabValue(0); // Switch to manual input tab to show the matrix
        setResult(null);
        setError(null);
    };

    const handleClear = () => {
        const newMatrix = Array(rows).fill(null).map(() => Array(cols).fill(0));
        setMatrix(newMatrix);
        setConstants(Array(rows).fill(0));
        setResult(null);
        setError(null);
    };

    return (
        <Container maxWidth="lg" sx={{ py: 4 }}>
            <Paper elevation={3} sx={{ p: 4 }}>
                <Typography variant="h3" component="h1" gutterBottom align="center">
                    Linear Equation Solver
                </Typography>
                <Typography variant="body1" color="text.secondary" align="center" sx={{ mb: 4 }}>
                    Solve systems of linear equations using Gaussian elimination or Cramer's rule
                </Typography>

                <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
                    <Tabs value={tabValue} onChange={handleTabChange}>
                        <Tab label="Manual Entry" />
                        <Tab label="Photo Upload" />
                    </Tabs>
                </Box>

                {tabValue === 0 ? (
                    <Box>
                        <MatrixSizeSelector
                            rows={rows}
                            cols={cols}
                            onRowsChange={handleRowsChange}
                            onColsChange={handleColsChange}
                        />

                        <MatrixInput
                            matrix={matrix}
                            constants={constants}
                            onMatrixChange={handleMatrixChange}
                            onConstantsChange={handleConstantsChange}
                        />

                        <Box sx={{ display: 'flex', gap: 2, mt: 3 }}>
                            <Button variant="outlined" onClick={handleClear}>
                                Clear
                            </Button>
                        </Box>
                    </Box>
                ) : (
                    <PhotoUpload onMatrixExtracted={handleMatrixExtracted} />
                )}

                <MethodSelector
                    method={method}
                    onMethodChange={handleMethodChange}
                    rows={rows}
                    cols={cols}
                />

                {tabValue === 0 && (
                    <Box sx={{ mt: 3, display: 'flex', gap: 2 }}>
                        <Button
                            variant="contained"
                            color="primary"
                            size="large"
                            onClick={handleSolve}
                        >
                            Solve System
                        </Button>
                    </Box>
                )}

                {error && (
                    <Alert severity="error" sx={{ mt: 2 }}>
                        {error}
                    </Alert>
                )}

                {result && <ResultsDisplay result={result} />}
            </Paper>
        </Container>
    );
}

export default App;

